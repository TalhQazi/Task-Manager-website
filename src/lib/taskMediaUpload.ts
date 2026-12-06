import { getApiBaseUrl } from "@/lib/admin/apiClient";
import { getAuthState } from "@/lib/auth";
import { uploadWithProgress, type UploadProgressInfo } from "@/lib/uploadWithProgress";

const DIRECT_UPLOAD_LIMIT_BYTES = 5 * 1024 * 1024; // 5 MB
const CHUNK_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB chunks bypass proxy body limits safely

export interface UploadedMediaItem {
  fileName: string;
  url: string;
  mimeType: string;
  size: number;
}

function getEmployeeToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem("employee_auth");
    if (!raw) return null;
    if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw) as { token?: unknown };
      return typeof parsed.token === "string" && parsed.token ? parsed.token : null;
    }
    return raw;
  } catch {
    return null;
  }
}

function getAuthToken(): string | null {
  const onEmployeePanel =
    typeof window !== "undefined" && window.location.pathname.startsWith("/employee");
  if (onEmployeePanel) {
    return (
      getEmployeeToken() ||
      getAuthState().token ||
      (typeof localStorage !== "undefined" ? localStorage.getItem("token") : null)
    );
  }
  return (
    getAuthState().token ||
    getEmployeeToken() ||
    (typeof localStorage !== "undefined" ? localStorage.getItem("token") : null)
  );
}

/**
 * Triggers a direct file download to the user's device (Downloads / Gallery).
 */
export function downloadBlobToDevice(blob: Blob, fileName: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const objectUrl = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = fileName || `video-${Date.now()}.webm`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
  }
}

/**
 * Saves a video to mobile Camera Roll / Photos via the native Web Share sheet when
 * available (e.g. iOS Safari "Save Video"), or falls back to direct file download.
 */
export async function saveVideoToCameraRoll(
  file: File
): Promise<"shared" | "downloaded" | "cancelled"> {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    typeof navigator.share === "function"
  ) {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: file.name,
        });
        return "shared";
      }
    } catch (err: any) {
      if (err?.name === "AbortError") {
        return "cancelled";
      }
      // Fall through to standard file download on unsupported devices
    }
  }

  downloadBlobToDevice(file, file.name);
  return "downloaded";
}

/**
 * Uploads a single media file to `/api/tasks/attachments/upload` (or chunked to
 * `/api/tasks/attachments/upload-chunk` for files > 5 MB so long videos never hit
 * reverse-proxy or BSON document size limits).
 */
export async function uploadTaskFileWithChunks(
  file: File,
  onProgress?: (info: UploadProgressInfo) => void,
  signal?: AbortSignal
): Promise<UploadedMediaItem> {
  const token = getAuthToken();
  const baseUrl = getApiBaseUrl().replace(/\/$/, "");

  if (file.size <= DIRECT_UPLOAD_LIMIT_BYTES) {
    const fd = new FormData();
    fd.append("files", file);
    const res = await uploadWithProgress<{ items?: UploadedMediaItem[] }>({
      url: `${baseUrl}/api/tasks/attachments/upload`,
      formData: fd,
      token,
      onProgress,
      signal,
    });
    const uploaded = res?.items?.[0];
    if (!uploaded?.url) {
      throw new Error("Failed to upload video file to server.");
    }
    return uploaded;
  }

  const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  const uploadId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const startTime = Date.now();

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    if (signal?.aborted) {
      throw new Error("Upload cancelled by user.");
    }

    const start = chunkIndex * CHUNK_SIZE_BYTES;
    const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
    const chunkBlob = file.slice(start, end);

    const fd = new FormData();
    fd.append("uploadId", uploadId);
    fd.append("chunkIndex", String(chunkIndex));
    fd.append("totalChunks", String(totalChunks));
    fd.append("fileName", file.name);
    fd.append("mimeType", file.type || "video/webm");
    fd.append("totalSize", String(file.size));
    fd.append("chunk", chunkBlob, file.name);

    const chunkRes = await uploadWithProgress<{ done?: boolean; item?: UploadedMediaItem }>({
      url: `${baseUrl}/api/tasks/attachments/upload-chunk`,
      formData: fd,
      token,
      signal,
      onProgress: (chunkInfo) => {
        if (!onProgress) return;
        const uploadedBefore = start;
        const currentChunkBytes =
          chunkInfo.total > 0
            ? Math.round((chunkInfo.loaded / chunkInfo.total) * (end - start))
            : 0;
        const overallLoaded = Math.min(file.size, uploadedBefore + currentChunkBytes);
        const percent =
          chunkIndex === totalChunks - 1 && chunkInfo.status === "done"
            ? 100
            : Math.min(99, Math.round((overallLoaded / file.size) * 100));
        const elapsed = Math.max(0.1, (Date.now() - startTime) / 1000);
        const speedMBps = overallLoaded / (1024 * 1024) / elapsed;
        const remainingBytes = Math.max(0, file.size - overallLoaded);
        const etaSeconds =
          speedMBps > 0 ? Math.round(remainingBytes / (1024 * 1024) / speedMBps) : 0;

        onProgress({
          loaded: overallLoaded,
          total: file.size,
          percent,
          speedMBps: Number(speedMBps.toFixed(2)),
          etaSeconds,
          status: percent >= 100 ? "done" : "uploading",
        });
      },
    });

    if (chunkIndex === totalChunks - 1) {
      if (chunkRes?.item?.url) {
        return chunkRes.item;
      }
      throw new Error("Server did not return uploaded video URL after final chunk.");
    }
  }

  throw new Error("Video upload did not complete.");
}
