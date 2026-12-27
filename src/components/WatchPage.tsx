import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FastForward,
  Gauge,
  Maximize,
  Minimize,
  Minimize2,
  Pause,
  Play,
  Rewind,
  RotateCcw,
  RotateCw,
  Settings,
  Share2,
  SlidersHorizontal,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Creator, MediaItem, VideoQuality } from '../types';
import { formatCompact, formatDuration } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';
import { VideoCard } from './VideoCard';

interface WatchPageProps {
  video: MediaItem;
  creator: Creator;
  recommended: MediaItem[];
  getCreator: (id: string) => Creator;
  liked: boolean;
  disliked: boolean;
  saved: boolean;
  isDownloaded: boolean;
  subscribed: boolean;
  isOwnVideo: boolean;
  onBack: (isPlayingNow: boolean, currentTimeNow: number, durationNow: number) => void;
  onMinimize: (isPlayingNow: boolean, currentTimeNow: number, durationNow: number) => void;
  initialTime?: number;
  onSelectVideo: (id: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onToggleLike: (id: string) => void;
  onToggleDislike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onOpenDownload: (item: MediaItem) => void;
  onToggleSubscribe: (creatorId: string) => void;
  onShare: (item: MediaItem) => void;
  onAddComment: (itemId: string, text: string) => void;
  onToggleCommentLike: (itemId: string, commentId: string) => void;
  currentUserInitials: string;
  currentUserGradient: string;
  currentUserAvatarUrl?: string;
  autoplayNext: boolean;
  onToggleAutoplayNext: () => void;
}

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];
const QUALITIES: VideoQuality[] = ['Auto', '1080p HD', '720p', '480p'];

type SettingsView = 'main' | 'speed' | 'quality';

interface SeekFeedback {
  side: 'left' | 'right';
  amount: number;
  key: number;
}

export const WatchPage: React.FC<WatchPageProps> = ({
  video,
  creator,
  recommended,
  getCreator,
  liked,
  disliked,
  saved,
  isDownloaded,
  subscribed,
  isOwnVideo,
  onBack,
  onMinimize,
  initialTime = 0,
  onSelectVideo,
  onOpenCreator,
  onToggleLike,
  onToggleDislike,
  onToggleSave,
  onOpenDownload,
  onToggleSubscribe,
  onShare,
  onAddComment,
  onToggleCommentLike,
  currentUserInitials,
  currentUserGradient,
  currentUserAvatarUrl,
  autoplayNext,
  onToggleAutoplayNext,
}) => {
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' }>({ time: 0, side: 'right' });
  const seekFeedbackTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const isHolding2xRef = useRef(false);
  const suppressClickRef = useRef(false);
  const currentTimeRef = useRef(0);

  const totalSec = video.durationSec || 240;
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [realDuration, setRealDuration] = useState(totalSec);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState(1);
  const [holding2x, setHolding2x] = useState(false);
  const [quality, setQuality] = useState<VideoQuality>('1080p HD');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsView, setSettingsView] = useState<SettingsView>('main');
  const [seekFeedback, setSeekFeedback] = useState<SeekFeedback | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [descExpanded, setDescExpanded] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');

  const isRealVideo = video.mediaKind === 'video' && Boolean(video.mediaUrl);
  const effectiveSpeed = holding2x ? 2 : speed;

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // Reset player state when video changes
  useEffect(() => {
    const startAt = initialTime > 0 ? Math.min(initialTime, video.durationSec || 240) : 0;
    setCurrentTime(startAt);
    currentTimeRef.current = startAt;
    setRealDuration(video.durationSec || 240);
    setIsPlaying(true);
    setDescExpanded(false);
    setSettingsOpen(false);
    setSettingsView('main');
    setHolding2x(false);
    isHolding2xRef.current = false;
    if (isRealVideo && videoElRef.current && startAt > 0) {
      videoElRef.current.currentTime = startAt;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [video.id, video.durationSec]);

  // Auto-play next video when playback ends
  const handlePlaybackComplete = () => {
    if (autoplayNext && recommended.length > 0) {
      onSelectVideo(recommended[0].id);
    } else {
      setIsPlaying(false);
    }
  };

  // Simulated playback clock for image/poster sample videos
  useEffect(() => {
    if (isRealVideo || !isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * effectiveSpeed;
        if (next >= realDuration) {
          window.setTimeout(handlePlaybackComplete, 0);
          return realDuration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isRealVideo, isPlaying, effectiveSpeed, realDuration, autoplayNext, recommended]);

  // Sync HTML5 video element
  useEffect(() => {
    if (!isRealVideo || !videoElRef.current) return;
    const el = videoElRef.current;
    el.muted = muted;
    el.volume = volume;
    el.playbackRate = effectiveSpeed;
    if (isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isRealVideo, isPlaying, muted, volume, effectiveSpeed]);

  // Close settings popover on outside click
  useEffect(() => {
    if (!settingsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
        setSettingsView('main');
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [settingsOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((m) => !m);
      } else if (e.key === 'ArrowRight') {
        triggerSeekWithRipple('right', 10);
      } else if (e.key === 'ArrowLeft') {
        triggerSeekWithRipple('left', 10);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
      if (seekFeedbackTimerRef.current) window.clearTimeout(seekFeedbackTimerRef.current);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  const revealControls = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (settingsOpen) return;
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying) setControlsVisible(false);
    }, 2800);
  };

  const handleSkip = (delta: number) => {
    const next = Math.max(0, Math.min(realDuration, currentTimeRef.current + delta));
    setCurrentTime(next);
    currentTimeRef.current = next;
    if (isRealVideo && videoElRef.current) {
      videoElRef.current.currentTime = next;
    }
  };

  const triggerSeekWithRipple = (side: 'left' | 'right', seconds = 10) => {
    handleSkip(side === 'left' ? -seconds : seconds);
    setSeekFeedback((prev) => ({
      side,
      amount: prev && prev.side === side ? prev.amount + seconds : seconds,
      key: Date.now(),
    }));
    if (seekFeedbackTimerRef.current) window.clearTimeout(seekFeedbackTimerRef.current);
    seekFeedbackTimerRef.current = window.setTimeout(() => {
      setSeekFeedback(null);
    }, 760);
  };

  // Hold-for-2x pointer handlers
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isHolding2xRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      isHolding2xRef.current = true;
      suppressClickRef.current = true;
      setHolding2x(true);
      if (!isPlaying) setIsPlaying(true);
    }, 280);
  };

  const endHold2x = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (isHolding2xRef.current) {
      isHolding2xRef.current = false;
      setHolding2x(false);
      // Keep click suppression briefly so pointer release doesn't toggle pause
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
  };

  // Double-tap left/right to seek -10s / +10s
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
      setSettingsView('main');
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const side: 'left' | 'right' = relX < 0.5 ? 'left' : 'right';
    const now = Date.now();
    const isDoubleTap =
      now - lastTapRef.current.time < 300 && lastTapRef.current.side === side;

    if (isDoubleTap) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      triggerSeekWithRipple(side, 10);
      lastTapRef.current = { time: now, side };
      return;
    }

    lastTapRef.current = { time: now, side };
    if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
    singleTapTimerRef.current = window.setTimeout(() => {
      setIsPlaying((p) => !p);
      revealControls();
      singleTapTimerRef.current = null;
    }, 240);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setCurrentTime(next);
    currentTimeRef.current = next;
    if (isRealVideo && videoElRef.current) {
      videoElRef.current.currentTime = next;
    }
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentDraft.trim();
    if (!text) return;
    onAddComment(video.id, text);
    setCommentDraft('');
  };

  const progressPct = realDuration > 0 ? (currentTime / realDuration) * 100 : 0;
  const subCount = creator.subscribers + (subscribed ? 1 : 0);

  return (
    <div className="max-w-[1440px] mx-auto px-0 sm:px-6 py-0 sm:py-4 pb-24 lg:pb-12 animate-fade-slide-up">
      <div className="px-3 sm:px-0 py-2.5 sm:py-0 sm:mb-3 flex items-center justify-between gap-2">
        <button
          onClick={() => onBack(isPlaying, currentTime, realDuration)}
          className="inline-flex items-center gap-2 px-3 py-1.5 -ml-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <button
          onClick={() => onMinimize(isPlaying, currentTime, realDuration)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#17171d] hover:bg-[#23232d] border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors"
          title="Minimize to floating player"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          Mini-player
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
        {/* Main Column */}
        <div className="min-w-0">
          {/* Official YouTube 16:9 Player with Touch Gestures & Gear Settings */}
          <div
            ref={playerContainerRef}
            onMouseMove={revealControls}
            onMouseLeave={() => {
              endHold2x();
              if (isPlaying && !settingsOpen) setControlsVisible(false);
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="keep-dark relative w-full aspect-video sm:rounded-2xl overflow-hidden bg-black group select-none shadow-2xl ring-0 sm:ring-1 sm:ring-white/[0.08]"
          >
            {/* Video Visual Layer */}
            {isRealVideo ? (
              <video
                ref={videoElRef}
                src={video.mediaUrl}
                playsInline
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) setRealDuration(d);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={handlePlaybackComplete}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <div className="w-full h-full overflow-hidden">
                <div
                  className={`w-full h-full ${isPlaying ? 'animate-ken-burns' : ''}`}
                  style={{
                    animationDuration: effectiveSpeed >= 2 ? '9s' : effectiveSpeed > 1 ? '13s' : '18s',
                  }}
                >
                  <MediaVisual
                    src={video.mediaUrl}
                    alt={video.title}
                    posterTheme={video.posterTheme}
                    objectPosition={video.imageObjectPosition}
                  />
                </div>
              </div>
            )}

            {/* Gesture Capture Surface (Double-Tap Left/Right Seek + Hold for 2x Speed) */}
            <div
              className="absolute inset-0 z-10 cursor-pointer touch-manipulation"
              onClick={handleStageClick}
              onPointerDown={handleStagePointerDown}
              onPointerUp={endHold2x}
              onPointerCancel={endHold2x}
              onPointerLeave={endHold2x}
              aria-label="Video player area — double tap sides to seek 10 seconds, hold for 2x speed"
            />

            {/* Floating "2x Speed >>" Pill */}
            {holding2x && (
              <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xl animate-fade-slide-up">
                <span>2x Speed</span>
                <FastForward className="w-3.5 h-3.5 fill-current" />
              </div>
            )}

            {/* Double-Tap Seek Ripple Overlay (Left -10s / Right +10s) */}
            {seekFeedback && (
              <div
                key={seekFeedback.key}
                className={`pointer-events-none absolute inset-y-0 w-[44%] z-20 flex flex-col items-center justify-center bg-white/15 backdrop-blur-[1px] animate-seek-ripple ${
                  seekFeedback.side === 'left'
                    ? 'left-0 rounded-r-full'
                    : 'right-0 rounded-l-full'
                }`}
              >
                {seekFeedback.side === 'left' ? (
                  <Rewind className="w-8 h-8 text-white fill-white/80 drop-shadow" />
                ) : (
                  <FastForward className="w-8 h-8 text-white fill-white/80 drop-shadow" />
                )}
                <span className="mt-1.5 text-sm font-bold text-white tabular-nums drop-shadow">
                  {seekFeedback.side === 'left' ? `-${seekFeedback.amount}s` : `+${seekFeedback.amount}s`}
                </span>
              </div>
            )}

            {/* Center Play Button when Paused */}
            {!isPlaying && !holding2x && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPlaying(true);
                }}
                className="absolute inset-0 z-20 flex items-center justify-center bg-black/30 transition-opacity"
                aria-label="Play video"
              >
                <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/70 backdrop-blur-md text-white flex items-center justify-center border border-white/15 hover:scale-105 transition-transform">
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
                </span>
              </button>
            )}

            {/* Quality Badge (subtle top-left hint when controls visible) */}
            {(controlsVisible || !isPlaying) && !holding2x && (
              <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[10px] font-mono font-semibold text-white/90">
                  {quality}
                </span>
                {speed !== 1 && (
                  <span className="px-2 py-0.5 rounded bg-[#ff0033]/85 text-[10px] font-mono font-semibold text-white">
                    {speed}x
                  </span>
                )}
              </div>
            )}

            {/* Bottom Controls Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/65 to-transparent pt-10 pb-2.5 sm:pb-3 px-3 sm:px-4 transition-opacity duration-200 ${
                controlsVisible || !isPlaying || settingsOpen
                  ? 'opacity-100'
                  : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* Scrubber */}
              <div className="relative flex items-center h-5 group/scrub">
                <div className="absolute inset-x-0 h-1 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-[#ff0033]"
                    style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={realDuration || 1}
                  step={0.1}
                  value={currentTime}
                  onChange={handleScrub}
                  aria-label="Seek video timeline"
                  className="relative z-10 w-full h-5 opacity-0 cursor-pointer"
                />
                <span
                  className="absolute w-3.5 h-3.5 rounded-full bg-[#ff0033] shadow pointer-events-none -translate-x-1/2 scale-0 group-hover/scrub:scale-100 transition-transform"
                  style={{ left: `${Math.min(100, Math.max(0, progressPct))}%` }}
                />
              </div>

              {/* Control Row */}
              <div className="mt-1 flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    onClick={() => setIsPlaying((p) => !p)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/15 transition-colors text-white"
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    onClick={() => triggerSeekWithRipple('left', 10)}
                    className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center hover:bg-white/15 transition-colors text-white"
                    aria-label="Rewind 10 seconds"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => triggerSeekWithRipple('right', 10)}
                    className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center hover:bg-white/15 transition-colors text-white"
                    aria-label="Forward 10 seconds"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setMuted((m) => !m)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/15 transition-colors text-white"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="w-5 h-5" />
                      ) : (
                        <Volume2 className="w-5 h-5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setVolume(v);
                        if (v > 0 && muted) setMuted(false);
                      }}
                      aria-label="Volume"
                      className="hidden md:block w-16 accent-[#ff0033] cursor-pointer"
                    />
                  </div>

                  <span className="ml-1 text-xs font-mono tabular-nums text-zinc-200 whitespace-nowrap">
                    {formatDuration(currentTime)} <span className="text-zinc-400">/</span>{' '}
                    {formatDuration(realDuration)}
                  </span>
                </div>

                <div className="flex items-center gap-1 relative" ref={settingsRef}>
                  {/* Gear Settings Button */}
                  <button
                    onClick={() => {
                      setSettingsOpen((o) => !o);
                      setSettingsView('main');
                    }}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/15 transition-all text-white ${
                      settingsOpen ? 'bg-white/15' : ''
                    }`}
                    aria-label="Video player settings"
                    aria-expanded={settingsOpen}
                  >
                    <Settings
                      className={`w-[18px] h-[18px] transition-transform duration-200 ${
                        settingsOpen ? 'rotate-45' : ''
                      }`}
                    />
                  </button>

                  {/* Settings Popover Menu */}
                  {settingsOpen && (
                    <div
                      className="absolute right-0 bottom-11 w-60 rounded-2xl bg-[#1a1a1f]/95 backdrop-blur-xl border border-white/15 shadow-2xl overflow-hidden py-1.5 text-white animate-modal-in"
                      role="menu"
                    >
                      {settingsView === 'main' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setSettingsView('speed')}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                          >
                            <span className="flex items-center gap-2.5 text-zinc-100">
                              <Gauge className="w-4 h-4 text-zinc-300" />
                              Playback Speed
                            </span>
                            <span className="flex items-center gap-1 text-zinc-300 font-mono">
                              {speed === 1 ? 'Normal' : `${speed}x`}
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSettingsView('quality')}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                          >
                            <span className="flex items-center gap-2.5 text-zinc-100">
                              <SlidersHorizontal className="w-4 h-4 text-zinc-300" />
                              Quality
                            </span>
                            <span className="flex items-center gap-1 text-zinc-300 font-mono">
                              {quality}
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </button>

                          <div className="my-1 h-px bg-white/10" />

                          <button
                            type="button"
                            onClick={onToggleAutoplayNext}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                          >
                            <span className="text-zinc-100">Auto-play Next</span>
                            <span
                              className={`w-9 h-5 rounded-full relative transition-colors ${
                                autoplayNext ? 'bg-[#ff0033]' : 'bg-white/20'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                  autoplayNext ? 'left-[18px]' : 'left-0.5'
                                }`}
                              />
                            </span>
                          </button>
                        </>
                      )}

                      {settingsView === 'speed' && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setSettingsView('main')}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs font-semibold text-zinc-200 border-b border-white/10 hover:bg-white/10"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            Playback Speed
                          </button>
                          {SPEEDS.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                setSpeed(s);
                                setSettingsView('main');
                                setSettingsOpen(false);
                              }}
                              className="w-full px-3.5 py-2 flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                            >
                              <span className="font-mono">{s === 1 ? 'Normal (1x)' : `${s}x`}</span>
                              {speed === s && <Check className="w-4 h-4 text-[#ff0033]" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {settingsView === 'quality' && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setSettingsView('main')}
                            className="w-full px-3 py-2 flex items-center gap-2 text-xs font-semibold text-zinc-200 border-b border-white/10 hover:bg-white/10"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            Video Quality
                          </button>
                          {QUALITIES.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => {
                                setQuality(q);
                                setSettingsView('main');
                                setSettingsOpen(false);
                              }}
                              className="w-full px-3.5 py-2 flex items-center justify-between text-xs hover:bg-white/10 transition-colors"
                            >
                              <span>{q}</span>
                              {quality === q && <Check className="w-4 h-4 text-[#ff0033]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    onClick={toggleFullscreen}
                    className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/15 transition-colors text-white"
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  >
                    {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="px-3 sm:px-0">
            {/* Subtle gesture hint line */}
            <p className="mt-2 text-[11px] text-zinc-500 hidden sm:block">
              Tip: Double-tap left/right to skip 10s • Hold video for 2x speed
            </p>

            {/* Video Title */}
            <h1 className="mt-3 font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {video.title}
            </h1>

            {/* Channel + Action Bar */}
            <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <button
                  onClick={() => onOpenCreator(creator.id)}
                  className="flex items-center gap-3 min-w-0 text-left group rounded-xl py-1 -my-1 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                  aria-label={`Open ${creator.name}'s channel`}
                >
                  <Avatar
                    initials={creator.initials}
                    gradient={creator.avatarGradient}
                    src={creator.avatarUrl}
                    alt={creator.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-[15px] font-semibold text-white group-hover:underline flex items-center gap-1 truncate">
                      {creator.name}
                      {creator.verified && <BadgeCheck className="w-4 h-4 text-zinc-400 shrink-0" />}
                    </p>
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {formatCompact(subCount)} subscribers
                    </p>
                  </div>
                </button>

                {!isOwnVideo && (
                  <button
                    onClick={() => onToggleSubscribe(creator.id)}
                    className={`ml-2 px-4 h-9 rounded-full text-sm font-semibold transition-all whitespace-nowrap shrink-0 active:scale-95 ${
                      subscribed
                        ? 'bg-white/[0.1] text-white hover:bg-white/[0.15]'
                        : 'bg-white text-[#0a0a0d] hover:bg-zinc-200'
                    }`}
                  >
                    {subscribed ? 'Subscribed' : 'Subscribe'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {/* Like / Dislike segmented pill */}
                <div className="inline-flex items-center h-9 rounded-full bg-[#17171d] border border-white/[0.08] overflow-hidden shrink-0">
                  <button
                    onClick={() => onToggleLike(video.id)}
                    className={`h-full px-3.5 flex items-center gap-1.5 text-sm font-medium transition-colors ${
                      liked ? 'text-[#ff4747] bg-white/[0.06]' : 'text-zinc-200 hover:bg-white/[0.06]'
                    }`}
                    aria-label="Like video"
                  >
                    <ThumbsUp className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    <span className="tabular-nums text-xs font-semibold">
                      {formatCompact(video.likes + (liked ? 1 : 0))}
                    </span>
                  </button>
                  <div className="w-px h-5 bg-white/[0.1]" />
                  <button
                    onClick={() => onToggleDislike(video.id)}
                    className={`h-full px-3 flex items-center text-sm transition-colors ${
                      disliked ? 'text-white bg-white/[0.08]' : 'text-zinc-300 hover:bg-white/[0.06]'
                    }`}
                    aria-label="Dislike video"
                  >
                    <ThumbsDown className={`w-4 h-4 ${disliked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <button
                  onClick={() => onShare(video)}
                  className="h-9 px-3.5 rounded-full bg-[#17171d] hover:bg-[#22222b] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>

                <button
                  onClick={() => onToggleSave(video.id)}
                  className={`h-9 px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    saved
                      ? 'bg-white text-[#0a0a0d] border-white'
                      : 'bg-[#17171d] hover:bg-[#22222b] border-white/[0.08] text-zinc-200'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                  {saved ? 'Saved' : 'Save'}
                </button>

                <button
                  onClick={() => onOpenDownload(video)}
                  className={`h-9 px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    isDownloaded
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                      : 'bg-[#17171d] hover:bg-[#22222b] border-white/[0.08] text-zinc-200'
                  }`}
                >
                  {isDownloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  {isDownloaded ? 'Downloaded' : 'Download'}
                </button>
              </div>
            </div>

            {/* Expandable Description Box */}
            <div className="mt-4 rounded-2xl bg-[#131318] border border-white/[0.06] p-4">
              <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-medium text-zinc-200 tabular-nums">
                <span>{formatCompact(video.views)} views</span>
                <span aria-hidden="true">·</span>
                <span>{video.uploadedAt}</span>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-400">{video.category}</span>
              </div>
              <div
                className={`mt-2 text-sm text-zinc-300 leading-relaxed whitespace-pre-line ${
                  descExpanded ? '' : 'line-clamp-2'
                }`}
              >
                {video.description || video.caption}
              </div>
              <button
                onClick={() => setDescExpanded((e) => !e)}
                className="mt-2 text-xs font-semibold text-white hover:text-zinc-300 transition-colors"
              >
                {descExpanded ? 'Show less' : 'Show more'}
              </button>
            </div>

            {/* Comments Section */}
            <section className="mt-7">
              <h2 className="font-display text-lg font-semibold text-white tabular-nums">
                {video.comments.length} {video.comments.length === 1 ? 'Comment' : 'Comments'}
              </h2>

              {/* New Comment Form */}
              <form onSubmit={handleCommentSubmit} className="mt-4 flex items-start gap-3">
                <Avatar
                  initials={currentUserInitials}
                  gradient={currentUserGradient}
                  src={currentUserAvatarUrl}
                  alt="You"
                  size="sm"
                />
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={commentDraft}
                    onChange={(e) => setCommentDraft(e.target.value)}
                    placeholder="Write a comment..."
                    className="w-full bg-transparent border-b border-white/[0.14] focus:border-white py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                  />
                  {commentDraft.trim() && (
                    <div className="mt-2.5 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCommentDraft('')}
                        className="px-3 py-1.5 rounded-full text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-full bg-[#ff4747] hover:bg-[#e63b3b] text-xs font-semibold text-white transition-colors"
                      >
                        Comment
                      </button>
                    </div>
                  )}
                </div>
              </form>

              {/* Comments List */}
              <div className="mt-6 space-y-5">
                {video.comments.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-4">
                    No comments yet. Be the first to share your thoughts.
                  </p>
                ) : (
                  video.comments.map((cm) => (
                    <div key={cm.id} className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenCreator(cm.authorId)}
                        className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                        aria-label={`View ${cm.authorName}'s channel`}
                      >
                        <Avatar
                          initials={cm.authorInitials}
                          gradient={cm.authorGradient}
                          src={cm.authorAvatarUrl}
                          alt={cm.authorName}
                          size="sm"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => onOpenCreator(cm.authorId)}
                            className="font-semibold text-white hover:underline"
                          >
                            {cm.authorName}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCreator(cm.authorId)}
                            className="text-zinc-500 hover:underline hidden sm:inline"
                          >
                            {cm.authorHandle}
                          </button>
                          <span className="text-zinc-500">{cm.createdAt}</span>
                        </div>
                        <p className="mt-1 text-sm text-zinc-200 leading-relaxed">{cm.text}</p>
                        <button
                          onClick={() => onToggleCommentLike(video.id, cm.id)}
                          className={`mt-1.5 inline-flex items-center gap-1.5 text-xs transition-colors ${
                            cm.liked ? 'text-[#ff4747]' : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${cm.liked ? 'fill-current' : ''}`} />
                          <span className="tabular-nums">{cm.likes + (cm.liked ? 1 : 0)}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Recommended Sidebar / Below */}
        <aside className="px-3 sm:px-0 xl:sticky xl:top-20 space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-display text-sm font-semibold text-zinc-200">Up Next</h3>
            <button
              type="button"
              onClick={onToggleAutoplayNext}
              className="inline-flex items-center gap-2 text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              <span>Auto-play</span>
              <span
                className={`w-7 h-4 rounded-full relative transition-colors ${
                  autoplayNext ? 'bg-[#ff0033]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${
                    autoplayNext ? 'left-[14px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>
          </div>
          <div className="space-y-3">
            {recommended.map((rec) => (
              <VideoCard
                key={rec.id}
                item={rec}
                creator={getCreator(rec.creatorId)}
                onOpen={onSelectVideo}
                onOpenCreator={onOpenCreator}
                compact
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
