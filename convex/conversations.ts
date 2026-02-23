import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const createOrGet = mutation({
  args: {
    participantIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const sorted = [...args.participantIds].sort();

    // Check for existing 1-on-1 conversation
    const allConversations = await ctx.db.query("conversations").collect();
    const existing = allConversations.find((conv) => {
      const convSorted = [...conv.participantIds].sort();
      return (
        convSorted.length === sorted.length &&
        convSorted.every((id, i) => id === sorted[i])
      );
    });

    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert("conversations", {
      participantIds: sorted,
      lastMessageText: undefined,
      lastMessageTime: undefined,
      lastMessageSenderId: undefined,
    });
  },
});

export const listForUser = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const allConversations = await ctx.db.query("conversations").collect();
    const userConversations = allConversations.filter((conv) =>
      conv.participantIds.includes(args.clerkId)
    );

    // Sort by last message time, most recent first
    userConversations.sort(
      (a, b) => (b.lastMessageTime ?? 0) - (a.lastMessageTime ?? 0)
    );

    // Enrich with participant info
    const enriched = await Promise.all(
      userConversations.map(async (conv) => {
        const otherIds = conv.participantIds.filter(
          (id) => id !== args.clerkId
        );
        const others = await Promise.all(
          otherIds.map(async (id) => {
            return await ctx.db
              .query("users")
              .withIndex("by_clerkId", (q) => q.eq("clerkId", id))
              .unique();
          })
        );
        return {
          ...conv,
          otherParticipants: others.filter(Boolean),
        };
      })
    );

    return enriched;
  },
});

export const get = query({
  args: { id: v.id("conversations") },
  handler: async (ctx, args) => {
    const conv = await ctx.db.get(args.id);
    if (!conv) return null;

    const participants = await Promise.all(
      conv.participantIds.map(async (id) => {
        return await ctx.db
          .query("users")
          .withIndex("by_clerkId", (q) => q.eq("clerkId", id))
          .unique();
      })
    );

    return {
      ...conv,
      participants: participants.filter(Boolean),
    };
  },
});
