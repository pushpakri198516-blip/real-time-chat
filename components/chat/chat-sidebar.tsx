"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatShortTimestamp } from "@/lib/format-time";
import { MessageSquarePlus, Search, LogOut } from "lucide-react";
import { useState } from "react";
import { Id } from "@/convex/_generated/dataModel";
import { SignOutButton } from "@clerk/nextjs";

interface ChatSidebarProps {
  selectedConversation: Id<"conversations"> | null;
  onSelectConversation: (id: Id<"conversations">) => void;
  onMobileClose?: () => void;
}

export function ChatSidebar({
  selectedConversation,
  onSelectConversation,
  onMobileClose,
}: ChatSidebarProps) {
  const { user } = useUser();
  const clerkId = user?.id ?? "";
  const conversations = useQuery(api.conversations.listForUser, {
    clerkId,
  });
  const allUsers = useQuery(api.users.listUsers);
  const createOrGet = useMutation(api.conversations.createOrGet);

  const [search, setSearch] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);

  const filteredConversations = conversations?.filter((conv) => {
    if (!search) return true;
    return conv.otherParticipants?.some((p) =>
      p?.name.toLowerCase().includes(search.toLowerCase())
    );
  });

  const otherUsers = allUsers?.filter((u) => u.clerkId !== clerkId);

  const handleStartChat = async (otherClerkId: string) => {
    const conversationId = await createOrGet({
      participantIds: [clerkId, otherClerkId],
    });
    setNewChatOpen(false);
    onSelectConversation(conversationId);
    onMobileClose?.();
  };

  const handleSelectConv = (id: Id<"conversations">) => {
    onSelectConversation(id);
    onMobileClose?.();
  };

  return (
    <div className="flex h-full flex-col border-r border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border p-4">
        <h2 className="text-lg font-semibold text-card-foreground">Messages</h2>
        <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="New conversation">
              <MessageSquarePlus className="size-5" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Conversation</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-80">
              <div className="flex flex-col gap-1">
                {otherUsers && otherUsers.length > 0 ? (
                  otherUsers.map((u) => (
                    <button
                      key={u._id}
                      onClick={() => handleStartChat(u.clerkId)}
                      className="flex items-center gap-3 rounded-md p-3 text-left transition-colors hover:bg-accent"
                    >
                      <div className="relative">
                        <Avatar className="size-10">
                          <AvatarImage src={u.imageUrl} alt={u.name} />
                          <AvatarFallback>
                            {u.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {u.isOnline && (
                          <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-card bg-emerald-500" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {u.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {u.email}
                        </p>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="p-4 text-center text-sm text-muted-foreground">
                    No users found
                  </p>
                )}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Conversation List */}
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-0.5 px-2 pb-2">
          {filteredConversations && filteredConversations.length > 0 ? (
            filteredConversations.map((conv) => {
              const other = conv.otherParticipants?.[0];
              if (!other) return null;

              return (
                <button
                  key={conv._id}
                  onClick={() => handleSelectConv(conv._id)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-accent",
                    selectedConversation === conv._id && "bg-accent"
                  )}
                >
                  <div className="relative shrink-0">
                    <Avatar className="size-10">
                      <AvatarImage src={other.imageUrl} alt={other.name} />
                      <AvatarFallback>
                        {other.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {other.isOnline && (
                      <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-card bg-emerald-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="truncate text-sm font-medium text-foreground">
                        {other.name}
                      </p>
                      {conv.lastMessageTime && (
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {formatShortTimestamp(conv.lastMessageTime)}
                        </span>
                      )}
                    </div>
                    {conv.lastMessageText && (
                      <p className="truncate text-xs text-muted-foreground">
                        {conv.lastMessageText}
                      </p>
                    )}
                  </div>
                </button>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <MessageSquarePlus className="mb-2 size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {search ? "No results found" : "No conversations yet"}
              </p>
              {!search && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Start a new chat to begin messaging
                </p>
              )}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* User Footer */}
      {user && (
        <div className="flex items-center gap-3 border-t border-border p-3">
          <Avatar className="size-8">
            <AvatarImage src={user.imageUrl} alt={user.fullName ?? ""} />
            <AvatarFallback>
              {(user.fullName ?? "U")
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {user.fullName}
            </p>
          </div>
          <SignOutButton>
            <Button variant="ghost" size="icon-sm" aria-label="Sign out">
              <LogOut className="size-4" />
            </Button>
          </SignOutButton>
        </div>
      )}
    </div>
  );
}
