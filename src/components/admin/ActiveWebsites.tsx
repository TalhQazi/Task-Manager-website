import { useState, useMemo } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/admin/ui/dialog";
import { Button } from "@/components/admin/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Badge } from "@/components/admin/ui/badge";
import { Plus, Edit2, Trash2, ExternalLink, Lock, Search } from "lucide-react";
import { apiFetch } from "@/lib/admin/apiClient";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/admin/ui/table";

interface Website {
  _id: string;
  siteName: string;
  url: string;
  platform: string;
  hostingProvider: string;
  loginEmail?: string;
  loginPassword?: string;
  status: "Live" | "Maintenance" | "Development" | "Offline";
  expirationDate?: string | null;
  notes: string;
  createdAt: string;
}

export function toDateInput(value?: string | null) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().split("T")[0];
}

export function getExpirationInfo(value?: string | null): { date: Date; diffDays: number } | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const diffDays = Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
  return { date: d, diffDays };
}

export function renderExpiringDaysCell(value?: string | null) {
  const info = getExpirationInfo(value);
  if (!info) return <span className="text-xs text-muted-foreground">—</span>;
  const { diffDays } = info;
  if (diffDays < 0) {
    const ago = Math.abs(diffDays);
    return (
      <Badge className="bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 text-[11px] font-semibold shadow-none">
        Expired ({ago} {ago === 1 ? "day" : "days"} ago)
      </Badge>
    );
  }
  if (diffDays === 0) {
    return (
      <Badge className="bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30 text-[11px] font-semibold shadow-none">
        Expires today
      </Badge>
    );
  }
  if (diffDays <= 30) {
    return (
      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[11px] font-semibold shadow-none">
        {diffDays} {diffDays === 1 ? "day" : "days"}
      </Badge>
    );
  }
  return (
    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[11px] font-semibold shadow-none">
      {diffDays} days
    </Badge>
  );
}

export function renderExpirationCell(value?: string | null) {
  const info = getExpirationInfo(value);
  if (!info) return <span className="text-xs text-muted-foreground">—</span>;
  const { date: d, diffDays } = info;
  const isExpired = diffDays < 0;
  const isSoon = diffDays >= 0 && diffDays <= 30;
  return (
    <div className="flex flex-col gap-0.5">
      <span className={`text-xs font-medium ${isExpired ? "text-red-600 dark:text-red-400" : isSoon ? "text-amber-600 dark:text-amber-400" : ""}`}>
        {d.toLocaleDateString()}
      </span>
      {isExpired && (
        <span className="text-[10px] font-bold uppercase text-red-600 dark:text-red-400">Expired</span>
      )}
      {isSoon && (
        <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">In {diffDays}d</span>
      )}
    </div>
  );
}

const statusColors = {
  Live: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  Maintenance: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  Development: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  Offline: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
} as const;

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring" as const, stiffness: 100, damping: 12 },
  },
} as const;

export function ActiveWebsites() {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Website>>({
    siteName: "",
    url: "",
    platform: "",
    hostingProvider: "",
    loginEmail: "",
    loginPassword: "",
    status: "Live",
    expirationDate: "",
    notes: "",
  });
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [viewingWebsite, setViewingWebsite] = useState<Website | null>(null);
  const [selectedWebsite, setSelectedWebsite] = useState<Website | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCredentials, setShowCredentials] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const websitesQuery = useQuery<Website[]>({
    queryKey: ["active-websites"],
    queryFn: async () => {
      const res = await apiFetch<{ items: Website[] }>("/api/websites/active");
      return res.items || [];
    },
  });

  const websites = useMemo(() => {
    const list = websitesQuery.data || [];
    const filtered = list.filter(w => 
      (w.siteName || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
      (w.url || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
      (w.platform || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.hostingProvider || "").toLowerCase().includes(searchQuery.toLowerCase())
    );
    return filtered.slice().sort((a, b) => (a.siteName || "").localeCompare(b.siteName || ""));
  }, [websitesQuery.data, searchQuery]);

  const resetForm = () => {
    setFormData({
      siteName: "",
      url: "",
      platform: "",
      hostingProvider: "",
      loginEmail: "",
      loginPassword: "",
      status: "Live",
      expirationDate: "",
      notes: "",
    });
    setSelectedWebsite(null);
    setSearchQuery("");
  };

  const handleSave = async () => {
    if (!formData.siteName || !formData.url) {
      setApiError("Site Name and URL are required");
      return;
    }

    try {
      setIsSubmitting(true);
      setApiError(null);

      const payload = {
        ...formData,
        expirationDate: formData.expirationDate ? formData.expirationDate : null,
      };

      if (selectedWebsite) {
        await apiFetch(`/api/websites/${selectedWebsite._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/websites", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            websiteType: "active",
          }),
        });
      }

      await websitesQuery.refetch();
      setIsEditDialogOpen(false);
      resetForm();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (website: Website) => {
    if (!confirm("Are you sure you want to delete this website?")) return;

    try {
      await apiFetch(`/api/websites/${website._id}`, {
        method: "DELETE",
      });
      await websitesQuery.refetch();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const handleEdit = (website: Website) => {
    setSelectedWebsite(website);
    setFormData({
      ...website,
      expirationDate: toDateInput(website.expirationDate),
    });
    setIsEditDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/20 p-3 rounded-xl border border-border/50">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search active websites..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 h-10"
          />
        </div>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                resetForm();
                setIsEditDialogOpen(true);
              }}
              className="w-full sm:w-auto bg-gradient-to-r from-primary to-primary/80 h-10 shrink-0"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Website
            </Button>
          </DialogTrigger>

            <DialogContent className="w-[95vw] max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {selectedWebsite ? "Edit Website" : "Add New Website"}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Site Name</label>
                  <input
                    type="text"
                    value={formData.siteName || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, siteName: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g., Company Main Site"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">URL</label>
                  <input
                    type="url"
                    value={formData.url || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, url: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                    placeholder="https://example.com"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Platform</label>
                  <input
                    type="text"
                    value={formData.platform || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, platform: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g., WordPress, React, etc."
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Hosting Provider</label>
                  <input
                    type="text"
                    value={formData.hostingProvider || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, hostingProvider: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g., AWS, DigitalOcean"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Login Email</label>
                    <input
                      type="email"
                      value={formData.loginEmail || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, loginEmail: e.target.value })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                      placeholder="admin@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Password</label>
                    <input
                      type="text"
                      value={formData.loginPassword || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, loginPassword: e.target.value })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                      placeholder="Password"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Status</label>
                  <select
                    value={formData.status || "Live"}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as Website["status"],
                      })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="Live">Live</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Development">Development</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">Expiration Date</label>
                  <input
                    type="date"
                    value={toDateInput(formData.expirationDate)}
                    onChange={(e) =>
                      setFormData({ ...formData, expirationDate: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                  />
                </div>



                <div>
                  <label className="text-sm font-medium">Notes</label>
                  <textarea
                    value={formData.notes || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary/20"
                    rows={3}
                    placeholder="Additional notes..."
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={isSubmitting}
                  className="bg-primary"
                >
                  {isSubmitting ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

          {websitesQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : websites.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  No websites yet. Click "Add Website" to get started.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-md border overflow-hidden mt-4">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-12 font-bold">#</TableHead>
                    <TableHead className="font-bold">Site Name</TableHead>
                    <TableHead className="font-bold">URL</TableHead>
                    <TableHead className="font-bold">Expiring Days</TableHead>
                    <TableHead className="font-bold">Platform</TableHead>
                    <TableHead className="font-bold">Hosting</TableHead>
                    <TableHead className="font-bold">Status</TableHead>
                    <TableHead className="font-bold">Expiration Date</TableHead>
                    <TableHead className="text-right font-bold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {websites.map((website, index) => (
                    <TableRow 
                      key={website._id} 
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => {
                        setViewingWebsite(website);
                        setIsViewOpen(true);
                      }}
                    >
                      <TableCell className="font-mono text-xs text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium text-sm">{website.siteName}</TableCell>
                      <TableCell>
                        <a
                          href={website.url.startsWith("http") ? website.url : `https://${website.url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        >
                          {website.url.length > 30 ? website.url.slice(0, 30) + "..." : website.url}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </TableCell>
                      <TableCell>
                        {renderExpiringDaysCell(website.expirationDate)}
                      </TableCell>
                      <TableCell className="text-xs">{website.platform}</TableCell>
                      <TableCell className="text-xs">{website.hostingProvider}</TableCell>
                      <TableCell>
                        <Badge className={`${statusColors[website.status]} border-0 shadow-none font-bold text-[10px] uppercase`}>
                          {website.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {renderExpirationCell(website.expirationDate)}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-blue-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(website);
                            }}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-amber-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowCredentials(showCredentials === website._id ? null : website._id);
                            }}
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(website);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* View Website Dialog */}
          <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
            <DialogContent className="w-[95vw] max-w-md">
              <DialogHeader>
                <DialogTitle>Website Details</DialogTitle>
              </DialogHeader>
              {viewingWebsite && (
                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-2 gap-4 border-b pb-4">
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Site Name</p>
                      <p className="font-semibold text-sm">{viewingWebsite.siteName}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Status</p>
                      <Badge className={`${statusColors[viewingWebsite.status]} border-0 shadow-none font-bold text-[10px] uppercase`}>
                        {viewingWebsite.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Platform</p>
                      <p className="text-sm">{viewingWebsite.platform || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Hosting</p>
                      <p className="text-sm">{viewingWebsite.hostingProvider || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Expiration</p>
                      {renderExpirationCell(viewingWebsite.expirationDate)}
                    </div>
                  </div>

                  <div className="space-y-3 bg-muted/30 p-4 rounded-xl border border-border/50">
                    <div className="flex justify-between items-center group">
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Login Email</p>
                        <p className="text-sm font-mono">{viewingWebsite.loginEmail || "No email set"}</p>
                      </div>
                      {viewingWebsite.loginEmail && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 w-7 p-0" 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(viewingWebsite.loginEmail || "");
                          }}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      )}
                    </div>

                    <div className="flex justify-between items-center group">
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">Password</p>
                        <p className="text-sm font-mono">{viewingWebsite.loginPassword || "No password set"}</p>
                      </div>
                      {viewingWebsite.loginPassword && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 w-7 p-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(viewingWebsite.loginPassword || "");
                          }}
                        >
                          <Lock className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">URL</p>
                    <a
                      href={viewingWebsite.url.startsWith("http") ? viewingWebsite.url : `https://${viewingWebsite.url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline flex items-center gap-1 mt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {viewingWebsite.url}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {viewingWebsite.notes && (
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Notes</p>
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap mt-1 leading-relaxed">
                        {viewingWebsite.notes}
                      </p>
                    </div>
                  )}
                </div>
              )}
              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsViewOpen(false);
                    handleEdit(viewingWebsite!);
                  }}
                  className="w-full sm:w-auto"
                >
                  <Edit2 className="h-3.5 w-3.5 mr-2" />
                  Edit Details
                </Button>
                <Button onClick={() => setIsViewOpen(false)} className="w-full sm:w-auto">Close</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
      <div className="text-center pt-3 border-t border-border/40">
        <p className="text-xs sm:text-sm text-muted-foreground">
          Part of the{" "}
          <a
            href="https://se7eninc.com"
            target="_blank"
            rel="noreferrer"
            className="text-blue-500 hover:underline font-semibold"
          >
            Se7en
          </a>{" "}
          family of companies.
        </p>
      </div>
    </div>
  );
}
