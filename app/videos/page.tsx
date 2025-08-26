// src/app/page.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { generateUploadButton } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { Upload, Heart, Eye, Play, Loader2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";

const UploadButton = generateUploadButton<OurFileRouter>();

type Video = {
  _id: string;
  url: string;
  likes: number;
  createdAt: number;
  views?: number;
};

// Generate or retrieve anonymousId from localStorage
function getAnonymousId(): string {
  if (typeof window === "undefined") return "server_rendering";
  let anonymousId = localStorage.getItem("anonymousId");
  if (!anonymousId) {
    anonymousId = uuidv4();
    localStorage.setItem("anonymousId", anonymousId);
  }
  return anonymousId;
}

export default function Videos() {
  // Keep undefined during load so we can show a loader instead of empty state
  const videos = useQuery(api.videos.list) as Video[] | undefined;

  const createVideo = useMutation(api.videos.create);
  const toggleLike = useMutation(api.videos.toggleLike);
  const recordView = useMutation(api.videos.view);

  const anonymousId = useMemo(getAnonymousId, []);

  // Optimistic view counts
  const [localViewCounts, setLocalViewCounts] = useState<
    Record<string, number>
  >({});

  const isLoading = videos === undefined;

  const sorted = useMemo(
    () =>
      videos ? [...videos].sort((a, b) => b.likes - a.likes) : ([] as Video[]),
    [videos]
  );

  // Queue uploads so we don't drop saves when many complete at once
  const uploadQueue = useRef<Promise<void>>(Promise.resolve());

  function handleUploaded(url?: string) {
    if (!url) return;
    uploadQueue.current = uploadQueue.current
      .then(async () => {
        await createVideo({ url });
      })
      .then(() => undefined)
      .catch(() => undefined);
  }

  async function onToggleLike(videoId: string) {
    await toggleLike({ videoId: videoId as any, anonymousId });
  }

  const viewedVideoIds = useRef(new Set<string>());
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = feedRef.current;
    if (!root) return;

    const vids = Array.from(
      root.querySelectorAll("video")
    ) as HTMLVideoElement[];

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          const videoId = v.dataset.videoId;
          if (!videoId) return;

          if (e.isIntersecting && e.intersectionRatio >= 0.65) {
            v.play().catch(() => {});

            // Only record view once per session
            if (!viewedVideoIds.current.has(videoId)) {
              // Optimistically increment the view count
              setLocalViewCounts((prev) => ({
                ...prev,
                [videoId]: (prev[videoId] || 0) + 1,
              }));

              recordView({ id: videoId as any }).catch(console.error);
              viewedVideoIds.current.add(videoId);
            }
          } else {
            v.pause();
          }
        });
      },
      { root, threshold: [0.65] }
    );

    vids.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, [sorted, recordView]);

  // Clear local view counts when videos change significantly
  useEffect(() => {
    return () => {
      setLocalViewCounts({});
    };
  }, []);

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <section
        ref={feedRef}
        className="h-[100svh] snap-y snap-mandatory overflow-y-auto"
      >
        {isLoading ? (
          <div className="flex h-[100svh] flex-col items-center justify-center gap-3 p-4 text-white/80">
            <Loader2 className="h-6 w-6 animate-spin" />
            <p className="text-sm">Loading videos…</p>
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex h-[100svh] flex-col items-center justify-center p-4 text-white/60">
            <p className="mb-4 text-lg">
              No videos yet — be the first to upload one!
            </p>
            <UploadFab onUploaded={handleUploaded} />
          </div>
        ) : (
          sorted.map((v) => (
            <Slide
              key={v._id}
              video={v}
              onLike={() => onToggleLike(v._id)}
              onUploaded={handleUploaded}
              anonymousId={anonymousId}
              localViewCount={localViewCounts[v._id] || 0}
            />
          ))
        )}
      </section>
    </main>
  );
}

/* ---------- Slide ---------- */

function Slide({
  video,
  onLike,
  onUploaded,
  anonymousId,
  localViewCount,
}: {
  video: Video;
  onLike: () => void;
  onUploaded: (url?: string) => void;
  anonymousId: string;
  localViewCount: number;
}) {
  const vRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);

  const hasLiked = useQuery(api.videos.getUserLikeStatus, {
    videoId: video._id as any,
    anonymousId,
  });

  function togglePlay() {
    const v = vRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  // Calculate total view count (database + optimistic)
  const totalViews = (video.views || 0) + localViewCount;

  return (
    <article className="relative h-[100dvh] w-full snap-start bg-black">
      {/* Stage: full-bleed on mobile, constrained on desktop like TikTok */}
      <div className="relative h-full w-full">
        <div className="absolute inset-0 mx-auto h-full w-full md:max-w-[700px] lg:max-w-[820px] xl:max-w-[900px] 2xl:max-w-[980px]">
          {/* Centered stage area to preserve native aspect (no cropping) */}
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <video
              ref={vRef}
              src={video.url}
              className="max-h-full max-w-full object-contain"
              playsInline
              muted
              loop
              controls={false}
              data-video-id={video._id}
              onClick={togglePlay}
              onPlay={() => setPaused(false)}
              onPause={() => setPaused(true)}
            />
          </div>

          {/* Center play overlay */}
          <div
            className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/40 p-4 text-white transition-opacity duration-200 ${
              paused ? "opacity-100" : "opacity-0"
            }`}
          >
            <Play className="h-7 w-7 opacity-80" />
          </div>

          {/* Right action rail - Heart, Upload, Eye, Like Count (circle), View Count (circle) */}
          <div
            className="pointer-events-none absolute bottom-[6.5rem] right-[max(env(safe-area-inset-right),0.75rem)] 
            flex flex-col items-center gap-3
            md:flex-row md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:right-auto"
            style={
              {
                ["--stage-w" as any]: "900px",
              } as React.CSSProperties
            }
          >
            {/* Heart Button */}
            <div className="pointer-events-auto">
              <button
                onClick={onLike}
                aria-label={hasLiked ? "Unlike" : "Like"}
                className="flex h-12 w-12 items-center justify-center rounded-full 
                bg-neutral-900 text-white border-2 border-neutral-700
                shadow-xl transition hover:bg-neutral-800 active:scale-95
                focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                {hasLiked ? (
                  <Heart className="h-7 w-7 fill-red-500 text-red-500" />
                ) : (
                  <Heart className="h-7 w-7" />
                )}
              </button>
            </div>

            {/* Upload Button */}
            <div className="pointer-events-auto">
              <UploadFab onUploaded={onUploaded} />
            </div>

            {/* Eye Button */}
            <div
              aria-label="Views"
              className="flex h-12 w-12 items-center justify-center rounded-full 
              bg-neutral-900 text-white border-2 border-neutral-700 shadow-xl"
            >
              <Eye className="h-6 w-6" />
            </div>

            {/* Like Count (circle) */}
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full
                         bg-neutral-900 text-white border-2 border-neutral-700 shadow-xl
                         text-sm font-bold select-none"
            >
              {video.likes.toLocaleString?.() ?? video.likes}
            </span>

            {/* View Count (circle) */}
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full
                         bg-neutral-900 text-white border-2 border-neutral-700 shadow-xl
                         text-sm font-bold select-none"
            >
              {totalViews.toLocaleString?.() ?? totalViews}
            </span>
          </div>

          {/* Bottom metadata gradient, confined to stage width on desktop */}
        </div>
      </div>
    </article>
  );
}

/* ---------- Upload FAB with maximum accessibility ---------- */

function UploadFab({
  onUploaded,
  className = "",
}: {
  onUploaded: (url?: string) => void;
  className?: string;
}) {
  return (
    <UploadButton
      endpoint="videoUploader"
      onClientUploadComplete={(files) => {
        const urls =
          files
            ?.map((f) => f.serverData?.url ?? f.url)
            .filter((u): u is string => !!u) ?? [];
        const unique = Array.from(new Set(urls));
        unique.forEach((u) => onUploaded(u));
      }}
      onUploadError={(err) => {
        console.error("Upload error:", err);
      }}
      className={`ut-container ${className}
        ut-button:h-12 ut-button:w-12 ut-button:rounded-full ut-button:p-0
        ut-button:bg-neutral-900 ut-button:text-white
        ut-button:border-2 ut-button:border-neutral-700
        ut-button:shadow-xl ut-button:backdrop-blur-md
        ut-button:hover:bg-neutral-800 ut-button:active:scale-95
        ut-button:focus:outline-none ut-button:focus:ring-2 ut-button:focus:ring-blue-400
        ut-button:ut-readying:opacity-70 ut-button:ut-uploading:opacity-70
        ut-allowed-content:hidden
      `}
      content={{
        button: ({ isUploading }) =>
          isUploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          ),
      }}
    />
  );
}
