import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/manger/ui/button";
import { Input } from "@/components/manger/ui/input";
import { Badge } from "@/components/manger/ui/badge";
import { Avatar, AvatarFallback } from "@/components/manger/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/manger/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/manger/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/manger/ui/form";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/manger/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/manger/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/manger/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/manger/ui/command";
import { Textarea } from "@/components/manger/ui/textarea";
import { toast } from "@/components/manger/ui/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Calendar,
  MapPin,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  Printer,
  Check,
  ChevronsUpDown,
  Clock,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  AlertTriangle,
  Users,
  Eye,
  Edit,
  Trash2,
  Loader2,
  X,
  Send,
  RefreshCw,
  Paperclip,
  MessageSquare,
  Archive,
  User,
  PlusCircle,
  TrendingUp,
  Maximize2,
  Minimize2,
  Smile,
  Flame,
  Video,
  Wallet,
  Folder,
} from "lucide-react";
import { cn } from "@/lib/manger/utils";
import { apiFetch, downloadTaskAttachment, toProxiedUrl, getTopContributors, downloadViaUrl, updateComment, deleteComment, getApiBaseUrl } from "@/lib/manger/api";
import { uploadWithProgress, type UploadProgressInfo } from "@/lib/uploadWithProgress";
import { uploadTaskFileWithChunks } from "@/lib/taskMediaUpload";
import { UploadingModal } from "@/components/shared/UploadingModal";
import { getAuthState } from "@/lib/auth";
import { ROLE_GROUPS } from "@/constants/roles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import MilestoneBadge from "@/components/shared/MilestoneBadge";
import { useSocket } from "@/contexts/SocketContext";
import { useTaskBlasterContext } from "@/contexts/TaskBlasterContext";
import { Pagination } from "@/components/Pagination";
import { useRewards } from "@/contexts/RewardContext";
import FollowUpControlCenter from "@/components/shared/FollowUpControlCenter";
import { VideoRecorderModal } from "@/components/admin/VideoRecorderModal";
import { TaskTimeline } from "@/components/shared/TaskTimeline";
import { ReactionEmojiPicker } from "@/components/shared/ReactionEmojiPicker";
import { useGlobalTimer } from "@/hooks/useGlobalTimer";
import { getRemainingTime, getTimerState } from "@/lib/manger/time";
import CreateExpenseSheet from "@/components/expense/CreateExpenseSheet";
import CostManager from "@/components/cost-manager/CostManager";
import TaskExpensesPanel from "@/components/cost-manager/TaskExpensesPanel";
import { getProjectCostSheet, getTaskCostSheet } from "@/lib/costManager";
import ExpenseSheetList from "@/components/expense/ExpenseSheetList";
import DropboxFilePicker, { type DropboxSelectedFile, formatBytes, DropboxIcon } from "@/components/admin/DropboxFilePicker";
import { ProjectSocialMediaSection, ProjectSocialMediaBadges, type ProjectSocialMediaItem } from "@/components/tasks/ProjectSocialMediaSection";
import { ProjectUpperRightCheckmark, ProjectTimerBadge, ProjectActionBar } from "@/components/tasks/ProjectTimerAndActions";
import { renderMessageContent } from "@/lib/linkify";


interface Task {
  id: string;
  taskNumber?: number;
  title: string;
  description: string;
  assignees: string[];
  assignee?: string;
  priority: "low" | "medium" | "high";
  status: "pending" | "in-progress" | "completed" | "overdue";
  executionPriority?: number | null;
  dueDate: string;
  dueTime?: string;
  location?: string;
  introVideoUrl?: string;
  startedAt?: string | null;
  firstStartedAt?: string | null;
  startedByName?: string;
  completedAt?: string | null;
  completedByName?: string;
  createdAt: string;
  projectId?: string;
  attachmentFileName?: string;
  attachmentNote?: string;
  attachment?: {
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
  };
  attachments?: Array<{
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
  }>;
  totalTimeSpent?: number;
  timer_enabled?: boolean;
}

type CreateProjectTaskDraft = {
  title: string;
  description: string;
  assignees: string[];
  priority: Task["priority"];
  status: Task["status"];
  dueDate: string;
  dueTime?: string;
  location?: string;
  introVideoUrl?: string;
  createdAt: string;
  attachmentFileName?: string;
  attachmentNote?: string;
  attachment?: {
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
  };
  attachments?: Array<{ fileName: string; url: string; mimeType: string; size: number }>;
};

type CreateProjectPayload = {
  name: string;
  description: string;
  category?: string;
  socialMedia?: ProjectSocialMediaItem[];
  assignees?: string[];
  logo?: ProjectLogo;
  attachments?: Array<{ fileName: string; url: string; mimeType: string; size: number }>;
  tasks: Array<Omit<CreateProjectTaskDraft, "location">>;
};

interface Employee {
  id: string;
  name: string;
  initials: string;
  email: string;
  status: "active" | "inactive" | "on-leave";
  milestoneLevel?: string;
  milestoneLabel?: string;
  avatarUrl?: string;
  avatarDataUrl?: string;
  role?: string;
  department?: string;
}

type TaskComment = {
  id: string;
  taskId?: string;
  projectId?: string;
  message: string;
  authorUsername: string;
  authorFullName?: string;
  authorAvatar?: string;
  authorRole?: string;
  attachments?: Array<{
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
    uploadedAt?: string;
  }>;
  reactions?: Array<{
    emoji: string;
    userId: string;
    username: string;
    fullName?: string;
    createdAt?: string;
  }>;
  createdAt: string;
};

type TaskApi = Omit<Task, "id"> & {
  _id: string;
};

type TaskApiAttachmentFields = {
  attachmentFileName?: string;
  attachmentNote?: string;
  attachment?: Task["attachment"];
};

interface ProjectLogo {
  fileName?: string;
  url?: string;
  hasLogo?: boolean;
  mimeType?: string;
  size?: number;
}

interface Project {
  id: string;
  name: string;
  description?: string;
  category?: string;
  socialMedia?: ProjectSocialMediaItem[];
  createdByUsername?: string;
  createdAt?: string;
  assignees?: string[];
  teamLead?: string;
  priority?: "low" | "medium" | "high";
  tasks?: Task[];
  introVideoUrl?: string;
  logo?: ProjectLogo;
  taskCount?: number;
  status?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  completedByName?: string;
  lastCheckInAt?: string | null;
  attachments?: Array<{
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
  }>;
  expenseSheetStatus?: "none" | "not-started" | "started" | "done";
  expenseSheetName?: string;
}

interface ProjectWithTasks extends Project {
  tasks: Task[];
  taskCount?: number;
  status?: string;
  introVideoUrl?: string;
}

function normalizeTask(t: TaskApi): Task {
  const legacyAssignee = typeof t.assignee === "string" ? t.assignee.trim() : "";
  const assignees = Array.isArray(t.assignees)
    ? t.assignees.filter(Boolean)
    : legacyAssignee
      ? [legacyAssignee]
      : [];
  const extra = t as TaskApi & TaskApiAttachmentFields;
  return {
    id: t._id,
    taskNumber: t.taskNumber,
    title: t.title,
    description: t.description,
    assignees,
    priority: t.priority,
    status: t.status,
    executionPriority: (t as any).executionPriority ?? null,
    dueDate: t.dueDate,
    dueTime: t.dueTime,
    location: (t as any).location,
    createdAt: t.createdAt,
    projectId: (t as any).projectId,
    attachmentFileName: extra.attachmentFileName,
    attachmentNote: extra.attachmentNote,
    attachment: extra.attachment,
    attachments: Array.isArray((t as any).attachments) ? (t as any).attachments : undefined,
    introVideoUrl: (t as any).introVideoUrl,
    startedAt: (t as any).startedAt ?? null,
    firstStartedAt: (t as any).firstStartedAt ?? null,
    startedByName: (t as any).startedByName,
    completedAt: (t as any).completedAt ?? null,
    completedByName: (t as any).completedByName,
    totalTimeSpent: (t as any).totalTimeSpent ?? 0,
  };
}

function getAttachmentCounts(attachments?: any[], attachment?: any) {
  const allAttachments = Array.isArray(attachments) ? [...attachments] : [];
  if (attachment && attachment.url && !allAttachments.some(a => a.url === attachment.url)) {
    allAttachments.push(attachment);
  }
  
  const images = allAttachments.filter(a => a.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(a.fileName || "")).length;
  const files = allAttachments.length - images;
  
  return { images, files };
}

function ProjectLogoImg({ projectId, projectName, logoUrl, hasLogo }: { projectId: string; projectName: string; logoUrl?: string; hasLogo?: boolean }) {
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState(false);

  useEffect(() => {
    // If logoUrl is a real URL (S3 or data:), use it directly
    if (logoUrl && logoUrl.length > 0) {
      setSrc(toProxiedUrl(logoUrl) || logoUrl);
      setError(false);
      return;
    }
    if (hasLogo === false) {
      setSrc(null);
      setError(false);
      return;
    }
    
    // logoUrl is empty string — fetch from dedicated endpoint (stripped base64)
    let cancelled = false;
    setSrc(undefined);

    apiFetch<{ logo: { url: string } }>(`/api/projects/${encodeURIComponent(projectId)}/logo`)
      .then(d => { 
        if (!cancelled) {
          setSrc(toProxiedUrl(d.logo?.url) || null);
          setError(false);
        }
      })
      .catch(() => { 
        if (!cancelled) {
          setSrc(null);
          setError(true);
        }
      });
    return () => { cancelled = true; };
  }, [projectId, logoUrl, hasLogo]);

  if (src && !error) {
    return (
      <img 
        src={src} 
        alt={`${projectName} logo`} 
        loading="lazy"
        decoding="async"
        className="w-10 h-10 rounded-md object-cover flex-shrink-0 border border-border" 
        onError={() => setError(true)}
      />
    );
  }

  if (src === undefined) {
    return <div className="w-10 h-10 rounded-md bg-muted/40 animate-pulse flex-shrink-0" />;
  }

  return (
    <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary flex-shrink-0 border border-primary/20 uppercase page-shell">
      {projectName.slice(0, 2).toUpperCase()}
    </div>
  );
}

function TaskAttachmentImg({ taskId, attachmentUrl, onPreview }: { taskId: string; attachmentUrl?: string; onPreview?: (url: string, fileName: string) => void }) {
  const [src, setSrc] = useState<string | null | undefined>(toProxiedUrl(attachmentUrl) || undefined);
  
  useEffect(() => {
    // If attachmentUrl is a real URL (S3 or data:), use it directly
    if (attachmentUrl && attachmentUrl.length > 0) {
      setSrc(toProxiedUrl(attachmentUrl) || attachmentUrl);
      return;
    }

    // attachmentUrl is undefined or empty string — fetch from dedicated endpoint
    let cancelled = false;
    apiFetch<{ attachment: { url: string } }>(`/api/tasks/${encodeURIComponent(taskId)}/attachment`)
      .then(d => { if (!cancelled) setSrc(toProxiedUrl(d.attachment?.url) || null); })
      .catch(() => { if (!cancelled) setSrc(null); });
    return () => { cancelled = true; };
  }, [taskId, attachmentUrl]);

  if (src) return (
    <div className="w-full h-full relative group/task-att cursor-zoom-in" onClick={() => onPreview?.(src, "Task Attachment")}>
      <img src={src} alt="Task preview" loading="lazy" decoding="async" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover/task-att:opacity-100 flex items-center justify-center transition-all duration-200">
        <Maximize2 className="w-5 h-5 text-white" />
      </div>
    </div>
  );
  if (src === undefined) return <div className="w-full h-full flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin opacity-20" /></div>;
  return null;
}

function CommentAttachmentImg({ taskId, projectId, commentId, index, mimeType, fileName, fallbackUrl, onPreview }: { taskId?: string; projectId?: string; commentId: string; index: number; mimeType: string; fileName: string; fallbackUrl?: string; onPreview?: (url: string, name: string) => void }) {
  const [src, setSrc] = useState<string | null | undefined>(toProxiedUrl(fallbackUrl) || undefined);
  useEffect(() => {
    if (fallbackUrl) return; 
    let cancelled = false;
    const url = taskId 
      ? `/api/tasks/${encodeURIComponent(taskId)}/comments/${encodeURIComponent(commentId)}/attachments/${index}`
      : `/api/projects/${encodeURIComponent(projectId!)}/comments/${encodeURIComponent(commentId)}/attachments/${index}`;
      
    apiFetch<{ attachment: { url: string } }>(url)
      .then(d => { if (!cancelled) setSrc(toProxiedUrl(d.attachment?.url) || null); })
      .catch(() => { if (!cancelled) setSrc(null); });
    return () => { cancelled = true; };
  }, [taskId, projectId, commentId, index, fallbackUrl]);
  
  if (src && mimeType?.startsWith("image/")) return (
    <div className="w-full h-auto flex justify-center relative group/att cursor-zoom-in" onClick={() => onPreview?.(src, fileName)}>
      <img src={src} alt={fileName} className="w-full h-auto max-h-[180px] object-contain rounded-lg" />
      <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover/att:opacity-100 flex items-center justify-center transition-all duration-200 rounded-lg">
        <Maximize2 className="w-5 h-5 text-white" />
      </div>
    </div>
  );
  if (src && mimeType?.startsWith("video/")) return (
    <div className="w-full h-auto flex justify-center relative group/att">
      <video src={src} controls className="w-full h-auto max-h-[180px] object-contain rounded-lg" />
    </div>
  );
  if (src && !mimeType?.startsWith("image/")) return (
    <div className="w-full h-full relative group/att">
      <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-white/10">
        <FileText className="w-6 h-6 text-white/60 mb-1" />
        <span className="text-[10px] text-white/40 truncate w-full px-2 font-medium">{fileName}</span>
      </div>
      <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover/att:opacity-100 flex items-center justify-center gap-3 transition-opacity backdrop-blur-[1px] cursor-default">
        <button 
          onClick={(e) => { e.stopPropagation(); onPreview?.(src, fileName); }}
          className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
          title="Preview"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); void downloadViaUrl(src, fileName); }} 
          aria-label="Download" 
          className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
          title="Download"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
  if (src === undefined) return <div className="w-full h-20 flex items-center justify-center"><Loader2 className="h-4 w-4 animate-spin opacity-10" /></div>;
  return <div className="w-full h-20 flex flex-col items-center justify-center p-2 text-center bg-muted/10"><X className="w-4 h-4 text-muted-foreground/40" /></div>;
}

function isImageFile(file: File) {
  const t = String(file.type || "").toLowerCase();
  return t.startsWith("image/");
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Invalid image"));
    i.src = dataUrl;
  });

  const maxW = 1600;
  const maxH = 1600;
  const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(img, 0, 0, w, h);

  const quality = 0.75;
  const mime = "image/jpeg";
  return canvas.toDataURL(mime, quality);
}

async function filesToAttachments(
  files: File[],
  onProgress?: (info: UploadProgressInfo) => void,
  signal?: AbortSignal
): Promise<Array<{ fileName: string; url: string; mimeType: string; size: number }>> {
  if (!files || files.length === 0) return [];

  const hasLargeOrNonImage = files.some((f) => f.size > 2 * 1024 * 1024 || !isImageFile(f));

  if (hasLargeOrNonImage) {
    if (files.some((f) => f.size > 5 * 1024 * 1024)) {
      const uploadedItems: Array<{ fileName: string; url: string; mimeType: string; size: number }> = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const uploaded = await uploadTaskFileWithChunks(
          f,
          onProgress
            ? (info) =>
                onProgress({
                  ...info,
                  percent: Math.min(100, Math.round(((i + info.percent / 100) / files.length) * 100)),
                })
            : undefined,
          signal
        );
        uploadedItems.push(uploaded);
      }
      return uploadedItems;
    }

    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    const token = getAuthState().token || (typeof localStorage !== "undefined" ? localStorage.getItem("token") : null);
    const res = await uploadWithProgress<{ items: Array<{ fileName: string; url: string; mimeType: string; size: number }> }>({
      url: `${getApiBaseUrl()}/api/tasks/attachments/upload`,
      formData: fd,
      token,
      onProgress,
      signal,
    });
    if (res && res.items && res.items.length) {
      return res.items;
    }
    throw new Error("Failed to receive uploaded attachments from server.");
  }

  const results = await Promise.all(
    files.map(async (file) => {
      let url = "";
      if (isImageFile(file)) {
        try {
          url = await compressImageToDataUrl(file);
        } catch {
          url = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("Failed to read file"));
            reader.readAsDataURL(file);
          });
        }
      } else {
        url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
      }
      return {
        fileName: file.name,
        url,
        mimeType: file.type,
        size: file.size,
      };
    })
  );

  return results;
}

function renderMessageWithMentions(text: string) {
  if (!text) return null;
  const parts = text.split(/(\s+|@\S+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("@")) {
          return (
            <span key={i} className="text-primary font-medium bg-primary/10 px-1 py-0.5 rounded cursor-pointer hover:bg-primary/20 transition-colors">
              {part}
            </span>
          );
        }
        return <React.Fragment key={i}>{renderMessageContent(part)}</React.Fragment>;
      })}
    </>
  );
}

const formatMessageTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};


const priorityClasses = {
  high: "bg-gradient-to-r from-destructive/20 to-destructive/10 text-destructive border-destructive/20",
  medium: "bg-gradient-to-r from-yellow-500/20 to-amber-500/10 text-yellow-600 border-yellow-500/20",
  low: "bg-gradient-to-r from-green-500/20 to-emerald-500/10 text-green-600 border-green-500/20",
};

const statusClasses = {
  pending: "bg-gradient-to-r from-blue-500/20 to-blue-400/10 text-blue-600 border-blue-500/20",
  "in-progress": "bg-gradient-to-r from-amber-500/20 to-yellow-400/10 text-amber-600 border-amber-500/20",
  completed: "bg-gradient-to-r from-green-500/20 to-emerald-400/10 text-green-600 border-green-500/20",
  overdue: "bg-gradient-to-r from-red-500/20 to-rose-400/10 text-red-600 border-red-500/20",
};

const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["pending", "in-progress", "completed", "overdue"]),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  location: z.string().optional(),
  assignees: z.array(z.string()).optional().default([]),
  introVideoUrl: z.string().optional(),
});

type CreateTaskValues = z.infer<typeof createTaskSchema>;

// Task Contributors Component
function TaskContributorsList({ taskId }: { taskId: string }) {
  const [contributors, setContributors] = useState<Array<{
    userId: string;
    name: string;
    email: string;
    role: string;
    contributionType?: string;
    actions?: string[];
    addedAt?: string;
    avatar?: string;
    stats?: any;
  }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadContributors = async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ items: Array<{
          userId: string;
          name: string;
          email: string;
          role: string;
          contributionType?: string;
          actions?: string[];
          addedAt?: string;
          avatar?: string;
          stats?: any;
        }> }>(`/api/contributors/task/${encodeURIComponent(taskId)}/contributors`);
        setContributors(res.items || []);
      } catch (err) {
        console.error("Failed to load task contributors:", err);
      } finally {
        setLoading(false);
      }
    };
    loadContributors();
  }, [taskId]);

  if (loading) {
    return <div className="text-sm text-muted-foreground italic">Loading contributors...</div>;
  }

  if (contributors.length === 0) {
    return <div className="text-sm text-muted-foreground italic bg-muted/20 border border-dashed rounded-lg p-3 text-center">No contributors yet</div>;
  }

  return (
    <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto">
      {contributors.map((contributor, idx) => (
        <div key={idx} className="flex items-center gap-2.5 bg-background border border-border/60 rounded-lg px-3 py-2 shadow-sm">
          <Avatar className="w-6 h-6">
            {contributor.avatar ? (
              <img src={toProxiedUrl(contributor.avatar) || contributor.avatar} alt={contributor.name || "avatar"} className="w-full h-full object-cover" />
            ) : (
              <AvatarFallback className="text-[10px] bg-amber-100 text-amber-700 font-bold">
                {contributor.name?.split(" ").map((n) => n ? n[0] : "").join("").toUpperCase() || "?"}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="flex-1 min-w-0">
            <span className="text-sm font-medium text-foreground/80 truncate">{contributor.name || "Unknown"}</span>
            <div className="flex items-center gap-1 mt-0.5">
              <Badge variant="outline" className="text-[9px] h-4 px-1">
                {contributor.contributionType}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                {contributor.actions?.length || 0} actions
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
export default function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [costManagerModalOpen, setCostManagerModalOpen] = useState(false);
  const [costManagerModalSheetId, setCostManagerModalSheetId] = useState<string | null>(null);
  const [costManagerModalSheetName, setCostManagerModalSheetName] = useState("");
  const activeTab = searchParams.get("tab") || "all";
  const [searchQuery, setSearchQuery] = useState("");
  const [projectSearchQuery, setProjectSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [assignmentFilter, setAssignmentFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [expenseSheetFilter, setExpenseSheetFilter] = useState<string>("all");
  const [viewByPriority, setViewByPriority] = useState(false);
  const [projectPage, setProjectPage] = useState(1);
  const [taskPage, setTaskPage] = useState(1);
  const PAGE_SIZE = 25;
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectCategory, setProjectCategory] = useState<string>("general");
  const [projectSocialMedia, setProjectSocialMedia] = useState<ProjectSocialMediaItem[]>([]);
  const [editProjectSocialMedia, setEditProjectSocialMedia] = useState<ProjectSocialMediaItem[]>([]);
  const projectSubmitLockRef = useRef(false);
  const [customProjectCategories, setCustomProjectCategories] = useState<string[]>([]);
  const [isNewProjectCategoryOpen, setIsNewProjectCategoryOpen] = useState(false);
  const [newProjectCategoryInput, setNewProjectCategoryInput] = useState("");
  const [projectCategoryTarget, setProjectCategoryTarget] = useState<"create" | "edit">("create");
  const [projectLogoFile, setProjectLogoFile] = useState<File | null>(null);
  const [projectLogoPreview, setProjectLogoPreview] = useState<string>("");
  const [projectAttachmentFiles, setProjectAttachmentFiles] = useState<File[]>([]);
  const [projectAttachmentPreviews, setProjectAttachmentPreviews] = useState<string[]>([]);
  const [projectTasks, setProjectTasks] = useState<CreateProjectTaskDraft[]>([]);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isTaskModalFullWindow, setIsTaskModalFullWindow] = useState(false);
  const [isPageFullWindow, setIsPageFullWindow] = useState(() => searchParams.get("fullWindow") === "1");

  useEffect(() => {
    setIsPageFullWindow(searchParams.get("fullWindow") === "1");
  }, [searchParams]);

  const togglePageFullWindow = () => {
    const nextVal = !isPageFullWindow;
    setIsPageFullWindow(nextVal);
    const next = new URLSearchParams(searchParams);
    if (nextVal) {
      next.set("fullWindow", "1");
    } else {
      next.delete("fullWindow");
    }
    setSearchParams(next, { replace: true });
  };
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [attachmentFilePreviews, setAttachmentFilePreviews] = useState<string[]>([]);
  const [attachmentNoteDraft, setAttachmentNoteDraft] = useState<string>("");
  const [isCreating, setIsCreating] = useState(false);
  const [editTaskFile, setEditTaskFile] = useState<File | null>(null);
  const [editTaskFilePreview, setEditTaskFilePreview] = useState<string | null>(null);
  const [editTaskFiles, setEditTaskFiles] = useState<File[]>([]);
  const [editTaskFilePreviews, setEditTaskFilePreviews] = useState<string[]>([]);
  const [isVideoRecorderOpen, setIsVideoRecorderOpen] = useState(false);
  // Project edit state
  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [editProjectDescription, setEditProjectDescription] = useState("");
  const [editProjectCategory, setEditProjectCategory] = useState<string>("general");
  const [editProjectLogoPreview, setEditProjectLogoPreview] = useState<string>("");
  const [editProjectLogoFile, setEditProjectLogoFile] = useState<File | null>(null);
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ projectName?: string; title?: string; description?: string }>({});
  const [assigneesOpen, setAssigneesOpen] = useState(false);
  const [isTaskUploadingModalOpen, setIsTaskUploadingModalOpen] = useState(false);
  const [taskUploadingFileName, setTaskUploadingFileName] = useState("");
  const [taskUploadingFileCount, setTaskUploadingFileCount] = useState(1);
  const [taskUploadProgress, setTaskUploadProgress] = useState<UploadProgressInfo>({
    loaded: 0,
    total: 0,
    percent: 0,
    speedMBps: 0,
    etaSeconds: 0,
    status: "idle",
  });
  const taskUploadAbortRef = useRef<AbortController | null>(null);
  const [editAssigneesOpen, setEditAssigneesOpen] = useState(false);
  const [projectCreationAssignees, setProjectCreationAssignees] = useState<string[]>([]);
  const [projectCreationAssigneesOpen, setProjectCreationAssigneesOpen] = useState(false);
  const [confirmDeleteTaskAttachmentIndex, setConfirmDeleteTaskAttachmentIndex] = useState<number | null>(null);
  const [deletingTaskAttachment, setDeletingTaskAttachment] = useState<number | null>(null);
  const [confirmDeleteProjectAttachmentIndex, setConfirmDeleteProjectAttachmentIndex] = useState<number | null>(null);
  const [deletingProjectAttachment, setDeletingProjectAttachment] = useState<number | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);

  const projectCategoriesQuery = useQuery({
    queryKey: ["project-categories"],
    queryFn: async () => {
      try {
        const res = await apiFetch<{ categories: string[] }>("/api/projects/categories");
        return res.categories || [];
      } catch {
        return [];
      }
    },
    staleTime: 60000,
  });

  const allProjectCategories = useMemo(() => {
    const defaults = ["Location", "Mechanical", "Medical", "Software", "Hardware", "Legal", "Social Media", "General"];
    const fromApi = projectCategoriesQuery.data || [];
    const fromProjects = (projects || []).map((p) => p.category).filter(Boolean) as string[];
    const catMap = new Map<string, string>();
    for (const raw of [...defaults, ...fromApi, ...customProjectCategories, ...fromProjects]) {
      const trimmed = String(raw || "").trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!catMap.has(key)) {
        catMap.set(key, trimmed.charAt(0).toUpperCase() + trimmed.slice(1));
      }
    }
    return Array.from(catMap.values()).sort((a, b) => a.localeCompare(b));
  }, [projectCategoriesQuery.data, projects, customProjectCategories]);

  const handleAddNewProjectCategory = () => {
    const trimmed = newProjectCategoryInput.trim();
    if (!trimmed) return;
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    const key = formatted.toLowerCase();
    setCustomProjectCategories((prev) => Array.from(new Set([...prev, formatted])));
    if (projectCategoryTarget === "create") {
      setProjectCategory(key);
    } else {
      setEditProjectCategory(key);
    }
    setNewProjectCategoryInput("");
    setIsNewProjectCategoryOpen(false);
    toast({ title: `Category "${formatted}" added successfully` });
  };
  const [selectedProject, setSelectedProject] = useState<ProjectWithTasks | null>(null);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isDirectTask, setIsDirectTask] = useState(false);
  const [createTaskProjectId, setCreateTaskProjectId] = useState<string>("");
  const [isLoadingProject, setIsLoadingProject] = useState(false);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [editSelectedAssignees, setEditSelectedAssignees] = useState<string[]>([]);
  const [openReactionPopoverId, setOpenReactionPopoverId] = useState<string | null>(null);
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");

  useEffect(() => {
    setAssigneeFilter("all");
  }, [selectedProject?.id]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentAttachments, setCommentAttachments] = useState<File[]>([]);
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [othersTyping, setOthersTyping] = useState<string[]>([]);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [archivingCommentId, setArchivingCommentId] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentDraft, setEditCommentDraft] = useState("");
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [archivingAttachment, setArchivingAttachment] = useState<number | null>(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [isViewProjectOpen, setIsViewProjectOpen] = useState(false);
  const [projectComments, setProjectComments] = useState<TaskComment[]>([]);
  const [projectCommentsLoading, setProjectCommentsLoading] = useState(false);

  // Dropbox integration state
  const [isDropboxPickerOpen, setIsDropboxPickerOpen] = useState(false);
  const [dropboxPickerTarget, setDropboxPickerTarget] = useState<"task" | "project">("task");
  const [dropboxSelectedFiles, setDropboxSelectedFiles] = useState<DropboxSelectedFile[]>([]);
  const [projectDropboxSelectedFiles, setProjectDropboxSelectedFiles] = useState<DropboxSelectedFile[]>([]);
  const currentRole = (getAuthState().role || "") as any;

  // Team Lead reassign state
  const [teamLeadMappings, setTeamLeadMappings] = useState<Array<{ user: string; allowOverrideAdminAssignments: boolean }>>([]);
  const [isReassignDialogOpen, setIsReassignDialogOpen] = useState(false);
  const [reassignTask, setReassignTask] = useState<Task | null>(null);
  const [reassignAssignees, setReassignAssignees] = useState<string[]>([]);
  const [reassignAssigneesOpen, setReassignAssigneesOpen] = useState(false);
  const [isReassigning, setIsReassigning] = useState(false);
  

  const [isCreateExpenseOpen, setIsCreateExpenseOpen] = useState(false);
  const [isExpenseListOpen, setIsExpenseListOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const now = useGlobalTimer();
  // Top contributors state
  const [topContributors, setTopContributors] = useState<Array<{
    userId: string;
    name: string;
    email: string;
    role: string;
    avatar?: string;
    stats: {
      totalTasksCreated: number;
      totalTasksUpdated: number;
      totalTasksCompleted: number;
    };
    projects: Array<{
      projectId: string;
      projectName: string;
      contributionCount: number;
    }>;
  }>>([]);
  const [topContributorsLoading, setTopContributorsLoading] = useState(false);
  
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const projectChatContainerRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const currentUsername = getAuthState().username || "";
  const isTeamLead = getAuthState().role === "team-lead";
  const { socket } = useSocket();

  // Lightbox / File Preview State
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>("");
  // Gallery navigation for the preview dialog: browse sibling images without closing it
  const [previewGallery, setPreviewGallery] = useState<Array<{ url: string; name: string }>>([]);
  const [previewIdx, setPreviewIdx] = useState(0);

  const openImagePreview = (url: string, name: string, gallery?: Array<{ url: string; name: string }>) => {
    setPreviewUrl(url);
    setPreviewName(name);
    if (gallery && gallery.length > 1) {
      let idx = gallery.findIndex((g) => g.url === url);
      if (idx < 0) idx = gallery.findIndex((g) => g.name === name);
      setPreviewGallery(gallery);
      setPreviewIdx(idx >= 0 ? idx : 0);
    } else {
      setPreviewGallery([]);
      setPreviewIdx(0);
    }
  };

  const stepPreview = useCallback((dir: 1 | -1) => {
    setPreviewIdx((prev) => {
      if (previewGallery.length < 2) return prev;
      const next = (prev + dir + previewGallery.length) % previewGallery.length;
      setPreviewUrl(previewGallery[next].url);
      setPreviewName(previewGallery[next].name);
      return next;
    });
  }, [previewGallery]);

  // Arrow-key navigation while the preview is open
  useEffect(() => {
    if (!previewUrl || previewGallery.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); stepPreview(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); stepPreview(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewUrl, previewGallery, stepPreview]);

  // Confirmation state for completing/archiving via side badge
  const [confirmCompleteTask, setConfirmCompleteTask] = useState<Task | null>(null);

  // Fetch tasks with server-side pagination
  const tasksQuery = useQuery({
    queryKey: ["tasks", taskPage, projectSearchQuery, statusFilter, priorityFilter, viewByPriority, assignmentFilter, expenseSheetFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: taskPage.toString(),
        limit: PAGE_SIZE.toString(),
        search: projectSearchQuery,
        status: statusFilter,
        priority: priorityFilter,
        assignment: assignmentFilter,
      });
      if (statusFilter === "all") {
        params.set("excludeCompleted", "true");
      }
      if (expenseSheetFilter !== "all") {
        params.set("expenseStatus", expenseSheetFilter);
      }
      if (viewByPriority) params.set("sort", "priority");
      const res = await apiFetch<{ items: TaskApi[], totalPages: number, total: number }>(`/api/tasks?${params.toString()}`);
      return {
        items: (res.items || []).map(normalizeTask),
        totalPages: res.totalPages,
        totalItems: res.total,
      };
    },
    placeholderData: (previousData) => previousData,
    staleTime: 30000,
  });

  // Fetch projects with server-side pagination
  const projectsQuery = useQuery({
    queryKey: ["projects", projectPage, projectSearchQuery, statusFilter, assignmentFilter, categoryFilter, expenseSheetFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: projectPage.toString(),
        limit: PAGE_SIZE.toString(),
        search: projectSearchQuery,
        status: statusFilter,
        assignment: assignmentFilter,
      });
      if (categoryFilter && categoryFilter !== "all") {
        params.set("category", categoryFilter);
      }
      if (expenseSheetFilter !== "all") {
        params.set("expenseStatus", expenseSheetFilter);
      }
      const res = await apiFetch<{ items: Project[], totalPages: number, total: number }>(`/api/projects?${params.toString()}`);
      return {
        items: res.items,
        totalPages: res.totalPages || 1,
        totalItems: res.total || 0,
      };
    },
    placeholderData: (previousData) => previousData,
    staleTime: 30000,
  });

  // Reset pages when filters change
  useEffect(() => { setTaskPage(1); }, [projectSearchQuery, statusFilter, priorityFilter, viewByPriority, assignmentFilter, expenseSheetFilter]);
  useEffect(() => { setProjectPage(1); }, [projectSearchQuery, statusFilter, assignmentFilter, categoryFilter, expenseSheetFilter]);

  useEffect(() => {
    if (tasksQuery.data) {
      setTasks(tasksQuery.data.items);
    }
  }, [tasksQuery.data]);

  useEffect(() => {
    if (!selectedProject && tasksQuery.data) {
      setTasks(tasksQuery.data.items);
    }
  }, [selectedProject, tasksQuery.data]);

  useEffect(() => {
    if (projectsQuery.data) {
      setProjects(projectsQuery.data.items);
    }
  }, [projectsQuery.data]);

  // Load top contributors
  useEffect(() => {
    const loadTopContributors = async () => {
      setTopContributorsLoading(true);
      try {
        const res = await getTopContributors(5);
        setTopContributors(res.contributors || []);
      } catch (err) {
        console.error("Failed to load top contributors:", err);
      } finally {
        setTopContributorsLoading(false);
      }
    };
    loadTopContributors();
  }, []);

  // Real-time project comments via socket
  useEffect(() => {
    if (!socket || !selectedProject) return;
    const projectId = selectedProject.id;

    socket.emit("join-project", projectId);

    const handleConnect = () => socket.emit("join-project", projectId);
    socket.on("connect", handleConnect);

    const handleNewProjectComment = (comment: TaskComment) => {
      setProjectComments((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
      setTimeout(() => {
        projectChatContainerRef.current?.scrollTo({ top: projectChatContainerRef.current.scrollHeight, behavior: 'smooth' });
      }, 100);
    };

    socket.on("new-project-comment", handleNewProjectComment);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("new-project-comment", handleNewProjectComment);
      socket.emit("leave-project", projectId);
    };
  }, [socket, selectedProject?.id]);

  // Real-time task comments via socket
  useEffect(() => {
    if (!socket || !selectedTask) return;
    const taskId = selectedTask.id;

    socket.emit("join-task", taskId);

    const handleConnect = () => socket.emit("join-task", taskId);
    socket.on("connect", handleConnect);

    const handleNewComment = (comment: TaskComment) => {
      setComments((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
      setTimeout(() => {
        chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
      }, 100);
    };
    socket.on("new-comment", handleNewComment);

    const handleTyping = ({ username, typing, taskId: tId }: { username: string; typing: boolean; taskId?: string }) => {
      if (username === currentUsername) return;
      if (tId !== selectedTask?.id) return;
      setOthersTyping(prev => {
        if (typing) return prev.includes(username) ? prev : [...prev, username];
        return prev.filter(u => u !== username);
      });
    };

    socket.on("typing", handleTyping);

    const handleReactionUpdated = ({ commentId, reactions }: { commentId: string; reactions: any[] }) => {
      setComments((prev) => prev.map(c => c.id === commentId ? { ...c, reactions } : c));
    };

    socket.on("comment-reaction-updated", handleReactionUpdated);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("new-comment", handleNewComment);
      socket.off("typing", handleTyping);
      socket.off("comment-reaction-updated", handleReactionUpdated);
      socket.emit("leave-task", taskId);
    };
  }, [socket, selectedTask?.id]);

  const loadProject = async (projectId: string) => {
    setIsLoadingProject(true);
    setSelectedProject(null);

    try {
      const res = await apiFetch<{ item: ProjectWithTasks }>(`/api/projects/${encodeURIComponent(projectId)}`);
      if (!res.item) {
        throw new Error("Project not found");
      }

      const project = res.item;
      const projectTasks: Task[] = Array.isArray(project.tasks) ? project.tasks : [];

      setSelectedProject({ ...project, tasks: projectTasks });
    } catch (err) {
      toast({ title: "Failed to load project", description: err instanceof Error ? err.message : "Something went wrong", variant: "destructive" });
      setSelectedProject(null);
    } finally {
      setIsLoadingProject(false);
    }
  };

  useEffect(() => {
    const projectId = String(searchParams.get("project") || "").trim();
    if (!projectId) return;

    void loadProject(projectId);

    const next = new URLSearchParams(searchParams);
    next.delete("project");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const viewId = String(searchParams.get("view") || "").trim();
    const searchVal = String(searchParams.get("search") || "").trim();
    
    if (searchVal) {
      setSearchQuery(searchVal);
      const next = new URLSearchParams(searchParams);
      next.delete("search");
      setSearchParams(next, { replace: true });
    }

    if (!viewId) return;
    if (isViewOpen || isEditOpen || isDeleteOpen || isCreateOpen) return;

    const match = tasks.find((t) => String(t.id) === viewId);
    if (!match) return;

    openView(match);

    const next = new URLSearchParams(searchParams);
    next.delete("view");
    setSearchParams(next, { replace: true });
  }, [tasks, searchParams, setSearchParams, isViewOpen, isEditOpen, isDeleteOpen, isCreateOpen]);

  // Fetch employees
  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const res = await apiFetch<{ items: any[] }>("/api/employees");
        const list = (res.items || []).map((u) => {
          const avatar = u.avatarUrl || u.avatarDataUrl || "";
          return {
            ...u,
            id: String(u.id || u._id),
            avatarUrl: avatar ? (toProxiedUrl(avatar) || avatar) : "",
            avatarDataUrl: avatar ? (toProxiedUrl(avatar) || avatar) : "",
            initials: u.initials || (u.name || "??")
              .split(" ")
              .map((n: string) => n[0])
              .join("")
              .toUpperCase()
              .substring(0, 2)
          };
        });
        setEmployees(list);
      } catch {
        setEmployees([]);
      }
    };
    void loadEmployees();
  }, []);

  const activeEmployees = useMemo(() => {
    return employees.filter((e) => {
      const s = String(e.status || "active").toLowerCase();
      return s !== "inactive";
    });
  }, [employees]);

  // Resolve an assignee string (could be email or name) to display name
  const resolveAssigneeName = useMemo(() => {
    const byEmail = new Map(employees.map((e) => [e.email.toLowerCase(), e.name]));
    const byName  = new Map(employees.map((e) => [e.name.toLowerCase(),  e.name]));
    return (val: string): string => {
      const emailKey = val.toLowerCase().trim();
      const nameKey = val.toLowerCase().trim();
      return byEmail.get(emailKey) || byName.get(nameKey) || val;
    };
  }, [employees]);

  // Resolve an assignee string (email or name) to their profile picture URL
  const resolveAssigneeAvatar = useMemo(() => {
    const byEmail = new Map(employees.map((e) => [e.email.toLowerCase(), e.avatarDataUrl || e.avatarUrl || ""]));
    const byName  = new Map(employees.map((e) => [e.name.toLowerCase(),  e.avatarDataUrl || e.avatarUrl || ""]));
    return (val: string): string | undefined => {
      const key = val.toLowerCase().trim();
      const raw = byEmail.get(key) || byName.get(key) || "";
      return raw ? (toProxiedUrl(raw) || raw) : undefined;
    };
  }, [employees]);

  // Get milestone info for an assignee
  const getAssigneeMilestone = useMemo(() => {
    const byEmail = new Map(employees.map((e) => [e.email.toLowerCase(), { level: e.milestoneLevel, label: e.milestoneLabel }]));
    const byName  = new Map(employees.map((e) => [e.name.toLowerCase(), { level: e.milestoneLevel, label: e.milestoneLabel }]));
    return (val: string): { level?: string; label?: string } => {
      const emailKey = val.toLowerCase().trim();
      const nameKey = val.toLowerCase().trim();
      return byEmail.get(emailKey) || byName.get(nameKey) || {};
    };
  }, [employees]);

  useEffect(() => {
    if (isCreateOpen) {
      const today = new Date().toISOString().split("T")[0];
      setFormData((prev) => ({ ...prev, dueDate: today }));
    }
  }, [isCreateOpen]);

  // Admin-style form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium" as Task["priority"],
    status: "pending" as Task["status"],
    dueDate: "",
    dueTime: "",
    location: "Center",
    attachmentFileName: "",
    attachmentNote: "",
    introVideoUrl: "",
  });

  const [projectBusyId, setProjectBusyId] = useState<string | null>(null);

  const handleMarkProjectComplete = async (projectId: string) => {
    try {
      setProjectBusyId(projectId);
      await apiFetch(`/api/projects/${encodeURIComponent(projectId)}/close`, { method: "POST" });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      if (selectedProject?.id === projectId) {
        await loadProject(projectId);
      }
      toast({ title: "Project marked complete" });
    } catch (err) {
      toast({
        title: "Failed to complete project",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setProjectBusyId(null);
    }
  };

  const handleStartProjectTimer = async (projectId: string) => {
    try {
      setProjectBusyId(projectId);
      await apiFetch(`/api/projects/${encodeURIComponent(projectId)}`, {
        method: "PUT",
        body: JSON.stringify({ status: "In Progress" }),
      });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      if (selectedProject?.id === projectId) {
        await loadProject(projectId);
      }
      toast({ title: "Project timer started" });
    } catch (err) {
      toast({
        title: "Failed to start project timer",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setProjectBusyId(null);
    }
  };

  const handleSendProjectCheckIn = async (project: Project) => {
    try {
      setProjectBusyId(project.id);
      const res = await apiFetch<{ recipients?: string[] }>(`/api/projects/${encodeURIComponent(project.id)}/check-in`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      const count = Array.isArray(res?.recipients) ? res.recipients.length : 0;
      toast({
        title: "Check-in notification sent",
        description: count > 0 ? `Asked ${count} assignee(s) if "${project.name}" is done.` : `Logged status check-in for "${project.name}".`,
      });
    } catch (err) {
      toast({
        title: "Failed to send notification",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setProjectBusyId(null);
    }
  };

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<Task> }) => {
      const res = await apiFetch<{ item: TaskApi }>(`/api/tasks/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      return normalizeTask(res.item);
    },
    onSuccess: (updatedTask) => {
      queryClient.setQueryData<Task[]>(["tasks"], (old) => {
        if (!old) return old;
        return old.map((t) => (t.id === updatedTask.id ? updatedTask : t));
      });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      // Update the selected task so the view modal shows fresh data immediately
      if (selectedTask?.id === updatedTask.id) {
        setSelectedTask(updatedTask);
      }
      // Update local tasks state for immediate UI refresh
      setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
      // Update selectedProject.tasks if the task belongs to the selected project
      if (selectedProject && selectedProject.tasks.some((t) => t.id === updatedTask.id)) {
        setSelectedProject({
          ...selectedProject,
          tasks: selectedProject.tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)),
        });
      }
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiFetch<{ ok: true }>(`/api/tasks/${id}`, { method: "DELETE" });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const updateProjectStatusMutation = useMutation({
    mutationFn: async ({ projectId, status }: { projectId: string; status: string }) => {
      const res = await apiFetch<any>(`/api/projects/${projectId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      return res.item;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      if (selectedProject) {
        setSelectedProject({ ...selectedProject, status: selectedProject.status });
      }
    },
  });

  const editProjectMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<Project> }) => {
      const res = await apiFetch<{ item: Project }>(`/api/projects/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      return res.item;
    },
    onSuccess: (updatedProject) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      // Update selected project if it's the one being edited
      if (selectedProject?.id === updatedProject.id) {
        setSelectedProject({ ...selectedProject, ...updatedProject });
      }
      // Update local projects state for immediate UI refresh
      setProjects((prev) => prev.map((p) => (p.id === updatedProject.id ? updatedProject : p)));
    },
  });

  const form = useForm<CreateTaskValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      status: "pending",
      dueDate: "",
      dueTime: "",
      location: "Center",
      introVideoUrl: "",
    },
  });

  const editForm = useForm<CreateTaskValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      status: "pending",
      dueDate: "",
      dueTime: "",
      location: "",
      introVideoUrl: "",
    },
  });

  // Fetch team lead mappings if user is team-lead
  useEffect(() => {
    const auth = getAuthState();
    if (auth.role === "team-lead") {
      apiFetch<{ items: Array<{ user: string; allowOverrideAdminAssignments: boolean }> }>("/api/team-lead-mappings/me")
        .then((res) => {
          setTeamLeadMappings(res?.items || []);
        })
        .catch(() => {
          console.error("Failed to fetch team lead mappings");
        });
    }
  }, []);

  const openReassignDialog = (task: Task) => {
    setReassignTask(task);
    setReassignAssignees(task.assignees || []);
    setIsReassignDialogOpen(true);
  };

  const handleReassign = async () => {
    if (!reassignTask || reassignAssignees.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please select at least one assignee",
      });
      return;
    }

    setIsReassigning(true);
    try {
      await apiFetch(`/api/tasks/${reassignTask.id}/reassign`, {
        method: "PUT",
        body: JSON.stringify({ assignees: reassignAssignees }),
      });
      toast({ title: "Reassign complete", duration: 2000 });
      setIsReassignDialogOpen(false);
      setReassignTask(null);
      setReassignAssignees([]);
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to reassign task",
      });
    } finally {
      setIsReassigning(false);
    }
  };

  const validateForm = () => {
    const errors: { projectName?: string; title?: string; description?: string } = {};
    if (!projectName.trim()) {
      errors.projectName = "Project name is required";
    }
    if (projectTasks.length === 0) {
      errors.title = "At least one task is required";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const resetProjectFlow = () => {
    setProjectName("");
    setProjectDescription("");
    setProjectCategory("general");
    setProjectSocialMedia([]);
    setProjectTasks([]);
    setProjectLogoFile(null);
    setProjectLogoPreview("");
    setProjectAttachmentFiles([]);
    setProjectAttachmentPreviews([]);
    setProjectDropboxSelectedFiles([]);
    setValidationErrors({});
    setFormData({
      title: "",
      description: "",
      priority: "medium",
      status: "pending",
      dueDate: "",
      dueTime: "",
      location: "Center",
      attachmentFileName: "",
    attachmentNote: "",
    introVideoUrl: "",
    });
    setSelectedAssignees([]);
    setProjectCreationAssignees([]);
    setAttachmentFile(null);
    setAttachmentFiles([]);
    setAttachmentFilePreviews([]);
  };

  const draftFromForm = (attachmentOverride?: CreateProjectTaskDraft["attachment"], attachmentsOverride?: CreateProjectTaskDraft["attachments"]) => {
    const createdAt = new Date().toISOString().split("T")[0];
    const att = attachmentOverride ?? attachmentsOverride?.[0] ?? undefined;

    return {
      title: formData.title,
      description: formData.description,
      assignees: selectedAssignees,
      priority: formData.priority,
      status: formData.status,
      dueDate: formData.dueDate,
      dueTime: formData.dueTime,
      location: formData.location,
      createdAt,
      attachmentFileName: att?.fileName || formData.attachmentFileName || "",
      attachmentNote: formData.attachmentNote || "",
      introVideoUrl: formData.introVideoUrl || "",
      attachment: att,
      attachments: attachmentsOverride,
    } satisfies CreateProjectTaskDraft;
  };

  const addTaskToProject = async () => {
    const errors: { title?: string; description?: string } = {};
    if (!formData.title.trim()) errors.title = "Task title is required";
    if (!formData.description.trim()) errors.description = "Task description is required";

    if (Object.keys(errors).length > 0) {
      setValidationErrors((prev) => ({ ...prev, ...errors }));
      return;
    }

    let attachments: any[] = [];
    if (attachmentFiles.length > 0) {
      const isLarge = attachmentFiles.some((f) => f.size > 2 * 1024 * 1024);
      if (isLarge) {
        setIsTaskUploadingModalOpen(true);
        setTaskUploadingFileName(attachmentFiles[0].name);
        setTaskUploadingFileCount(attachmentFiles.length);
      }
      const ctrl = new AbortController();
      taskUploadAbortRef.current = ctrl;
      try {
        attachments = await filesToAttachments(attachmentFiles, (p) => setTaskUploadProgress(p), ctrl.signal);
      } finally {
        setIsTaskUploadingModalOpen(false);
      }
    }
    const first = attachments[0];
    setProjectTasks((prev) => [
      ...prev,
      draftFromForm(first, attachments.length > 0 ? attachments : undefined),
    ]);

    setValidationErrors((prev) => ({ ...prev, title: undefined, description: undefined }));
    setFormData((prev) => ({
      ...prev,
      title: "",
      description: "",
      priority: "medium",
      status: "pending",
      dueDate: "",
      dueTime: "",
      location: "Center",
      attachmentFileName: "",
    attachmentNote: "",
    introVideoUrl: "",
    }));
    setSelectedAssignees([]);
    setAttachmentFile(null);
    setAttachmentFiles([]);
    setAttachmentFilePreviews([]);
    setIsCreateTaskOpen(false);
  };

  const handleCreateProject = async () => {
    if (isCreating || projectSubmitLockRef.current) return;
    if (!validateForm()) return;

    projectSubmitLockRef.current = true;
    try {
      setIsCreating(true);
      setApiError(null);

      const description = projectDescription?.trim() || "—";

      const projectLogo = projectLogoFile
        ? await (async () => {
          try {
            const url = await compressImageToDataUrl(projectLogoFile);
            return {
              fileName: projectLogoFile.name,
              url,
              mimeType: projectLogoFile.type,
              size: projectLogoFile.size,
            };
          } catch (e) {
            return new Promise<ProjectLogo>((resolve, reject) => {
              const reader = new FileReader();
              reader.onerror = () => reject(new Error("Failed to read project logo"));
              reader.onload = () => {
                const url = typeof reader.result === "string" ? reader.result : "";
                resolve({
                  fileName: projectLogoFile.name,
                  url,
                  mimeType: projectLogoFile.type,
                  size: projectLogoFile.size,
                });
              };
              reader.readAsDataURL(projectLogoFile);
            });
          }
        })()
        : undefined;

      const tasksToCreate: CreateProjectTaskDraft[] =
        projectTasks.length > 0 ? projectTasks : [draftFromForm(undefined)];

      const projectAttachments =
        projectAttachmentFiles.length > 0 ? await filesToAttachments(projectAttachmentFiles) : [];

      // Always include the current manager so the project appears in their list
      const assigneesWithSelf = currentUsername && !projectCreationAssignees.includes(currentUsername)
        ? [currentUsername, ...projectCreationAssignees]
        : projectCreationAssignees;

      const payload: CreateProjectPayload & { assignees?: string[]; logo?: ProjectLogo; dropboxAttachments?: DropboxSelectedFile[] } = {
        name: projectName.trim(),
        description,
        category: projectCategory || "general",
        socialMedia: projectSocialMedia,
        assignees: assigneesWithSelf,
        logo: projectLogo,
        attachments: projectAttachments,
        dropboxAttachments: projectDropboxSelectedFiles,
        tasks: tasksToCreate,
      };

      await apiFetch("/api/projects", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      setIsCreateOpen(false);
      setIsCreating(false);
      resetProjectFlow();
      toast({
        title: "Project created",
        description: "Your project has been created with tasks.",
      });
    } catch (e) {
      setIsCreating(false);
      setApiError(e instanceof Error ? e.message : "Failed to create project");
      toast({
        title: "Failed to create project",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      projectSubmitLockRef.current = false;
    }
  };

  const handleCreateTask = async () => {
    if (!isDirectTask && !selectedProject) {
      toast({ title: "Select a project first", description: "Please choose a project before creating a task.", variant: "destructive" });
      return;
    }

    const errors: { title?: string; description?: string } = {};
    if (!formData.title.trim()) errors.title = "Task title is required";
    if (!formData.description.trim()) errors.description = "Task description is required";

    if (Object.keys(errors).length > 0) {
      setValidationErrors((prev) => ({ ...prev, ...errors }));
      return;
    }

    try {
      setIsCreating(true);
      const nowDate = new Date().toISOString().split("T")[0];

      const attachments = attachmentFiles.length > 0 ? await filesToAttachments(attachmentFiles) : [];
      const first = attachments[0];

      const taskPayload: Record<string, any> = {
        title: formData.title,
        description: formData.description,
        assignees: selectedAssignees,
        priority: formData.priority,
        status: formData.status,
        dueDate: formData.dueDate || nowDate,
        dueTime: formData.dueTime,
        location: formData.location,
        createdAt: nowDate,
        attachmentFileName: first?.fileName || "",
        attachmentNote: formData.attachmentNote,
        introVideoUrl: formData.introVideoUrl,
        attachment: first,
        attachments,
        dropboxAttachments: dropboxSelectedFiles,
      };

      const targetProjectId =
        createTaskProjectId && createTaskProjectId !== "__none__"
          ? createTaskProjectId
          : !isDirectTask && selectedProject
            ? selectedProject.id
            : "";
      if (targetProjectId) {
        taskPayload.projectId = targetProjectId;
      }

      await apiFetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify(taskPayload),
      });

      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      if (targetProjectId && selectedProject?.id === targetProjectId) {
        void loadProject(targetProjectId);
      }

      setIsCreating(false);
      setIsCreateTaskOpen(false);
      setIsDirectTask(false);
      setCreateTaskProjectId("");
      setFormData({
        title: "",
        description: "",
        priority: "medium",
        status: "pending",
        dueDate: "",
        dueTime: "",
        location: "Center",
        attachmentFileName: "",
    attachmentNote: "",
    introVideoUrl: "",
      });
      setSelectedAssignees([]);
      setAttachmentFile(null);
      setAttachmentFiles([]);
      setAttachmentFilePreviews([]);
      setDropboxSelectedFiles([]);
      setValidationErrors({});

      toast({
        title: "Task created",
        description: isDirectTask ? "New standalone task has been created." : "New task has been added to the project.",
      });
    } catch (e) {
      setIsCreating(false);
      toast({
        title: "Failed to create task",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const openView = (task: Task) => {
    setSelectedTask(task);
    setIsViewOpen(true);
    void loadComments(task.id);
  };

  const loadComments = async (taskId: string) => {
    try {
      setCommentsLoading(true);
      setCommentError(null);
      const res = await apiFetch<{ items: TaskComment[] }>(`/api/tasks/${encodeURIComponent(taskId)}/comments`);
      setComments(Array.isArray(res.items) ? res.items : []);
    } catch (e) {
      setCommentError(e instanceof Error ? e.message : "Failed to load messages");
      setComments([]);
    } finally {
      setCommentsLoading(false);
    }
  };

  const sendComment = async (isProject?: boolean) => {
    const targetId = isProject ? selectedProject?.id : selectedTask?.id;
    if (!targetId) return;
    
    const msg = commentDraft.trim();
    if (!msg && commentAttachments.length === 0) return;

    try {
      setIsSendingComment(true);
      setCommentError(null);
      
      let attachments: any[] = [];
      if (commentAttachments.length > 0) {
        attachments = await filesToAttachments(commentAttachments);
      }

      const type = isProject ? "projects" : "tasks";
      const res = await apiFetch<{ item: TaskComment }>(`/api/${type}/${encodeURIComponent(targetId)}/comments`, {
        method: "POST",
        body: JSON.stringify({ 
          message: msg,
          attachments: attachments
        }),
      });
      
      if (isProject) {
        setProjectComments((prev) => [...prev, res.item]);
        setTimeout(() => {
          projectChatContainerRef.current?.scrollTo({ top: projectChatContainerRef.current.scrollHeight, behavior: 'smooth' });
        }, 100);
      } else {
        setComments((prev) => [...prev, res.item]);
        setTimeout(() => {
          chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
        }, 100);
      }
      
      setCommentDraft("");
      setCommentAttachments([]);
    } catch (e) {
      setCommentError(e instanceof Error ? e.message : "Failed to send message");
    } finally {
      setIsSendingComment(false);
    }
  };

  const startEditComment = (comment: TaskComment) => {
    setEditingCommentId(comment.id);
    setEditCommentDraft(comment.message);
  };

  const cancelEditComment = () => {
    setEditingCommentId(null);
    setEditCommentDraft("");
  };

  const saveEditComment = async () => {
    if (!selectedTask || !editingCommentId) return;
    const msg = editCommentDraft.trim();
    if (!msg) return;

    try {
      setCommentError(null);
      const res = await updateComment(selectedTask.id, editingCommentId, { message: msg });
      setComments((prev) => prev.map((c) => (c.id === editingCommentId ? { ...c, message: res.item.message, updatedAt: res.item.updatedAt } : c)));
      setEditingCommentId(null);
      setEditCommentDraft("");
    } catch (e) {
      setCommentError(e instanceof Error ? e.message : "Failed to update comment");
    }
  };

  const confirmDeleteComment = (commentId: string) => {
    setDeletingCommentId(commentId);
  };

  const handleDeleteComment = async () => {
    if (!selectedTask || !deletingCommentId) return;
    try {
      setCommentError(null);
      await deleteComment(selectedTask.id, deletingCommentId);
      setComments((prev) => prev.filter((c) => c.id !== deletingCommentId));
      setDeletingCommentId(null);
    } catch (e) {
      setCommentError(e instanceof Error ? e.message : "Failed to delete comment");
    }
  };

  const toggleReaction = async (commentId: string, emoji: string) => {
    if (!selectedTask) return;
    try {
      // Optimistic update
      setComments((prev) => 
        prev.map(c => {
          if (c.id !== commentId) return c;
          const auth = getAuthState();
          const currentUsername = auth.username || "";
          const userId = String(auth.sub || auth.id || "");
          const existing = (c.reactions || []).find(r => r.emoji === emoji && r.userId === userId);
          let newReactions;
          if (existing) {
            newReactions = (c.reactions || []).filter(r => !(r.emoji === emoji && r.userId === userId));
          } else {
            newReactions = [...(c.reactions || []), { emoji, userId, username: currentUsername, fullName: "" }];
          }
          return { ...c, reactions: newReactions };
        })
      );

      await apiFetch(`/api/tasks/${encodeURIComponent(selectedTask.id)}/comments/${encodeURIComponent(commentId)}/reactions`, {
        method: "POST",
        body: JSON.stringify({ emoji }),
      });
    } catch (e) {
      console.error("Failed to toggle reaction:", e);
    }
  };

  const handleTypingIndicator = (e: React.ChangeEvent<HTMLTextAreaElement>, isProject: boolean = false) => {
    setCommentDraft(e.target.value);
    
    if (!socket || (!selectedTask && !isProject) || (isProject && !selectedProject)) return;

    if (!isTyping) {
      setIsTyping(true);
      const payload: any = { typing: true, username: currentUsername };
      if (isProject) payload.projectId = selectedProject!.id;
      else payload.taskId = selectedTask!.id;
      socket.emit("typing", payload);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      const payload: any = { typing: false, username: currentUsername };
      if (isProject) payload.projectId = selectedProject!.id;
      else payload.taskId = selectedTask!.id;
      socket.emit("typing", payload);
    }, 3000);
  };

  const loadProjectComments = async (projectId: string) => {
    try {
      setProjectCommentsLoading(true);
      const res = await apiFetch<{ items: TaskComment[] }>(`/api/projects/${encodeURIComponent(projectId)}/comments`);
      setProjectComments(Array.isArray(res.items) ? res.items : []);
      setTimeout(() => {
        projectChatContainerRef.current?.scrollTo({ top: projectChatContainerRef.current.scrollHeight, behavior: 'smooth' });
      }, 100);
    } catch (e) {
      console.error("Failed to load project comments:", e);
      setProjectComments([]);
    } finally {
      setProjectCommentsLoading(false);
    }
  };

  const openViewProject = (project: Project) => {
    // We already have some project data, but we might want to fetch full details if not already there
    // For now we just use what we have and load comments
    if (selectedProject?.id === project.id) {
       setIsViewProjectOpen(true);
       void loadProjectComments(project.id);
       return;
    }

    void loadProject(project.id);
    setIsViewProjectOpen(true);
    void loadProjectComments(project.id);
  };

  const { triggerBlaster, incrementCompletedCount } = useTaskBlasterContext();
  const { triggerReward } = useRewards();

  const updateStatus = async (next: Task["status"], event?: React.MouseEvent | React.TouchEvent | { x: number; y: number }) => {
    if (!selectedTask) return;
    const previousStatus = selectedTask.status;
    try {
      setStatusSaving(true);
      setCommentError(null);
      const res = await apiFetch<{ item: TaskApi }>(`/api/tasks/${encodeURIComponent(selectedTask.id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      const normalized = normalizeTask(res.item);
      setSelectedTask(normalized);

      // Update in selectedProject tasks if applicable
      if (selectedProject && normalized.projectId && selectedProject.id === normalized.projectId) {
        setSelectedProject((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === normalized.id ? normalized : t)),
          };
        });
      }

      // Update in standalone tasks list (tasks state)
      setTasks((prev) => prev.map((t) => (t.id === normalized.id ? normalized : t)));

      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      if (normalized.projectId) {
        await queryClient.invalidateQueries({ queryKey: ["project", normalized.projectId] });
      }

      // Trigger TaskBlaster & Reward System when task is marked as completed
      if (next === "completed" && previousStatus !== "completed") {
        // 1. Trigger Global Blaster (Legacy)
        const taskForBlaster = {
          id: normalized.id,
          title: normalized.title,
          priority: normalized.priority as any,
          status: "completed",
        };
        const triggered = triggerBlaster(taskForBlaster);
        if (triggered) {
          incrementCompletedCount();
        }

        // 2. Trigger Professional Reward System (Micro-animations, Haptics, Sound)
        if (event) {
          let x = 0, y = 0;
          if ('clientX' in event) {
            x = event.clientX;
            y = event.clientY;
          } else if ('touches' in event && event.touches[0]) {
            x = event.touches[0].clientX;
            y = event.touches[0].clientY;
          } else if ('x' in event) {
            x = (event as any).x;
            y = (event as any).y;
          }
          if (x || y) triggerReward(x, y);
        } else {
          // Fallback to center of screen if no event provided
          triggerReward(window.innerWidth / 2, window.innerHeight / 2);
        }
      }
    } catch (e) {
      setCommentError(e instanceof Error ? e.message : "Failed to update status");
    } finally {
      setStatusSaving(false);
    }
  };

  const deleteTaskAttachment = async (attachmentIndex: number) => {
    if (!selectedTask) return;
    try {
      setDeletingTaskAttachment(attachmentIndex);
      const res = await apiFetch<{ ok: boolean; item?: any }>(`/api/tasks/${encodeURIComponent(selectedTask.id)}/attachments/${attachmentIndex}`, {
        method: "DELETE",
      });
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      if (selectedTask.projectId) {
        await queryClient.invalidateQueries({ queryKey: ["project", selectedTask.projectId] });
      }

      let updatedTask: Task;
      if (res.item) {
        updatedTask = normalizeTask(res.item);
      } else {
        if (attachmentIndex === -1) {
          updatedTask = { ...selectedTask, attachment: undefined, attachmentFileName: undefined };
        } else {
          const newAttachments = [...(selectedTask.attachments || [])];
          newAttachments.splice(attachmentIndex, 1);
          const first = newAttachments[0];
          updatedTask = {
            ...selectedTask,
            attachments: newAttachments,
            attachment: first ? { fileName: first.fileName, url: first.url, mimeType: first.mimeType, size: first.size } : undefined,
            attachmentFileName: first?.fileName || undefined,
          };
        }
      }

      setSelectedTask(updatedTask);
      setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
      if (selectedProject) {
        setSelectedProject((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            tasks: (prev.tasks || []).map((t) => (t.id === updatedTask.id ? updatedTask : t)),
          };
        });
      }
      toast({ title: "Attachment deleted", description: "The attachment has been removed from the task." });
    } catch (e) {
      toast({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setDeletingTaskAttachment(null);
      setConfirmDeleteTaskAttachmentIndex(null);
    }
  };

  const deleteProjectAttachment = async (attachmentIndex: number) => {
    if (!selectedProject) return;
    try {
      setDeletingProjectAttachment(attachmentIndex);
      await apiFetch(`/api/projects/${encodeURIComponent(selectedProject.id)}/attachments/${attachmentIndex}`, {
        method: "DELETE",
      });

      const updatedAtts = [...(selectedProject.attachments || [])];
      updatedAtts.splice(attachmentIndex, 1);
      setSelectedProject({
        ...selectedProject,
        attachments: updatedAtts,
      });

      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      await queryClient.invalidateQueries({ queryKey: ["project", selectedProject.id] });
      toast({
        title: "Project file deleted",
        description: "The attachment has been removed from the project.",
      });
    } catch (err) {
      console.error("Failed to delete project attachment:", err);
      toast({
        title: "Failed to delete file",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setDeletingProjectAttachment(null);
      setConfirmDeleteProjectAttachmentIndex(null);
    }
  };

  const handleToggleTaskComplete = async (task: Task, event?: React.MouseEvent) => {
    const isCompleted = task.status === "completed";
    const nextStatus: Task["status"] = isCompleted ? "pending" : "completed";
    try {
      // Optimistically update local states
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
      );
      if (selectedProject) {
        setSelectedProject((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            tasks: (prev.tasks || []).map((t) =>
              t.id === task.id ? { ...t, status: nextStatus } : t
            ),
          };
        });
      }
      if (selectedTask && selectedTask.id === task.id) {
        setSelectedTask({ ...selectedTask, status: nextStatus });
      }

      const res = await apiFetch<{ item: TaskApi }>(
        `/api/tasks/${encodeURIComponent(task.id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const normalized = normalizeTask(res.item);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? normalized : t))
      );

      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      if (task.projectId) {
        await queryClient.invalidateQueries({ queryKey: ["project", task.projectId] });
        await queryClient.invalidateQueries({ queryKey: ["projects"] });
      }

      if (nextStatus === "completed") {
        const taskForBlaster = {
          id: normalized.id,
          title: normalized.title,
          priority: normalized.priority as any,
          status: "completed",
        };
        const triggered = triggerBlaster(taskForBlaster);
        if (triggered) incrementCompletedCount();

        if (event) {
          triggerReward(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2);
        } else {
          triggerReward(window.innerWidth / 2, window.innerHeight / 2);
        }
        toast({
          title: "Task completed! 🎉",
          description: `"${task.title}" has been marked as complete.`,
        });
      } else {
        toast({
          title: "Task reopened",
          description: `"${task.title}" status changed to pending.`,
        });
      }
    } catch (err) {
      console.error("Failed to toggle task status:", err);
      toast({
        title: "Failed to update task status",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
    }
  };

  const openEdit = (task: Task) => {
    setSelectedTask(task);
    setEditSelectedAssignees(task.assignees || []);
    setEditTaskFile(null);
    setEditTaskFilePreview(task.attachment?.url || null);
    setEditTaskFiles([]);
    setEditTaskFilePreviews(task.attachments?.map(a => a.url) || (task.attachment?.url ? [task.attachment.url] : []));
    editForm.reset({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate,
      dueTime: task.dueTime || "",
      location: task.location || "",
    });
    setIsEditOpen(true);
  };

  const openDelete = (task: Task) => {
    setSelectedTask(task);
    setIsDeleteOpen(true);
  };

  const handlePrintTask = async (task: Task) => {
    try {
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 36;
      const maxWidth = pageWidth - margin * 2;

      let y = margin;

      const addHeading = (text: string) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        const lines = doc.splitTextToSize(text || "—", maxWidth);
        doc.text(lines, margin, y);
        y += lines.length * 18 + 6;
      };

      const addLabelValue = (label: string, value: string) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(`${label}:`, margin, y);
        doc.setFont("helvetica", "normal");
        const valLines = doc.splitTextToSize(value || "—", maxWidth - 80);
        doc.text(valLines, margin + 80, y);
        y += valLines.length * 14 + 6;
      };

      const ensureSpace = (needed: number) => {
        if (y + needed <= pageHeight - margin) return;
        doc.addPage();
        y = margin;
      };

      addHeading(task.title || "Task");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(`Assigned to: ${(task.assignees || []).join(", ") || "—"}`, margin, y);
      y += 18;

      ensureSpace(120);
      addLabelValue("Status", task.status || "—");
      addLabelValue("Priority", task.priority || "—");
      addLabelValue("Due Date", task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—");
      addLabelValue("Location", task.location || "—");
      addLabelValue("Created", task.createdAt ? new Date(task.createdAt).toLocaleDateString() : "—");

      ensureSpace(80);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Description", margin, y);
      y += 14;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      const descLines = doc.splitTextToSize(task.description || "—", maxWidth);
      doc.text(descLines, margin, y);
      y += descLines.length * 14 + 12;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      ensureSpace(30);
      doc.text("Attachment", margin, y);
      y += 14;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);

      const attUrl = String(task.attachment?.url || "").trim();
      const attMime = String(task.attachment?.mimeType || "").trim();
      const attIsImage = !!attUrl && (attMime.startsWith("image/") || attUrl.startsWith("data:image/"));
      const attName = task.attachment?.fileName || task.attachmentFileName || "";

      if (attIsImage) {
        const img = new Image();
        img.src = attUrl;
        await new Promise<void>((resolve) => {
          if (img.complete) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });

        const imgW = img.naturalWidth || 1;
        const imgH = img.naturalHeight || 1;
        const renderW = maxWidth;
        const renderH = (imgH / imgW) * renderW;
        ensureSpace(Math.min(renderH + 10, pageHeight - margin * 2));
        const type: "PNG" | "JPEG" = attMime.includes("png") || attUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
        doc.addImage(attUrl, type, margin, y, renderW, renderH);
        y += renderH + 10;
      } else if (attName) {
        const attLines = doc.splitTextToSize(attName, maxWidth);
        doc.text(attLines, margin, y);
        y += attLines.length * 14 + 6;
      } else {
        doc.text("—", margin, y);
        y += 18;
      }

      if (task.attachmentNote) {
        ensureSpace(40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Attachment Note", margin, y);
        y += 14;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        const noteLines = doc.splitTextToSize(task.attachmentNote, maxWidth);
        doc.text(noteLines, margin, y);
        y += noteLines.length * 14 + 6;
      }

      const safeName = String(task.title || "task")
        .trim()
        .replace(/[\\/:*?"<>|]+/g, "-")
        .slice(0, 80);
      doc.save(`${safeName || "task"}.pdf`);
    } catch (e) {
      console.error("PDF generation failed:", e);
      toast({
        title: "Failed to generate PDF",
        description: e instanceof Error ? e.message : "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const onEditTask = async (values: CreateTaskValues) => {
    if (!selectedTask) return;
    const previousStatus = selectedTask.status;
    try {
      // Handle multiple attachments
      const newAttachments = editTaskFiles.length > 0 ? await filesToAttachments(editTaskFiles) : [];
      const existingAttachments = (selectedTask.attachments || [])
        .filter(a => editTaskFilePreviews.includes(a.url));

      // Support legacy single attachment
      if (selectedTask.attachment?.url && editTaskFilePreviews.includes(selectedTask.attachment.url)) {
        if (!existingAttachments.some(a => a.url === selectedTask.attachment?.url)) {
          existingAttachments.push(selectedTask.attachment);
        }
      }

      const combinedAttachments = [...existingAttachments, ...newAttachments];
      const payload: Partial<Task> = { ...values, assignees: editSelectedAssignees };
      (payload as any).attachments = combinedAttachments;

      if (combinedAttachments.length > 0) {
        (payload as any).attachment = combinedAttachments[0];
        (payload as any).attachmentFileName = combinedAttachments[0].fileName;
      } else {
        (payload as any).attachment = { fileName: "", url: "", mimeType: "", size: 0 };
        (payload as any).attachmentFileName = "";
      }

      updateTaskMutation.mutate(
        { id: selectedTask.id, payload },
        {
          onSuccess: (updatedTask) => {
            setIsEditOpen(false);
            setEditSelectedAssignees([]);
            setEditTaskFile(null);
            setEditTaskFilePreview(null);
            setEditTaskFiles([]);
            setEditTaskFilePreviews([]);
            // Update the selected task so the view modal shows fresh data immediately
            setSelectedTask(updatedTask);
            toast({
              title: "Task updated",
              description: "The task has been updated successfully.",
            });

            // Trigger TaskBlaster & Reward System when task is marked as completed via edit
            if (values.status === "completed" && previousStatus !== "completed") {
              const taskForBlaster = {
                id: selectedTask.id,
                title: selectedTask.title,
                priority: values.priority as any,
                status: "completed",
              };
              const triggered = triggerBlaster(taskForBlaster);
              if (triggered) {
                incrementCompletedCount();
              }

              // Trigger reward at center for form submission completion
              triggerReward(window.innerWidth / 2, window.innerHeight / 2);
            }
          },
          onError: (err) => {
            toast({
              title: "Failed to update task",
              description: err instanceof Error ? err.message : "Something went wrong",
              variant: "destructive",
            });
          },
        }
      );
    } catch (err) {
      toast({
        title: "Error preparing update",
        description: "Failed to process attachment file",
        variant: "destructive",
      });
    }
  };

  const confirmDelete = () => {
    if (!selectedTask) return;
    const toDelete = selectedTask;

    deleteTaskMutation.mutate(toDelete.id, {
      onSuccess: () => {
        setIsDeleteOpen(false);
        setSelectedTask(null);
        toast({
          title: "Task deleted",
          description: "Task has been removed.",
        });
      },
      onError: (err) => {
        toast({
          title: "Failed to delete task",
          description: err instanceof Error ? err.message : "Something went wrong",
        });
      },
    });
  };

  // When a project is selected, tasks come from that project (client-side filtered)
  // Otherwise tasks come from the server-paginated query
  const sourceTasks = selectedProject ? selectedProject.tasks : (tasksQuery.data?.items || []);

  const uniqueAssignees = useMemo(() => {
    const set = new Set<string>();
    activeEmployees.forEach((e) => {
      if (e.name && e.name.trim()) {
        set.add(e.name.trim());
      }
    });
    return Array.from(set).sort();
  }, [activeEmployees]);

  // Helper to match an assignee string against assigneeFilter
  const matchesSelectedAssignee = useCallback((assigneesList: string[], filter: string, teamLead?: string) => {
    if (!filter || filter === "all") return true;
    const filterLower = filter.toLowerCase().trim();

    const emp = activeEmployees.find(
      (e) => (e.name && e.name.toLowerCase().trim() === filterLower) || (e.email && e.email.toLowerCase().trim() === filterLower)
    );

    const variants = new Set<string>();
    variants.add(filterLower);
    if (emp) {
      if (emp.name) variants.add(emp.name.toLowerCase().trim());
      if (emp.email) variants.add(emp.email.toLowerCase().trim());
    }

    if (teamLead && Array.from(variants).some((v) => teamLead.toLowerCase().trim().includes(v))) {
      return true;
    }

    if (Array.isArray(assigneesList)) {
      return assigneesList.some((a) => {
        if (!a || typeof a !== "string") return false;
        const aLower = a.toLowerCase().trim();
        return Array.from(variants).some((v) => aLower === v || aLower.includes(v) || v.includes(aLower));
      });
    }

    return false;
  }, [activeEmployees]);

  const filteredTasks = useMemo(() => {
    if (!selectedProject) {
      // Filter standalone tasks on server-paginated items
      return sourceTasks.filter((task) => {
        const assigneesText = Array.isArray(task.assignees) ? task.assignees.join(" ") : "";
        const matchesSearch = !searchQuery || task.title.toLowerCase().includes(searchQuery.toLowerCase()) || assigneesText.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "all"
          ? String(task.status || "").toLowerCase() !== "completed"
          : String(task.status || "").toLowerCase() === statusFilter.toLowerCase();
        const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
        const matchesAssignment =
          assignmentFilter === "all" ||
          (assignmentFilter === "assigned" && task.assignees && task.assignees.length > 0) ||
          (assignmentFilter === "unassigned" && (!task.assignees || task.assignees.length === 0)) ||
          (assignmentFilter === "me" && (task.assignees || []).some((a: string) => {
            const term = a.toLowerCase().trim();
            const meUsername = currentUsername.toLowerCase().trim();
            const meName = (getAuthState().name || "").toLowerCase().trim();
            return (meUsername && term === meUsername) || (meName && term === meName);
          }));
        const matchesAssignee = matchesSelectedAssignee(task.assignees || [], assigneeFilter);
        return matchesSearch && matchesStatus && matchesPriority && matchesAssignment && matchesAssignee;
      });
    }
    // Client-side filter for selected-project task view
    return sourceTasks.filter((task) => {
      const assigneesText = Array.isArray(task.assignees) ? task.assignees.join(" ") : "";
      const matchesSearch =
        !searchQuery ||
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        assigneesText.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all"
        ? String(task.status || "").toLowerCase() !== "completed"
        : String(task.status || "").toLowerCase() === statusFilter.toLowerCase();
      const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
      const matchesAssignment =
        assignmentFilter === "all" ||
        (assignmentFilter === "assigned" && task.assignees && task.assignees.length > 0) ||
        (assignmentFilter === "unassigned" && (!task.assignees || task.assignees.length === 0)) ||
        (assignmentFilter === "me" && (task.assignees || []).some((a: string) => {
          const term = a.toLowerCase().trim();
          const meUsername = currentUsername.toLowerCase().trim();
          const meName = (getAuthState().name || "").toLowerCase().trim();
          return (meUsername && term === meUsername) || (meName && term === meName);
        }));
      const matchesAssignee = matchesSelectedAssignee(task.assignees || [], assigneeFilter);
      return matchesSearch && matchesStatus && matchesPriority && matchesAssignment && matchesAssignee;
    });
  }, [sourceTasks, searchQuery, statusFilter, priorityFilter, assignmentFilter, assigneeFilter, selectedProject, matchesSelectedAssignee]);

  // Filter projects by status, priority, assignment, assignee, and search
  const filteredProjects = useMemo(() => {
    const qMain = searchQuery.trim().toLowerCase();
    const sFilter = statusFilter.toLowerCase();
    const pFilter = priorityFilter.toLowerCase();

    return projects.filter((p) => {
      const name = p.name.toLowerCase();
      const desc = (p.description || "").toLowerCase();
      const assigneesText = (p.assignees || []).join(" ").toLowerCase();
      const teamLeadText = (p.teamLead || "").toLowerCase();
      const status = (p.status || "").toLowerCase();
      const priority = (p.priority || "").toLowerCase();

      // Status Filter
      const normalizedProjectStatus = status.replace(/\s+/g, "-");
      if (sFilter !== "all" && status !== sFilter && normalizedProjectStatus !== sFilter) {
        return false;
      }

      // Priority Filter
      if (pFilter !== "all" && priority !== pFilter) {
        return false;
      }

      // Assignee Filter
      if (assigneeFilter !== "all") {
        const directAssigneeMatch = matchesSelectedAssignee(p.assignees || [], assigneeFilter, p.teamLead);
        const taskAssigneeMatch = Array.isArray(p.tasks) && p.tasks.some((t: any) => matchesSelectedAssignee(t.assignees || [], assigneeFilter));
        if (!directAssigneeMatch && !taskAssigneeMatch) {
          return false;
        }
      }

      // Assignment Filter ("me", "assigned", "unassigned")
      if (assignmentFilter === "assigned") {
        const hasProjectAssignees = (p.assignees && p.assignees.length > 0) || !!p.teamLead;
        const hasTaskAssignees = Array.isArray(p.tasks) && p.tasks.some((t: any) => t.assignees && t.assignees.length > 0);
        if (!hasProjectAssignees && !hasTaskAssignees) return false;
      } else if (assignmentFilter === "unassigned") {
        const hasProjectAssignees = (p.assignees && p.assignees.length > 0) || !!p.teamLead;
        const hasTaskAssignees = Array.isArray(p.tasks) && p.tasks.some((t: any) => t.assignees && t.assignees.length > 0);
        if (hasProjectAssignees || hasTaskAssignees) return false;
      } else if (assignmentFilter === "me") {
        const meUsername = currentUsername.toLowerCase().trim();
        const meName = (getAuthState().name || "").toLowerCase().trim();
        const meVariants = [meUsername, meName].filter(Boolean);
        const isProjectMe = (p.assignees || []).some((a: string) => meVariants.includes(a.toLowerCase().trim())) || (p.teamLead && meVariants.includes(p.teamLead.toLowerCase().trim()));
        const isTaskMe = Array.isArray(p.tasks) && p.tasks.some((t: any) => (t.assignees || []).some((a: string) => meVariants.includes(a.toLowerCase().trim())));
        if (!isProjectMe && !isTaskMe) return false;
      }

      // Category Filter
      if (categoryFilter !== "all") {
        const cat = (p.category || "").toLowerCase();
        if (cat !== categoryFilter.toLowerCase()) {
          return false;
        }
      }

      // Expense Sheet Filter
      if (expenseSheetFilter !== "all") {
        const expStatus = p.expenseSheetStatus || "none";
        if (expenseSheetFilter === "done" && expStatus !== "done") return false;
        if (expenseSheetFilter === "started" && expStatus !== "started" && expStatus !== "done") return false;
        if (expenseSheetFilter === "has-sheet" && expStatus === "none") return false;
        if (expenseSheetFilter === "not-started" && expStatus !== "not-started") return false;
      }

      // Search Query
      if (qMain && !name.includes(qMain) && !desc.includes(qMain) && !assigneesText.includes(qMain) && !teamLeadText.includes(qMain)) {
        return false;
      }

      return true;
    });
  }, [projects, searchQuery, statusFilter, priorityFilter, assignmentFilter, assigneeFilter, categoryFilter, expenseSheetFilter, matchesSelectedAssignee]);

  // Pagination is server-driven when no project is selected; client-driven when project is selected
  const paginatedProjects = filteredProjects;
  const projectTotalPages = projectsQuery.data?.totalPages || 1;

  const paginatedTasks = useMemo(() => {
    if (!selectedProject) return filteredTasks; // already paginated server-side
    const start = (taskPage - 1) * PAGE_SIZE;
    return filteredTasks.slice(start, start + PAGE_SIZE);
  }, [filteredTasks, taskPage, selectedProject]);
  const taskTotalPages = selectedProject
    ? (Math.ceil(filteredTasks.length / PAGE_SIZE) || 1)
    : (tasksQuery.data?.totalPages || 1);

  return (
    <div className={cn(
      isPageFullWindow
        ? "fixed inset-0 z-[70] bg-background overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6"
        : "px-2 sm:px-4 lg:px-6 space-y-6"
    )}>
      <UploadingModal
        isOpen={isTaskUploadingModalOpen}
        progress={taskUploadProgress}
        fileName={taskUploadingFileName}
        totalFiles={taskUploadingFileCount}
        onCancel={() => {
          taskUploadAbortRef.current?.abort();
          setIsTaskUploadingModalOpen(false);
        }}
      /> 
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="page-header mb-0">
          <h1 className="page-title">Task Management</h1>
          <p className="page-subtitle">Create, assign, and track all tasks</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={isPageFullWindow ? "default" : "outline"}
            size="sm"
            className="gap-1.5 h-9"
            onClick={togglePageFullWindow}
            title={isPageFullWindow ? "Exit Full Window" : "Open Task Management in Full Window"}
          >
            {isPageFullWindow ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span>{isPageFullWindow ? "Exit Full Window" : "Full Window"}</span>
          </Button>
          {selectedProject ? (
            <>
              <Button variant="outline" onClick={() => {
                setSelectedProject(null);
                // Preserve project list search and filters when returning
                setSearchQuery("");
                setTaskPage(1);
              }}>
                Back to Projects
              </Button>
              <Button className="gap-2" onClick={() => setIsCreateTaskOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Task
              </Button>

               <Button
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => setIsCreateExpenseOpen(true)}
            >
              <Plus className="w-4 h-4" />
              Create Expense
            </Button>

            <Button
            className="gap-2"
            variant="outline"
            onClick={() => setIsExpenseListOpen(true)}
          >
          View Expenses
          </Button>
          

            </>
          ) : (
            <>
              <Button className="gap-2" onClick={() => setIsCreateOpen(true)}>
                <Plus className="w-4 h-4" />
                Create Project
              </Button>
              <Button className="gap-2" onClick={() => {
                setIsDirectTask(true);
                setIsCreateTaskOpen(true);
              }}>
                <Plus className="w-4 h-4" />
                Create Task
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:gap-4 mb-4 items-stretch md:items-center">
        <div className="relative w-full sm:flex-1 sm:min-w-[220px] min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
          <Input
            placeholder={selectedProject ? "Search tasks in this project..." : "Search projects or tasks..."}
            className="pl-10 pr-10 h-10 w-full bg-background border border-border text-foreground text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary shadow-sm rounded-lg"
            value={selectedProject ? searchQuery : projectSearchQuery}
            onChange={(e) => {
              const next = e.target.value;
              if (selectedProject) {
                setSearchQuery(next);
              } else {
                setProjectSearchQuery(next);
              }
            }}
          />
          {(selectedProject ? searchQuery : projectSearchQuery) && (
            <button
              type="button"
              onClick={() => {
                if (selectedProject) {
                  setSearchQuery("");
                } else {
                  setProjectSearchQuery("");
                }
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {/* Quick Filter Chips (Replaces Mobile-Buggy Dropdowns) */}
        <div className="w-full overflow-x-auto no-scrollbar py-1 flex items-center gap-1.5 shrink-0">
          <Button
            size="sm"
            variant={statusFilter === "all" && priorityFilter === "all" && assignmentFilter === "all" ? "default" : "outline"}
            onClick={() => {
              setStatusFilter("all");
              setPriorityFilter("all");
              setAssignmentFilter("all");
              setAssigneeFilter("all");
            }}
            className="h-8 text-xs font-semibold rounded-full px-3 shrink-0"
          >
            All Tasks
          </Button>
          <Button
            size="sm"
            variant={assignmentFilter === "me" ? "default" : "outline"}
            onClick={() => setAssignmentFilter(assignmentFilter === "me" ? "all" : "me")}
            className="h-8 text-xs font-semibold rounded-full px-3 shrink-0"
          >
            Assigned to Me
          </Button>
          <Button
            size="sm"
            variant={statusFilter === "pending" ? "default" : "outline"}
            onClick={() => setStatusFilter(statusFilter === "pending" ? "all" : "pending")}
            className="h-8 text-xs font-semibold rounded-full px-3 shrink-0"
          >
            Pending
          </Button>
          <Button
            size="sm"
            variant={statusFilter === "in-progress" ? "default" : "outline"}
            onClick={() => setStatusFilter(statusFilter === "in-progress" ? "all" : "in-progress")}
            className="h-8 text-xs font-semibold rounded-full px-3 shrink-0"
          >
            In Progress
          </Button>
          <Button
            size="sm"
            variant={statusFilter === "completed" ? "default" : "outline"}
            onClick={() => setStatusFilter(statusFilter === "completed" ? "all" : "completed")}
            className="h-8 text-xs font-semibold rounded-full px-3 shrink-0"
          >
            Completed
          </Button>
          <Button
            size="sm"
            variant={priorityFilter === "high" ? "default" : "outline"}
            onClick={() => setPriorityFilter(priorityFilter === "high" ? "all" : "high")}
            className="h-8 text-xs font-semibold rounded-full px-3 shrink-0"
          >
            High Priority
          </Button>
        </div>
          <Button variant="outline" size="icon" className="shrink-0">
            <Filter className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant={viewByPriority ? "default" : "outline"}
            className="shrink-0 gap-2"
            onClick={() => setViewByPriority((v) => !v)}
            title="View tasks by execution priority"
          >
            <Flame className="w-4 h-4" />
            <span className="hidden sm:inline">View by Priority</span>
          </Button>
      </div>

      {/* Premium Tab Switcher & Category Filter */}
      {!selectedProject && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex gap-1 bg-muted/40 p-1 rounded-xl border border-border/60 w-fit">
            <Button
              variant={activeTab === "all" ? "default" : "ghost"}
              size="sm"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set("tab", "all");
                setSearchParams(next);
              }}
              className="h-8 text-xs font-semibold px-4 rounded-lg"
            >
              All
            </Button>
            <Button
              variant={activeTab === "projects" ? "default" : "ghost"}
              size="sm"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set("tab", "projects");
                setSearchParams(next);
              }}
              className="h-8 text-xs font-semibold px-4 rounded-lg"
            >
              Projects Only
            </Button>
            <Button
              variant={activeTab === "tasks" ? "default" : "ghost"}
              size="sm"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set("tab", "tasks");
                setSearchParams(next);
              }}
              className="h-8 text-xs font-semibold px-4 rounded-lg"
            >
              Tasks Only
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-indigo-500" /> Expense Sheet:
              </span>
              <Select value={expenseSheetFilter} onValueChange={setExpenseSheetFilter}>
                <SelectTrigger className="h-8 w-[175px] text-xs bg-background">
                  <SelectValue placeholder="All Expense Sheets" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All (No Filter)</SelectItem>
                  <SelectItem value="started" className="text-xs">At Least Started</SelectItem>
                  <SelectItem value="done" className="text-xs">Done</SelectItem>
                  <SelectItem value="has-sheet" className="text-xs">Has Expense Sheet</SelectItem>
                  <SelectItem value="not-started" className="text-xs">Not Started</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(activeTab === "all" || activeTab === "projects") && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Folder className="w-3.5 h-3.5 text-primary" /> Category:
                </span>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-8 w-[160px] text-xs bg-background">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">All Categories</SelectItem>
                    {allProjectCategories.map((cat) => (
                      <SelectItem key={cat.toLowerCase()} value={cat.toLowerCase()} className="text-xs">
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top Contributors Section */}
      <div className="bg-gradient-to-r from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20 rounded-xl border border-amber-200/60 dark:border-amber-800/30 p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-5 w-5 text-amber-600" />
          <h3 className="font-semibold text-amber-900 dark:text-amber-100">Top Contributors</h3>
        </div>
        {topContributorsLoading ? (
          <div className="flex flex-wrap sm:flex-nowrap gap-3 sm:overflow-x-auto pb-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex-shrink-0 w-48 h-20 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        ) : topContributors.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">No contributors yet.</p>
        ) : (
          <div className="flex flex-wrap sm:flex-nowrap gap-3 sm:overflow-x-auto pb-2">
            {topContributors.map((contributor, index) => (
              <div
                key={contributor.userId}
                className="flex-shrink-0 bg-white dark:bg-background rounded-lg border border-amber-200/60 dark:border-amber-800/30 p-3 w-full sm:min-w-[180px] min-w-0 sm:w-full sm:min-w-[200px] min-w-0 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-amber-100 text-amber-700 text-sm font-bold">
                        {contributor.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    {index < 3 && (
                      <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        index === 0 ? "bg-yellow-400 text-yellow-900" :
                        index === 1 ? "bg-gray-300 text-gray-700" :
                        "bg-amber-600 text-white"
                      }`}>
                        {index + 1}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{contributor.name || "Unknown"}</p>
                    <p className="text-xs text-muted-foreground truncate">{contributor.email}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px] h-4 px-1.5">
                        {contributor.role}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1 sm:gap-2 mt-3 pt-2 border-t border-amber-100 dark:border-amber-800/30">
                  <div className="text-center">
                    <div className="text-xs font-semibold text-amber-700">{contributor.stats?.totalTasksCreated || 0}</div>
                    <div className="text-[10px] text-muted-foreground">Created</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-semibold text-amber-700">{contributor.stats?.totalTasksUpdated || 0}</div>
                    <div className="text-[10px] text-muted-foreground">Updated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-semibold text-amber-700">{contributor.stats?.totalTasksCompleted || 0}</div>
                    <div className="text-[10px] text-muted-foreground">Completed</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedProject ? (
        <div className="bg-card rounded-xl border border-border shadow-card p-4 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <ProjectLogoImg 
                projectId={selectedProject.id} 
                projectName={selectedProject.name} 
                logoUrl={selectedProject.logo?.url} 
                hasLogo={selectedProject.logo?.hasLogo}
              />
              <div className="min-w-0">
                <h2 className="font-bold text-lg truncate leading-tight flex items-center gap-2">
                  {selectedProject.name}
                  <Badge variant="outline" className="text-[10px] h-5 font-bold bg-primary/5 text-primary border-primary/10">Project</Badge>
                </h2>
                <p className="text-sm text-muted-foreground truncate max-w-sm">{selectedProject.description || "No description provided."}</p>
                <p className="text-[11px] text-muted-foreground/70 mt-1 font-medium italic">
                  Team: {selectedProject.assignees && selectedProject.assignees.length > 0 ? selectedProject.assignees.map(resolveAssigneeName).join(", ") : "Unassigned"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center">
              <Button 
                variant="secondary" 
                size="sm" 
                className="h-9 gap-2 font-bold px-4 shadow-sm hover:shadow-md transition-all border-primary/10"
                onClick={() => {
                  if (selectedProject) {
                    void loadProjectComments(selectedProject.id);
                  }
                }}
              >
                <MessageSquare className="w-4 h-4 text-primary" />
                Discussion
              </Button>
              <Select value={selectedProject.status || "No status"} onValueChange={(value) => {
                updateProjectStatusMutation.mutate({ projectId: selectedProject.id, status: value }, {
                  onSuccess: () => {
                    setSelectedProject({...selectedProject, status: value});
                  }
                });
              }}>
                <SelectTrigger className="w-[130px] h-9 font-medium text-xs bg-background shadow-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="No tasks">No tasks</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between text-[10px] text-muted-foreground/60 mt-4 pt-3 border-t font-bold uppercase tracking-wider gap-y-2">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1"><PlusCircle className="w-3 h-3" /> {selectedProject.tasks.length} Total Tasks</span>
              {(() => {
                const { images, files } = getAttachmentCounts(selectedProject.attachments);
                return (images > 0 || files > 0) && (
                  <div className="flex flex-wrap items-center gap-3 border-l pl-4 border-border/40">
                    {images > 0 && (
                      <span className="flex items-center gap-1 text-primary">
                        <Paperclip className="w-3 h-3" /> {images} Image{images !== 1 ? "s" : ""}
                      </span>
                    )}
                    {files > 0 && (
                      <span className="flex items-center gap-1 text-indigo-600">
                        <FileText className="w-3 h-3" /> {files} File{files !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Created {new Date(selectedProject.createdAt).toLocaleDateString()}</span>
              <ProjectTimerBadge
                status={selectedProject.status}
                startedAt={selectedProject.startedAt}
                completedAt={selectedProject.completedAt}
                createdAt={selectedProject.createdAt}
              />
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-border/40 flex flex-wrap items-center justify-between gap-2">
            <ProjectActionBar
              status={selectedProject.status}
              hasStarted={Boolean(selectedProject.startedAt) || ["in progress", "active"].includes(String(selectedProject.status || "").toLowerCase())}
              busy={projectBusyId === selectedProject.id}
              onStartTimer={() => void handleStartProjectTimer(selectedProject.id)}
              onMarkComplete={() => void handleMarkProjectComplete(selectedProject.id)}
              onSendCheckIn={() => void handleSendProjectCheckIn(selectedProject)}
            />
            <ProjectSocialMediaBadges socialMedia={selectedProject.socialMedia} />
          </div>
          {selectedProject.introVideoUrl && (
            <div className="mt-4 pt-3 border-t space-y-1.5">
              <p className="text-[11px] font-bold text-primary uppercase tracking-wider flex items-center gap-1.5"><Video className="w-3.5 h-3.5" /> Project Video</p>
              {/youtube\.com|youtu\.be|vimeo\.com/i.test(selectedProject.introVideoUrl) ? (
                <Button variant="outline" size="sm" className="gap-2" onClick={() => window.open(selectedProject.introVideoUrl, "_blank")}>
                  <Video className="w-4 h-4" /> Watch Video
                </Button>
              ) : (
                <video
                  src={toProxiedUrl(selectedProject.introVideoUrl) || selectedProject.introVideoUrl}
                  controls
                  className="w-full max-h-[320px] object-contain rounded-lg border border-border bg-black"
                />
              )}
            </div>
          )}

          {/* Project Cost Manager Link */}
          <ProjectCostSheetLink
            projectId={selectedProject.id}
            onOpenSheet={(id, name) => {
              setCostManagerModalSheetId(id);
              setCostManagerModalSheetName(name);
              setCostManagerModalOpen(true);
            }}
          />
        </div>
      ) : (
        <>
          {/* Projects Section */}
          {(activeTab === "all" || activeTab === "projects") && (
            <div className="bg-card rounded-xl border border-border shadow-card p-4 mb-4">
              <h2 className="font-semibold text-lg mb-3">Projects</h2>
              {projectsQuery.isLoading ? (
                <p className="text-muted-foreground">Loading projects...</p>
              ) : projectsQuery.isError ? (
                <p className="text-destructive">Failed to load projects</p>
              ) : filteredProjects.length === 0 ? (
                <p className="text-muted-foreground">{(searchQuery || assigneeFilter !== "all" || statusFilter !== "all" || priorityFilter !== "all" || assignmentFilter !== "all") ? "No projects match your filter criteria." : "No projects found. Create one to begin."}</p>
              ) : (
                <>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {paginatedProjects.map((project, idx) => {
                    const assigneeList = Array.isArray(project.assignees) && project.assignees.length > 0
                      ? project.assignees.map(resolveAssigneeName)
                      : [];
                    const taskNum = project.taskCount ?? 0;
                    const projectNumber = (projectPage - 1) * PAGE_SIZE + idx + 1;

                    return (
                      <div
                        key={project.id}
                        className="group relative p-3 sm:p-4 rounded-xl border border-border/60 hover:border-primary/50 transition-all bg-card shadow-sm hover:shadow-md flex flex-col gap-3"
                      >
                        {/* Upper right-hand corner: Completed green checkmark + actions */}
                        <div className="absolute top-2 right-2 z-10 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <ProjectUpperRightCheckmark
                            status={project.status}
                            disabled={projectBusyId === project.id}
                            onMarkComplete={(e) => {
                              e.stopPropagation();
                              void handleMarkProjectComplete(project.id);
                            }}
                          />
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                                aria-label="Project actions"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {String(project.status || "").toLowerCase() !== "completed" && (
                                <>
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleMarkProjectComplete(project.id);
                                    }}
                                    className="text-emerald-600 focus:text-emerald-600"
                                  >
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                    Mark Complete
                                  </DropdownMenuItem>
                                  {!project.startedAt && (
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        void handleStartProjectTimer(project.id);
                                      }}
                                    >
                                      <Clock className="w-4 h-4 mr-2" />
                                      Start Timer
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void handleSendProjectCheckIn(project);
                                    }}
                                    className="text-amber-600 focus:text-amber-600"
                                  >
                                    <Send className="w-4 h-4 mr-2" />
                                    Ask If Done
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                </>
                              )}

                              
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingProject(project);
                                  setEditProjectName(project.name);
                                  setEditProjectDescription(project.description || "");
                                  setEditProjectCategory(project.category || "general");
                                  setEditProjectSocialMedia(Array.isArray(project.socialMedia) ? project.socialMedia : []);
                                  setEditProjectLogoPreview(project.logo?.url || "");
                                  setEditProjectLogoFile(null);
                                  setIsEditProjectOpen(true);
                                }}
                              >
                                <Edit className="w-4 h-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="cursor-pointer flex flex-col flex-1" onClick={() => void loadProject(project.id)}>
                          <div className="flex items-center gap-3 mb-3 pr-8">
                            <span className="flex-shrink-0 text-[10px] font-black text-muted-foreground/30 w-4">{projectNumber}</span>
                            <ProjectLogoImg projectId={project.id} projectName={project.name} logoUrl={project.logo?.url} hasLogo={project.logo?.hasLogo} />
                            <div className="min-w-0 flex-1 pr-8">
                              <p className="font-bold text-[15px] truncate group-hover:text-primary transition-colors">{project.name}</p>
                              <p className="text-[11px] text-muted-foreground truncate leading-tight">{project.description || "No description"}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between text-[11px] text-muted-foreground/80 mb-3 bg-muted/10 p-1.5 rounded-lg px-2 gap-2">
                            <span className="truncate flex items-center gap-1"><Users className="w-3 h-3" /> {assigneeList.length > 0 ? (assigneeList.length > 1 ? `${assigneeList[0]} +${assigneeList.length-1}` : assigneeList[0]) : "Member Only"}</span>
                            <div className="flex items-center gap-3">
                              <span className="flex-shrink-0 font-bold bg-background px-1.5 py-0.5 rounded border border-border/50">{taskNum} tasks</span>
                              {(() => {
                                const { images, files } = getAttachmentCounts(project.attachments);
                                return (images > 0 || files > 0) && (
                                  <div className="flex items-center gap-2 border-l pl-2 border-border/40">
                                    {images > 0 && <span className="flex items-center gap-1 text-primary/70"><Paperclip className="w-2.5 h-2.5" /> {images}</span>}
                                    {files > 0 && <span className="flex items-center gap-1 text-indigo-600/70"><FileText className="w-2.5 h-2.5" /> {files}</span>}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-auto pt-2 border-t border-border/40">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="h-6 text-[10px] font-bold bg-muted/5 border-border/60">
                              {project.status || "Pending"}
                            </Badge>
                            <ProjectTimerBadge
                              status={project.status}
                              startedAt={project.startedAt}
                              completedAt={project.completedAt}
                              createdAt={project.createdAt}
                            />
                            {project.category && (
                              <Badge variant="secondary" className="h-6 text-[10px] font-semibold capitalize bg-primary/10 text-primary border-primary/20">
                                {project.category}
                              </Badge>
                            )}
                            <ProjectSocialMediaBadges socialMedia={project.socialMedia} compact />
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 rounded-full hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20"
                            onClick={(e) => {
                              e.stopPropagation();
                              void loadProjectComments(project.id);
                            }}
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <Pagination
                  currentPage={projectPage}
                  totalPages={projectTotalPages}
                  onPageChange={setProjectPage}
                  className="mt-4"
                />
                </>
              )}
            </div>
          )}

          {/* Tasks Section */}
          {(activeTab === "all" || activeTab === "tasks") && (
            <div className="bg-card rounded-xl border border-border shadow-card p-4 mb-4">
              <h2 className="font-semibold text-lg mb-3">Tasks</h2>
              {tasksQuery.isLoading ? (
                <p className="text-muted-foreground">Loading tasks...</p>
              ) : tasksQuery.isError ? (
                <p className="text-destructive">Failed to load tasks</p>
              ) : paginatedTasks.length === 0 ? (
                <p className="text-muted-foreground">No standalone tasks found. Create one to begin.</p>
              ) : (
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                 {paginatedTasks.map((task, index) => {
    const timer = task.dueDate
      ? getRemainingTime(task.dueDate, now)
      : null;

    const state = timer ? getTimerState(timer.totalMs) : null;

    return (
      <motion.div
        key={task.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="bg-card rounded-xl border border-muted/50 hover:border-primary/50 transition-all hover:shadow-md overflow-hidden flex flex-col group cursor-pointer"
        onClick={() => openView(task)}
      >
        {/* Card Header */}
        <div className="p-4 border-b border-muted/30 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground line-clamp-1">
              <span className="text-primary mr-1.5">
                {task.taskNumber || ((taskPage - 1) * PAGE_SIZE + index + 1)}.
              </span>
              {task.executionPriority ? (
                <span className="inline-flex items-center gap-1 mr-2 align-middle text-[11px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white">
                  <Flame className="w-3 h-3" />
                  #{task.executionPriority}
                </span>
              ) : null}
              {task.title}
            </p>
            <p className="text-xs text-muted-foreground mt-1 capitalize">
              {task.priority} priority
            </p>
          </div>
          {isTeamLead && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                openReassignDialog(task);
              }}
              className="shrink-0"
              title="Reassign"
            >
              <Users className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Reassign</span>
            </Button>
          )}
        </div>

        {/* Card Body */}
        <div className="p-4 flex-1 space-y-3">

          {/* ✅ TIMER ADDED HERE (Only displayed once task has started / status is not pending) */}
          {timer && task.status !== "pending" && (
            <div
              className={`text-xs font-mono font-bold ${
                state === "normal"
                  ? "text-green-600"
                  : state === "warning"
                  ? "text-yellow-500"
                  : state === "critical"
                  ? "text-red-500"
                  : "text-red-600 animate-pulse"
              }`}
            >
              ⏱ {timer.formatted}
            </div>
          )}

          {/* Description */}
          <p className="text-sm text-muted-foreground line-clamp-2">
            {task.description}
          </p>

          {(() => {
            const allAtts = Array.isArray(task.attachments) ? [...task.attachments] : [];
            if (task.attachment?.url && !allAtts.some(a => a.url === task.attachment.url)) {
              allAtts.unshift(task.attachment);
            }
            const imgAtt = allAtts.find(a => a.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(a.fileName || ""));
            if (!imgAtt) return null;
            return (
              <div className="mt-2 rounded-md overflow-hidden border border-border/50 h-24 bg-muted/20">
                <TaskAttachmentImg
                  taskId={task.id}
                  attachmentUrl={imgAtt.url}
                  onPreview={(url, name) => { setPreviewUrl(url); setPreviewName(name); }}
                />
              </div>
            );
          })()}

          {/* Status & Priority */}
          <div className="flex gap-2 flex-wrap items-center">
            <Badge
              variant="secondary"
              className={cn("text-xs", statusClasses[task.status])}
            >
              {task.status}
            </Badge>
            <Badge
              variant="outline"
              className={cn("text-xs border", priorityClasses[task.priority])}
            >
              {task.priority}
            </Badge>
            {(() => {
              const { images, files } = getAttachmentCounts(task.attachments, task.attachment);
              return (images > 0 || files > 0) && (
                <div className="flex items-center gap-2 ml-auto">
                  {images > 0 && <span className="flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/5 px-1.5 py-0.5 rounded border border-primary/10"><Paperclip className="w-3 h-3" /> {images}</span>}
                  {files > 0 && <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 bg-indigo-500/5 px-1.5 py-0.5 rounded border border-indigo-500/10"><FileText className="w-3 h-3" /> {files}</span>}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-muted/30 bg-muted/10 space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-3.5 h-3.5" />
            <span className="text-xs">
              Due:{" "}
              {task.dueDate
                ? new Date(task.dueDate).toLocaleDateString()
                : "—"}
            </span>
          </div>
        </div>
      </motion.div>
    );
  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[620px] max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain pb-6 sm:pb-4">
          <DialogHeader>
            <DialogTitle>Create Project</DialogTitle>
            <DialogDescription>Create a project and assign it.</DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); void handleCreateProject(); }} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Project Name *</label>
                <Input
                  placeholder="Project name"
                  value={projectName}
                  autoComplete="on"
                  autoCorrect="on"
                  spellCheck="true"
                  onChange={(e) => {
                    setProjectName(e.target.value);
                    if (validationErrors.projectName) {
                      setValidationErrors({ ...validationErrors, projectName: undefined });
                    }
                  }}
                  className={validationErrors.projectName ? "border-destructive ring-1 ring-destructive" : ""}
                />
                {validationErrors.projectName && (
                  <p className="text-xs text-destructive">{validationErrors.projectName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Category</label>
                <div className="flex gap-2">
                  <Select
                    value={projectCategory}
                    onValueChange={(val) => {
                      if (val === "__new__") {
                        setProjectCategoryTarget("create");
                        setIsNewProjectCategoryOpen(true);
                      } else {
                        setProjectCategory(val);
                      }
                    }}
                  >
                    <SelectTrigger className="h-10 text-sm flex-1">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56 z-[160]">
                      {allProjectCategories.map((cat) => (
                        <SelectItem key={cat.toLowerCase()} value={cat.toLowerCase()}>
                          {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </SelectItem>
                      ))}
                      <SelectItem value="__new__" className="text-primary font-semibold border-t mt-1 pt-1 cursor-pointer">
                        + Add New Category
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    title="Add New Category"
                    onClick={() => {
                      setProjectCategoryTarget("create");
                      setIsNewProjectCategoryOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Project Description</label>
                <div className="flex flex-col sm:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <Textarea
                      placeholder="Short project description"
                      className="min-h-[80px] w-full resize-y"
                      value={projectDescription}
                      autoComplete="on"
                      autoCorrect="on"
                      spellCheck="true"
                      onChange={(e) => setProjectDescription(e.target.value)}
                    />
                  </div>
                  <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto sm:pb-0.5">
                    <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isCreating} className="flex-1 sm:w-32">Cancel</Button>
                    <Button type="submit" disabled={isCreating} className="flex-1 sm:w-32 gap-2">{isCreating && <Loader2 className="h-4 w-4 animate-spin" />}Create Project</Button>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Project Logo</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted"
                    onClick={() => {
                      const el = document.getElementById("project-logo-input") as HTMLInputElement | null;
                      el?.click();
                    }}
                  >
                    Upload Logo
                  </button>
                  {projectLogoPreview ? (
                    <div className="relative group inline-block">
                      <img src={projectLogoPreview} alt="Project Logo" className="w-12 h-12 rounded-md object-cover border border-border" />
                      <button
                        type="button"
                        aria-label="Remove project logo"
                        title="Remove logo"
                        onClick={() => {
                          setProjectLogoFile(null);
                          setProjectLogoPreview("");
                          const el = document.getElementById("project-logo-input") as HTMLInputElement | null;
                          if (el) el.value = "";
                        }}
                        className="absolute -top-2 -right-2 bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center shadow text-[10px] hover:scale-110 transition-transform"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-md bg-muted/40 flex items-center justify-center text-[10px] text-muted-foreground">No logo</div>
                  )}
                </div>
                <input
                  id="project-logo-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setProjectLogoFile(file);
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setProjectLogoPreview(typeof reader.result === "string" ? reader.result : "");
                      };
                      reader.readAsDataURL(file);
                    } else {
                      setProjectLogoPreview("");
                    }
                  }}
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Project Attachments</label>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted flex-1 min-w-[120px] flex items-center justify-center gap-1.5"
                      onClick={() => {
                        const el = document.getElementById("project-photos-input-manager") as HTMLInputElement | null;
                        el?.click();
                      }}
                    >
                      <ImageIcon className="h-4 w-4 text-primary" />+ Add Photo
                    </button>
                    <button
                      type="button"
                      className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted flex-1 min-w-[120px]"
                      onClick={() => {
                        const el = document.getElementById("project-attachments-input") as HTMLInputElement | null;
                        el?.click();
                      }}
                    >
                      + Add Files
                    </button>
                    {ROLE_GROUPS.DROPBOX_ALLOWED.includes(currentRole) && (
                      <button type="button" className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted flex-1 min-w-[110px] flex items-center justify-center gap-2" onClick={() => { setDropboxPickerTarget("project"); setIsDropboxPickerOpen(true); }}>
                        <DropboxIcon size={14} />Dropbox
                      </button>
                    )}
                  </div>
                  <input
                    id="project-photos-input-manager"
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (!files.length) return;
                      const previews = await Promise.all(files.map(file => new Promise<string>((resolve) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
                        reader.readAsDataURL(file);
                      })));
                      setProjectAttachmentFiles((prev) => [...prev, ...files]);
                      if (typeof setProjectAttachmentPreviews === "function") {
                        setProjectAttachmentPreviews((prev) => [...prev, ...previews]);
                      }
                      e.target.value = "";
                    }}
                  />
                  <input
                    id="project-attachments-input"
                    type="file"
                    accept="*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
  const files = Array.from(e.target.files ?? []);
  if (!files.length) return;
  const processedFiles = files; // In manager/employee we skip resize to maintain original logic unless needed
  const previews = await Promise.all(processedFiles.map(file => new Promise<string>((resolve) => {
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.readAsDataURL(file);
    } else resolve("");
  })));
  setProjectAttachmentFiles((prev) => [...prev, ...processedFiles]);
  if (typeof setProjectAttachmentPreviews === 'function') {
      setProjectAttachmentPreviews((prev) => [...prev, ...previews]);
  }
  e.target.value = "";
}}
                  />
                  {projectAttachmentFiles.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[200px] overflow-y-auto border border-border rounded-md p-2">
                      {projectAttachmentFiles.map((file, idx) => (
                        <div key={idx} className="relative group">
                          {projectAttachmentPreviews[idx] ? (
                            <img src={projectAttachmentPreviews[idx]} alt={file.name} className="w-full h-20 object-cover rounded-md" />
                          ) : (
                            <div className="w-full h-20 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground truncate px-2">
                              📄 {file.name}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setProjectAttachmentFiles((prev) => prev.filter((_, i) => i !== idx));
                              setProjectAttachmentPreviews((prev) => prev.filter((_, i) => i !== idx));
                            }}
                            className="absolute top-0 right-0 bg-destructive/90 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {projectDropboxSelectedFiles.length > 0 && (
                    <div className="border border-border rounded-md p-2 space-y-1.5 bg-muted/30">
                      <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5"><DropboxIcon size={12} />Dropbox Files (External)</p>
                      {projectDropboxSelectedFiles.map((dbf, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-background rounded-md px-2.5 py-1.5 border border-border text-sm">
                          <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                          <span className="flex-1 truncate text-foreground">{dbf.file_name}</span>
                          <span className="text-xs text-muted-foreground">{dbf.file_size > 0 ? formatBytes(dbf.file_size) : ""}</span>
                          <button type="button" onClick={() => setProjectDropboxSelectedFiles((prev) => prev.filter((_, i) => i !== idx))} className="text-muted-foreground hover:text-destructive transition-colors">✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Assignees</label>
                <Popover open={projectCreationAssigneesOpen} onOpenChange={setProjectCreationAssigneesOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-between h-10"
                    >
                      <span className="truncate">
                        {projectCreationAssignees.length > 0
                          ? projectCreationAssignees.join(", ")
                          : "Select assignees"}
                      </span>
                      <ChevronsUpDown className="h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" onWheel={(e) => e.stopPropagation()}>
                    <Command>
                      <CommandInput placeholder="Search employees..." />
                      <CommandList className="max-h-[280px] sm:max-h-[320px] overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain">
                        <CommandEmpty>No employee found.</CommandEmpty>
                        <CommandGroup>
                          {activeEmployees.map((employee) => (
                            <CommandItem
                              key={employee.id}
                              value={`${employee.name} ${employee.role || ""} ${employee.department || ""} ${employee.email || ""}`}
                              onSelect={() => {
                                setProjectCreationAssignees((prev) =>
                                  prev.includes(employee.name)
                                    ? prev.filter((name) => name !== employee.name)
                                    : [...prev, employee.name]
                                );
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4 shrink-0",
                                  projectCreationAssignees.includes(employee.name)
                                    ? "opacity-100"
                                    : "opacity-0"
                                )}
                              />
                              <Avatar className="h-6 w-6 mr-2 shrink-0">
                                {(employee.avatarDataUrl || employee.avatarUrl) ? (
                                  <img src={employee.avatarDataUrl || employee.avatarUrl} alt={employee.name} className="w-full h-full object-cover rounded-full" />
                                ) : (
                                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-semibold">
                                    {employee.initials}
                                  </AvatarFallback>
                                )}
                              </Avatar>
                              <div className="flex flex-col min-w-0 flex-1">
                                <span className="truncate text-sm font-medium">{employee.name}</span>
                                {(employee.role || employee.department || employee.email) && (
                                  <span className="truncate text-[11px] text-muted-foreground">
                                    {[employee.role, employee.department || employee.email].filter(Boolean).join(" • ")}
                                  </span>
                                )}
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              
              
              </div>
              <ProjectSocialMediaSection value={projectSocialMedia} onChange={setProjectSocialMedia} />
            </div>

            {/* Tasks Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Project Tasks</label>
                <Button 
                  type="button" 
                  size="sm" 
                  onClick={() => setIsCreateTaskOpen(true)}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Task
                </Button>
              </div>
              
              {projectTasks.length > 0 ? (
                <div className="space-y-2 max-h-[300px] overflow-y-auto border border-border rounded-md p-3">
                  {projectTasks.map((task, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-2 bg-muted/50 rounded-md">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{task.title || `Task ${idx + 1}`}</p>
                        <p className="text-xs text-muted-foreground truncate">{task.description || "No description"}</p>
                        <div className="flex gap-2 mt-1 flex-wrap text-xs">
                          <span className="px-2 py-0.5 bg-muted rounded capitalize">{task.priority}</span>
                          <span className="px-2 py-0.5 bg-muted rounded capitalize">{task.status}</span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setProjectTasks((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="h-8 w-8 p-0 flex-shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-dashed border-border rounded-md p-4 text-center text-sm text-muted-foreground">
                  No tasks added yet. Add at least one task to create the project.
                </div>
              )}
              {validationErrors.title && (
                <p className="text-xs text-destructive">{validationErrors.title}</p>
              )}
            </div>

            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isCreateTaskOpen} onOpenChange={(open) => {
          setIsCreateTaskOpen(open);
          if (!open) { setIsDirectTask(false); setCreateTaskProjectId(""); }
        }}>
          <DialogContent className="w-[95vw] sm:max-w-[620px] max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain pb-6 sm:pb-4">
            <DialogHeader>
              <DialogTitle>Create Task</DialogTitle>
              <DialogDescription>
                {isDirectTask 
                  ? "Create a standalone task or optionally assign it to a project." 
                  : "Create a new task under the selected project."}
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void (isCreateOpen ? addTaskToProject() : handleCreateTask());
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {isDirectTask && !isCreateOpen && (
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-sm font-medium">Project (Optional)</label>
                    <Select
                      value={createTaskProjectId || "__none__"}
                      onValueChange={(val) => setCreateTaskProjectId(val === "__none__" ? "" : val)}
                    >
                      <SelectTrigger className="h-10 text-sm">
                        <SelectValue placeholder="No project (Standalone task)" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 z-[160]">
                        <SelectItem value="__none__">No project (Standalone task)</SelectItem>
                        {projects.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium">Task Title *</label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    spellCheck="true"
                    autoCorrect="on"
                    autoComplete="on"
                  />
                  {validationErrors.title && <p className="text-xs text-destructive">{validationErrors.title}</p>}
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium">Task Description *</label>
                  <div className="flex flex-col sm:flex-row gap-3 items-end">
                    <div className="flex-1 w-full">
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                        spellCheck="true"
                        autoCorrect="on"
                        autoComplete="on"
                        className="min-h-[80px] w-full resize-y"
                      />
                    </div>
                    <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto sm:pb-0.5">
                      <Button type="button" variant="outline" onClick={() => { setIsCreateTaskOpen(false); setIsDirectTask(false); }} disabled={isCreating} className="flex-1 sm:w-32">Cancel</Button>
                      <Button type="submit" disabled={isCreating} className="flex-1 sm:w-32 gap-2">
                        {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                        Create Task
                      </Button>
                    </div>
                  </div>
                  {validationErrors.description && <p className="text-xs text-destructive">{validationErrors.description}</p>}
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium">Assignees</label>
                  <Popover open={assigneesOpen} onOpenChange={setAssigneesOpen}>
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" className="w-full justify-between h-10">
                        <span className="truncate">
                          {selectedAssignees.length > 0 ? selectedAssignees.join(", ") : "Select assignees"}
                        </span>
                        <ChevronsUpDown className="h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" onWheel={(e) => e.stopPropagation()}>
                      <Command>
                        <CommandInput placeholder="Search employees..." />
                        <CommandList className="max-h-[280px] sm:max-h-[320px] overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain">
                          <CommandEmpty>No employee found.</CommandEmpty>
                          <CommandGroup>
                            {activeEmployees.map((employee) => (
                              <CommandItem
                                key={employee.id}
                                value={`${employee.name} ${employee.role || ""} ${employee.department || ""} ${employee.email || ""}`}
                                onSelect={() => {
                                  setSelectedAssignees((prev) =>
                                    prev.includes(employee.name)
                                      ? prev.filter((name) => name !== employee.name)
                                      : [...prev, employee.name]
                                  );
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4 shrink-0",
                                    selectedAssignees.includes(employee.name) ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <Avatar className="h-6 w-6 mr-2 shrink-0">
                                  {(employee.avatarDataUrl || employee.avatarUrl) ? (
                                    <img src={employee.avatarDataUrl || employee.avatarUrl} alt={employee.name} className="w-full h-full object-cover rounded-full" />
                                  ) : (
                                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-semibold">
                                      {employee.initials}
                                    </AvatarFallback>
                                  )}
                                </Avatar>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <span className="truncate text-sm font-medium">{employee.name}</span>
                                  {(employee.role || employee.department || employee.email) && (
                                    <span className="truncate text-[11px] text-muted-foreground">
                                      {[employee.role, employee.department || employee.email].filter(Boolean).join(" • ")}
                                    </span>
                                  )}
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="sm:col-span-1 space-y-1.5">
                  <label className="text-sm font-medium">Priority</label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData((prev) => ({ ...prev, priority: value as Task['priority'] }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-1 space-y-1.5">
                  <label className="text-sm font-medium">Status</label>
                  <Select value={formData.status} onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value as Task['status'] }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="overdue">Overdue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium">Location</label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Center"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Task Attachments</label>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted flex-1"
                      onClick={() => {
                        const el = document.getElementById("task-attachments-input") as HTMLInputElement | null;
                        el?.click();
                      }}
                    >
                      + Add Files/Images
                    </button>
                    {ROLE_GROUPS.DROPBOX_ALLOWED.includes(currentRole) && (
                      <button type="button" className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted flex-1 flex items-center justify-center gap-2" onClick={() => { setDropboxPickerTarget("task"); setIsDropboxPickerOpen(true); }}>
                        <DropboxIcon size={14} />Dropbox
                      </button>
                    )}
                  </div>
                  <input
                    id="task-attachments-input"
                    type="file"
                    accept="*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
  const files = Array.from(e.target.files ?? []);
  if (!files.length) return;
  const processedFiles = files; // In manager/employee we skip resize to maintain original logic unless needed
  const previews = await Promise.all(processedFiles.map(file => new Promise<string>((resolve) => {
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.readAsDataURL(file);
    } else resolve("");
  })));
  setAttachmentFiles((prev) => [...prev, ...processedFiles]);
  if (typeof setAttachmentFilePreviews === 'function') {
      setAttachmentFilePreviews((prev) => [...prev, ...previews]);
  }
  e.target.value = "";
}}
                  />
                  {attachmentFiles.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[200px] overflow-y-auto border border-border rounded-md p-2">
                      {attachmentFiles.map((file, idx) => (
                        <div key={idx} className="relative group">
                          {attachmentFilePreviews[idx] ? (
                            <img src={attachmentFilePreviews[idx]} alt={file.name} className="w-full h-20 object-cover rounded-md" />
                          ) : (
                            <div className="w-full h-20 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground truncate px-2">
                              📄 {file.name}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setAttachmentFiles((prev) => prev.filter((_, i) => i !== idx));
                              setAttachmentFilePreviews((prev) => prev.filter((_, i) => i !== idx));
                            }}
                            className="absolute top-0 right-0 bg-destructive/90 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {dropboxSelectedFiles.length > 0 && (
                    <div className="border border-border rounded-md p-2 space-y-1.5 bg-muted/30">
                      <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5"><DropboxIcon size={12} />Dropbox Files (External)</p>
                      {dropboxSelectedFiles.map((dbf, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-background rounded-md px-2.5 py-1.5 border border-border text-sm">
                          <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                          <span className="flex-1 truncate text-foreground">{dbf.file_name}</span>
                          <span className="text-xs text-muted-foreground">{dbf.file_size > 0 ? formatBytes(dbf.file_size) : ""}</span>
                          <button type="button" onClick={() => setDropboxSelectedFiles((prev) => prev.filter((_, i) => i !== idx))} className="text-muted-foreground hover:text-destructive transition-colors">✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isViewOpen} onOpenChange={(open) => { setIsViewOpen(open); if (!open) setIsTaskModalFullWindow(false); }}>
          <DialogContent className={cn(
            "p-0 overflow-hidden flex flex-col gap-0 border-none shadow-2xl transition-all duration-200",
            isTaskModalFullWindow
              ? "w-screen h-screen max-w-none sm:max-w-none max-h-none sm:max-h-none rounded-none"
              : "w-[98vw] sm:max-w-[95vw] lg:max-w-[1100px] h-[90vh]"
          )}>
            {selectedTask && (
              <>
                <DialogHeader className="p-4 sm:p-6 border-b bg-card flex-shrink-0">
                  <div className="flex items-center justify-between gap-4 pr-8">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-[10px] h-5 uppercase tracking-wider font-bold bg-muted/30">Task Details</Badge>
                        <span className="text-[10px] text-muted-foreground font-medium">• ID: {selectedTask.id.slice(-6)}</span>
                      </div>
                      <DialogTitle className="text-lg sm:text-2xl font-bold truncate leading-tight">{selectedTask.title}</DialogTitle>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsTaskModalFullWindow((v) => !v)}
                      className="h-8 gap-1.5 shrink-0"
                      title={isTaskModalFullWindow ? "Restore Window Size" : "Open in Full Window"}
                    >
                      {isTaskModalFullWindow ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                      <span className="hidden sm:inline">{isTaskModalFullWindow ? "Restore" : "Full Window"}</span>
                    </Button>
                  </div>
                </DialogHeader>

                <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-background">
                  {/* Left Pane: Content & Comments */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar bg-background">
                    <div className="p-4 sm:p-7 space-y-8 max-w-4xl mx-auto">
                      {/* Description Section */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <FileText className="w-4 h-4" />
                          <h4 className="text-[13px] font-bold uppercase tracking-wider">Description</h4>
                        </div>
                        <div className="bg-muted/10 border border-border/40 rounded-xl p-4 sm:p-5">
                          <p className="text-[15px] leading-relaxed text-foreground/90 whitespace-pre-wrap">
                            {selectedTask.description || <span className="text-muted-foreground/50 italic">No description provided.</span>}
                          </p>
                        </div>
                      </div>

                      {/* Task Cost Manager Link */}
                      <TaskCostSheetLink
                        taskId={selectedTask.id}
                        onOpenSheet={(id, name) => {
                          setCostManagerModalSheetId(id);
                          setCostManagerModalSheetName(name);
                          setCostManagerModalOpen(true);
                        }}
                      />

                      {/* Task Video */}
                      {selectedTask.introVideoUrl && (
                        <div className="space-y-2 pt-2">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Video className="w-4 h-4" />
                            <h4 className="text-[13px] font-bold uppercase tracking-wider">Video</h4>
                          </div>
                          {/youtube\.com|youtu\.be|vimeo\.com/i.test(selectedTask.introVideoUrl) ? (
                            <Button variant="outline" size="sm" className="gap-2" onClick={() => window.open(selectedTask.introVideoUrl, "_blank")}>
                              <Video className="w-4 h-4" /> Watch Video
                            </Button>
                          ) : (
                            <video
                              src={toProxiedUrl(selectedTask.introVideoUrl) || selectedTask.introVideoUrl}
                              controls
                              className="w-full max-h-[320px] object-contain rounded-xl border border-border/60 bg-black"
                            />
                          )}
                        </div>
                      )}

                      {/* Task Start/Close Timeline */}
                      <TaskTimeline task={selectedTask} />

                      {/* Task Attachments Grid - Same as Admin Panel */}
                      {((selectedTask.attachments && selectedTask.attachments.length > 0) || selectedTask.attachment?.fileName) && (
                        <div className="space-y-3 pt-2">
                          <h4 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2"><Paperclip className="w-4 h-4" /> Attached Files</h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 bg-muted/20 p-3 rounded-xl border border-border/50">
                            {selectedTask.attachments && selectedTask.attachments.length > 0
                              ? selectedTask.attachments.map((attachment, idx) => {
                                const taskImageGallery = (selectedTask.attachments || [])
                                  .filter((a) => a.url && (a.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(a.fileName || "")))
                                  .map((a) => ({ url: toProxiedUrl(a.url) || a.url, name: a.fileName || "Attachment" }));
                                return (
                                  <div key={idx} className="relative group rounded-lg overflow-hidden border border-border/60 bg-background shadow-sm hover:shadow-md transition-shadow cursor-zoom-in" onClick={() => { if (attachment.url) { openImagePreview(toProxiedUrl(attachment.url) || attachment.url, attachment.fileName || "Attachment", taskImageGallery); } }}>
                                    {(attachment.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(attachment.fileName || "")) && attachment.url ? (
                                      <img src={toProxiedUrl(attachment.url) || attachment.url} alt={attachment.fileName || `Attachment`} className="w-full h-24 object-cover" />
                                    ) : (
                                      <div className="w-full h-24 flex items-center justify-center bg-muted/40"><FileText className="h-8 w-8 text-muted-foreground/60" /></div>
                                    )}
                                    <div className="p-2 border-t text-[11px] font-medium truncate text-muted-foreground">{attachment.fileName}</div>

                                    <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[1px]">
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); openImagePreview(toProxiedUrl(attachment.url) || attachment.url, attachment.fileName || "Attachment", taskImageGallery); }}
                                        className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white"
                                        title="Preview"
                                      >
                                        <Maximize2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); void downloadTaskAttachment(selectedTask.id, idx, attachment.fileName || "download"); }}
                                        className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white"
                                        title="Download"
                                      >
                                        <Download className="w-4 h-4" />
                                      </button>
                                    </div>
                                    <button 
                                      type="button" 
                                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteTaskAttachmentIndex(idx); }} 
                                      disabled={deletingTaskAttachment === idx} 
                                      className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-rose-600/90 hover:bg-rose-700 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-lg z-10 hover:scale-105" 
                                      title="Delete attachment from task"
                                    >
                                      {deletingTaskAttachment === idx ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                    </button>
                                  </div>
                                );
                              })
                              : selectedTask.attachment?.fileName ? (
                                <div className="relative group rounded-lg overflow-hidden border border-border/60 bg-background shadow-sm hover:shadow-md transition-shadow cursor-zoom-in" onClick={() => { if (selectedTask.attachment?.url) { setPreviewUrl(toProxiedUrl(selectedTask.attachment.url) || selectedTask.attachment.url); setPreviewName(selectedTask.attachment.fileName || "Attachment"); } }}>
                                  {selectedTask.attachment.mimeType?.startsWith("image/") && selectedTask.attachment.url ? (
                                    <img src={toProxiedUrl(selectedTask.attachment.url) || selectedTask.attachment.url} alt={selectedTask.attachment.fileName || "Attachment"} className="w-full h-24 object-cover" />
                                  ) : (
                                    <div className="w-full h-24 flex items-center justify-center bg-muted/40"><FileText className="h-8 w-8 text-muted-foreground/60" /></div>
                                  )}
                                  <div className="p-2 border-t text-[11px] font-medium truncate text-muted-foreground">{selectedTask.attachment.fileName}</div>
                                  <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[1px]">
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); setPreviewUrl(toProxiedUrl(selectedTask.attachment!.url) || selectedTask.attachment!.url); setPreviewName(selectedTask.attachment!.fileName || "Attachment"); }}
                                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white"
                                      title="Preview"
                                    >
                                      <Maximize2 className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); void downloadTaskAttachment(selectedTask.id, -1, selectedTask.attachment?.fileName || "download"); }}
                                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white"
                                      title="Download"
                                    >
                                      <Download className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <button 
                                    type="button" 
                                    onClick={(e) => { e.stopPropagation(); setConfirmDeleteTaskAttachmentIndex(-1); }} 
                                    disabled={deletingTaskAttachment === -1} 
                                    className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-rose-600/90 hover:bg-rose-700 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-lg z-10 hover:scale-105" 
                                    title="Delete attachment from task"
                                  >
                                    {deletingTaskAttachment === -1 ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                  </button>
                                </div>
                              ) : null}
                          </div>
                        </div>
                      )}

                      {/* Activity Thread */}
                      <div className="pt-4 border-t border-border/60">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                              <MessageSquare className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-foreground">Activity Feed</h4>
                              <p className="text-[11px] text-muted-foreground">{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button type="button" variant="ghost" size="sm" onClick={() => { if (selectedTask) void loadComments(selectedTask.id); }} disabled={commentsLoading} className="h-8 px-3 text-xs gap-1.5 hover:bg-muted/60 rounded-lg">
                              <RefreshCw className={cn("w-3.5 h-3.5", commentsLoading && "animate-spin")} /> Refresh
                            </Button>
                            <Button type="button" variant={autoRefreshEnabled ? "default" : "outline"} size="sm" onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)} className="h-8 px-3 text-xs gap-1.5 rounded-lg">
                              <Clock className="w-3.5 h-3.5" /> Auto {autoRefreshEnabled ? "On" : "Off"}
                            </Button>
                          </div>
                        </div>

                        {commentError && (
                          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg border border-destructive/20 mb-4 flex items-center gap-2 max-w-fit">
                            <AlertTriangle className="h-4 w-4" /> {commentError}
                          </div>
                        )}

                        {/* Feed Display */}
                        <div className="flex flex-col h-full max-h-[600px] bg-gradient-to-b from-muted/30 to-muted/5 rounded-2xl border border-border/50 overflow-hidden shadow-inner">
                          <div
                            ref={chatContainerRef}
                            className="flex-1 overflow-y-auto p-5 space-y-5 scroll-smooth custom-scrollbar"
                          >
                            {commentsLoading && comments.length === 0 ? (
                              <div className="flex flex-col items-center justify-center p-12 space-y-3">
                                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                </div>
                                <p className="text-sm text-muted-foreground">Loading comments...</p>
                              </div>
                            ) : comments.length === 0 ? (
                              <div className="flex flex-col items-center justify-center p-12 text-center">
                                <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center mb-4">
                                  <MessageSquare className="h-8 w-8 text-primary/40" />
                                </div>
                                <p className="text-base font-semibold text-foreground mb-1">No comments yet</p>
                                <p className="text-sm text-muted-foreground max-w-[240px]">Start the conversation by adding your first comment below.</p>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {comments.map((c, idx) => {
                                  const isMe = c.authorUsername === currentUsername;
                                  const prevComment = idx > 0 ? comments[idx - 1] : null;
                                  const isSameAuthor = prevComment?.authorUsername === c.authorUsername;
                                  const showSenderName = !isMe && !isSameAuthor;
                                  
                                  return (
                                    <motion.div
                                      key={c.id}
                                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={{ duration: 0.2, ease: "easeOut" }}
                                      className={cn(
                                        "flex flex-col group",
                                        isMe ? "items-end" : "items-start"
                                      )}
                                    >
                                      {showSenderName && (
                                        <div className="flex items-center gap-2 mb-1 ml-1">
                                          <span className="text-xs font-semibold text-foreground/70">
                                            {c.authorFullName || c.authorUsername}
                                          </span>
                                          {c.authorRole && (
                                            <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">
                                              {c.authorRole}
                                            </Badge>
                                          )}
                                        </div>
                                      )}

                                      <div className={cn(
                                        "flex items-end gap-2 max-w-[90%] w-fit",
                                        isMe ? "flex-row-reverse" : "flex-row"
                                      )}>
                                        {!isMe && (
                                          <div className="w-9 flex-shrink-0">
                                            {!isSameAuthor ? (
                                              <Avatar className="w-9 h-9 border-2 border-background shadow-sm flex-shrink-0 mb-1 ring-1 ring-border">
                                                {c.authorAvatar ? (
                                                  <img src={toProxiedUrl(c.authorAvatar) || c.authorAvatar} alt="avatar" className="w-full h-full object-cover" />
                                                ) : (
                                                  <AvatarFallback className="text-[11px] bg-gradient-to-br from-primary/20 to-primary/40 text-primary font-semibold">
                                                    {(c.authorFullName || c.authorUsername).substring(0, 2).toUpperCase()}
                                                  </AvatarFallback>
                                                )}
                                              </Avatar>
                                            ) : (
                                              <div className="w-9 h-9 flex items-center justify-center">
                                                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30" />
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        <div className={cn(
                                          "flex flex-col group/bubble relative min-w-0",
                                          isMe ? "items-end" : "items-start"
                                        )}>
                                          {/* Emoji reaction trigger — appears on hover */}
                                          {editingCommentId !== c.id && (
                                            <div className={cn(
                                              "absolute -top-4 opacity-100 sm:opacity-0 sm:group-hover/bubble:opacity-100 transition-opacity flex items-center gap-1 bg-background border border-border shadow-sm rounded-full px-1.5 py-0.5 z-20",
                                              isMe ? "right-0" : "left-0"
                                            )}>
                                              <Popover open={openReactionPopoverId === c.id} onOpenChange={(open) => setOpenReactionPopoverId(open ? c.id : null)}>
                                                <PopoverTrigger asChild>
                                                  <button className="p-1 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground">
                                                    <Smile className="w-3.5 h-3.5" />
                                                  </button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-fit p-1.5" align={isMe ? "end" : "start"}>
                                                  <ReactionEmojiPicker
                                                    onSelect={(emoji) => {
                                                      void toggleReaction(c.id, emoji);
                                                      setOpenReactionPopoverId(null);
                                                    }}
                                                  />
                                                </PopoverContent>
                                              </Popover>
                                            </div>
                                          )}

                                          <div className={cn(
                                            "relative px-4 py-2.5 rounded-2xl shadow-sm transition-all duration-200",
                                            isMe
                                              ? "bg-primary text-primary-foreground rounded-br-md"
                                              : "bg-background border border-border/60 rounded-bl-md hover:border-border"
                                          )}>
                                            {editingCommentId === c.id ? (
                                              <div className="space-y-2">
                                                <textarea
                                                  value={editCommentDraft}
                                                  onChange={(e) => setEditCommentDraft(e.target.value)}
                                                  className="w-full min-h-[60px] bg-transparent border-0 focus:ring-0 resize-y p-0 text-sm"
                                                  autoFocus
                                                />
                                                <div className="flex items-center gap-2 justify-end">
                                                  <Button type="button" size="sm" variant="ghost" onClick={cancelEditComment} className="h-7 text-xs">
                                                    Cancel
                                                  </Button>
                                                  <Button type="button" size="sm" onClick={() => void saveEditComment()} disabled={!editCommentDraft.trim()} className="h-7 text-xs">
                                                    Save
                                                  </Button>
                                                </div>
                                              </div>
                                            ) : (
                                              <div className="whitespace-pre-wrap break-words overflow-hidden leading-snug">
                                                {renderMessageWithMentions(c.message)}
                                              </div>
                                            )}

                                            {c.attachments && c.attachments.length > 0 && editingCommentId !== c.id && (
                                              <div className={cn(
                                                "grid gap-2 mt-2 max-w-[140px] sm:max-w-[180px]",
                                                c.attachments.length === 1 ? "grid-cols-1" : "grid-cols-2"
                                              )}>
                                                {c.attachments.map((att, attIdx) => (
                                                  <div key={attIdx} className="relative rounded-lg overflow-hidden border border-white/20 bg-black/10 min-w-[120px] max-w-full h-auto">
                                                    <CommentAttachmentImg
                                                      taskId={selectedTask!.id}
                                                      commentId={c.id}
                                                      index={attIdx}
                                                      mimeType={att.mimeType}
                                                      fileName={att.fileName}
                                                      fallbackUrl={att.url}
                                                      onPreview={(url, name) => {
                                                        // Gallery of every image in the whole comment thread
                                                        const gallery = comments.flatMap((cm) =>
                                                          (cm.attachments || [])
                                                            .filter((a) => a.url && a.mimeType?.startsWith("image/"))
                                                            .map((a) => ({ url: toProxiedUrl(a.url) || a.url, name: a.fileName || "image" }))
                                                        );
                                                        openImagePreview(url, name, gallery);
                                                      }}
                                                    />
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>

                                          {/* Reactions display */}
                                          {c.reactions && c.reactions.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-1 px-1">
                                              {Object.entries(
                                                c.reactions.reduce((acc: Record<string, number>, r: { emoji: string }) => {
                                                  acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                                                  return acc;
                                                }, {})
                                              ).map(([emoji, count]) => {
                                                const auth = getAuthState();
                                                const userId = String(auth.sub || auth.id || "");
                                                const hasReacted = c.reactions?.some((r: { emoji: string; userId: string }) => r.emoji === emoji && r.userId === userId);
                                                return (
                                                  <button
                                                    key={emoji}
                                                    onClick={() => void toggleReaction(c.id, emoji)}
                                                    className={cn(
                                                      "flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] border transition-all",
                                                      hasReacted
                                                        ? "bg-primary/20 border-primary/40 text-primary"
                                                        : "bg-muted/30 border-border/40 text-muted-foreground hover:bg-muted/50"
                                                    )}
                                                  >
                                                    <span>{emoji}</span>
                                                    <span className="font-bold">{count as number}</span>
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          )}

                                          <div className={cn(
                                            "flex items-center gap-2 mt-1.5",
                                            isMe ? "flex-row-reverse" : "flex-row"
                                          )}>
                                            <span className="text-[11px] text-muted-foreground/60 font-medium">
                                              {formatMessageTime(c.createdAt)}
                                            </span>
                                            {isMe && <CheckCircle2 className="w-3 h-3 text-primary/50" />}
                                          </div>
                                        </div>

                                        {/* Three dots menu for Edit/Delete */}
                                        {isMe && editingCommentId !== c.id && (
                                          <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200">
                                            <DropdownMenu>
                                              <DropdownMenuTrigger asChild>
                                                <button
                                                  type="button"
                                                  className="p-1.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/80 transition-colors"
                                                  title="Actions"
                                                >
                                                  <MoreHorizontal className="h-4 w-4" />
                                                </button>
                                              </DropdownMenuTrigger>
                                              <DropdownMenuContent align={isMe ? "end" : "start"} className="w-40">
                                                <DropdownMenuItem onClick={() => startEditComment(c)} className="text-xs gap-2">
                                                  <Edit className="h-3.5 w-3.5" />
                                                  Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                  onClick={() => confirmDeleteComment(c.id)}
                                                  className="text-xs text-destructive focus:text-destructive gap-2"
                                                >
                                                  <Trash2 className="h-3.5 w-3.5" />
                                                  Delete
                                                </DropdownMenuItem>
                                              </DropdownMenuContent>
                                            </DropdownMenu>
                                          </div>
                                        )}
                                      </div>
                                    </motion.div>
                                  );
                                })}
                                
                                {othersTyping.length > 0 && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center gap-3 max-w-[85%] self-start pt-2 pl-2"
                                  >
                                    <div className="flex items-center gap-1 bg-muted/60 px-3 py-2 rounded-full">
                                      <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                                      <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                                      <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                    <span className="text-[11px] text-muted-foreground font-medium">
                                      {othersTyping.join(", ")} {othersTyping.length === 1 ? "is" : "are"} typing
                                    </span>
                                  </motion.div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Composer Box */}
                        <div className="mt-6 ml-0 lg:ml-14 relative rounded-2xl border-2 border-border/50 bg-background/80 backdrop-blur-sm overflow-visible focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20 focus-within:bg-background transition-all duration-200 shadow-sm hover:shadow-md group">
                          {/* Mention Dropdown */}
                          {(() => {
                            const match = commentDraft.match(/@([a-zA-Z0-9 ]*)$/);
                            if (!match) return null;
                            const filterTerm = match[1].toLowerCase();
                            
                            const results = employees.filter(e => e.name.toLowerCase().includes(filterTerm)).slice(0, 10);
                            if (results.length === 0) return null;
                            return (
                              <div className="absolute bottom-[calc(100%+4px)] left-0 w-64 bg-background border border-border shadow-md rounded-lg z-50 overflow-hidden max-h-60 overflow-y-auto">
                                <div className="px-2 py-1.5 border-b bg-muted/40 text-xs font-bold text-muted-foreground uppercase tracking-wide">Mentions</div>
                                {results.map(e => (
                                  <button key={e.id} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-muted font-medium flex items-center gap-2 transition-colors border-b last:border-b-0 border-border/50" onClick={() => {
                                    const newDraft = commentDraft.replace(/@([a-zA-Z0-9 ]*)$/, `@${e.name} `);
                                    setCommentDraft(newDraft);
                                  }}>
                                    <Avatar className="h-6 w-6">
                                      <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{e.initials}</AvatarFallback>
                                    </Avatar>
                                    <span className="truncate">{e.name}</span>
                                  </button>
                                ))}
                              </div>
                            );
                          })()}
                          {commentAttachments.length > 0 && (
                            <div className="p-2 border-b bg-muted/10 grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-32 overflow-y-auto">
                              {commentAttachments.map((f, i) => (
                                <div key={i} className="relative rounded-md border border-border/50 bg-background flex flex-col items-center justify-center p-2 text-center h-16 group/rem">
                                  <span className="text-[10px] w-full mt-1 truncate font-medium text-muted-foreground">{f.name}</span>
                                  <button type="button" onClick={() => setCommentAttachments(prev => prev.filter((_, idx) => idx !== i))} className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full w-4 h-4 flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover/rem:opacity-100 transition-opacity text-[9px] shadow-sm ring-2 ring-background">✕</button>
                                </div>
                              ))}
                            </div>
                          )}
                          <textarea
                            value={commentDraft}
                            onChange={handleTypingIndicator}
                            placeholder="Write a comment... (Type @ to mention)"
                            className="w-full min-h-[90px] max-h-[300px] border-0 focus:ring-0 resize-y p-4 text-[14px] bg-transparent outline-none placeholder-muted-foreground/60 font-medium"
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                e.preventDefault();
                                void sendComment();
                              }
                            }}
                          />
                          <div className="flex items-center justify-between p-2 pl-3 bg-muted/20 border-t border-border/40">
                            <div className="flex items-center gap-1">
                              <button type="button" onClick={() => { const el = document.getElementById("comment-attachment-input") as HTMLInputElement; el?.click(); }} className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1.5 border border-transparent hover:border-primary/20" title="Attach file">
                                <Paperclip className="w-4 h-4" /> <span className="text-xs font-semibold hidden sm:inline">Attach</span>
                              </button>
                              <button type="button" onClick={() => setIsVideoRecorderOpen(true)} className="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors flex items-center gap-1.5 border border-transparent hover:border-red-500/20" title="Record Video">
                                <Video className="w-4 h-4" /> <span className="text-xs font-semibold hidden sm:inline">Video</span>
                              </button>
                              {ROLE_GROUPS.DROPBOX_ALLOWED.includes(currentRole) && (
                                <button type="button" onClick={() => { setDropboxPickerTarget("task"); setIsDropboxPickerOpen(true); }} className="p-2 text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors flex items-center gap-1.5 border border-transparent hover:border-blue-500/20" title="Attach from Dropbox">
                                  <DropboxIcon size={14} /> <span className="text-xs font-semibold hidden sm:inline">Dropbox</span>
                                </button>
                              )}
                              <span className="text-[11px] text-muted-foreground/60 px-3 hidden sm:inline-block font-medium border-l ml-1 border-border/50">Pro tip: Ctrl+Enter to send.</span>
                              <input id="comment-attachment-input" type="file" multiple className="hidden" onChange={(e) => {
                                const files = Array.from(e.target.files ?? []);
                                if (!files.length) return;
                                setCommentAttachments((prev) => [...prev, ...files]);
                                e.target.value = "";
                              }} />
                            </div>
                            <Button type="button" onClick={() => void sendComment()} disabled={(!commentDraft.trim() && commentAttachments.length === 0) || isSendingComment} size="sm" className="h-9 px-5 rounded-lg font-bold shadow hover:shadow-md transition-all gap-1.5 flex items-center">
                              {isSendingComment && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              {isSendingComment ? "Sending..." : "Comment"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>


                  {/* Right Pane: Properties Sidebar */}
                  <div className="w-full lg:w-[320px] xl:w-[360px] bg-muted/10 shrink-0 border-t lg:border-t-0 lg:border-l border-border/50 overflow-y-auto">
                    <div className="p-6 space-y-7">
                      <h3 className="text-sm font-bold text-foreground flex items-center gap-2 pb-2 border-b">Properties</h3>

                      {/* Assignees */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[12px] font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Assignees</label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 px-2 text-xs font-semibold text-primary hover:bg-primary/10 flex items-center gap-1"
                              >
                                <Edit className="w-3.5 h-3.5" /> Edit
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-64 p-0 z-[150]" align="end">
                              <Command>
                                <CommandInput placeholder="Search employees..." />
                                <CommandList className="max-h-[280px] sm:max-h-[320px] overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain">
                                  <CommandEmpty>No employee found.</CommandEmpty>
                                  <CommandGroup>
                                    {activeEmployees.map((employee) => {
                                      const isAssigned = (selectedTask.assignees || []).includes(employee.name);
                                      return (
                                        <CommandItem
                                          key={employee.id}
                                          value={employee.name}
                                          onSelect={async () => {
                                            const currentAssignees = selectedTask.assignees || [];
                                            const nextAssignees = isAssigned
                                              ? currentAssignees.filter((name) => name !== employee.name)
                                              : [...currentAssignees, employee.name];
                                            try {
                                              await updateTaskMutation.mutateAsync({
                                                id: selectedTask.id,
                                                payload: { assignees: nextAssignees },
                                              });
                                            } catch (err) {
                                              toast({
                                                title: "Reassignment failed",
                                                description: err instanceof Error ? err.message : "Something went wrong",
                                                variant: "destructive",
                                              });
                                            }
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              isAssigned ? "opacity-100" : "opacity-0"
                                            )}
                                          />
                                          <Avatar className="h-6 w-6 mr-2">
                                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                              {employee.initials}
                                            </AvatarFallback>
                                          </Avatar>
                                          {employee.name}
                                        </CommandItem>
                                      );
                                    })}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="flex flex-col gap-2">
                          {selectedTask.assignees && selectedTask.assignees.length > 0 ? (
                            selectedTask.assignees.map((assignee, idx) => {
                              const milestone = getAssigneeMilestone(assignee);
                              return (
                                <div key={idx} className="flex items-center gap-2.5 bg-background border border-border/60 rounded-lg px-3 py-2 shadow-sm transition-colors hover:border-border">
                                  <Avatar className="w-6 h-6">
                                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                                      {assignee.split(" ").map((n) => n ? n[0] : "").join("").toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-foreground/80">{resolveAssigneeName(assignee)}</span>
                                    {milestone.level && milestone.label && (
                                      <MilestoneBadge level={milestone.level} label={milestone.label} size="sm" />
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-sm text-muted-foreground italic bg-muted/20 border border-dashed rounded-lg p-3 text-center">Unassigned</div>
                          )}
                        </div>
                      </div>

                      {/* Task Contributors */}
                      <div className="space-y-2">
                        <label className="text-[12px] font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5" /> Task Contributors
                        </label>
                        <TaskContributorsList taskId={selectedTask.id} />
                      </div>

                      {/* Info Grid */}
                      <div className="grid grid-cols-1 gap-5">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Priority</label>
                          <Badge className={cn("px-3 py-1 font-bold text-[11px] capitalize rounded-full", priorityClasses[selectedTask.priority])}>
                            {selectedTask.priority}
                          </Badge>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Status</label>
                          <Select value={selectedTask.status} onValueChange={(v) => void updateStatus(v as Task["status"])} disabled={statusSaving}>
                            <SelectTrigger className={cn("h-9 font-medium text-xs bg-background border-border/60", statusClasses[selectedTask.status])}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="in-progress">In Progress</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="overdue">Overdue</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><Calendar className="w-3 h-3" /> Due Date</label>
                          <div className="flex items-center gap-2 text-[13px] font-semibold text-foreground/70 bg-background border border-border/60 rounded-lg px-3 py-2">
                            {selectedTask.dueDate ? new Date(selectedTask.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : "No due date"}
                            {selectedTask.dueTime && <span className="text-muted-foreground/60 ml-auto font-medium">{selectedTask.dueTime}</span>}
                          </div>
                        </div>
                        {selectedTask.location && (
                          <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><MapPin className="w-3 h-3" /> Location</label>
                            <p className="text-[13px] font-medium text-foreground bg-background border border-border/60 rounded-lg px-3 py-2 truncate" title={selectedTask.location}>{selectedTask.location}</p>
                          </div>
                        )}
                        {(() => {
                          const { images, files } = getAttachmentCounts(selectedTask.attachments, selectedTask.attachment);
                          return (images > 0 || files > 0) && (
                            <div className="space-y-2 pt-2 border-t border-border/20">
                              <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><Paperclip className="w-3 h-3" /> Attachments</label>
                              <div className="flex items-center gap-4 bg-background border border-border/60 rounded-lg px-3 py-2">
                                {images > 0 && <span className="flex items-center gap-1.5 text-xs font-bold text-primary"><Paperclip className="w-3.5 h-3.5" /> {images} Image{images !== 1 ? "s" : ""}</span>}
                                {files > 0 && <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-600"><FileText className="w-3.5 h-3.5" /> {files} File{files !== 1 ? "s" : ""}</span>}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Task Follow-Up Control Center */}
                        <div className="pt-4 border-t border-border/20">
                          <FollowUpControlCenter taskId={selectedTask.id} isManager={true} />
                        </div>
                      </div>

                      <div className="pt-4 space-y-3">
                        <Button variant="outline" className="w-full justify-start gap-2 h-10 text-[13px] font-semibold border-border/60 hover:bg-primary/5 hover:text-primary hover:border-primary/20 transition-all" onClick={() => void handlePrintTask(selectedTask)}>
                          <Printer className="h-4 w-4" /> Print PDF
                        </Button>
                        <Button className="w-full gap-2 h-10 text-[13px] font-bold shadow-md hover:shadow-lg transition-all" onClick={() => { setIsViewOpen(false); openEdit(selectedTask); }}>
                          <Edit className="h-4 w-4" /> Edit Task Details
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) setSelectedTask(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-[700px] max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain pb-6 sm:pb-4">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>Update task details.</DialogDescription>
          </DialogHeader>

          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditTask)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Task title" 
                          spellCheck="true"
                          autoCorrect="on"
                          autoComplete="on"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Short description" 
                          className="min-h-[90px]" 
                          spellCheck="true"
                          autoCorrect="on"
                          autoComplete="on"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Multi-Assignees Edit */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-sm font-medium">Assignees *</label>
                  <Popover open={editAssigneesOpen} onOpenChange={setEditAssigneesOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full justify-between h-10"
                      >
                        <span className="truncate">
                          {editSelectedAssignees.length > 0
                            ? editSelectedAssignees.join(", ")
                            : "Select assignees"}
                        </span>
                        <ChevronsUpDown className="h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" onWheel={(e) => e.stopPropagation()}>
                      <Command>
                        <CommandInput placeholder="Search employees..." />
                        <CommandList className="max-h-[280px] sm:max-h-[320px] overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain">
                          <CommandEmpty>No employee found.</CommandEmpty>
                          <CommandGroup>
                            {activeEmployees.map((employee) => (
                              <CommandItem
                                key={employee.id}
                                value={`${employee.name} ${employee.role || ""} ${employee.department || ""} ${employee.email || ""}`}
                                onSelect={() => {
                                  setEditSelectedAssignees((prev) =>
                                    prev.includes(employee.name)
                                      ? prev.filter((name) => name !== employee.name)
                                      : [...prev, employee.name]
                                  );
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4 shrink-0",
                                    editSelectedAssignees.includes(employee.name)
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                <Avatar className="h-6 w-6 mr-2 shrink-0">
                                  {(employee.avatarDataUrl || employee.avatarUrl) ? (
                                    <img src={employee.avatarDataUrl || employee.avatarUrl} alt={employee.name} className="w-full h-full object-cover rounded-full" />
                                  ) : (
                                    <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-semibold">
                                      {employee.initials}
                                    </AvatarFallback>
                                  )}
                                </Avatar>
                                <div className="flex flex-col min-w-0 flex-1">
                                  <span className="truncate text-sm font-medium">{employee.name}</span>
                                  {(employee.role || employee.department || employee.email) && (
                                    <span className="truncate text-[11px] text-muted-foreground">
                                      {[employee.role, employee.department || employee.email].filter(Boolean).join(" • ")}
                                    </span>
                                  )}
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  {editSelectedAssignees.length === 0 && (
                    <p className="text-xs text-destructive">At least one assignee is required</p>
                  )}
                </div>

                <FormField
                  control={editForm.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Main Office" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="in-progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editForm.control}
                  name="dueTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Time</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="sm:col-span-2 space-y-2">
                  <label className="text-sm font-medium">Task Attachments</label>
                  <div className="space-y-3">
                    <button 
                      type="button" 
                      className="py-3 px-4 border-2 border-dashed border-border/60 rounded-lg text-sm text-muted-foreground hover:bg-muted/50 transition-all w-full flex flex-col items-center justify-center gap-2" 
                      onClick={() => { const el = document.getElementById("edit-task-attachments-input-manager") as HTMLInputElement | null; el?.click(); }}
                    >
                      <PlusCircle className="w-6 h-6 opacity-50" />
                      <span>Add Multiple Files / Images</span>
                    </button>
                    <input 
                      id="edit-task-attachments-input-manager" 
                      type="file" 
                      accept="*" 
                      multiple 
                      className="hidden" 
                      onChange={(e) => { 
                        const files = Array.from(e.target.files ?? []); 
                        setEditTaskFiles((prev) => [...prev, ...files]); 
                        files.forEach((file) => { 
                          const reader = new FileReader(); 
                          reader.onload = () => { 
                            const result = typeof reader.result === "string" ? reader.result : ""; 
                            setEditTaskFilePreviews((prev) => [...prev, result]); 
                          }; 
                          if (file.type.startsWith("image/")) { 
                            reader.readAsDataURL(file); 
                          } else { 
                            setEditTaskFilePreviews((prev) => [...prev, ""]); 
                          } 
                        }); 
                      }} 
                    />
                    {editTaskFilePreviews.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[250px] overflow-y-auto border border-border/40 rounded-xl p-3 bg-muted/10">
                        {editTaskFilePreviews.map((url, idx) => {
                          const isNewFile = idx >= (editTaskFilePreviews.length - editTaskFiles.length);
                          const fileName = isNewFile 
                            ? editTaskFiles[idx - (editTaskFilePreviews.length - editTaskFiles.length)].name 
                            : (selectedTask?.attachments?.[idx]?.fileName || selectedTask?.attachment?.fileName || "Existing File");
                          
                          const isImage = url.startsWith("data:image/") || 
                                         url.match(/\.(jpg|jpeg|png|gif|webp|svg)/i) ||
                                         (idx < (selectedTask?.attachments?.length || 0) && selectedTask?.attachments?.[idx]?.mimeType?.startsWith("image/")) ||
                                         (idx === 0 && selectedTask?.attachment?.mimeType?.startsWith("image/"));

                          return (
                            <div key={idx} className="relative group rounded-lg overflow-hidden border border-border/60 aspect-square bg-background shadow-sm hover:shadow-md transition-all">
                              {isImage && url ? (
                                <img src={url} alt="Preview" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-muted/5">
                                  <FileText className="w-10 h-10 text-muted-foreground/30 mb-2" />
                                  <span className="text-[11px] text-muted-foreground font-medium truncate w-full px-1">{fileName}</span>
                                </div>
                              )}
                              <button 
                                type="button" 
                                onClick={() => { 
                                  const isNew = idx >= (editTaskFilePreviews.length - editTaskFiles.length);
                                  if (isNew) {
                                    const newIdx = idx - (editTaskFilePreviews.length - editTaskFiles.length);
                                    setEditTaskFiles(prev => prev.filter((_, i) => i !== newIdx));
                                  }
                                  setEditTaskFilePreviews((prev) => prev.filter((_, i) => i !== idx)); 
                                }} 
                                className="absolute top-1.5 right-1.5 bg-destructive text-white rounded-full w-6 h-6 flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all hover:scale-110 shadow-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button type="button" variant="outline" onClick={() => { setIsEditOpen(false); setEditSelectedAssignees([]); }} disabled={updateTaskMutation.isPending} className="w-full sm:w-auto">
                  Cancel
                </Button>
                <Button type="submit" disabled={updateTaskMutation.isPending} className="w-full sm:w-auto gap-2">{updateTaskMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Save</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will move the task and its comments to the archive. You can restore it later from the Archive Data page.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel disabled={deleteTaskMutation.isPending} className="w-full sm:w-auto">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={deleteTaskMutation.isPending} className="gap-2 bg-amber-600 hover:bg-amber-700 w-full sm:w-auto">
              {deleteTaskMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <Archive className="h-4 w-4" />
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmCompleteTask} onOpenChange={(open) => !open && setConfirmCompleteTask(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Complete & Archive Task?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to mark this task as completed? It will be moved out of the active tasks view.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel disabled={statusSaving} className="w-full sm:w-auto">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (confirmCompleteTask) {
                void updateStatus("completed");
              }
              setConfirmCompleteTask(null);
            }} disabled={statusSaving} className="gap-2 bg-green-600 hover:bg-green-700 w-full sm:w-auto text-white">
              {statusSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              <CheckCircle2 className="h-4 w-4" />
              Complete Task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Task Attachment Confirmation Dialog */}
      <AlertDialog open={confirmDeleteTaskAttachmentIndex !== null} onOpenChange={(open) => !open && setConfirmDeleteTaskAttachmentIndex(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task Attachment?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this file from the task?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel disabled={deletingTaskAttachment !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                if (confirmDeleteTaskAttachmentIndex !== null) {
                  void deleteTaskAttachment(confirmDeleteTaskAttachmentIndex);
                }
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white"
              disabled={deletingTaskAttachment !== null}
            >
              {deletingTaskAttachment !== null && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Delete File
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Project Attachment Confirmation Dialog */}
      <AlertDialog open={confirmDeleteProjectAttachmentIndex !== null} onOpenChange={(open) => !open && setConfirmDeleteProjectAttachmentIndex(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project File?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this file from the project?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel disabled={deletingProjectAttachment !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                if (confirmDeleteProjectAttachmentIndex !== null) {
                  void deleteProjectAttachment(confirmDeleteProjectAttachmentIndex);
                }
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white"
              disabled={deletingProjectAttachment !== null}
            >
              {deletingProjectAttachment !== null && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
              Delete File
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Task Cards Grid (only visible after project selected) */}
      {selectedProject && (
        <div className="space-y-6">
          {tasksQuery.isLoading ? (
            <div className="bg-card rounded-xl border border-border p-6 text-sm text-muted-foreground">
              Loading tasks...
            </div>
          ) : tasksQuery.isError ? (
            <div className="bg-card rounded-xl border border-border p-6 text-sm text-destructive">
              {tasksQuery.error instanceof Error
                ? tasksQuery.error.message
                : "Failed to load tasks"}
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="bg-card rounded-xl border border-border p-6 text-sm text-muted-foreground text-center">
              No tasks found
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedTasks.map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-card rounded-xl border border-muted/50 hover:border-primary/50 transition-all hover:shadow-md overflow-hidden flex flex-col group cursor-pointer"
                    onClick={() => openView(task)}
                  >
                    {/* Card Header with Title and Menu */}
                    <div className="p-4 border-b border-muted/30 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground line-clamp-1">
                          <span className="text-primary mr-1.5">{task.taskNumber || ((taskPage - 1) * PAGE_SIZE + index + 1)}.</span>
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 capitalize">{task.priority} priority</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="p-1 rounded-lg hover:bg-muted transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                            aria-label="Task actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleTaskComplete(task, e);
                            }}
                            className="cursor-pointer font-medium"
                          >
                            {task.status === "completed" ? (
                              <>
                                <RotateCcw className="h-4 w-4 mr-2 text-amber-500" />
                                Mark as Incomplete
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-500" />
                                Mark as Complete
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openView(task); }} className="cursor-pointer">
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); void handlePrintTask(task); }} className="cursor-pointer">
                            <Printer className="h-4 w-4 mr-2" />
                            Print
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEdit(task); }} className="cursor-pointer">
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openDelete(task); }} className="cursor-pointer text-destructive focus:text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 space-y-3">
                      {/* Description */}
                      <p className="text-sm text-muted-foreground line-clamp-2">{task.description}</p>

                      {(() => {
                        const allAtts = Array.isArray(task.attachments) ? [...task.attachments] : [];
                        if (task.attachment?.url && !allAtts.some(a => a.url === task.attachment.url)) {
                          allAtts.unshift(task.attachment);
                        }
                        const imgAtt = allAtts.find(a => a.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(a.fileName || ""));
                        if (!imgAtt) return null;
                        return (
                          <div className="mt-2 rounded-md overflow-hidden border border-border/50 h-24 bg-muted/20">
                            <TaskAttachmentImg 
                              taskId={task.id} 
                              attachmentUrl={imgAtt.url}
                              onPreview={(url, name) => { setPreviewUrl(url); setPreviewName(name); }}
                            />
                          </div>
                        );
                      })()}

                      {/* Attachment Summary */}
                      {task.attachments && task.attachments.length > 0 && (
                        <div className="flex items-center gap-1.5 py-1 px-2 bg-primary/5 border border-primary/10 rounded-md w-fit">
                          <Paperclip className="h-3 w-3 text-primary" />
                          <span className="text-[10px] font-bold text-primary uppercase tracking-tight">
                            {(() => {
                              const docs = task.attachments.filter(a => !a.mimeType?.startsWith("image/")).length;
                              const imgs = task.attachments.filter(a => a.mimeType?.startsWith("image/")).length;
                              const parts = [];
                              if (docs > 0) parts.push(`${docs} document${docs > 1 ? "s" : ""}`);
                              if (imgs > 0) parts.push(`${imgs} image${imgs > 1 ? "s" : ""}`);
                              return parts.join(", ");
                            })()}
                          </span>
                        </div>
                      )}

                      {/* Assignees */}
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Assigned to</p>
                        <div className="flex items-center gap-2">
                          {task.assignees && task.assignees.length > 0 ? (
                            <>
                              <div className="flex -space-x-2">
                                {task.assignees.slice(0, 3).map((assignee, idx) => {
                                  const displayName = resolveAssigneeName(assignee);
                                  const avatar = resolveAssigneeAvatar(assignee);
                                  return (
                                    <Avatar key={idx} className="w-7 h-7 border-2 border-background">
                                      {avatar ? (
                                        <img src={avatar} alt={displayName} className="w-full h-full object-cover" />
                                      ) : (
                                        <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                                          {displayName.split(" ").map((n) => n ? n[0] : "").join("").toUpperCase()}
                                        </AvatarFallback>
                                      )}
                                    </Avatar>
                                  );
                                })}
                                {task.assignees.length > 3 && (
                                  <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-medium border-2 border-background">
                                    +{task.assignees.length - 3}
                                  </div>
                                )}
                              </div>
                              <span className="text-sm text-foreground">
                                {task.assignees.length === 1 ? resolveAssigneeName(task.assignees[0]) : `${task.assignees.length} persons`}
                              </span>
                            </>
                          ) : (
                            <span className="text-sm text-muted-foreground">Unassigned</span>
                          )}
                        </div>
                      </div>

                      {/* Status & Priority Badges */}
                      <div className="flex gap-2 flex-wrap">
                        <Badge
                          variant="secondary"
                          className={cn("text-xs", statusClasses[task.status])}
                        >
                          {task.status}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn("text-xs border", priorityClasses[task.priority])}
                        >
                          {task.priority}
                        </Badge>
                      </div>
                    </div>

                    {/* Card Footer with Dates and Location */}
                    <div className="p-4 border-t border-muted/30 bg-muted/10 space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="w-3.5 h-3.5" />
                        <span className="text-xs">Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        <span className="text-xs">Created: {new Date(task.createdAt).toLocaleDateString()}</span>
                      </div>
                      {task.location && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="text-xs">{task.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Status Indicator */}
                   {task.dueDate && task.timer_enabled !== false && (() => {
              const { formatted, totalMs, isOverdue } = getRemainingTime(task.dueDate, now);
              const state = getTimerState(totalMs);

              return (
                <div className={cn(
                  "flex items-center gap-2 text-xs font-mono font-semibold px-2 py-1 rounded-md w-fit",
                  state === "normal" && "bg-green-500/10 text-green-600",
                  state === "warning" && "bg-yellow-500/10 text-yellow-600",
                  state === "critical" && "bg-red-500/10 text-red-600",
                  state === "overdue" && "bg-red-600/10 text-red-700 animate-pulse"
                )}>
                  <Clock className="w-3.5 h-3.5" />
                  {formatted}
                </div>
              );
            })()}
                  </motion.div>
                ))}
              </div>

              <Pagination
                currentPage={taskPage}
                totalPages={taskTotalPages}
                onPageChange={setTaskPage}
                className="mt-6"
              />
            </>
          )}
        </div>
      )}

      <Dialog open={isViewProjectOpen} onOpenChange={setIsViewProjectOpen}>
        <DialogContent className="w-[98vw] sm:max-w-[95vw] lg:max-w-[1100px] h-[90vh] p-0 overflow-hidden flex flex-col gap-0 border-none shadow-2xl">
          {selectedProject && (
            <>
              <DialogHeader className="p-4 sm:p-6 border-b bg-card flex-shrink-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px] h-5 uppercase tracking-wider font-bold bg-muted/30 text-primary border-primary/20">Project Overview</Badge>
                      {selectedProject.category && (
                        <Badge variant="secondary" className="text-[10px] h-5 capitalize font-bold bg-primary/15 text-primary border-primary/30">
                          {selectedProject.category} Project
                        </Badge>
                      )}
                      <span className="text-[10px] text-muted-foreground font-medium">• {selectedProject.id.slice(-6).toUpperCase()}</span>
                    </div>
                    <DialogTitle className="text-lg sm:text-2xl font-bold truncate leading-tight">{selectedProject.name}</DialogTitle>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setIsViewProjectOpen(false)} className="rounded-full h-8 w-8 hover:bg-muted/80">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </DialogHeader>

              <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-background">
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-background">
                  <div className="p-4 sm:p-7 space-y-8 max-w-4xl mx-auto">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <FileText className="w-4 h-4" />
                        <h4 className="text-[13px] font-bold uppercase tracking-wider">About this project</h4>
                      </div>
                      <div className="bg-muted/10 border border-border/40 rounded-xl p-4 sm:p-5 shadow-inner">
                        <p className="text-[15px] leading-relaxed text-foreground/90 whitespace-pre-wrap">
                          {selectedProject.description || <span className="text-muted-foreground/50 italic">No description provided.</span>}
                        </p>
                      </div>
                    </div>

                    {selectedProject.attachments && selectedProject.attachments.length > 0 && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Paperclip className="w-4 h-4" />
                          <h4 className="text-[13px] font-bold uppercase tracking-wider">Project Files ({selectedProject.attachments.length})</h4>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 bg-muted/20 p-3 rounded-xl border border-border/50">
                          {selectedProject.attachments.map((attachment, idx) => {
                            const proxied = toProxiedUrl(attachment.url) || attachment.url;
                            const isImg = attachment.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(attachment.fileName || "");
                            return (
                              <div key={idx} className="relative group rounded-lg overflow-hidden border border-border/60 bg-background shadow-xs hover:shadow-md transition-shadow">
                                {isImg && proxied ? (
                                  <img src={proxied} alt={attachment.fileName} className="w-full h-24 object-cover cursor-zoom-in" onClick={() => { setPreviewUrl(proxied); setPreviewName(attachment.fileName); }} />
                                ) : (
                                  <div className="w-full h-24 flex items-center justify-center bg-muted/40"><FileText className="h-8 w-8 text-muted-foreground/60" /></div>
                                )}
                                <div className="p-2 border-t text-[11px] font-medium truncate text-muted-foreground">{attachment.fileName}</div>
                                
                                {/* Action Overlay */}
                                <div className="absolute inset-0 bg-black/50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[1px]">
                                  {proxied && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); setPreviewUrl(proxied); setPreviewName(attachment.fileName); }}
                                      className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-transform hover:scale-110"
                                      title="Preview"
                                    >
                                      <Maximize2 className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); void downloadViaUrl(proxied, attachment.fileName || "download"); }}
                                    className="p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-transform hover:scale-110"
                                    title="Download"
                                  >
                                    <Download className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setConfirmDeleteProjectAttachmentIndex(idx); }}
                                    className="p-1.5 bg-rose-600/80 hover:bg-rose-600 rounded-full text-white transition-transform hover:scale-110"
                                    title="Delete file from project"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-border/60">
                      <div className="flex items-center justify-between mb-5">
                        <h4 className="text-[13px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-primary" /> Project Discussion
                        </h4>
                        <Button type="button" variant="ghost" size="sm" onClick={() => { if (selectedProject) void loadProjectComments(selectedProject.id); }} disabled={projectCommentsLoading} className="h-7 px-2 text-[11px] gap-1 hover:bg-muted/50">
                          <RefreshCw className={cn("w-3 h-3", projectCommentsLoading && "animate-spin")} /> Refresh Feed
                        </Button>
                      </div>

                      <div className="space-y-6 lg:ml-2">
                        {projectCommentsLoading && projectComments.length === 0 ? (
                          <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                        ) : projectComments.length === 0 ? (
                          <div className="text-center p-4 sm:p-8 text-muted-foreground border-2 border-dashed border-border/50 rounded-2xl bg-muted/5">
                            <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-20" />
                            <p className="text-sm font-medium">No discussion yet on this project.</p>
                          </div>
                        ) : (
                          <div className="flex flex-col h-full max-h-[500px] bg-muted/5 rounded-2xl border border-border/40 overflow-hidden">
                            <div 
                              ref={projectChatContainerRef} 
                              className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth custom-scrollbar"
                            >
                              {projectCommentsLoading && projectComments.length === 0 ? (
                                <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
                              ) : projectComments.length === 0 ? (
                                <div className="text-center p-4 sm:p-8 text-muted-foreground border-2 border-dashed border-border/50 rounded-2xl bg-muted/5">
                                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-20" />
                                  <p className="text-sm font-medium">No discussion yet on this project.</p>
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  {projectComments.map((c, idx) => {
                                    const isMe = c.authorUsername === currentUsername;
                                    const prevComment = idx > 0 ? projectComments[idx - 1] : null;
                                    const showSenderName = !isMe && prevComment?.authorUsername !== c.authorUsername;
                                    
                                    return (
                                      <div 
                                        key={c.id} 
                                        className={cn(
                                          "flex flex-col group",
                                          isMe ? "items-end" : "items-start"
                                        )}
                                      >
                                        {showSenderName && (
                                          <div className="flex items-center gap-2 mb-1 ml-10">
                                            <span className="chat-sender-name">
                                              {c.authorFullName || c.authorUsername}
                                            </span>
                                            {c.authorRole && (
                                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">
                                                {c.authorRole}
                                              </Badge>
                                            )}
                                          </div>
                                        )}
                                        
                                        <div className={cn(
                                          "flex items-end gap-2 max-w-[85%]",
                                          isMe ? "flex-row-reverse" : "flex-row"
                                        )}>
                                          {!isMe && (
                                            <Avatar className="w-8 h-8 border shadow-sm flex-shrink-0 mb-1">
                                              {c.authorAvatar ? (
                                                <img src={toProxiedUrl(c.authorAvatar) || c.authorAvatar} alt="avatar" className="w-full h-full object-cover" />
                                              ) : (
                                                <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                                  {(c.authorFullName || c.authorUsername).substring(0, 2).toUpperCase()}
                                                </AvatarFallback>
                                              )}
                                            </Avatar>
                                          )}
                                          
                                          <div className="flex flex-col group/bubble relative">
                                            <div className={cn(
                                              "chat-bubble",
                                              isMe ? "chat-bubble-me" : "chat-bubble-others"
                                            )}>
                                              <div className="whitespace-pre-wrap break-words">
                                                {renderMessageWithMentions(c.message)}
                                              </div>
                                              
                                              {c.attachments && c.attachments.length > 0 && (
                                                <div className="grid grid-cols-1 gap-2 mt-2 max-w-[140px] sm:max-w-[180px]">
                                                  {c.attachments.map((att, attIdx) => (
                                                    <div key={attIdx} className="relative rounded-lg overflow-hidden border border-border bg-background/10 group/att h-auto">
                                                      <CommentAttachmentImg
                                                        projectId={selectedProject.id}
                                                        commentId={c.id}
                                                        index={attIdx}
                                                        mimeType={att.mimeType}
                                                        fileName={att.fileName}
                                                        fallbackUrl={att.url}
                                                        onPreview={(url, name) => {
                                                          // Gallery of every image in the project discussion
                                                          const gallery = projectComments.flatMap((cm) =>
                                                            (cm.attachments || [])
                                                              .filter((a) => a.url && a.mimeType?.startsWith("image/"))
                                                              .map((a) => ({ url: toProxiedUrl(a.url) || a.url, name: a.fileName || "image" }))
                                                          );
                                                          openImagePreview(url, name, gallery);
                                                        }}
                                                      />
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                            
                                            <div className={cn(
                                              "chat-timestamp",
                                              isMe ? "text-right mr-1" : "text-left ml-1"
                                            )}>
                                              {formatMessageTime(c.createdAt)}
                                            </div>
                                          </div>
                                          
                                          {isMe && (
                                            <div className="flex flex-col justify-end pb-1 opacity-40">
                                              <CheckCircle2 className="w-3 h-3 text-blue-500" />
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-6 ml-0 lg:ml-14 relative rounded-2xl border-2 border-border/60 bg-background overflow-visible focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 transition-all shadow-sm">
                        {commentAttachments.length > 0 && (
                          <div className="p-2 border-b bg-muted/10 grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-32 overflow-y-auto">
                            {commentAttachments.map((f, i) => (
                              <div key={i} className="relative rounded-md border border-border/50 bg-background flex flex-col items-center justify-center p-2 text-center h-16 group shadow-xs">
                                <span className="text-[10px] w-full mt-1 truncate font-medium text-muted-foreground">{f.name}</span>
                                <button type="button" onClick={() => setCommentAttachments(prev => prev.filter((_, idx) => idx !== i))} className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full w-4 h-4 flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-[9px] shadow-sm">✕</button>
                              </div>
                            ))}
                          </div>
                        )}
                        <textarea
                          value={commentDraft}
                          onChange={(e) => handleTypingIndicator(e, true)}
                          placeholder="Announce something to the project team..."
                          autoComplete="on"
                          autoCorrect="on"
                          spellCheck="true"
                          className="w-full min-h-[90px] max-h-[300px] border-0 focus:ring-0 resize-y p-4 text-[14px] bg-transparent outline-none placeholder-muted-foreground/60 font-medium"
                        />
                        <div className="flex items-center justify-between p-2 pl-3 bg-muted/20 border-t border-border/40">
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => { const el = document.getElementById("project-comment-attachment-input") as HTMLInputElement; el?.click(); }} className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1.5" title="Attach file">
                              <Paperclip className="w-4 h-4" /> <span className="text-xs font-semibold hidden sm:inline">Attach Files</span>
                            </button>
                            <button type="button" onClick={() => setIsVideoRecorderOpen(true)} className="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors flex items-center gap-1.5" title="Record Video">
                              <Video className="w-4 h-4" /> <span className="text-xs font-semibold hidden sm:inline">Record Video</span>
                            </button>
                            {ROLE_GROUPS.DROPBOX_ALLOWED.includes(currentRole) && (
                              <button type="button" onClick={() => { setDropboxPickerTarget("project"); setIsDropboxPickerOpen(true); }} className="p-2 text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors flex items-center gap-1.5 border border-transparent hover:border-blue-500/20" title="Attach from Dropbox">
                                <DropboxIcon size={14} /> <span className="text-xs font-semibold hidden sm:inline">Dropbox</span>
                              </button>
                            )}
                          </div>
                          <input id="project-comment-attachment-input" type="file" multiple className="hidden" onChange={(e) => { if (e.target.files) { setCommentAttachments(prev => [...prev, ...Array.from(e.target.files!)]); } e.target.value = ''; }} />
                          <Button type="button" onClick={() => void sendComment(true)} disabled={(!commentDraft.trim() && commentAttachments.length === 0) || isSendingComment} size="sm" className="h-9 px-5 rounded-lg font-bold shadow hover:shadow-md transition-all">
                            {isSendingComment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Post Announcement"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="w-full md:w-[320px] lg:w-[360px] bg-muted/10 shrink-0 border-t md:border-t-0 md:border-l border-border/50 overflow-y-auto">
                  <div className="p-6 space-y-7">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2 pb-2 border-b">Project Summary</h3>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-background rounded-xl p-3 border border-border/50 shadow-xs">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Tasks</p>
                        <p className="text-xl font-bold">{selectedProject.tasks.length}</p>
                      </div>
                      <div className="bg-background rounded-xl p-3 border border-border/50 shadow-xs">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Attachments</p>
                        <p className="text-xl font-bold">{selectedProject.attachments?.length || 0}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[12px] font-bold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Project Team</label>
                      <div className="flex flex-col gap-2">
                        {selectedProject.assignees && selectedProject.assignees.length > 0 ? (
                          selectedProject.assignees.map((assignee, idx) => (
                            <div key={idx} className="flex items-center gap-2.5 bg-background border border-border/60 rounded-lg px-3 py-2 shadow-xs transition-colors hover:border-border">
                              <Avatar className="w-7 h-7">
                                <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">{assignee.split(" ").map(n => n ? n[0] : "").join("").toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <span className="text-[13px] font-semibold text-foreground/80">{resolveAssigneeName(assignee)}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-xs text-muted-foreground italic p-4 border border-dashed rounded-lg text-center">No team members assigned</div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">Timeline</label>
                      <div className="bg-background border border-border/60 rounded-xl p-4 space-y-3 shadow-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground flex items-center gap-2"><Calendar className="w-3 h-3" /> Created On</span>
                          <span className="text-xs font-bold">{new Date(selectedProject.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground flex items-center gap-2"><TrendingUp className="w-3 h-3" /> Status</span>
                          <Badge variant="outline" className="text-[10px] font-bold capitalize">{selectedProject.status || "In Planning"}</Badge>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-muted-foreground flex items-center gap-2"><Folder className="w-3 h-3" /> Category</span>
                          <Badge variant="secondary" className="text-[10px] font-bold capitalize bg-primary/10 text-primary border-primary/20">{selectedProject.category || "General"}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>


      {/*Project Expenses */}
      <Dialog open={isCreateExpenseOpen} onOpenChange={setIsCreateExpenseOpen}>
          <DialogContent className="w-[95vw] sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Expense Sheet</DialogTitle>
              <DialogDescription>
                Add items, vendors, and costs for this project.
              </DialogDescription>
            </DialogHeader>

            <CreateExpenseSheet projectId={selectedProject?.id} onClose={() => setIsCreateExpenseOpen(false)} />
          </DialogContent>
        </Dialog>

      {/*Project Expense Dialog */}

      {/*Project Expense List*/}
      <Dialog open={isExpenseListOpen} onOpenChange={setIsExpenseListOpen}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Expense Sheets</DialogTitle>
        </DialogHeader>

        {/* Your Expense List UI here */}
        <ExpenseSheetList projectId={selectedProject?.id} />
      </DialogContent>
    </Dialog>
      {/*Project Expense List */}

      {/* Edit Project Dialog */}
      <Dialog open={isEditProjectOpen} onOpenChange={setIsEditProjectOpen}>
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[620px] max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain rounded-lg pb-6 sm:pb-4">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>Update project details.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingProject) return;
              setIsEditingProject(true);

              const updateProject = async () => {
                try {
                  let logoPayload = undefined;
                  if (editProjectLogoFile) {
                    logoPayload = await new Promise<ProjectLogo>((resolve, reject) => {
                      const reader = new FileReader();
                      reader.onerror = () => reject(new Error("Failed to read project logo"));
                      reader.onload = () => {
                        const url = typeof reader.result === "string" ? reader.result : "";
                        resolve({
                          fileName: editProjectLogoFile.name,
                          url,
                          mimeType: editProjectLogoFile.type,
                          size: editProjectLogoFile.size,
                        });
                      };
                      reader.readAsDataURL(editProjectLogoFile);
                    });
                  }

                  const payload: Partial<Project> = {
                    name: editProjectName,
                    description: editProjectDescription,
                    category: editProjectCategory,
                    socialMedia: editProjectSocialMedia,
                  };
                  if (logoPayload) {
                    payload.logo = logoPayload;
                  }

                  await editProjectMutation.mutateAsync({ id: editingProject.id, payload });

                  setIsEditProjectOpen(false);
                  setEditingProject(null);
                  setEditProjectName("");
                  setEditProjectDescription("");
                  setEditProjectCategory("general");
                  setEditProjectSocialMedia([]);
                  setEditProjectLogoPreview("");
                  setEditProjectLogoFile(null);
                  toast({ title: "Project updated", description: "Project has been updated successfully." });
                } catch (err) {
                  toast({
                    title: "Failed to update project",
                    description: err instanceof Error ? err.message : "Something went wrong",
                    variant: "destructive",
                  });
                } finally {
                  setIsEditingProject(false);
                }
              };

              void updateProject();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Project Name *</label>
                <Input
                  placeholder="Project name"
                  value={editProjectName}
                  onChange={(e) => setEditProjectName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Category</label>
                <div className="flex gap-2">
                  <Select
                    value={editProjectCategory}
                    onValueChange={(val) => {
                      if (val === "__new__") {
                        setProjectCategoryTarget("edit");
                        setIsNewProjectCategoryOpen(true);
                      } else {
                        setEditProjectCategory(val);
                      }
                    }}
                  >
                    <SelectTrigger className="h-10 text-sm flex-1">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56 z-[160]">
                      {allProjectCategories.map((cat) => (
                        <SelectItem key={cat.toLowerCase()} value={cat.toLowerCase()}>
                          {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </SelectItem>
                      ))}
                      <SelectItem value="__new__" className="text-primary font-semibold border-t mt-1 pt-1 cursor-pointer">
                        + Add New Category
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    title="Add New Category"
                    onClick={() => {
                      setProjectCategoryTarget("edit");
                      setIsNewProjectCategoryOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  placeholder="Short project description"
                  className="min-h-[80px]"
                  value={editProjectDescription}
                  onChange={(e) => setEditProjectDescription(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Logo</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => document.getElementById('edit-project-logo-input-manager')?.click()}
                    className="px-3 py-1.5 text-sm border rounded-md hover:bg-muted transition-colors"
                  >
                    Change Logo
                  </button>
                  {editProjectLogoPreview ? (
                    <img src={editProjectLogoPreview} alt="Project Logo" className="w-10 h-10 rounded-md object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-md bg-muted/40 flex items-center justify-center text-xs text-muted-foreground">No logo</div>
                  )}
                </div>
                <input
                  id="edit-project-logo-input-manager"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setEditProjectLogoFile(file);
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setEditProjectLogoPreview(typeof reader.result === "string" ? reader.result : "");
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </div>
              <ProjectSocialMediaSection value={editProjectSocialMedia} onChange={setEditProjectSocialMedia} />
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditProjectOpen(false);
                  setEditingProject(null);
                  setEditProjectName("");
                  setEditProjectDescription("");
                  setEditProjectCategory("general");
                  setEditProjectSocialMedia([]);
                  setEditProjectLogoPreview("");
                  setEditProjectLogoFile(null);
                }}
                disabled={isEditingProject}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isEditingProject || !editProjectName.trim()} className="w-full sm:w-auto gap-2">
                {isEditingProject && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog for Adding New Project Category */}
      <Dialog open={isNewProjectCategoryOpen} onOpenChange={setIsNewProjectCategoryOpen}>
        <DialogContent className="sm:max-w-[420px] z-[200]">
          <DialogHeader>
            <DialogTitle>Add New Project Category</DialogTitle>
            <DialogDescription>
              Enter a name for the new category to assign to this project.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Category Name</label>
              <Input
                placeholder="e.g. Mobile Apps, Real Estate, Marketing"
                value={newProjectCategoryInput}
                onChange={(e) => setNewProjectCategoryInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddNewProjectCategory();
                  }
                }}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter className="flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsNewProjectCategoryOpen(false);
                setNewProjectCategoryInput("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAddNewProjectCategory}
              disabled={!newProjectCategoryInput.trim()}
            >
              Add Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* File Preview Lightbox */}
      <Dialog open={!!previewUrl} onOpenChange={(open) => { if (!open) { setPreviewUrl(null); setPreviewGallery([]); } }}>
        <DialogContent className="max-w-[95vw] w-fit p-0 border-none bg-transparent shadow-none">
          <div className="relative group/preview-modal">
            {previewGallery.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); stepPreview(-1); }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-50 p-2.5 bg-black/50 hover:bg-black/80 backdrop-blur-md rounded-full text-white shadow-lg transition-all hover:scale-110"
                  title="Previous image (←)"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); stepPreview(1); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-50 p-2.5 bg-black/50 hover:bg-black/80 backdrop-blur-md rounded-full text-white shadow-lg transition-all hover:scale-110"
                  title="Next image (→)"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full text-white text-xs font-bold shadow-lg">
                  {previewIdx + 1} / {previewGallery.length}
                </div>
              </>
            )}
            <div className="absolute top-4 right-4 z-50 flex items-center gap-3 opacity-100 sm:opacity-0 sm:group-hover/preview-modal:opacity-100 transition-opacity">
              <button
                onClick={(e) => { e.stopPropagation(); if (previewUrl) void downloadViaUrl(previewUrl, previewName); }}
                className="p-2 bg-black/50 hover:bg-black/70 backdrop-blur-md rounded-full text-white shadow-lg transition-all"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </button>
              <button
                onClick={() => { setPreviewUrl(null); setPreviewGallery([]); }}
                className="p-2 bg-black/50 hover:bg-black/70 backdrop-blur-md rounded-full text-white shadow-lg transition-all"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewUrl && (
              <div className="flex flex-col items-center">
                {previewName.match(/\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i) || previewUrl.startsWith("data:image/") ? (
                  <img 
                    src={previewUrl} 
                    alt={previewName} 
                    className="max-h-[85vh] max-w-full object-contain rounded-lg shadow-2xl" 
                  />
                ) : previewName.match(/\.(mp4|webm|ogg|mov)$/i) || previewUrl.startsWith("data:video/") ? (
                  <video 
                    src={previewUrl} 
                    controls
                    className="max-h-[85vh] max-w-full object-contain rounded-lg shadow-2xl" 
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 sm:p-12 bg-white/5 rounded-2xl border border-white/10 min-w-[260px] sm:min-w-[300px] max-w-full">
                    <FileText className="w-20 h-20 text-white/40 mb-4" />
                    <p className="text-white font-semibold mb-2">{previewName}</p>
                    <p className="text-white/40 text-xs mb-6">Preview not available for this file type</p>
                    <button 
                      onClick={(e) => { e.stopPropagation(); void downloadViaUrl(previewUrl, previewName); }}
                      className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-full font-bold hover:opacity-90 transition-all shadow-lg"
                    >
                      <Download className="w-4 h-4" />
                      Download File
                    </button>
                  </div>
                )}
                <div className="mt-4 px-4 py-2 bg-black/50 backdrop-blur-md rounded-full text-white text-sm font-medium shadow-lg">
                  {previewName}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Comment Confirmation Dialog */}
      <AlertDialog open={!!deletingCommentId} onOpenChange={(open) => !open && setDeletingCommentId(null)}>
        <AlertDialogContent className="w-[95vw] max-w-[95vw] sm:max-w-md rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete comment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this comment. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex flex-col-reverse sm:flex-row gap-2">
            <AlertDialogCancel
              onClick={() => setDeletingCommentId(null)}
              className="w-full sm:w-auto"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDeleteComment()}
              className="gap-2 bg-destructive hover:bg-destructive/90 w-full sm:w-auto"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dropbox File Picker Modal */}
      <DropboxFilePicker
        open={isDropboxPickerOpen}
        onOpenChange={setIsDropboxPickerOpen}
        onSelect={(files) => {
          if (dropboxPickerTarget === "project") {
            setProjectDropboxSelectedFiles((prev) => [...prev, ...files]);
          } else {
            setDropboxSelectedFiles((prev) => [...prev, ...files]);
          }
        }}
        multiple={true}
      />


      {/* Team Lead Reassign Dialog */}
      <Dialog open={isReassignDialogOpen} onOpenChange={setIsReassignDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[550px] max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-8 rounded-xl border-border shadow-2xl pb-6 sm:pb-4">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-xl font-bold tracking-tight">Reassign Task</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Reassign "{reassignTask?.title}" to your team members
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-6">
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">Assignees</label>
              <Popover open={reassignAssigneesOpen} onOpenChange={setReassignAssigneesOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between h-11 border-border/60 hover:border-primary/50 hover:bg-primary/5 transition-all rounded-lg px-4"
                  >
                    <span className="truncate font-medium text-sm">
                      {reassignAssignees.length > 0
                        ? reassignAssignees.join(", ")
                        : "Select assignees"}
                    </span>
                    <ChevronsUpDown className="h-4 w-4 opacity-50 shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 shadow-2xl border-border/40 overflow-hidden" align="start" sideOffset={4}>
                  <Command className="rounded-lg">
                    <CommandInput placeholder="Search team members..." className="h-11" />
                    <CommandList className="max-h-[280px] sm:max-h-[320px] overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain">
                      <CommandEmpty className="py-6 text-sm text-muted-foreground">No team members found.</CommandEmpty>
                      <CommandGroup className="p-1.5">
                        {teamLeadMappings.map((mapping) => (
                          <CommandItem
                            key={mapping.user}
                            value={mapping.user}
                            className="rounded-md h-10 px-3 cursor-pointer"
                            onSelect={() => {
                              setReassignAssignees((prev) =>
                                prev.includes(mapping.user)
                                  ? prev.filter((u) => u !== mapping.user)
                                  : [...prev, mapping.user]
                              );
                            }}
                          >
                            <div className="flex items-center w-full">
                              <div className={cn(
                                "mr-3 flex h-4 w-4 items-center justify-center rounded-sm border border-primary transition-all",
                                reassignAssignees.includes(mapping.user) 
                                  ? "bg-primary text-primary-foreground" 
                                  : "opacity-50"
                              )}>
                                {reassignAssignees.includes(mapping.user) && <Check className="h-3 w-3" />}
                              </div>
                              <span className="font-medium text-sm">{mapping.user}</span>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            {teamLeadMappings.length === 0 && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <p className="text-sm text-destructive font-medium leading-snug">
                  No team members mapped to you. Contact admin to set up team lead mappings.
                </p>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              className="font-bold uppercase tracking-widest text-[11px] h-10 hover:bg-muted"
              onClick={() => {
                setIsReassignDialogOpen(false);
                setReassignTask(null);
                setReassignAssignees([]);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-primary hover:bg-primary/90 font-bold uppercase tracking-widest text-[11px] h-10 px-4 sm:px-8 shadow-lg shadow-primary/20 transition-all active:scale-95"
              onClick={handleReassign}
              disabled={isReassigning || reassignAssignees.length === 0}
            >
              {isReassigning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                  Reassigning...
                </>
              ) : (
                "Reassign Task"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Video Recorder Modal */}
      <VideoRecorderModal
        isOpen={isVideoRecorderOpen}
        onClose={() => setIsVideoRecorderOpen(false)}
        onSave={(file) => setCommentAttachments((prev) => [...prev, file])}
      />

      {/* Global Cost Manager Modal */}
      <Dialog open={costManagerModalOpen} onOpenChange={setCostManagerModalOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-5xl max-h-[90vh] overflow-y-auto rounded-xl p-4 sm:p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Wallet className="h-5 w-5 text-indigo-500" />
              {costManagerModalSheetName}
            </DialogTitle>
            <DialogDescription>
              Attached Cost Sheet Details
            </DialogDescription>
          </DialogHeader>
          <div className="my-4">
            {costManagerModalSheetId && (
              <CostManager sheetId={costManagerModalSheetId} projectName={costManagerModalSheetName} />
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setCostManagerModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectCostSheetLink({ projectId, onOpenSheet }: { projectId: string; onOpenSheet: (id: string, name: string) => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["project-cost-sheet-link", projectId],
    queryFn: () => getProjectCostSheet(projectId),
    enabled: !!projectId,
  });

  if (isLoading) {
    return (
      <div className="px-4 sm:px-6 pb-6 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" /> Checking attached cost sheet...
      </div>
    );
  }

  const sheet = data?.sheet;
  if (!sheet) {
    return (
      <div className="px-4 sm:px-6 pb-6">
        <div className="text-xs text-muted-foreground flex items-center gap-1.5 bg-slate-50 border border-slate-200/60 p-4 rounded-xl">
          <AlertCircle className="h-4 w-4 text-slate-400" />
          <span>No Expense Sheet attached to this project.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 pb-6">
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm hover:border-indigo-200 transition-colors">
        <div className="space-y-0.5">
          <h4 className="font-semibold text-indigo-900 text-sm flex items-center gap-1.5">
            <Wallet className="h-4 w-4 text-indigo-500" />
            Attached Expense Sheet
          </h4>
          <p className="text-xs text-indigo-700/80">{sheet.name}</p>
        </div>
        <Button
          onClick={() => onOpenSheet(sheet.id, sheet.name)}
          className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 px-3 flex items-center gap-1.5"
        >
          <Maximize2 className="h-3.5 w-3.5" /> View Expense Sheet
        </Button>
      </div>
    </div>
  );
}

function TaskCostSheetLink({ taskId, onOpenSheet }: { taskId: string; onOpenSheet: (id: string, name: string) => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["task-cost-sheet-link", taskId],
    queryFn: () => getTaskCostSheet(taskId),
    enabled: !!taskId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground py-1">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" /> Checking attached cost sheet...
      </div>
    );
  }

  const sheet = data?.sheet;
  if (!sheet) {
    return null;
  }

  return (
    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm hover:border-emerald-200 transition-colors my-2">
      <div className="space-y-0.5">
        <h4 className="font-semibold text-emerald-950 text-sm flex items-center gap-1.5">
          <Wallet className="h-4 w-4 text-emerald-600" />
          Attached Expense Sheet
        </h4>
        <p className="text-xs text-emerald-800/80">{sheet.name}</p>
      </div>
      <Button
        onClick={() => onOpenSheet(sheet.id, sheet.name)}
        className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 px-3 flex items-center gap-1.5"
      >
        <Maximize2 className="h-3.5 w-3.5" /> View Expense Sheet
      </Button>
    </div>
  );
}
