"use client";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/format-time";
import { SmilePlus, Trash2 } from "lucide-react";
import { Id } from "@/convex/_generated/dataModel";

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

interface Sender {
  _id: Id<"users">;
  clerkId: string;
  name: string;
  imageUrl?: string;
}

interface Reaction {
  emoji: string;
  userId: string;
}

interface MessageBubbleProps {
  messageId: Id<"messages">;
  text: string;
  senderId: string;
  sender: Sender | null;
  isOwn: boolean;
  isDeleted: boolean;
  reactions: Reaction[];
  currentUserId: string;
  timestamp: number;
  showAvatar: boolean;
}

export function MessageBubble({
  messageId,
  text,
  isOwn,
  isDeleted,
  sender,
  reactions,
  currentUserId,
  timestamp,
  showAvatar,
}: MessageBubbleProps) {
  const softDelete = useMutation(api.messages.softDelete);
  const toggleReaction = useMutation(api.messages.toggleReaction);

  const handleDelete = () => {
    softDelete({ messageId });
  };

  const handleReaction = (emoji: string) => {
    toggleReaction({ messageId, emoji, userId: currentUserId });
  };

  // Group reactions by emoji
  const reactionGroups = reactions.reduce<Record<string, string[]>>(
    (acc, r) => {
      if (!acc[r.emoji]) acc[r.emoji] = [];
      acc[r.emoji].push(r.userId);
      return acc;
    },
    {}
  );

  return (
    <div
      className={cn(
        "group flex items-end gap-2",
        isOwn ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div className="shrink-0">
        {showAvatar && !isOwn ? (
          <Avatar className="size-7">
            <AvatarImage src={sender?.imageUrl} alt={sender?.name ?? ""} />
            <AvatarFallback className="text-xs">
              {(sender?.name ?? "U")
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="size-7" />
        )}
      </div>

      <div
        className={cn("flex max-w-[70%] flex-col", isOwn ? "items-end" : "items-start")}
      >
        {/* Sender name */}
        {showAvatar && !isOwn && sender && (
          <span className="mb-0.5 px-3 text-xs text-muted-foreground">
            {sender.name}
          </span>
        )}

        {/* Bubble */}
        <div className="relative flex items-center gap-1">
          {/* Actions (shown on hover) */}
          {!isDeleted && (
            <div
              className={cn(
                "flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100",
                isOwn ? "order-first" : "order-last"
              )}
            >
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-7 text-muted-foreground"
                    aria-label="Add reaction"
                  >
                    <SmilePlus className="size-3.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-2" side="top">
                  <div className="flex gap-1">
                    {REACTION_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => handleReaction(emoji)}
                        className="rounded-md p-1.5 text-lg transition-colors hover:bg-accent"
                        aria-label={`React with ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              {isOwn && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-7 text-muted-foreground hover:text-destructive"
                  onClick={handleDelete}
                  aria-label="Delete message"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              )}
            </div>
          )}

          {/* Message content */}
          <div
            className={cn(
              "rounded-2xl px-4 py-2 text-sm leading-relaxed",
              isOwn
                ? "rounded-br-md bg-primary text-primary-foreground"
                : "rounded-bl-md bg-secondary text-secondary-foreground",
              isDeleted && "italic opacity-60"
            )}
          >
            {text}
          </div>
        </div>

        {/* Reactions */}
        {Object.keys(reactionGroups).length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1 px-3">
            {Object.entries(reactionGroups).map(([emoji, userIds]) => {
              const hasReacted = userIds.includes(currentUserId);
              return (
                <button
                  key={emoji}
                  onClick={() => handleReaction(emoji)}
                  className={cn(
                    "flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors",
                    hasReacted
                      ? "border-primary/30 bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-accent"
                  )}
                >
                  <span>{emoji}</span>
                  <span>{userIds.length}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Timestamp */}
        <span className="mt-0.5 px-3 text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
          {formatTimestamp(timestamp)}
        </span>
      </div>
    </div>
  );
}
