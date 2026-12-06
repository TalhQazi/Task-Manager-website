import { useEffect, useRef, useState } from "react";
import { Video, Upload, X, Loader2, ExternalLink, Download, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { VideoRecorderModal } from "@/components/admin/VideoRecorderModal";
import { toProxiedUrl } from "@/lib/admin/apiClient";
import { saveVideoToCameraRoll, uploadTaskFileWithChunks } from "@/lib/taskMediaUpload";
import type { UploadProgressInfo } from "@/lib/uploadWithProgress";
import { toast } from "sonner";

// Legacy external links (YouTube/Vimeo) can't play in a <video> tag — detect them
// so we can show a link fallback instead of a broken player.
function isExternalStreamingUrl(url: string): boolean {
  return /youtube\.com|youtu\.be|vimeo\.com/i.test(url);
}

interface VideoUploadFieldProps {
  /** Current value: "" | "/uploads/tasks/..." | S3/external URL | legacy data URL */
  value?: string;
  onChange: (value: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export function VideoUploadField({ value, onChange, onUploadingChange }: VideoUploadFieldProps) {
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progressInfo, setProgressInfo] = useState<UploadProgressInfo | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
      abortRef.current?.abort();
    };
  }, [localPreviewUrl]);

  const startUpload = async (file: File) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setUploading(true);
    onUploadingChange?.(true);
    setUploadError(null);
    setProgressInfo({
      loaded: 0,
      total: file.size,
      percent: 0,
      speedMBps: 0,
      etaSeconds: 0,
      status: "uploading",
    });

    try {
      const uploaded = await uploadTaskFileWithChunks(
        file,
        (info) => setProgressInfo(info),
        ctrl.signal
      );
      onChange(uploaded.url);
      toast.success("Video uploaded and ready for task creation.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to upload video.";
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("video/") && !/\.(mp4|mov|webm|ogg|mkv|3gp)$/i.test(file.name)) {
      toast.error("Please select a video file.");
      return;
    }

    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const preview = URL.createObjectURL(file);
    setLocalFile(file);
    setLocalPreviewUrl(preview);

    await startUpload(file);
  };

  const handleRemove = () => {
    abortRef.current?.abort();
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setLocalPreviewUrl("");
    setLocalFile(null);
    setUploadError(null);
    setProgressInfo(null);
    onChange("");
  };

  const hasValue = !!value || !!localPreviewUrl;
  const isExternal = !!value && !value.startsWith("data:") && isExternalStreamingUrl(value);
  const previewSrc = localPreviewUrl
    ? localPreviewUrl
    : value && !isExternal
    ? value.startsWith("data:")
      ? value
      : toProxiedUrl(value) || value
    : "";

  return (
    <div className="space-y-2">
      {hasValue ? (
        <div className="space-y-2">
          {isExternal ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-border bg-muted/30 p-3">
              <span className="text-sm text-muted-foreground truncate">Current video (external link)</span>
              <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open
              </a>
            </div>
          ) : (
            <div className="relative rounded-lg overflow-hidden border border-border bg-black">
              <video src={previewSrc} controls playsInline className="w-full max-h-[240px] object-contain bg-black" />
            </div>
          )}

          {uploading && (
            <div className="rounded-lg border border-border bg-muted/40 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  Uploading video...
                </span>
                <span className="font-mono text-muted-foreground">
                  {progressInfo?.percent ?? 0}%
                  {progressInfo && progressInfo.speedMBps > 0 ? ` • ${progressInfo.speedMBps} MB/s` : ""}
                </span>
              </div>
              <Progress value={progressInfo?.percent ?? 0} className="h-2" />
            </div>
          )}

          {uploadError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Video upload failed: {uploadError}</span>
              </div>
              {localFile && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void startUpload(localFile)}
                    className="h-7 text-xs gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry Upload
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {localFile && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void saveVideoToCameraRoll(localFile)}
                className="h-8 text-xs gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Save to Camera Roll
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRemove}
              className="h-8 text-xs"
            >
              <X className="w-3.5 h-3.5 mr-1.5" /> Remove video
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setRecorderOpen(true)}
            disabled={uploading}
            className="gap-2"
          >
            <Video className="w-4 h-4" /> Record video
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="gap-2"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Upload video
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0] || null)}
          />
        </div>
      )}

      <VideoRecorderModal
        isOpen={recorderOpen}
        onClose={() => setRecorderOpen(false)}
        onSave={(file) => void handleFile(file)}
      />
    </div>
  );
}
