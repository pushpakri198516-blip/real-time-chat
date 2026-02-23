import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const messageId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      text: args.text,
      isDeleted: false,
      reactions: [],
    });

    // Update conversation with last message
    await ctx.db.patch(args.conversationId, {
      lastMessageText: args.text,
      lastMessageTime: Date.now(),
      lastMessageSenderId: args.senderId,
    });

    // Clear typing indicator for sender
    const typing = await ctx.db
      .query("typingIndicators")
      .withIndex("by_conversationId_userId", (q) =>
        q.eq("conversationId", args.conversationId).eq("userId", args.senderId)
      )
      .unique();

    if (typing) {
      await ctx.db.delete(typing._id);
    }

    return messageId;
  },
});

export const list = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .collect();

    // Enrich with sender info
    const enriched = await Promise.all(
      messages.map(async (msg) => {
        const sender = await ctx.db
          .query("users")
          .withIndex("by_clerkId", (q) => q.eq("clerkId", msg.senderId))
          .unique();
        return {
          ...msg,
          sender,
        };
      })
    );

    return enriched;
  },
});

export const softDelete = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.messageId, {
      text: "This message was deleted",
      isDeleted: true,
      reactions: [],
    });
  },
});

export const toggleReaction = mutation({
  args: {
    messageId: v.id("messages"),
    emoji: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message || message.isDeleted) return;

    const existingIndex = message.reactions.findIndex(
      (r) => r.emoji === args.emoji && r.userId === args.userId
    );

    let newReactions;
    if (existingIndex >= 0) {
      newReactions = message.reactions.filter(
        (_, i) => i !== existingIndex
      );
    } else {
      newReactions = [...message.reactions, { emoji: args.emoji, userId: args.userId }];
    }

    await ctx.db.patch(args.messageId, { reactions: newReactions });
  },
});
