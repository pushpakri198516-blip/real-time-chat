"use client";

import {
  SignedIn,
  SignedOut,
  SignInButton,
} from "@clerk/nextjs";
import { ChatLayout } from "@/components/chat/chat-layout";
import { Button } from "@/components/ui/button";
import { MessageSquare } from "lucide-react";

export default function Home() {
  return (
    <>
      <SignedIn>
        <ChatLayout />
      </SignedIn>
      <SignedOut>
        <div className="flex h-dvh flex-col items-center justify-center gap-6 bg-background p-4">
          <div className="flex size-20 items-center justify-center rounded-2xl bg-primary">
            <MessageSquare className="size-10 text-primary-foreground" />
          </div>
          <div className="text-center">
            <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground">
              Real-Time Chat
            </h1>
            <p className="mt-2 text-pretty text-muted-foreground">
              Sign in to start messaging with others in real time
            </p>
          </div>
          <SignInButton mode="modal">
            <Button size="lg" className="mt-2">
              Sign In to Continue
            </Button>
          </SignInButton>
        </div>
      </SignedOut>
    </>
  );
}
