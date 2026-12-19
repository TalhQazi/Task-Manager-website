import React, { Suspense, lazy, useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { Theme, type EmojiClickData } from "emoji-picker-react";

const LazyEmojiPicker = lazy(() => import("emoji-picker-react"));

const QUICK_REACTIONS = ["👍", "❤️", "🔥", "🚀", "👏", "🎉", "😮", "🙏"];

interface ReactionEmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export function ReactionEmojiPicker({ onSelect }: ReactionEmojiPickerProps) {
  const [showFullPicker, setShowFullPicker] = useState(false);

  if (showFullPicker) {
    return (
      <div className="w-[300px] sm:w-[320px] max-w-[90vw]">
        <Suspense
          fallback={
            <div className="flex items-center justify-center h-[320px] bg-background rounded-lg">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          }
        >
          <LazyEmojiPicker
            width="100%"
            height={360}
            theme={Theme.AUTO}
            lazyLoadEmojis
            searchPlaceHolder="Search any emoji..."
            previewConfig={{ showPreview: false }}
            onEmojiClick={(emojiData: EmojiClickData) => {
              onSelect(emojiData.emoji);
              setShowFullPicker(false);
            }}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5 flex-wrap max-w-[260px]">
      {QUICK_REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="p-1.5 hover:bg-muted rounded text-lg transition-transform hover:scale-125 leading-none"
        >
          {emoji}
        </button>
      ))}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setShowFullPicker(true);
        }}
        title="More emojis"
        aria-label="Choose from all emojis"
        className="p-1.5 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
