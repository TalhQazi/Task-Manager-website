import React, { useMemo, useState, useEffect, useRef } from "react";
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
  MessageSquare,
  RefreshCw,
  TrendingUp,
  PlusCircle,
  Paperclip,
  Layers,
  Maximize2,
  Minimize2,
  Flame,
  Video,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useSocket } from "@/contexts/SocketContext";
import { cn } from "@/lib/manger/utils";
import { apiFetch, toProxiedUrl, updateComment, deleteComment } from "@/lib/manger/api";
import { downloadTaskAttachment, downloadViaUrl } from "@/Employee/lib/api";

import { useTaskBlasterContext } from "@/contexts/TaskBlasterContext";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pagination } from "@/components/Pagination";
import { DropboxIcon, formatBytes } from "@/components/admin/DropboxFilePicker";
import { ProjectSocialMediaSection, ProjectSocialMediaBadges, type ProjectSocialMediaItem } from "@/components/tasks/ProjectSocialMediaSection";
import { ProjectUpperRightCheckmark, ProjectTimerBadge } from "@/components/tasks/ProjectTimerAndActions";
import { useRewards } from "@/contexts/RewardContext";
import FollowUpControlCenter from "@/components/shared/FollowUpControlCenter";
import { VideoRecorderModal } from "@/components/admin/VideoRecorderModal";
import { uploadTaskFileWithChunks } from "@/lib/taskMediaUpload";
import { TaskTimeline } from "@/components/shared/TaskTimeline";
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
  dropboxAttachments?: Array<{
    file_name: string;
    file_type?: string;
    file_size?: number;
    dropbox_file_id: string;
    dropbox_path: string;
    temporary_link?: string;
    created_at?: string;
  }>;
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
}

type TaskComment = {
  id: string;
  taskId: string;
  message: string;
  authorUsername: string;
  authorFullName?: string;
  authorAvatar?: string;
  authorRole?: string;
  createdAt: string;
  attachments?: Array<{
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
    uploadedAt?: string;
  }>;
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
  socialMedia?: ProjectSocialMediaItem[];
  createdByUsername?: string;
  createdAt?: string;
  assignees?: string[];
  logo?: ProjectLogo;
  taskCount?: number;
  status?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  completedByName?: string;
  attachments?: Array<{
    fileName: string;
    url: string;
    mimeType: string;
    size: number;
  }>;
  dropboxAttachments?: Array<{
    file_name: string;
    file_type?: string;
    file_size?: number;
    dropbox_file_id: string;
    dropbox_path: string;
    temporary_link?: string;
    created_at?: string;
  }>;
}

interface ProjectWithTasks extends Project {
  tasks: Task[];
  taskCount?: number;
  status?: string;
}

const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["pending", "in-progress", "completed", "overdue"]),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  location: z.string().optional(),
  assignees: z.array(z.string()).optional().default([]),
});

type CreateTaskValues = z.infer<typeof createTaskSchema>;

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
    executionPriority: t.executionPriority ?? null,
    dueDate: t.dueDate,
    dueTime: t.dueTime,
    location: t.location,
    createdAt: t.createdAt,
    attachmentFileName: extra.attachmentFileName,
    attachmentNote: extra.attachmentNote,
    attachment: extra.attachment,
    attachments: Array.isArray(t.attachments) ? t.attachments : undefined,
    introVideoUrl: (t as any).introVideoUrl,
    startedAt: (t as any).startedAt ?? null,
    firstStartedAt: (t as any).firstStartedAt ?? null,
    startedByName: (t as any).startedByName,
    completedAt: (t as any).completedAt ?? null,
    completedByName: (t as any).completedByName,
    totalTimeSpent: (t as any).totalTimeSpent ?? 0,
  };
}


async function filesToAttachments(files: File[]) {
  if (!files || files.length === 0) return [];
  return Promise.all(
    files.map(async (file) => {
      if (file.size > 2 * 1024 * 1024 || !file.type.startsWith("image/")) {
        return await uploadTaskFileWithChunks(file);
      }
      return await new Promise<{ fileName: string; url: string; mimeType: string; size: number }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.onload = () => {
          resolve({ fileName: file.name, url: typeof reader.result === "string" ? reader.result : "", mimeType: file.type, size: file.size });
        };
        reader.readAsDataURL(file);
      });
    }),
  );
}

const priorityClasses: Record<Task["priority"], string> = {
  low: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  medium: "bg-amber-500/10 text-amber-700 border-amber-500/20",
  high: "bg-rose-500/10 text-rose-700 border-rose-500/20",
};

const statusClasses: Record<Task["status"], string> = {
  pending: "bg-slate-500/10 text-slate-700 border-slate-500/20",
  "in-progress": "bg-blue-500/10 text-blue-700 border-blue-500/20",
  completed: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  overdue: "bg-rose-500/10 text-rose-700 border-rose-500/20",
};

function formatMessageTime(value: string) {
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return value;
  }
}

function renderMessageWithMentions(text: string) {
  if (!text) return null;
  const parts = text.split(/(\s+|@\S+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("@")) {
          return (
            <span
              key={i}
              className="text-primary font-medium bg-primary/10 px-1 py-0.5 rounded cursor-pointer hover:bg-primary/20 transition-colors"
            >
              {part}
            </span>
          );
        }
        return <React.Fragment key={i}>{renderMessageContent(part)}</React.Fragment>;
      })}
    </>
  );
}
function getAttachmentCounts(attachments?: Array<{ url?: string; mimeType?: string; fileName?: string }>, attachment?: { url?: string; mimeType?: string; fileName?: string }) {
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
    setError(false);
    if (logoUrl) {
      setSrc(toProxiedUrl(logoUrl) || logoUrl);
      return;
    }
    if (hasLogo === false) {
      setSrc(null);
      return;
    }
    let cancelled = false;
    apiFetch<{ logo?: { url?: string } }>(`/api/projects/${encodeURIComponent(projectId)}/logo`)
      .then((d) => {
        if (!cancelled) setSrc(toProxiedUrl(d.logo?.url) || d.logo?.url || null);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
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
      {String(projectName || "P").slice(0, 2).toUpperCase()}
    </div>
  );
}

function TaskAttachmentImg({
  taskId,
  index,
  mimeType,
  fileName,
  fallbackUrl,
  onPreview,
}: {
  taskId: string;
  index: number;
  mimeType: string;
  fileName: string;
  fallbackUrl?: string;
  onPreview?: (url: string, name: string) => void;
}) {
  const [src, setSrc] = useState<string | null | undefined>(toProxiedUrl(fallbackUrl) || (fallbackUrl ? fallbackUrl : undefined));

  useEffect(() => {
    if (fallbackUrl) {
      setSrc(toProxiedUrl(fallbackUrl) || fallbackUrl);
      return;
    }
    let cancelled = false;
    apiFetch<{ attachment?: { url?: string } }>(`/api/tasks/${encodeURIComponent(taskId)}/attachments/${index}`)
      .then((d) => {
        if (!cancelled) setSrc(toProxiedUrl(d.attachment?.url) || d.attachment?.url || null);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [taskId, index, fallbackUrl]);

  if (src && mimeType?.startsWith("image/")) {
    return (
      <div className="w-full h-full relative group/task-att cursor-zoom-in" onClick={() => onPreview?.(src, fileName)}>
        <img src={src} alt={fileName} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/task-att:opacity-100 flex items-center justify-center transition-all duration-200">
          <Maximize2 className="w-5 h-5 text-white" />
        </div>
      </div>
    );
  }

  if (src && !mimeType?.startsWith("image/")) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-muted/10">
        <FileText className="w-6 h-6 text-muted-foreground/60 mb-1" />
        <span className="text-[10px] text-muted-foreground/60 truncate w-full px-2 font-medium">{fileName}</span>
      </div>
    );
  }

  if (src === undefined) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Loader2 className="h-4 w-4 animate-spin opacity-20" />
      </div>
    );
  }

  return null;
}

function CommentAttachmentImg({
  taskId,
  projectId,
  commentId,
  index,
  mimeType,
  fileName,
  fallbackUrl,
  onPreview,
}: {
  taskId?: string;
  projectId?: string;
  commentId: string;
  index: number;
  mimeType: string;
  fileName: string;
  fallbackUrl?: string;
  onPreview?: (url: string, name: string) => void;
}) {
  const [src, setSrc] = useState<string | null | undefined>(toProxiedUrl(fallbackUrl) || (fallbackUrl ? fallbackUrl : undefined));

  useEffect(() => {
    if (fallbackUrl) return;
    let cancelled = false;
    const url = taskId
      ? `/api/tasks/${encodeURIComponent(taskId)}/comments/${encodeURIComponent(commentId)}/attachments/${index}`
      : `/api/projects/${encodeURIComponent(String(projectId))}/comments/${encodeURIComponent(commentId)}/attachments/${index}`;

    apiFetch<{ attachment?: { url?: string } }>(url)
      .then((d) => {
        if (!cancelled) setSrc(toProxiedUrl(d.attachment?.url) || d.attachment?.url || null);
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [taskId, projectId, commentId, index, fallbackUrl]);

  const isImage = mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(fileName || "");

  if (src && isImage) {
    return (
      <div className="w-full h-auto flex justify-center relative group/att cursor-zoom-in" onClick={() => onPreview?.(src, fileName)}>
        <img src={src} alt={fileName} className="w-full h-auto max-h-[180px] object-contain rounded-lg" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/att:opacity-100 flex items-center justify-center gap-3 transition-all duration-200 rounded-lg backdrop-blur-[1px]">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPreview?.(src, fileName); }}
            className="p-1.5 bg-white/20 hover:bg-white/35 rounded-full text-white transition-all shadow-md"
            title="Preview"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={async (e) => { e.stopPropagation(); await downloadViaUrl(src, fileName); }}
            className="p-1.5 bg-white/20 hover:bg-white/35 rounded-full text-white transition-all shadow-md"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (src && (mimeType?.startsWith("video/") || fileName.match(/\.(webm|mp4|mov)$/i))) {
    return (
      <div className="w-full h-auto flex justify-center relative rounded-lg bg-black/40 overflow-hidden">
        <video src={src} controls className="w-full h-auto max-h-[180px] rounded-lg" />
      </div>
    );
  }

  if (src && !isImage) {
    return (
      <div className="w-full h-full relative group/att flex flex-col items-center justify-center p-2 text-center bg-muted/10 rounded-lg">
        <FileText className="w-6 h-6 text-muted-foreground/60 mb-1" />
        <span className="text-[10px] text-muted-foreground/60 truncate w-full px-2 font-medium">{fileName}</span>
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/att:opacity-100 flex items-center justify-center gap-3 transition-all duration-200 rounded-lg backdrop-blur-[1px]">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPreview?.(src, fileName); }}
            className="p-1.5 bg-white/20 hover:bg-white/35 rounded-full text-white transition-all shadow-md"
            title="Preview"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={async (e) => { e.stopPropagation(); await downloadViaUrl(src, fileName); }}
            className="p-1.5 bg-white/20 hover:bg-white/35 rounded-full text-white transition-all shadow-md"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (src === undefined) {
    return (
      <div className="w-full h-20 flex items-center justify-center">
        <Loader2 className="h-4 h-4 w-4 animate-spin opacity-10" />
      </div>
    );
  }

  return null;
}

function TaskContributorsList({ assignees }: { assignees: string[] }) {
  const people = (assignees || []).filter(Boolean);
  if (people.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {people.map((name) => (
        <div key={name} className="flex items-center gap-2 rounded-full border border-border/60 px-2 py-1 bg-background">
          <Avatar className="h-6 w-6">
            <AvatarFallback className="text-[10px] font-bold">{String(name).slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium max-w-[120px] sm:max-w-[220px] truncate">{name}</span>
        </div>
      ))}
    </div>
  );
}

export default function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "all";
  const [searchQuery, setSearchQuery] = useState("");
  const [projectSearchQuery, setProjectSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [viewByPriority, setViewByPriority] = useState(false);
  const [projectPage, setProjectPage] = useState(1);
  const [taskPage, setTaskPage] = useState(1);
  const PAGE_SIZE = 25;
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectSocialMedia, setProjectSocialMedia] = useState<ProjectSocialMediaItem[]>([]);
  const projectSubmitLockRef = useRef(false);
  const [projectTasks, setProjectTasks] = useState<CreateProjectTaskDraft[]>([]);
  const [projectLogoFile, setProjectLogoFile] = useState<File | null>(null);
  const [projectLogoPreview, setProjectLogoPreview] = useState("");
  const [projectAttachmentFiles, setProjectAttachmentFiles] = useState<File[]>([]);
  const [projectAttachmentPreviews, setProjectAttachmentPreviews] = useState<string[]>([]);
  const [validationErrors, setValidationErrors] = useState<{ projectName?: string; title?: string; description?: string }>({});

  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isDirectTask, setIsDirectTask] = useState(false);
  const [projectCreationAssigneesOpen, setProjectCreationAssigneesOpen] = useState(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ProjectWithTasks | null>(null);
  const [isLoadingProject, setIsLoadingProject] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [projectCreationAssignees, setProjectCreationAssignees] = useState<string[]>([]);
  const [editSelectedAssignees, setEditSelectedAssignees] = useState<string[]>([]);
  const [editAssigneesOpen, setEditAssigneesOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>("");
  const [isVideoRecorderOpen, setIsVideoRecorderOpen] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [attachmentFilePreviews, setAttachmentFilePreviews] = useState<string[]>([]);

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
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
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentAttachments, setCommentAttachments] = useState<File[]>([]);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [isViewProjectOpen, setIsViewProjectOpen] = useState(false);
  const [projectComments, setProjectComments] = useState<TaskComment[]>([]);
  const [projectCommentsLoading, setProjectCommentsLoading] = useState(false);

  const queryClient = useQueryClient();
  const { triggerBlaster, incrementCompletedCount } = useTaskBlasterContext();
  const { triggerReward } = useRewards();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const { socket } = useSocket();

  const projectsQuery = useQuery({
    queryKey: ["projects", projectPage, projectSearchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: projectPage.toString(),
        limit: "10",
        search: projectSearchQuery,
      });
      const res = await apiFetch<{ items: Project[], totalPages: number }>(`/api/projects?${params.toString()}`);
      return res;
    },
  });

  const tasksQuery = useQuery({
    queryKey: ["tasks", taskPage, projectSearchQuery, statusFilter, priorityFilter, viewByPriority],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: taskPage.toString(),
        limit: PAGE_SIZE.toString(),
        search: projectSearchQuery,
        status: statusFilter,
        priority: priorityFilter,
      });
      if (statusFilter === "all") {
        params.set("excludeCompleted", "true");
      }
      if (viewByPriority) params.set("sort", "priority");
      const res = await apiFetch<{ items: TaskApi[], totalPages: number, total: number }>(`/api/tasks?${params.toString()}`);
      return {
        items: (res.items || []).map(normalizeTask),
        totalPages: res.totalPages,
        totalItems: res.total,
      };
    },
  });

  useEffect(() => { setTaskPage(1); }, [projectSearchQuery, statusFilter, priorityFilter, viewByPriority]);
  useEffect(() => { setProjectPage(1); }, [projectSearchQuery]);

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
      setTasks(projectTasks);
    } catch (err) {
      toast({ title: "Failed to load project", description: err instanceof Error ? err.message : "Something went wrong", variant: "destructive" });
      setSelectedProject(null);
      setTasks([]);
    } finally {
      setIsLoadingProject(false);
    }
  };

  useEffect(() => {
    const viewId = String(searchParams.get("view") || "").trim();
    const projectId = String(searchParams.get("project") || "").trim();
    const searchVal = String(searchParams.get("search") || "").trim();

    if (searchVal) {
      setSearchQuery(searchVal);
      const next = new URLSearchParams(searchParams);
      next.delete("search");
      setSearchParams(next, { replace: true });
    }

    if (projectId) {
      const next = new URLSearchParams(searchParams);
      next.delete("project");
      setSearchParams(next, { replace: true });
      void loadProject(projectId);
      return;
    }

    if (!viewId) return;
    if (isViewOpen || isEditOpen || isDeleteOpen || isCreateOpen) return;

    const match = tasks.find((t) => String(t.id) === viewId);
    if (match) {
      openView(match);
      const next = new URLSearchParams(searchParams);
      next.delete("view");
      setSearchParams(next, { replace: true });
    } else {
      apiFetch<{ item: TaskApi }>(`/api/tasks/${encodeURIComponent(viewId)}`)
        .then((res) => {
          if (res.item) {
            openView(normalizeTask(res.item));
            const next = new URLSearchParams(searchParams);
            next.delete("view");
            setSearchParams(next, { replace: true });
          }
        })
        .catch(() => {});
    }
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
    const byName = new Map(employees.map((e) => [e.name.toLowerCase(), e.name]));
    return (val: string): string => {
      const v = (val || "").trim();
      return byEmail.get(v.toLowerCase()) || byName.get(v.toLowerCase()) || v;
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
    location: "",
    attachmentFileName: "",
    attachmentNote: "",
    introVideoUrl: "",
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: CreateTaskValues }) => {
      const res = await apiFetch<{ item: TaskApi }>(`/api/tasks/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      return normalizeTask(res.item);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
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
      const res = await apiFetch<{ id: string; status: string }>(`/api/projects/${projectId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      return res;
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      if (selectedProject && selectedProject.id === variables.projectId) {
        setSelectedProject({ ...selectedProject, status: variables.status });
      }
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
      location: "",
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
    setProjectSocialMedia([]);
    setProjectTasks([]);
    setProjectLogoFile(null);
    setProjectLogoPreview("");
    setProjectAttachmentFiles([]);
    setProjectAttachmentPreviews([]);
    setValidationErrors({});
    setFormData({
      title: "",
      description: "",
      priority: "medium",
      status: "pending",
      dueDate: "",
      dueTime: "",
      location: "",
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

    const attachments = attachmentFiles.length > 0 ? await filesToAttachments(attachmentFiles) : [];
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
      location: "",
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
        ? await new Promise<ProjectLogo>((resolve, reject) => {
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
        })
        : undefined;

      const tasksToCreate: CreateProjectTaskDraft[] =
        projectTasks.length > 0 ? projectTasks : [draftFromForm(undefined)];

      const projectAttachments =
        projectAttachmentFiles.length > 0 ? await filesToAttachments(projectAttachmentFiles) : [];

      const payload: CreateProjectPayload & { assignees?: string[]; logo?: ProjectLogo } = {
        name: projectName.trim(),
        description,
        socialMedia: projectSocialMedia,
        assignees: projectCreationAssignees,
        logo: projectLogo,
        attachments: projectAttachments,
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

      const taskPayload: Partial<Task> = {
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
      };

      // Only add projectId if not a direct task
      if (!isDirectTask && selectedProject) {
        taskPayload.projectId = selectedProject.id;
      }

      await apiFetch("/api/tasks", {
        method: "POST",
        body: JSON.stringify(taskPayload),
      });

      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      if (!isDirectTask && selectedProject?.id) {
        void loadProject(selectedProject.id);
      }

      setIsCreating(false);
      setIsCreateTaskOpen(false);
      setIsDirectTask(false);
      setFormData({
        title: "",
        description: "",
        priority: "medium",
        status: "pending",
        dueDate: "",
        dueTime: "",
        location: "",
        attachmentFileName: "",
    attachmentNote: "",
    introVideoUrl: "",
      });
      setSelectedAssignees([]);
      setAttachmentFile(null);
      setAttachmentFiles([]);
      setAttachmentFilePreviews([]);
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

  const loadProjectComments = async (projectId: string) => {
    try {
      setProjectCommentsLoading(true);
      setCommentError(null);
      const res = await apiFetch<{ items: TaskComment[] }>(`/api/projects/${encodeURIComponent(projectId)}/comments`);
      setProjectComments(Array.isArray(res.items) ? res.items : []);
      setIsViewProjectOpen(true);
    } catch (err) {
      setCommentError("Failed to load project activity");
    } finally {
      setProjectCommentsLoading(false);
    }
  };

  const sendComment = async (isProject = false) => {
    const id = isProject ? selectedProject?.id : selectedTask?.id;
    if (!id) return;

    const msg = commentDraft.trim();
    if (!msg && commentAttachments.length === 0) return;

    try {
      setIsSendingComment(true);
      setCommentError(null);

      const endpoint = isProject
        ? `/api/projects/${encodeURIComponent(id)}/comments`
        : `/api/tasks/${encodeURIComponent(id)}/comments`;

      const processedAttachments = await Promise.all(
        commentAttachments.map(
          (file) =>
            new Promise<{ fileName: string; mimeType: string; size: number; url: string }>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                resolve({
                  fileName: file.name,
                  mimeType: file.type,
                  size: file.size,
                  url: reader.result as string,
                });
              };
              reader.onerror = reject;
              reader.readAsDataURL(file);
            })
        )
      );

      const res = await apiFetch<{ item: TaskComment }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ message: msg, attachments: processedAttachments }),
      });

      if (isProject) {
        setProjectComments((prev) => [...prev, res.item]);
      } else {
        setComments((prev) => [...prev, res.item]);
      }

      setCommentDraft("");
      setCommentAttachments([]);

      // Smooth scroll to bottom
      setTimeout(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
      }, 100);

    } catch (e) {
      setCommentError(e instanceof Error ? e.message : "Failed to send message");
    } finally {
      setIsSendingComment(false);
    }
  };

  // Real-time task comments via SocketContext
  useEffect(() => {
    if (!socket || !selectedTask) return;
    const taskId = selectedTask.id;

    socket.emit("join-task", taskId);

    const handleConnect = () => socket.emit("join-task", taskId);
    socket.on("connect", handleConnect);

    const handleNewComment = (comment: TaskComment) => {
      if (comment.taskId !== taskId) return;
      setComments(prev => {
        if (prev.find(c => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
      setTimeout(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
      }, 100);
    };

    socket.on("new-comment", handleNewComment);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("new-comment", handleNewComment);
      socket.emit("leave-task", taskId);
    };
  }, [socket, selectedTask?.id]);

  // Real-time project comments via SocketContext
  useEffect(() => {
    if (!socket || !selectedProject) return;
    const projectId = selectedProject.id;

    socket.emit("join-project", projectId);

    const handleConnect = () => socket.emit("join-project", projectId);
    socket.on("connect", handleConnect);

    const handleNewProjectComment = (comment: TaskComment) => {
      setProjectComments(prev => {
        if (prev.find(c => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
    };

    socket.on("new-project-comment", handleNewProjectComment);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("new-project-comment", handleNewProjectComment);
      socket.emit("leave-project", projectId);
    };
  }, [socket, selectedProject?.id]);

  const handleCloseProject = async (projectId: string) => {
    try {
      await apiFetch(`/api/projects/${encodeURIComponent(projectId)}/close`, {
        method: "POST",
      });
      toast({
        title: "Project Closed",
        description: "The project and all its tasks have been marked as completed.",
      });
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      setIsViewProjectOpen(false);
      setSelectedProject(null);
    } catch (err) {
      toast({
        title: "Failed to close project",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
    }
  };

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
          priority: normalized.priority,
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

  const onEditTask = (values: CreateTaskValues) => {
    if (!selectedTask) return;
    const previousStatus = selectedTask.status;

    updateTaskMutation.mutate(
      { id: selectedTask.id, payload: { ...values, assignees: editSelectedAssignees } },
      {
        onSuccess: () => {
          setIsEditOpen(false);
          setEditSelectedAssignees([]);
          toast({
            title: "Task updated",
            description: "Task has been updated.",
          });

          // Trigger TaskBlaster & Reward System when task is marked as completed via edit
          if (values.status === "completed" && previousStatus !== "completed") {
            const taskForBlaster = {
              id: selectedTask.id,
              title: selectedTask.title,
              priority: values.priority,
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
          });
        },
      },
    );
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

  const sourceTasks = selectedProject ? selectedProject.tasks : tasks;

  const filteredTasks = useMemo(() => {
    if (!selectedProject) return sourceTasks; // already filtered & paginated server-side
    return sourceTasks.filter((task) => {
      const assigneesText = Array.isArray(task.assignees) ? task.assignees.join(" ") : "";
      const matchesSearch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        assigneesText.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all"
        ? String(task.status || "").toLowerCase() !== "completed"
        : String(task.status || "").toLowerCase() === statusFilter.toLowerCase();
      const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [sourceTasks, searchQuery, statusFilter, priorityFilter, selectedProject]);

  const filteredProjects = projects; // filtering handled server-side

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
                // Clear both project list search and in-project task search when returning
                setProjectSearchQuery("");
                setSearchQuery("");
                setTaskPage(1);
              }}>
                Back to Projects
              </Button>
              <Button className="gap-2" onClick={() => setIsCreateTaskOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Task
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <div className="relative flex-1 min-w-0 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
          <Input
            placeholder={selectedProject ? "Search tasks in this project..." : "Search projects, tasks, or assignee..."}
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
        <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:pb-0">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] sm:w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[140px] sm:w-[140px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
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
            View by Priority
          </Button>
        </div>
      </div>

      {selectedProject ? (
        <div className="bg-card rounded-xl border border-border shadow-card p-4 mb-4">
          <div className="flex items-start gap-3">
            {selectedProject.logo?.url ? (
              <img src={selectedProject.logo.url} alt={`${selectedProject.name} logo`} className="w-12 h-12 rounded-md object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-md bg-muted/40 flex items-center justify-center text-xs text-muted-foreground">Logo</div>
            )}
            <div>
              <h2 className="font-semibold text-lg">Project: {selectedProject.name}</h2>
              <p className="text-sm text-muted-foreground">{selectedProject.description || "No description"}</p>
              <p className="text-xs text-muted-foreground mt-1">{selectedProject.assignees && selectedProject.assignees.length > 0 ? selectedProject.assignees.map(resolveAssigneeName).join(", ") : "No assignees"}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground mt-3">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {(tasksQuery.data?.items.length ?? 0) > 0 ? tasksQuery.data?.items.length : (selectedProject.tasks?.length || 0)} tasks</span>
              {(() => {
                const { images, files } = getAttachmentCounts(selectedProject.attachments);
                return (images > 0 || files > 0) && (
                  <div className="flex items-center gap-3 border-l pl-3 border-border/40">
                    {images > 0 && <span className="flex items-center gap-1 text-primary"><Paperclip className="w-3 h-3" /> {images} Image{images !== 1 ? "s" : ""}</span>}
                    {files > 0 && <span className="flex items-center gap-1 text-indigo-600"><FileText className="w-3 h-3" /> {files} File{files !== 1 ? "s" : ""}</span>}
                  </div>
                );
              })()}
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-[10px] font-black uppercase tracking-wider gap-1.5 hover:bg-primary/5 hover:text-primary transition-all rounded-full border-primary/20"
                onClick={() => void loadProjectComments(selectedProject.id)}
              >
                <TrendingUp className="w-3 h-3" /> Project activity
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <Select value={selectedProject.status || "No status"} onValueChange={(value) => {
                updateProjectStatusMutation.mutate({ projectId: selectedProject.id, status: value }, {
                  onSuccess: () => {
                    setSelectedProject({ ...selectedProject, status: value });
                  }
                });
              }}>
                <SelectTrigger className="w-[120px] h-8 font-bold text-[10px] uppercase">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="font-bold">
                  <SelectItem value="No tasks">No tasks</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
              <span>{selectedProject.createdAt ? new Date(selectedProject.createdAt).toLocaleDateString() : ""}</span>
            </div>
          </div>
          {selectedProject.socialMedia && selectedProject.socialMedia.length > 0 && (
            <div className="mt-2">
              <ProjectSocialMediaBadges socialMedia={selectedProject.socialMedia} />
            </div>
          )}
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
        </div>
      ) : (
        <>
          {(activeTab === "all" || activeTab === "projects") && (
            <div className="bg-card rounded-xl border border-border shadow-card p-4 mb-4">
              <h2 className="font-semibold text-lg mb-3">Projects</h2>
              {projectsQuery.isLoading ? (
                <p className="text-muted-foreground">Loading projects...</p>
              ) : projectsQuery.isError ? (
                <p className="text-destructive">Failed to load projects</p>
              ) : projects.length === 0 ? (
                <p className="text-muted-foreground">No projects found. Create one to begin.</p>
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
                          role="button"
                          tabIndex={0}
                          onClick={() => void loadProject(project.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              void loadProject(project.id);
                            }
                          }}
                          className="relative text-left p-3 sm:p-4 rounded-lg border border-border hover:border-primary transition bg-card shadow-sm hover:shadow-card cursor-pointer"
                        >
                          <div className="absolute top-2 right-2 z-10">
                            <ProjectUpperRightCheckmark status={project.status} />
                          </div>
                          <div className="flex items-center gap-2 mb-2 pr-8">
                            <span className="flex-shrink-0 text-xs font-bold text-muted-foreground w-5 text-right">{projectNumber}.</span>
                            <ProjectLogoImg projectId={project.id} projectName={project.name} logoUrl={project.logo?.url} hasLogo={project.logo?.hasLogo} />
                            <div className="min-w-0">
                              <p className="font-medium truncate">{project.name}</p>
                              <p className="text-xs text-muted-foreground truncate">{project.description || "No description"}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                            <span className="truncate">{assigneeList.length > 0 ? assigneeList.join(", ") : "No assignees"}</span>
                            <div className="flex items-center gap-2">
                              <span className="ml-2 flex-shrink-0">{taskNum} task{taskNum === 1 ? "" : "s"}</span>
                              {(() => {
                                const { images, files } = getAttachmentCounts(project.attachments);
                                return (images > 0 || files > 0) && (
                                  <div className="flex items-center gap-1.5 border-l pl-1.5 border-border/40">
                                    {images > 0 && <span className="text-primary/70"><Paperclip className="w-2.5 h-2.5" /></span>}
                                    {files > 0 && <span className="text-indigo-600/70"><FileText className="w-2.5 h-2.5" /></span>}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs border-t border-border/40 pt-2 mt-1 gap-1.5 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge className="capitalize text-[10px]" variant="outline">{project.status || "No tasks"}</Badge>
                              <ProjectTimerBadge
                                status={project.status}
                                startedAt={project.startedAt}
                                completedAt={project.completedAt}
                                createdAt={project.createdAt}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProject({ ...project, tasks: [] });
                                void loadProjectComments(project.id);
                              }}
                              className="text-primary font-black text-[9px] uppercase tracking-widest hover:underline flex items-center gap-1 bg-primary/5 px-2 py-0.5 rounded-full"
                            >
                              <MessageSquare className="w-2.5 h-2.5" /> Activity
                            </button>
                            <span className="text-[10px] text-muted-foreground/60 font-bold">
                              {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : ""}
                            </span>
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
          <div className="bg-card rounded-xl border border-border shadow-card p-4 mb-4">
            <h2 className="font-semibold text-lg mb-3">Tasks</h2>
            {tasksQuery.isLoading ? (
              <p className="text-muted-foreground">Loading tasks...</p>
            ) : tasksQuery.isError ? (
              <p className="text-destructive">Failed to load tasks</p>
            ) : tasks.filter(t => !t.projectId).length === 0 ? (
              <p className="text-muted-foreground">No standalone tasks found. Create one to begin.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {tasks.filter(t => !t.projectId).map((task) => {
                  const assigneeList = Array.isArray(task.assignees) && task.assignees.length > 0
                    ? task.assignees.map(resolveAssigneeName)
                    : [];

                  return (
                    <button
                      key={task.id}
                      onClick={() => {
                        openView(task);
                      }}
                      className="text-left p-3 sm:p-4 rounded-lg border border-border hover:border-primary transition bg-card shadow-sm hover:shadow-card"
                    >
                      <div className="mb-2">
                        <p className="font-medium truncate text-sm">
                          <span className="text-primary mr-1.5">{task.taskNumber || ((taskPage - 1) * PAGE_SIZE + tasks.indexOf(task) + 1)}.</span>
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{task.description || "No description"}</p>
                      </div>

                      {/* Attachment Summary */}
                      {(() => {
                        const { images, files } = getAttachmentCounts(task.attachments, task.attachment);
                        return (images > 0 || files > 0) && (
                          <div className="flex items-center gap-1.5 py-1 px-2 bg-primary/5 border border-primary/10 rounded-md w-fit mb-2">
                            <Paperclip className="h-3 w-3 text-primary" />
                            <span className="text-[10px] font-bold text-primary uppercase tracking-tight">
                              {[
                                images > 0 && `${images} image${images !== 1 ? "s" : ""}`,
                                files > 0 && `${files} file${files !== 1 ? "s" : ""}`
                              ].filter(Boolean).join(", ")}
                            </span>
                          </div>
                        );
                      })()}

                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                        <span className="truncate">{assigneeList.length > 0 ? assigneeList.join(", ") : "Unassigned"}</span>
                      </div>

                      <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                        <div className="flex gap-1">
                          <Badge className="capitalize" variant="outline" style={{
                            backgroundColor: task.priority === 'high' ? 'rgb(239, 68, 68)' : task.priority === 'medium' ? 'rgb(234, 179, 8)' : 'rgb(34, 197, 94)',
                            color: 'white'
                          }}>
                            {task.priority}
                          </Badge>
                          <Badge className="capitalize" variant="outline">
                            {task.status}
                          </Badge>
                        </div>
                        <span className="text-muted-foreground">
                          {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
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
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Project Name *</label>
                <Input
                  placeholder="Project name"
                  value={projectName}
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

              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Project Description</label>
                <div className="flex flex-col sm:flex-row gap-3 items-end">
                  <div className="flex-1 w-full">
                    <Textarea
                      placeholder="Short project description"
                      className="min-h-[80px] w-full resize-y"
                      value={projectDescription}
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
                  aria-label="Upload project logo"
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
                        const el = document.getElementById("project-photos-input-employee") as HTMLInputElement | null;
                        el?.click();
                      }}
                    >
                      + Add Photo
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
                  </div>
                  <input
                    id="project-photos-input-employee"
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    aria-label="Upload project photos"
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
                    aria-label="Upload project attachments"
                    onChange={async (e) => {
  const files = Array.from(e.target.files ?? []);
  if (!files.length) return;
  const processedFiles = files; // In manager/employee we skip resize to maintain original logic unless needed
  const previews = await Promise.all(processedFiles.map(file => new Promise((resolve) => {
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
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command className="custom-scrollbar">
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
                                setProjectCreationAssigneesOpen(false);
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
        if (!open) setIsDirectTask(false);
      }}>
        <DialogContent className="w-[95vw] sm:max-w-[620px] max-h-[85dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain pb-6 sm:pb-4">
          <DialogHeader>
            <DialogTitle>{isDirectTask ? "Create Standalone Task" : "Create Task"}</DialogTitle>
            <DialogDescription>
              {isDirectTask
                ? "Create a new standalone task without a project."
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
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-medium">Task Title *</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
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
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Task Attachments</label>
              <div className="space-y-2">
                <button
                  type="button"
                  className="py-2 px-3 border border-border rounded-md text-sm hover:bg-muted w-full"
                  onClick={() => {
                    const el = document.getElementById("task-attachments-input") as HTMLInputElement | null;
                    el?.click();
                  }}
                >
                  + Add Files/Images
                </button>
                <input
                  id="task-attachments-input"
                  type="file"
                  accept="*"
                  multiple
                  className="hidden"
                  aria-label="Upload task attachments"
                  onChange={async (e) => {
  const files = Array.from(e.target.files ?? []);
  if (!files.length) return;
  const processedFiles = files; // In manager/employee we skip resize to maintain original logic unless needed
  const previews = await Promise.all(processedFiles.map(file => new Promise((resolve) => {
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
                          className="absolute top-0 right-0 bg-destructive/90 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                        >
                          ✕
                        </button>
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
                      <Badge variant="outline" className={cn("text-[10px] h-5 uppercase tracking-wider font-extrabold px-2 shadow-sm rounded-full", priorityClasses[selectedTask.priority])}>
                        {selectedTask.priority} Priority
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-semibold tracking-tight">• {selectedTask.id.slice(-6).toUpperCase()}</span>
                    </div>
                    <DialogTitle className="text-xl sm:text-2xl font-black truncate leading-tight tracking-tight text-foreground">{selectedTask.title}</DialogTitle>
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

              <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-background">
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-background">
                  <div className="p-4 sm:p-8 space-y-10 max-w-4xl mx-auto">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-muted-foreground/80">
                        <FileText className="w-4 h-4" />
                        <h4 className="text-[12px] font-bold uppercase tracking-widest">Description</h4>
                      </div>
                      <div className="bg-muted/10 border border-border/40 rounded-2xl p-5 sm:p-6 shadow-sm">
                        <p className="text-[15px] leading-relaxed text-foreground/90 whitespace-pre-wrap font-medium">
                          {selectedTask.description || <span className="text-muted-foreground/50 italic">No description provided.</span>}
                        </p>
                      </div>
                    </div>

                    {/* Task Video */}
                    {selectedTask.introVideoUrl && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 text-muted-foreground/80">
                          <Video className="w-4 h-4" />
                          <h4 className="text-[12px] font-bold uppercase tracking-widest">Video</h4>
                        </div>
                        {/youtube\.com|youtu\.be|vimeo\.com/i.test(selectedTask.introVideoUrl) ? (
                          <Button variant="outline" size="sm" className="gap-2" onClick={() => window.open(selectedTask.introVideoUrl, "_blank")}>
                            <Video className="w-4 h-4" /> Watch Video
                          </Button>
                        ) : (
                          <video
                            src={toProxiedUrl(selectedTask.introVideoUrl) || selectedTask.introVideoUrl}
                            controls
                            className="w-full max-h-[320px] object-contain rounded-2xl border border-border/60 bg-black"
                          />
                        )}
                      </div>
                    )}

                    {/* Task Start/Close Timeline */}
                    <TaskTimeline task={selectedTask} />

                    {/* Attachments Deck */}
                    {(() => {
                      const taskAttachmentsList = (Array.isArray(selectedTask.attachments) && selectedTask.attachments.length > 0)
                        ? selectedTask.attachments
                        : (selectedTask.attachment?.fileName || selectedTask.attachment?.url)
                          ? [selectedTask.attachment]
                          : [];
                      const hasTaskAtts = taskAttachmentsList.length > 0;
                      const hasProjAtts = Boolean(selectedProject?.attachments?.length);
                      if (!hasTaskAtts && !hasProjAtts) return null;

                      return (
                        <div className="space-y-5">
                          <div className="flex items-center gap-2 text-muted-foreground/80">
                            <Paperclip className="w-4 h-4" />
                            <h4 className="text-[12px] font-bold uppercase tracking-widest">Shared Assets</h4>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                            {/* Task Specific Attachments */}
                            {taskAttachmentsList.map((att, idx) => {
                              const proxied = toProxiedUrl(att.url) || att.url || "";
                              const isSingle = !selectedTask.attachments?.length;
                              const attIndex = isSingle ? -1 : idx;
                              return (
                                <div key={`task-att-${idx}`} className="relative group rounded-xl overflow-hidden border border-border/60 bg-background shadow-xs hover:shadow-lg transition-all transform hover:-translate-y-1 cursor-zoom-in" onClick={() => {
                                  if (proxied) {
                                    setPreviewUrl(proxied);
                                    setPreviewName(att.fileName || "Attachment");
                                  }
                                }}>
                                  <TaskAttachmentImg taskId={selectedTask.id} index={attIndex} mimeType={att.mimeType} fileName={att.fileName} fallbackUrl={att.url} onPreview={(url, name) => { setPreviewUrl(toProxiedUrl(url) || url); setPreviewName(name); }} />
                                  <div className="p-2.5 border-t text-[11px] font-bold truncate bg-card/50 backdrop-blur-sm text-muted-foreground">{att.fileName}</div>
                                  <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px]">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (proxied) setPreviewUrl(proxied);
                                        setPreviewName(att.fileName || "Attachment");
                                      }}
                                      className="bg-primary text-primary-foreground p-2 rounded-full shadow-lg hover:scale-110 transition-transform"
                                      title="Preview"
                                    >
                                      <Maximize2 className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        try {
                                          await downloadTaskAttachment(selectedTask.id, attIndex, att.fileName || "attachment");
                                        } catch {
                                          if (att.url) await downloadViaUrl(att.url, att.fileName || "attachment");
                                        }
                                      }}
                                      className="bg-primary text-primary-foreground p-2 rounded-full shadow-lg hover:scale-110 transition-transform"
                                      title="Download"
                                    >
                                      <Download className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}

                            {/* Project Attachments */}
                            {selectedProject?.attachments?.map((att, idx) => {
                              const proxied = toProxiedUrl(att.url) || att.url || "";
                              return (
                                <div key={`proj-att-${idx}`} className="relative group rounded-xl overflow-hidden border border-primary/20 bg-primary/5 shadow-xs hover:shadow-lg transition-all transform hover:-translate-y-1 cursor-zoom-in" onClick={() => {
                                  if (proxied) {
                                    setPreviewUrl(proxied);
                                    setPreviewName(att.fileName || "Attachment");
                                  }
                                }}>
                                  <div className="absolute top-2 left-2 z-10"><Badge className="text-[8px] h-4 bg-primary text-white font-black border-none px-1.5 uppercase">Project</Badge></div>
                                  {(att.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(att.fileName || "")) && proxied ? (
                                    <img src={proxied} alt={att.fileName} className="w-full h-24 object-cover" />
                                  ) : (
                                    <div className="w-full h-24 flex items-center justify-center bg-muted/20"><FileText className="h-8 w-8 text-muted-foreground/40" /></div>
                                  )}
                                  <div className="p-2.5 border-t text-[11px] font-bold truncate bg-white/40 backdrop-blur-sm text-primary/70">{att.fileName}</div>
                                  <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); if (proxied) setPreviewUrl(proxied); setPreviewName(att.fileName || "Attachment"); }}
                                      className="p-2 bg-primary text-primary-foreground rounded-full shadow-lg hover:scale-110 transition-transform"
                                      title="Preview"
                                    >
                                      <Maximize2 className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        if (att.url) await downloadViaUrl(att.url, att.fileName || "Attachment");
                                      }}
                                      className="p-2 bg-primary text-primary-foreground rounded-full shadow-lg hover:scale-110 transition-transform"
                                      title="Download"
                                    >
                                      <Download className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {selectedTask.attachmentNote && <p className="text-[11px] font-medium text-muted-foreground bg-muted/20 p-3 rounded-lg border border-dashed border-border/60 flex items-start gap-2"><AlertCircle className="w-3.5 h-3.5 mt-0.5" /> {selectedTask.attachmentNote}</p>}
                        </div>
                      );
                    })()}

                        {/* Dropbox Attachments (View-only for employees) */}
                        {((selectedTask as any).dropboxAttachments?.length > 0 || (selectedProject as any)?.dropboxAttachments?.length > 0) && (
                          <div className="space-y-3 mt-4">
                            <div className="flex items-center gap-2 text-blue-500">
                              <DropboxIcon size={14} />
                              <h5 className="text-[11px] font-bold uppercase tracking-widest">Dropbox Files</h5>
                            </div>
                            <div className="space-y-2">
                              {(selectedTask as any).dropboxAttachments?.map((dbf: any, idx: number) => (
                                <a
                                  key={`task-dbx-${idx}`}
                                  href={dbf.temporary_link || `https://www.dropbox.com/home${dbf.dropbox_path}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-3 bg-blue-500/5 border border-blue-200/60 rounded-xl px-4 py-3 hover:bg-blue-500/10 transition-colors group"
                                >
                                  <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
                                  <span className="flex-1 text-sm font-semibold text-foreground truncate">{dbf.file_name}</span>
                                  {dbf.file_size > 0 && <span className="text-xs text-muted-foreground">{formatBytes(dbf.file_size)}</span>}
                                  <Download className="w-4 h-4 text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </a>
                              ))}
                              {(selectedProject as any)?.dropboxAttachments?.map((dbf: any, idx: number) => (
                                <a
                                  key={`proj-dbx-${idx}`}
                                  href={dbf.temporary_link || `https://www.dropbox.com/home${dbf.dropbox_path}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 hover:bg-primary/10 transition-colors group"
                                >
                                  <Badge className="text-[8px] h-4 bg-primary text-white font-black border-none px-1.5 uppercase flex-shrink-0">Project</Badge>
                                  <DropboxIcon size={12} />
                                  <span className="flex-1 text-sm font-semibold text-foreground truncate">{dbf.file_name}</span>
                                  {dbf.file_size > 0 && <span className="text-xs text-muted-foreground">{formatBytes(dbf.file_size)}</span>}
                                  <Download className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                    {/* Activity Feed */}
                    <div className="pt-6 border-t border-border/60">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
                        <h4 className="text-[13px] font-bold text-foreground/70 uppercase tracking-widest flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-primary" /> Activity Feed
                        </h4>
                        <div className="flex items-center gap-3">
                          <label className="text-[10px] font-bold text-muted-foreground/60 uppercase flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={autoRefreshEnabled} onChange={(e) => setAutoRefreshEnabled(e.target.checked)} className="rounded border-border/60 text-primary focus:ring-primary" /> Auto Update
                          </label>
                          <Button type="button" variant="ghost" size="sm" onClick={() => { if (selectedTask) void loadComments(selectedTask.id); }} disabled={commentsLoading} className="h-8 px-3 text-[11px] font-bold gap-1.5 hover:bg-muted/80 rounded-full transition-all">
                            <RefreshCw className={cn("w-3 h-3", commentsLoading && "animate-spin")} /> Refresh
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-8 lg:ml-4" ref={chatContainerRef}>
                        {commentsLoading && comments.length === 0 ? (
                          <div className="flex flex-col items-center justify-center p-12 space-y-3"><Loader2 className="h-8 w-8 animate-spin text-primary/40" /><p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Loading discussions...</p></div>
                        ) : comments.length === 0 ? (
                          <div className="text-center p-12 border-2 border-dashed border-border/40 rounded-3xl bg-muted/5 flex flex-col items-center">
                            <div className="w-14 h-14 bg-background rounded-full flex items-center justify-center shadow-inner mb-4 border border-border/50"><MessageSquare className="h-6 w-6 text-muted-foreground/30" /></div>
                            <p className="text-sm font-bold text-foreground/60">No activity yet</p>
                            <p className="text-[11px] text-muted-foreground/60 font-medium mt-1">Be the first to leave a comment or update</p>
                          </div>
                        ) : (
                          <div className="space-y-8 relative">
                            <div className="absolute left-4.5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/10 via-primary/5 to-transparent"></div>
                            {comments.map((c) => (
                              <div key={c.id} className="flex gap-4 group relative">
                                <Avatar className="w-10 h-10 border-2 border-background shadow-md flex-shrink-0 z-10 overflow-hidden ring-4 ring-muted/10">
                                  {c.authorAvatar ? (
                                    <img src={toProxiedUrl(c.authorAvatar) || c.authorAvatar} alt="avatar" className="w-full h-full object-cover" />
                                  ) : (
                                    <AvatarFallback className="text-xs bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-black uppercase tracking-tighter">
                                      {(c.authorFullName || c.authorUsername || "U").split(" ").map((n: string) => n ? n[0] : "").join("").toUpperCase()}
                                    </AvatarFallback>
                                  )}
                                </Avatar>
                                <div className="flex-1 space-y-2 min-w-0 bg-card p-4 rounded-2xl border border-border/60 ml-2 group-hover:border-primary/20 transition-all shadow-xs group-hover:shadow-md">
                                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between flex-wrap">
                                    <div className="flex items-center gap-2">
                                      <span className="font-black text-[13px] text-foreground tracking-tight">{c.authorFullName || c.authorUsername}</span>
                                      {c.authorRole && <Badge variant="secondary" className="text-[9px] h-4 font-black bg-muted/50 text-muted-foreground uppercase px-1 border-none">{c.authorRole}</Badge>}
                                      <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-tight">{formatMessageTime(c.createdAt)}</span>
                                    </div>
                                  </div>
                                  <div className="text-[14px] leading-relaxed text-foreground/90 font-medium whitespace-pre-wrap break-words">
                                    {renderMessageWithMentions(c.message)}
                                  </div>

                                  {/* Comment Attachments */}
                                  {c.attachments && c.attachments.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-dashed border-border/50">
                                      {c.attachments.map((att, attIdx) => (
                                        <div key={attIdx} className="relative rounded-xl overflow-hidden border border-border/50 bg-background shadow-xs group/att aspect-square flex flex-col items-center justify-center cursor-pointer">
                                          <CommentAttachmentImg
                                            taskId={selectedTask.id}
                                            commentId={c.id}
                                            index={attIdx}
                                            mimeType={att.mimeType}
                                            fileName={att.fileName}
                                            fallbackUrl={att.url}
                                            onPreview={(url, name) => { setPreviewUrl(url); setPreviewName(name); }}
                                          />
                                          <div className="p-1 px-2 text-[9px] w-full text-center font-bold text-muted-foreground/70 truncate border-t bg-muted/10">{att.fileName}</div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Composer */}
                      <div className="mt-10 ml-0 lg:ml-16 sticky bottom-0 z-20">
                        <div className="relative rounded-3xl border-2 border-border/60 bg-background/80 backdrop-blur-xl overflow-visible focus-within:border-primary/40 focus-within:ring-8 focus-within:ring-primary/5 transition-all shadow-2xl">
                          {commentAttachments.length > 0 && (
                            <div className="p-3 border-b bg-muted/5 grid grid-cols-3 sm:grid-cols-6 gap-3 max-h-40 overflow-y-auto rounded-t-3xl border-dashed">
                              {commentAttachments.map((f, i) => (
                                <div key={i} className="relative rounded-xl border border-border/50 bg-background flex flex-col items-center justify-center p-2 text-center aspect-square group shadow-xs">
                                  {f.type.startsWith("image/") ? <img src={URL.createObjectURL(f)} alt={f.name} className="w-full h-full object-cover rounded-md" /> : <FileText className="h-5 w-5 text-muted-foreground/60" />}
                                  <span className="text-[9px] w-full mt-1.5 truncate font-bold text-muted-foreground/70 uppercase px-1">{f.name}</span>
                                  <button type="button" onClick={() => setCommentAttachments(prev => prev.filter((_, idx) => idx !== i))} className="absolute -top-2 -right-2 bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center shadow-lg hover:scale-110 transition-transform text-[10px] font-black border-2 border-background">✕</button>
                                </div>
                              ))}
                            </div>
                          )}
                          <textarea
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            placeholder="Type a message or share an update... @mention someone"
                            className="w-full min-h-[100px] max-h-[350px] border-0 focus:ring-0 resize-y p-5 text-[15px] bg-transparent outline-none placeholder-muted-foreground/50 font-semibold"
                            spellCheck="true"
                            autoCorrect="on"
                            autoComplete="on"
                          />
                          <div className="flex items-center justify-between p-3 pl-5 bg-muted/20 border-t border-border/40 rounded-b-[22px]">
                            <div className="flex items-center gap-1">
                              <button type="button" onClick={() => { const el = document.getElementById("task-comment-attachment-input") as HTMLInputElement; el?.click(); }} className="p-2 text-muted-foreground/70 hover:text-primary hover:bg-primary/10 rounded-xl transition-all flex items-center gap-2 group" title="Shared assets">
                                <Paperclip className="w-4 h-4 group-hover:rotate-12 transition-transform" /> <span className="text-[12px] font-bold uppercase tracking-wider hidden sm:inline">Attach Files</span>
                              </button>
                              <button type="button" onClick={() => setIsVideoRecorderOpen(true)} className="p-2 text-muted-foreground/70 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all flex items-center gap-2 group" title="Record Video">
                                <Video className="w-4 h-4" /> <span className="text-[12px] font-bold uppercase tracking-wider hidden sm:inline">Record</span>
                              </button>
                            </div>
                            <input id="task-comment-attachment-input" type="file" multiple className="hidden" aria-label="Attach files to comment" onChange={(e) => { if (e.target.files) { setCommentAttachments(prev => [...prev, ...Array.from(e.target.files!)]); } e.target.value = ''; }} />
                            <Button type="button" onClick={() => void sendComment()} disabled={(!commentDraft.trim() && commentAttachments.length === 0) || isSendingComment} className="h-10 px-6 rounded-xl font-black uppercase tracking-widest text-[11px] shadow-lg hover:shadow-primary/20 transition-all border-none">
                              {isSendingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send Message"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Pane: Property Deck */}
                <div className="w-full md:w-[320px] lg:w-[360px] bg-muted/10 shrink-0 border-t md:border-t-0 md:border-l border-border/50 overflow-y-auto hidden md:block">
                  <div className="p-4 sm:p-8 space-y-10">
                    <h3 className="text-[11px] font-black text-muted-foreground/60 uppercase tracking-[0.2em] flex items-center gap-2 pb-3 border-b border-border/60">Property Deck</h3>

                    <div className="space-y-3">
                      <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest flex items-center gap-2"><Users className="w-3.5 h-3.5" /> Assignees</label>
                      <div className="flex flex-col gap-2.5">
                        {selectedTask.assignees && selectedTask.assignees.length > 0 ? (
                          selectedTask.assignees.map((assignee, idx) => (
                            <div key={idx} className="flex items-center gap-3 bg-background border border-border/60 rounded-xl px-4 py-3 shadow-xs hover:border-primary/30 transition-colors">
                              <Avatar className="w-7 h-7 ring-2 ring-muted/10">
                                <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-black uppercase">{assignee.split(" ").map((n) => n ? n[0] : "").join("").toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <span className="text-[13px] font-bold text-foreground/80 tracking-tight">{resolveAssigneeName(assignee)}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-[12px] text-muted-foreground/70 font-medium italic bg-muted/5 border border-dashed rounded-xl p-4 text-center">Unassigned</div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-8">
                      <div className="space-y-3">
                        <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest block">Priority Tier</label>
                        <Badge className={cn("px-4 py-1.5 font-black text-[10px] uppercase tracking-[0.1em] rounded-full shadow-sm", priorityClasses[selectedTask.priority])}>
                          {selectedTask.priority} Priority
                        </Badge>
                      </div>
                      <div className="space-y-3">
                        <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest block">Status Workflow</label>
                        <Select value={selectedTask.status} onValueChange={(v) => void updateStatus(v as Task["status"])} disabled={statusSaving}>
                          <SelectTrigger className={cn("h-11 font-black text-[11px] uppercase tracking-wider bg-background border-border/60 shadow-xs px-4 rounded-xl transition-all", statusClasses[selectedTask.status])}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl shadow-2xl border-border/40 overflow-hidden font-bold">
                            <SelectItem value="pending" className="text-blue-600 focus:bg-blue-50 font-bold">Pending</SelectItem>
                            <SelectItem value="in-progress" className="text-amber-600 focus:bg-amber-50 font-bold">In Progress</SelectItem>
                            <SelectItem value="completed" className="text-green-600 focus:bg-green-50 font-bold">Completed</SelectItem>
                            <SelectItem value="overdue" className="text-red-600 focus:bg-red-50 font-bold">Overdue</SelectItem>
                          </SelectContent>
                        </Select>
                        {selectedTask.status !== "completed" && (
                          <Button
                            type="button"
                            className="w-full h-11 gap-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                            disabled={statusSaving}
                            onClick={() => void updateStatus("completed")}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            {statusSaving ? "Closing..." : "Mark Complete / Close Task"}
                          </Button>
                        )}
                      </div>
                      <div className="space-y-3">
                        <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest flex items-center gap-2"><Calendar className="w-3.5 h-3.5 ml-0.5" /> Delivery Date</label>
                        <div className="flex flex-col gap-1.5 bg-background border border-border/60 rounded-xl p-4 shadow-xs">
                          <span className="text-[14px] font-black text-foreground tracking-tight">{new Date(selectedTask.dueDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                          {selectedTask.dueTime && <span className="text-[11px] text-primary/70 font-black uppercase tracking-widest">{selectedTask.dueTime}</span>}
                        </div>
                      </div>
                      <FollowUpControlCenter taskId={selectedTask.id} isManager={false} />
                      {selectedTask.location && (
                        <div className="space-y-3">
                          <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> Workspace</label>
                          <p className="text-[13px] font-bold text-foreground/80 bg-background border border-border/60 rounded-xl px-4 py-3 truncate shadow-xs" title={selectedTask.location}>{selectedTask.location}</p>
                        </div>
                      )}
                      {(() => {
                        const { images, files } = getAttachmentCounts(selectedTask.attachments, selectedTask.attachment);
                        return (images > 0 || files > 0) && (
                          <div className="space-y-3">
                            <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest flex items-center gap-2"><Paperclip className="w-3.5 h-3.5" /> Attachments</label>
                            <div className="flex items-center gap-4 bg-background border border-border/60 rounded-xl px-4 py-3 shadow-xs">
                              {images > 0 && <span className="flex items-center gap-1.5 text-xs font-bold text-primary"><Paperclip className="w-3.5 h-3.5" /> {images} Image{images !== 1 ? "s" : ""}</span>}
                              {files > 0 && <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-600"><FileText className="w-3.5 h-3.5" /> {files} File{files !== 1 ? "s" : ""}</span>}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Task Collaborators */}
                    <div className="space-y-3 pt-6 border-t border-border/60">
                      <label className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-widest flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5" /> Collaborators
                      </label>
                      <TaskContributorsList assignees={selectedTask.assignees} />
                    </div>

                    <div className="pt-8 space-y-3 border-t border-border/60 border-dashed">
                      <Button variant="outline" className="w-full justify-start gap-3 h-11 text-[12px] font-black uppercase tracking-widest border-border hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-all rounded-xl" onClick={() => void handlePrintTask(selectedTask)}>
                        <Printer className="h-4 w-4" /> Print PDF
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Project Discussion Dialog */}
      <Dialog open={isViewProjectOpen} onOpenChange={setIsViewProjectOpen}>
        <DialogContent className="w-[98vw] sm:max-w-[95vw] lg:max-w-[1000px] h-[85vh] p-0 overflow-hidden flex flex-col gap-0 border-none shadow-2xl">
          {selectedProject && (
            <>
              <DialogHeader className="p-4 sm:p-6 border-b bg-card flex-shrink-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <Avatar className="h-12 w-12 border-2 border-primary/20 shadow-sm rounded-xl">
                      <AvatarFallback className="bg-primary/10 text-primary font-black text-xs uppercase">
                        {selectedProject.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Badge variant="outline" className="text-[10px] h-4.5 bg-primary/5 text-primary border-primary/20 font-black uppercase tracking-widest px-1.5">Project View</Badge>
                        <span className="text-[10px] text-muted-foreground font-bold tracking-tight">• {selectedProject.id.slice(-6).toUpperCase()}</span>
                      </div>
                      <DialogTitle className="text-xl sm:text-2xl font-black truncate leading-tight tracking-tight text-foreground">{selectedProject.name}</DialogTitle>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedProject.status !== "Completed" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleCloseProject(selectedProject.id)}
                        className="h-8 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 font-bold text-xs flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Close Project
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => setIsViewProjectOpen(false)} className="rounded-full h-9 w-9 hover:bg-muted/80 transition-colors">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </DialogHeader>

              <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-background">
                {/* Left: Feed */}
                <div className="flex-1 overflow-y-auto custom-scrollbar bg-card/10">
                  <div className="p-4 sm:p-8 space-y-10 max-w-3xl mx-auto min-h-full flex flex-col">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <TrendingUp className="w-4 h-4" />
                        <h4 className="text-[12px] font-black uppercase tracking-[0.15em]">Project Activity Feed</h4>
                      </div>

                      <div className="flex-1 space-y-6">
                        {projectCommentsLoading && projectComments.length === 0 ? (
                          <div className="flex flex-col items-center justify-center p-20 space-y-3">
                            <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
                            <p className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest">Hydrating activity stream...</p>
                          </div>
                        ) : projectComments.length === 0 ? (
                          <div className="text-center p-16 border-2 border-dashed border-border/40 rounded-[2.5rem] bg-muted/5 flex flex-col items-center">
                            <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center shadow-inner border border-border/50 mb-5 text-2xl">🌍</div>
                            <p className="text-sm font-black text-foreground/80 uppercase tracking-wider">The project board is clean</p>
                            <p className="text-[11px] text-muted-foreground font-medium mt-1">Status updates and team discussions will appear here.</p>
                          </div>
                        ) : (
                          <div className="space-y-8 relative pb-10">
                            <div className="absolute left-4.5 top-2 bottom-0 w-0.5 bg-gradient-to-b from-primary/10 via-primary/5 to-transparent"></div>
                            {projectComments.map((c) => (
                              <div key={c.id} className="flex gap-4 group relative">
                                <Avatar className="w-10 h-10 border-2 border-background shadow-md flex-shrink-0 z-10 overflow-hidden ring-4 ring-muted/10">
                                  {c.authorAvatar ? (
                                    <img src={toProxiedUrl(c.authorAvatar) || c.authorAvatar} alt="avatar" className="w-full h-full object-cover" />
                                  ) : (
                                    <AvatarFallback className="text-xs bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-black uppercase tracking-tighter">
                                      {(c.authorFullName || c.authorUsername || "U").split(" ").map((n: string) => n ? n[0] : "").join("").toUpperCase()}
                                    </AvatarFallback>
                                  )}
                                </Avatar>
                                <div className="flex-1 space-y-2 min-w-0 bg-background/60 backdrop-blur-md p-4 rounded-2xl border border-border/40 ml-2 shadow-xs group-hover:shadow-md transition-all">
                                  <div className="flex items-center gap-2">
                                    <span className="font-black text-[13px] text-foreground tracking-tight">{c.authorFullName || c.authorUsername}</span>
                                    {c.authorRole && <Badge variant="secondary" className="text-[9px] h-4 font-black bg-primary/10 text-primary uppercase px-1.5 border-none">{c.authorRole}</Badge>}
                                    <span className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-tight ml-auto">{formatMessageTime(c.createdAt)}</span>
                                  </div>
                                  <div className="text-[14px] leading-relaxed text-foreground/80 font-medium whitespace-pre-wrap break-words">
                                    {renderMessageWithMentions(c.message)}
                                  </div>
                                  {c.attachments && c.attachments.length > 0 && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                                      {c.attachments.map((att: { url?: string; mimeType?: string; fileName?: string }, attIdx: number) => {
                                        const proxied = toProxiedUrl(att.url) || att.url || "";
                                        const isImg = att.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(att.fileName || "");
                                        return (
                                        <div
                                          key={attIdx}
                                          className="relative rounded-lg overflow-hidden border border-border/40 bg-background shadow-xs group/att aspect-square flex flex-col items-center justify-center cursor-zoom-in"
                                          onClick={() => { if (proxied) { setPreviewUrl(proxied); setPreviewName(att.fileName || "Attachment"); } }}
                                        >
                                          {isImg && proxied ? <img src={proxied} alt={att.fileName} className="w-full h-full object-cover" /> : <FileText className="h-6 w-6 text-muted-foreground/30" />}
                                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/att:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px]">
                                            <button
                                              type="button"
                                              onClick={(e) => { e.stopPropagation(); if (proxied) { setPreviewUrl(proxied); setPreviewName(att.fileName || "Attachment"); } }}
                                              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                                              title="Preview attachment"
                                            >
                                              <Maximize2 className="h-4 w-4 text-white" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={async (e) => {
                                                e.stopPropagation();
                                                if (att.url) await downloadViaUrl(att.url, att.fileName || "Attachment");
                                              }}
                                              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
                                              title="Download attachment"
                                            >
                                              <Download className="h-4 w-4 text-white" />
                                            </button>
                                          </div>
                                        </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Composer */}
                      <div className="sticky bottom-4 z-20 mt-auto pt-6 px-4 pb-4">
                        <div className="relative rounded-3xl border border-border/60 bg-white/60 dark:bg-black/40 backdrop-blur-2xl overflow-hidden focus-within:border-primary/40 focus-within:ring-4 focus-within:ring-primary/5 transition-all shadow-xl">
                          {commentAttachments.length > 0 && (
                            <div className="p-3 border-b bg-muted/5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                              {commentAttachments.map((f, i) => (
                                <div key={i} className="relative rounded-lg border border-border/50 bg-background p-1 aspect-square group">
                                  {f.type.startsWith("image/") ? <img src={URL.createObjectURL(f)} alt={f.name} className="w-full h-full object-cover rounded" /> : <FileText className="h-4 w-4 mx-auto mt-1 text-muted-foreground" />}
                                  <button type="button" onClick={() => setCommentAttachments(prev => prev.filter((_, idx) => idx !== i))} className="absolute -top-1 -right-1 bg-destructive text-white rounded-full w-4 h-4 flex items-center justify-center text-[7px] font-black border-2 border-background">✕</button>
                                </div>
                              ))}
                            </div>
                          )}
                          <textarea
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            placeholder="Post a status update or broad comment to project members..."
                            className="w-full min-h-[80px] border-0 focus:ring-0 resize-none p-5 text-[14px] bg-transparent outline-none placeholder-muted-foreground/40 font-bold"
                          />
                          <div className="flex items-center justify-between p-3 bg-muted/20 border-t border-border/40">
                            <div className="flex items-center gap-1">
                              <button type="button" onClick={() => { const el = document.getElementById("proj-comment-attachment-input-emp") as HTMLInputElement; el?.click(); }} className="p-2 text-muted-foreground/70 hover:text-primary transition-colors flex items-center gap-2 group">
                                <Paperclip className="w-4 h-4" /> <span className="text-[11px] font-black uppercase tracking-wider">Add files</span>
                              </button>
                              <button type="button" onClick={() => setIsVideoRecorderOpen(true)} className="p-2 text-muted-foreground/70 hover:text-red-500 transition-colors flex items-center gap-2 group" title="Record Video">
                                <Video className="w-4 h-4" /> <span className="text-[11px] font-black uppercase tracking-wider">Record</span>
                              </button>
                            </div>
                            <input id="proj-comment-attachment-input-emp" type="file" multiple className="hidden" aria-label="Attach files to project comment" onChange={(e) => { if (e.target.files) { setCommentAttachments(prev => [...prev, ...Array.from(e.target.files!)]); } e.target.value = ''; }} />
                            <Button type="button" onClick={() => void sendComment(true)} disabled={(!commentDraft.trim() && commentAttachments.length === 0) || isSendingComment} className="h-9 px-5 rounded-xl font-black uppercase tracking-[0.1em] text-[10px] shadow-lg">
                              {isSendingComment ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : null}
                              Post Update
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Sidebar */}
                <div className="w-full md:w-[320px] bg-muted/5 border-t md:border-t-0 md:border-l border-border/40 overflow-y-auto hidden md:block">
                  <div className="p-4 sm:p-8 space-y-10">
                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em] block">Description</label>
                      <p className="text-[13px] font-semibold text-foreground/70 leading-relaxed italic">{selectedProject.description || "Project parameters undefined."}</p>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em] block">Project Staff</label>
                        <div className="flex flex-col gap-2">
                          {selectedProject.assignees?.map((a, idx) => (
                            <div key={idx} className="flex items-center gap-3 bg-background border border-border/40 px-3 py-2 rounded-xl shadow-xs">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="text-[9px] font-black bg-primary/10 text-primary">{a ? a[0].toUpperCase() : "U"}</AvatarFallback>
                              </Avatar>
                              <span className="text-[12px] font-bold text-foreground/70 truncate">{resolveAssigneeName(a)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em] block">Shared Resources</label>
                        <div className="grid grid-cols-2 gap-2">
                          {selectedProject.attachments?.map((att, idx) => {
                            const proxied = toProxiedUrl(att.url) || att.url || "";
                            const isImg = att.mimeType?.startsWith("image/") || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)$/i.test(att.fileName || "");
                            return (
                              <div
                                key={idx}
                                className="relative bg-background border border-border/40 p-2 rounded-xl flex flex-col items-center justify-center gap-2 group hover:border-primary/20 transition-all cursor-zoom-in overflow-hidden"
                                onClick={() => { if (proxied) { setPreviewUrl(proxied); setPreviewName(att.fileName || "Attachment"); } }}
                              >
                                {isImg && proxied ? <img src={proxied} alt={att.fileName} className="w-full h-12 object-cover rounded-md" /> : <FileText className="w-6 h-6 text-muted-foreground/30" />}
                                <span className="text-[8px] font-black text-muted-foreground/60 truncate w-full text-center">{att.fileName}</span>
                                <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[2px]">
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); if (proxied) { setPreviewUrl(proxied); setPreviewName(att.fileName || "Attachment"); } }}
                                    className="p-1.5 bg-primary text-primary-foreground rounded-full shadow-lg hover:scale-110 transition-transform"
                                    title="Preview"
                                  >
                                    <Maximize2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (att.url) await downloadViaUrl(att.url, att.fileName || "Attachment");
                                    }}
                                    className="p-1.5 bg-primary text-primary-foreground rounded-full shadow-lg hover:scale-110 transition-transform"
                                    title="Download"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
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
                        <Input placeholder="Task title" {...field} />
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
                        <Textarea placeholder="Short description" className="min-h-[90px]" {...field} />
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
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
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
                                  setEditAssigneesOpen(false);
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
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently remove the task.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteTaskMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={deleteTaskMutation.isPending} className="gap-2">{deleteTaskMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Delete</AlertDialogAction>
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
                          {task.executionPriority ? (
                            <span className="inline-flex items-center gap-1 mr-2 align-middle text-[11px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white">
                              <Flame className="w-3 h-3" />
                              #{task.executionPriority}
                            </span>
                          ) : null}
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 capitalize">{task.priority} priority</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            className="p-1 rounded-lg hover:bg-muted transition-colors opacity-0 group-hover:opacity-100"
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

                      {/* Attachment Summary */}
                      {(() => {
                        const { images, files } = getAttachmentCounts(task.attachments, task.attachment);
                        return (images > 0 || files > 0) && (
                          <div className="flex items-center gap-1.5 py-1 px-2 bg-primary/5 border border-primary/10 rounded-md w-fit">
                            <Paperclip className="h-3 w-3 text-primary" />
                            <span className="text-[10px] font-bold text-primary uppercase tracking-tight">
                              {[
                                images > 0 && `${images} image${images !== 1 ? "s" : ""}`,
                                files > 0 && `${files} file${files !== 1 ? "s" : ""}`
                              ].filter(Boolean).join(", ")}
                            </span>
                          </div>
                        );
                      })()}

                      {/* Assignees */}
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Assigned to</p>
                        <div className="flex items-center gap-2">
                          {task.assignees && task.assignees.length > 0 ? (
                            <>
                              <div className="flex -space-x-2">
                                {task.assignees.slice(0, 3).map((assignee, idx) => {
                                  const displayName = resolveAssigneeName(assignee);
                                  return (
                                    <Avatar key={idx} className="w-7 h-7 border-2 border-background">
                                      <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                                        {displayName.split(" ").map((n) => n ? n[0] : "").join("").toUpperCase()}
                                      </AvatarFallback>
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

      {/* File Preview Lightbox */}
      <Dialog open={!!previewUrl} onOpenChange={(open) => !open && setPreviewUrl(null)}>
        <DialogContent className="max-w-[95vw] w-fit p-0 border-none bg-transparent shadow-none">
          <div className="relative group/preview-modal">
            <div className="absolute top-4 right-4 z-50 flex items-center gap-3 opacity-0 group-hover/preview-modal:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  if (previewUrl) await downloadViaUrl(previewUrl, previewName || "download");
                }}
                className="p-2 bg-black/50 hover:bg-black/70 backdrop-blur-md rounded-full text-white shadow-lg transition-all"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </button>
              <button
                onClick={() => setPreviewUrl(null)}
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
                ) : previewName.match(/\.(webm|mp4|mov|ogg|3gp)$/i) || previewUrl.startsWith("data:video/") ? (
                  <video
                    src={previewUrl}
                    controls
                    className="max-h-[85vh] max-w-full object-contain rounded-lg shadow-2xl"
                    autoPlay
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 sm:p-12 bg-white/5 rounded-2xl border border-white/10 min-w-[260px] sm:min-w-[300px] max-w-full">
                    <FileText className="w-20 h-20 text-white/40 mb-4" />
                    <p className="text-white font-semibold mb-2">{previewName}</p>
                    <p className="text-white/40 text-xs mb-6">Preview not available for this type</p>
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
      {/* Video Recorder Modal */}
      <VideoRecorderModal
        isOpen={isVideoRecorderOpen}
        onClose={() => setIsVideoRecorderOpen(false)}
        onSave={(file) => setCommentAttachments((prev) => [...prev, file])}
      />
    </div>
  );
}


