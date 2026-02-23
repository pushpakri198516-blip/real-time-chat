"use client";

import { useState } from "react";
import { Id } from "@/convex/_generated/dataModel";
import { ChatSidebar } from "./chat-sidebar";
import { ChatWindow } from "./chat-window";
import { useSyncUser } from "@/hooks/use-sync-user";
import { cn } from "@/lib/utils";
import { MessageSquare } from "lucide-react";

export function ChatLayout() {
  useSyncUser();
  const [selectedConversation, setSelectedConversation] =
    useState<Id<"conversations"> | null>(null);

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Sidebar - hidden on mobile when chat is active */}
      <div
        className={cn(
          "w-full shrink-0 md:w-80 lg:w-96",
          selectedConversation ? "hidden md:block" : "block"
        )}
      >
        <ChatSidebar
          selectedConversation={selectedConversation}
          onSelectConversation={setSelectedConversation}
          onMobileClose={() => {}}
        />
      </div>

      {/* Chat Window */}
      <div
        className={cn(
          "flex-1",
          !selectedConversation ? "hidden md:flex" : "flex"
        )}
      >
        {selectedConversation ? (
          <div className="flex-1">
            <ChatWindow
              key={selectedConversation}
              conversationId={selectedConversation}
              onBack={() => setSelectedConversation(null)}
            />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-secondary">
              <MessageSquare className="size-8 text-muted-foreground" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground">
                Welcome to Chat
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a conversation or start a new one
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
