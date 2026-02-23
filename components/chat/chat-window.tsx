"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ArrowDown, ArrowLeft, Send } from "lucide-react";
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type FormEvent,
} from "react";
import { Id } from "@/convex/_generated/dataModel";
import { MessageBubble } from "./message-bubble";
import { TypingIndicator } from "./typing-indicator";

interface ChatWindowProps {
  conversationId: Id<"conversations">;
  onBack?: () => void;
}

export function ChatWindow({ conversationId, onBack }: ChatWindowProps) {
  const { user } = useUser();
  const clerkId = user?.id ?? "";

  const conversation = useQuery(api.conversations.get, {
    id: conversationId,
  });
  const messages = useQuery(api.messages.list, {
    conversationId,
  });
  const sendMessage = useMutation(api.messages.send);
  const setTyping = useMutation(api.typing.setTyping);
  const clearTyping = useMutation(api.typing.clearTyping);

  const [messageText, setMessageText] = useState("");
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [hasNewMessages, setHasNewMessages] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const otherParticipant = conversation?.participants?.find(
    (p) => p?.clerkId !== clerkId
  );

  // Smart auto-scroll
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setHasNewMessages(false);
  }, []);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const atBottom = scrollHeight - scrollTop - clientHeight < 60;
    setIsAtBottom(atBottom);

    if (atBottom) {
      setHasNewMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!messages) return;

    if (messages.length > prevMessageCountRef.current) {
      if (isAtBottom) {
        // Use requestAnimationFrame to ensure DOM has updated
        requestAnimationFrame(() => {
          scrollToBottom();
        });
      } else {
        setHasNewMessages(true);
      }
    }

    prevMessageCountRef.current = messages.length;
  }, [messages, isAtBottom, scrollToBottom]);

  // Initial scroll to bottom
  useEffect(() => {
    if (messages && messages.length > 0) {
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView();
      });
    }
    // Only on first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = messageText.trim();
    if (!text) return;

    setMessageText("");
    clearTyping({ conversationId, userId: clerkId });

    await sendMessage({
      conversationId,
      senderId: clerkId,
      text,
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageText(e.target.value);

    // Typing indicator with debounce
    setTyping({ conversationId, userId: clerkId });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      clearTyping({ conversationId, userId: clerkId });
    }, 2500);
  };

  if (!conversation) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <div className="size-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        {onBack && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            className="md:hidden"
            aria-label="Back to conversations"
          >
            <ArrowLeft className="size-5" />
          </Button>
        )}
        {otherParticipant && (
          <>
            <div className="relative">
              <Avatar className="size-9">
                <AvatarImage
                  src={otherParticipant.imageUrl}
                  alt={otherParticipant.name}
                />
                <AvatarFallback>
                  {otherParticipant.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {otherParticipant.isOnline && (
                <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-background bg-emerald-500" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {otherParticipant.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {otherParticipant.isOnline ? "Online" : "Offline"}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Messages */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative flex-1 overflow-y-auto px-4 py-4"
      >
        <div className="flex flex-col gap-1">
          {messages?.map((msg, index) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const showAvatar = !prevMsg || prevMsg.senderId !== msg.senderId;

            return (
              <div key={msg._id} className={cn(showAvatar && index > 0 && "mt-3")}>
                <MessageBubble
                  messageId={msg._id}
                  text={msg.text}
                  senderId={msg.senderId}
                  sender={msg.sender}
                  isOwn={msg.senderId === clerkId}
                  isDeleted={msg.isDeleted}
                  reactions={msg.reactions}
                  currentUserId={clerkId}
                  timestamp={msg._creationTime}
                  showAvatar={showAvatar}
                />
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* New messages floating button */}
        {hasNewMessages && !isAtBottom && (
          <button
            onClick={scrollToBottom}
            className="sticky bottom-4 left-1/2 z-10 mx-auto flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-lg transition-colors hover:bg-accent"
          >
            <ArrowDown className="size-4" />
            New Messages
          </button>
        )}
      </div>

      {/* Typing indicator */}
      <TypingIndicator
        conversationId={conversationId}
        currentUserId={clerkId}
      />

      {/* Input */}
      <div className="border-t border-border p-4">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <Input
            placeholder="Type a message..."
            value={messageText}
            onChange={handleInputChange}
            className="flex-1"
            autoComplete="off"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!messageText.trim()}
            aria-label="Send message"
          >
            <Send className="size-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
