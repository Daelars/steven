import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// List all videos by newest first
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("videos")
      .withIndex("by_createdAt")
      .order("desc")
      .collect();
  },
});

// Create a single video
export const create = mutation({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    await ctx.db.insert("videos", {
      url,
      likes: 0,
      views: 0,
      createdAt: Date.now(),
    });
  },
});

// Create many videos in a single call (batch)
export const createMany = mutation({
  args: { urls: v.array(v.string()) },
  handler: async (ctx, { urls }) => {
    const now = Date.now();
    const ids = [];
    for (const url of urls) {
      const id = await ctx.db.insert("videos", {
        url,
        likes: 0,
        views: 0,
        createdAt: now,
      });
      ids.push(id);
    }
    return ids;
  },
});

// Record a view
export const view = mutation({
  args: { id: v.id("videos") },
  handler: async (ctx, { id }) => {
    const video = await ctx.db.get(id);
    if (!video) throw new Error("Video not found");
    await ctx.db.patch(id, { views: (video.views ?? 0) + 1 });
  },
});

// Toggle like/unlike for an anonymous user
export const toggleLike = mutation({
  args: { videoId: v.id("videos"), anonymousId: v.string() },
  handler: async (ctx, { videoId, anonymousId }) => {
    const video = await ctx.db.get(videoId);
    if (!video) throw new Error("Video not found");

    const existingLike = await ctx.db
      .query("likes")
      .withIndex("by_user_video", (q) =>
        q.eq("userId", anonymousId).eq("videoId", videoId)
      )
      .first();

    if (existingLike) {
      await ctx.db.delete(existingLike._id);
      const newLikes = Math.max(0, (video.likes ?? 0) - 1);
      await ctx.db.patch(videoId, { likes: newLikes });
      return false;
    } else {
      await ctx.db.insert("likes", { videoId, userId: anonymousId });
      const newLikes = (video.likes ?? 0) + 1;
      await ctx.db.patch(videoId, { likes: newLikes });
      return true;
    }
  },
});

// Check if anonymous user has liked a video
export const getUserLikeStatus = query({
  args: { videoId: v.id("videos"), anonymousId: v.string() },
  handler: async (ctx, { videoId, anonymousId }) => {
    const existingLike = await ctx.db
      .query("likes")
      .withIndex("by_user_video", (q) =>
        q.eq("userId", anonymousId).eq("videoId", videoId)
      )
      .first();
    return !!existingLike;
  },
});
