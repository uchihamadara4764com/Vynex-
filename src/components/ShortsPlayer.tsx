import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  MessageCircle,
  Music2,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Creator, MediaItem } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

interface ShortsPlayerProps {
  shorts: MediaItem[];
  initialShortId?: string | null;
  getCreator: (id: string) => Creator;
  likedIds: string[];
  savedIds: string[];
  downloadedIds: string[];
  subscribedIds: string[];
  currentUserId: string;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onOpenDownload: (item: MediaItem) => void;
  onToggleSubscribe: (creatorId: string) => void;
  onShare: (item: MediaItem) => void;
  onAddComment: (itemId: string, text: string) => void;
  onTrackView: (id: string) => void;
  onOpenCreator: (creatorId: string) => void;
}

export const ShortsPlayer: React.FC<ShortsPlayerProps> = ({
  shorts,
  initialShortId,
  getCreator,
  likedIds,
  savedIds,
  downloadedIds,
  subscribedIds,
  currentUserId,
  onToggleLike,
  onToggleSave,
  onOpenDownload,
  onToggleSubscribe,
  onShare,
  onAddComment,
  onTrackView,
  onOpenCreator,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const slideRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastTapRef = useRef<Record<string, number>>({});

  const [activeId, setActiveId] = useState<string>(initialShortId || shorts[0]?.id || '');
  const [muted, setMuted] = useState(true);
  const [muteIndicator, setMuteIndicator] = useState<'muted' | 'unmuted' | null>(null);
  const [heartBurstId, setHeartBurstId] = useState<string | null>(null);
  const [commentDrawerId, setCommentDrawerId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [progress, setProgress] = useState(0);

  const activeIndex = shorts.findIndex((s) => s.id === activeId);
  const activeCommentItem = shorts.find((s) => s.id === commentDrawerId) || null;

  // Scroll to initial short if requested
  useEffect(() => {
    if (initialShortId && slideRefs.current[initialShortId]) {
      slideRefs.current[initialShortId]?.scrollIntoView({ behavior: 'auto' });
      setActiveId(initialShortId);
    }
  }, [initialShortId]);

  // Track visible slide using IntersectionObserver
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const id = (entry.target as HTMLElement).dataset.shortId;
            if (id) {
              setActiveId(id);
              setProgress(0);
            }
          }
        }
      },
      { root, threshold: [0.6] }
    );

    shorts.forEach((s) => {
      const el = slideRefs.current[s.id];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [shorts]);

  // Log active short into Watch History
  useEffect(() => {
    if (activeId) onTrackView(activeId);
  }, [activeId, onTrackView]);

  // Sync HTML5 video autoplay and mute state
  useEffect(() => {
    shorts.forEach((s) => {
      const vid = videoRefs.current[s.id];
      if (!vid) return;
      vid.muted = muted;
      if (s.id === activeId) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
        vid.currentTime = 0;
      }
    });
  }, [activeId, muted, shorts]);

  // Simulated progress bar for active image-based short
  useEffect(() => {
    const active = shorts.find((s) => s.id === activeId);
    if (!active || active.mediaKind === 'video') return;
    const durationMs = (active.durationSec || 18) * 1000;
    const step = 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (step / durationMs) * 100;
        return next >= 100 ? 0 : next;
      });
    }, step);
    return () => window.clearInterval(timer);
  }, [activeId, shorts]);

  const stepTo = (index: number) => {
    const clamped = Math.max(0, Math.min(shorts.length - 1, index));
    const target = shorts[clamped];
    if (target) {
      slideRefs.current[target.id]?.scrollIntoView({ behavior: 'smooth' });
      setActiveId(target.id);
    }
  };

  const handleTapMedia = (short: MediaItem) => {
    const now = Date.now();
    const prev = lastTapRef.current[short.id] || 0;
    if (now - prev < 300) {
      if (!likedIds.includes(short.id)) onToggleLike(short.id);
      setHeartBurstId(null);
      requestAnimationFrame(() => setHeartBurstId(short.id));
      setTimeout(() => setHeartBurstId((cur) => (cur === short.id ? null : cur)), 820);
    } else {
      const nextMuted = !muted;
      setMuted(nextMuted);
      setMuteIndicator(nextMuted ? 'muted' : 'unmuted');
      setTimeout(() => setMuteIndicator(null), 900);
    }
    lastTapRef.current[short.id] = now;
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentItem) return;
    const text = commentDraft.trim();
    if (!text) return;
    onAddComment(activeCommentItem.id, text);
    setCommentDraft('');
  };

  if (shorts.length === 0) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex items-center justify-center text-zinc-400 text-sm">
        No Shorts uploaded yet. Tap + to share your first vertical video.
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-3.5rem-4rem)] lg:h-[calc(100vh-3.5rem)] w-full bg-[#070709] flex items-center justify-center overflow-hidden">
      {/* Vertical Snap Scroll Feed */}
      <div
        ref={containerRef}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar flex flex-col items-center"
      >
        {shorts.map((short) => {
          const creator = getCreator(short.creatorId);
          const liked = likedIds.includes(short.id);
          const saved = savedIds.includes(short.id);
          const subscribed = subscribedIds.includes(creator.id);
          const isActive = short.id === activeId;
          const isRealVideo = short.mediaKind === 'video' && Boolean(short.mediaUrl);

          return (
            <div
              key={short.id}
              data-short-id={short.id}
              ref={(el) => {
                slideRefs.current[short.id] = el;
              }}
              className="w-full h-full shrink-0 snap-start flex items-center justify-center lg:py-4"
            >
              <div className="keep-dark relative w-full h-full lg:w-auto lg:h-full lg:aspect-[9/16] lg:rounded-2xl overflow-hidden bg-black shadow-2xl ring-1 ring-white/[0.08]">
                {/* Media Layer */}
                <div
                  onClick={() => handleTapMedia(short)}
                  className="absolute inset-0 cursor-pointer select-none"
                >
                  {isRealVideo ? (
                    <video
                      ref={(el) => {
                        videoRefs.current[short.id] = el;
                      }}
                      src={short.mediaUrl}
                      loop
                      muted={muted}
                      playsInline
                      onTimeUpdate={(e) => {
                        if (isActive && e.currentTarget.duration > 0) {
                          setProgress((e.currentTarget.currentTime / e.currentTarget.duration) * 100);
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className={`w-full h-full ${isActive ? 'animate-ken-burns' : ''}`}>
                      <MediaVisual
                        src={short.mediaUrl}
                        alt={short.title}
                        posterTheme={short.posterTheme}
                      />
                    </div>
                  )}
                </div>

                {/* Scrim overlays */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                {/* Top Mute Pill */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMuted((m) => !m);
                  }}
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/65 transition-colors z-10"
                  aria-label={muted ? 'Unmute short' : 'Mute short'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                {/* Transient Mute/Unmute Feedback */}
                {muteIndicator && isActive && (
                  <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-black/65 backdrop-blur-md text-white flex items-center justify-center animate-fade-slide-up z-20">
                    {muteIndicator === 'muted' ? <VolumeX className="w-7 h-7" /> : <Volume2 className="w-7 h-7" />}
                  </div>
                )}

                {/* Double-Tap Heart Burst */}
                {heartBurstId === short.id && (
                  <div className="pointer-events-none absolute left-1/2 top-1/2 animate-heart-pop z-20">
                    <Heart className="w-24 h-24 text-white fill-[#ff4747] drop-shadow-2xl" />
                  </div>
                )}

                {/* Right Floating Action Column */}
                <div className="absolute right-3 bottom-20 flex flex-col items-center gap-4 z-10">
                  <button
                    onClick={() => onToggleLike(short.id)}
                    className="flex flex-col items-center gap-1 group"
                    aria-label={liked ? 'Unlike' : 'Like'}
                  >
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all active:scale-90 ${
                        liked ? 'bg-[#ff4747] text-white' : 'bg-black/45 text-white hover:bg-black/65'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
                    </span>
                    <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                      {formatCompact(short.likes + (liked ? 1 : 0))}
                    </span>
                  </button>

                  <button
                    onClick={() => setCommentDrawerId(short.id)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Comments"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-colors">
                      <MessageCircle className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                      {short.comments.length}
                    </span>
                  </button>

                  <button
                    onClick={() => onShare(short)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Share"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-colors">
                      <Share2 className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold text-white tabular-nums drop-shadow">
                      {formatCompact(short.shares)}
                    </span>
                  </button>

                  <button
                    onClick={() => onToggleSave(short.id)}
                    className="flex flex-col items-center gap-1"
                    aria-label={saved ? 'Remove bookmark' : 'Save'}
                  >
                    <span
                      className={`w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
                        saved ? 'bg-white text-[#0a0a0d]' : 'bg-black/45 hover:bg-black/65 text-white'
                      }`}
                    >
                      <Bookmark className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                    </span>
                    <span className="text-[11px] font-semibold text-white drop-shadow">
                      {saved ? 'Saved' : 'Save'}
                    </span>
                  </button>

                  <button
                    onClick={() => onOpenDownload(short)}
                    className="flex flex-col items-center gap-1"
                    aria-label="Download short"
                  >
                    <span
                      className={`w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
                        downloadedIds.includes(short.id)
                          ? 'bg-emerald-500/80 text-white'
                          : 'bg-black/45 hover:bg-black/65 text-white'
                      }`}
                    >
                      {downloadedIds.includes(short.id) ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <Download className="w-5 h-5" />
                      )}
                    </span>
                    <span className="text-[11px] font-semibold text-white drop-shadow">
                      {downloadedIds.includes(short.id) ? 'Offline' : 'Save file'}
                    </span>
                  </button>
                </div>

                {/* Bottom Creator Info & Caption */}
                <div className="absolute left-4 right-20 bottom-5 z-10 text-white">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCreator(creator.id);
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left group focus-visible:outline-none"
                      aria-label={`Open ${creator.name}'s channel`}
                    >
                      <Avatar
                        initials={creator.initials}
                        gradient={creator.avatarGradient}
                        src={creator.avatarUrl}
                        alt={creator.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold flex items-center gap-1 truncate drop-shadow group-hover:underline">
                          {creator.handle}
                          {creator.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-zinc-200 shrink-0" />
                          )}
                        </p>
                      </div>
                    </button>
                    {creator.id !== currentUserId && (
                      <button
                        onClick={() => onToggleSubscribe(creator.id)}
                        className={`ml-1 px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          subscribed
                            ? 'bg-white/20 backdrop-blur-sm text-white'
                            : 'bg-white text-[#0a0a0d] hover:bg-zinc-200'
                        }`}
                      >
                        {subscribed ? 'Subscribed' : 'Subscribe'}
                      </button>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-display text-[15px] font-semibold leading-snug drop-shadow line-clamp-1">
                    {short.title}
                  </h3>
                  <p className="mt-1 text-[13px] text-zinc-200 leading-snug line-clamp-2 drop-shadow">
                    {short.caption}
                  </p>

                  {short.audioLabel && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-zinc-300">
                      <Music2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{short.audioLabel}</span>
                    </div>
                  )}
                </div>

                {/* Progress Hairline */}
                <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20 z-20">
                  <div
                    className="h-full bg-[#ff4747] transition-[width] duration-100 linear"
                    style={{ width: `${isActive ? progress : 0}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Step Controls */}
      <div className="hidden lg:flex flex-col gap-2.5 absolute right-6 top-1/2 -translate-y-1/2 z-20">
        <button
          onClick={() => stepTo(activeIndex - 1)}
          disabled={activeIndex <= 0}
          className="w-11 h-11 rounded-full bg-[#18181f] border border-white/[0.08] text-white flex items-center justify-center hover:bg-[#23232c] disabled:opacity-35 transition-colors"
          aria-label="Previous short"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <span className="text-center text-[11px] font-mono tabular-nums text-zinc-400">
          {activeIndex + 1}/{shorts.length}
        </span>
        <button
          onClick={() => stepTo(activeIndex + 1)}
          disabled={activeIndex >= shorts.length - 1}
          className="w-11 h-11 rounded-full bg-[#18181f] border border-white/[0.08] text-white flex items-center justify-center hover:bg-[#23232c] disabled:opacity-35 transition-colors"
          aria-label="Next short"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      {/* Comments Bottom Sheet / Drawer */}
      {activeCommentItem && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end lg:items-center justify-center"
          onClick={() => setCommentDrawerId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[75vh] rounded-t-3xl lg:rounded-2xl bg-[#14141a] border border-white/[0.1] flex flex-col overflow-hidden animate-modal-in"
          >
            <div className="px-4 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white tabular-nums">
                Comments · {activeCommentItem.comments.length}
              </h3>
              <button
                onClick={() => setCommentDrawerId(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08]"
                aria-label="Close comments"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {activeCommentItem.comments.length === 0 ? (
                <p className="text-center text-sm text-zinc-500 py-8">
                  No comments yet. Drop the first note!
                </p>
              ) : (
                activeCommentItem.comments.map((cm) => (
                  <div key={cm.id} className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCommentDrawerId(null);
                        onOpenCreator(cm.authorId);
                      }}
                      className="shrink-0 rounded-full"
                      aria-label={`Open ${cm.authorName}'s channel`}
                    >
                      <Avatar
                        initials={cm.authorInitials}
                        gradient={cm.authorGradient}
                        src={cm.authorAvatarUrl}
                        alt={cm.authorName}
                        size="xs"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-zinc-200 leading-snug">
                        <button
                          type="button"
                          onClick={() => {
                            setCommentDrawerId(null);
                            onOpenCreator(cm.authorId);
                          }}
                          className="font-semibold text-white mr-1.5 hover:underline"
                        >
                          {cm.authorName}
                        </button>
                        {cm.text}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{cm.createdAt}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handlePostComment}
              className="p-3 border-t border-white/[0.07] flex items-center gap-2 bg-[#111116]"
            >
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 h-10 px-3.5 rounded-full bg-[#1b1b23] text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentDraft.trim()}
                className="w-10 h-10 rounded-full bg-[#ff4747] hover:bg-[#e63b3b] disabled:bg-zinc-800 disabled:text-zinc-500 text-white flex items-center justify-center transition-colors shrink-0"
                aria-label="Send comment"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
