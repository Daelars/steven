import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  videos: defineTable({
    url: v.string(),
    likes: v.number(),
    createdAt: v.number(),
    views: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_likes", ["likes"]),
  likes: defineTable({
    videoId: v.id("videos"),
    userId: v.string(), // anonymousId from localStorage
  })
    .index("by_videoId", ["videoId"])
    .index("by_user_video", ["userId", "videoId"]),
});
