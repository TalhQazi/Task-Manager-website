import React, { useState, useRef, useEffect } from "react";
import { X, Video, Square, RotateCcw, Check, Radio, Download, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadBlobToDevice, saveVideoToCameraRoll } from "@/lib/taskMediaUpload";
import { toast } from "sonner";

interface VideoRecorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (file: File) => void;
}

export function VideoRecorderModal({ isOpen, onClose, onSave }: VideoRecorderModalProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordedFile, setRecordedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const objectUrlRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeMimeTypeRef = useRef<string>("video/webm");

  const revokePreviewUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  // Clean up resources
  const cleanup = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    revokePreviewUrl();
    chunksRef.current = [];
    setRecording(false);
    setRecordedFile(null);
    setVideoUrl(null);
    setTimer(0);
    setSavedNotice(false);
  };

  // Initialize camera stream
  const startCamera = async () => {
    try {
      cleanup();
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: true,
        });
      } catch {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
      }
      streamRef.current = mediaStream;
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      toast.error("Could not access camera or microphone. Please check permissions.");
    }
  };

  useEffect(() => {
    if (isOpen) {
      void startCamera();
    } else {
      cleanup();
    }
    return () => cleanup();
  }, [isOpen]);

  // Start recording
  const startRecording = () => {
    const activeStream = streamRef.current || stream;
    if (!activeStream) return;
    revokePreviewUrl();
    chunksRef.current = [];
    setRecordedFile(null);
    setVideoUrl(null);
    setTimer(0);
    setSavedNotice(false);

    // Detect browser-supported mimeType (Safari/iOS uses video/mp4, Chromium/Firefox use video/webm)
    let chosenMimeType = "";
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];
    for (const candidate of candidates) {
      if (typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(candidate)) {
        chosenMimeType = candidate;
        break;
      }
    }
    activeMimeTypeRef.current = chosenMimeType || "video/webm";

    try {
      const options: MediaRecorderOptions = {
        videoBitsPerSecond: 1_200_000,
        audioBitsPerSecond: 96_000,
        ...(chosenMimeType ? { mimeType: chosenMimeType } : {}),
      };

      let mediaRecorder: MediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(activeStream, options);
      } catch {
        mediaRecorder = chosenMimeType
          ? new MediaRecorder(activeStream, { mimeType: chosenMimeType })
          : new MediaRecorder(activeStream);
      }

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const finalMime = (mediaRecorder.mimeType || activeMimeTypeRef.current || "video/webm").split(";")[0];
        const extension = finalMime.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        if (blob.size === 0) return;

        const fileName = `task-video-${Date.now()}.${extension}`;
        const file = new File([blob], fileName, { type: finalMime });

        revokePreviewUrl();
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        setRecordedFile(file);
        setVideoUrl(url);

        // Immediately save a local backup copy to the user's device so nothing is lost if upload/submit fails
        try {
          downloadBlobToDevice(blob, fileName);
          setSavedNotice(true);
          toast.success("Video backed up to your device downloads.");
        } catch {
          // ignore auto-download blocks on restricted embedded browsers
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(500);
      setRecording(true);

      timerRef.current = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Failed to start MediaRecorder:", err);
      toast.error("Failed to start video recording on this device.");
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
  };

  const handleSaveToCameraRoll = async () => {
    if (!recordedFile) return;
    const result = await saveVideoToCameraRoll(recordedFile);
    if (result === "shared") {
      setSavedNotice(true);
      toast.success("Video shared / saved to your Photos.");
    } else if (result === "downloaded") {
      setSavedNotice(true);
      toast.success("Video saved to your device downloads.");
    }
  };

  // Handle Save / Use Video
  const handleSave = () => {
    if (!recordedFile) return;
    const fileToSend = recordedFile;
    onSave(fileToSend);
    cleanup();
    onClose();
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-[600px] bg-[#0c0f17] text-white border-white/10 p-6 rounded-2xl shadow-2xl">
        <DialogHeader className="flex flex-row items-center justify-between pb-4 border-b border-white/5">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Video className="w-5 h-5 text-violet-500" />
            Record Video Message
          </DialogTitle>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </DialogHeader>

        <div className="my-6 flex flex-col items-center justify-center space-y-3">
          {/* Video display */}
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black/60 border border-white/10 shadow-inner flex items-center justify-center">
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
                autoPlay
              />
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]" // mirror local camera view
              />
            )}

            {/* Recording visual indicator */}
            {recording && (
              <div className="absolute top-4 left-4 bg-red-600/90 text-white text-xs font-mono px-2.5 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
                <Radio className="w-3.5 h-3.5" />
                REC {formatTime(timer)}
              </div>
            )}
          </div>

          {videoUrl && savedNotice && (
            <div className="w-full flex items-center gap-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>A backup copy was saved to your device. On mobile, tap &ldquo;Save to Camera Roll&rdquo; to add it to Photos.</span>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-white/5">
          <div className="flex flex-wrap items-center gap-2">
            {videoUrl && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={startCamera}
                  className="bg-white/5 hover:bg-white/10 text-white border-white/10 rounded-xl"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Record Again
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleSaveToCameraRoll()}
                  className="bg-white/5 hover:bg-white/10 text-sky-300 border-sky-500/30 rounded-xl"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Save to Camera Roll
                </Button>
              </>
            )}
          </div>

          <div className="flex gap-2 ml-auto">
            {!videoUrl ? (
              recording ? (
                <Button
                  type="button"
                  onClick={stopRecording}
                  className="bg-red-600 hover:bg-red-500 text-white rounded-xl px-5"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Stop Recording
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={startRecording}
                  className="bg-violet-600 hover:bg-violet-500 text-white rounded-xl px-5"
                  disabled={!stream}
                >
                  <Radio className="w-4 h-4 mr-2 animate-pulse" />
                  Start Recording
                </Button>
              )
            ) : (
              <Button
                type="button"
                onClick={handleSave}
                disabled={!recordedFile}
                className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl px-5"
              >
                <Check className="w-4 h-4 mr-2" />
                Use Video
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
