import React, { useEffect, useRef } from 'react';
import { Maximize2, Pause, Play, X } from 'lucide-react';
import { Creator, MediaItem } from '../types';
import { formatDuration } from '../utils/format';
import { MediaVisual } from './MediaVisual';

interface MiniPlayerProps {
  video: MediaItem;
  creator: Creator;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onTimeUpdate: (time: number) => void;
  onMaximize: () => void;
  onClose: () => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  video,
  creator,
  isPlaying,
  currentTime,
  duration,
  onTogglePlay,
  onTimeUpdate,
  onMaximize,
  onClose,
}) => {
  const videoElRef = useRef<HTMLVideoElement>(null);
  const isRealVideo = video.mediaKind === 'video' && Boolean(video.mediaUrl);

  // Sync HTML5 video playback
  useEffect(() => {
    if (!isRealVideo || !videoElRef.current) return;
    const el = videoElRef.current;
    if (Math.abs(el.currentTime - currentTime) > 1.5) {
      el.currentTime = currentTime;
    }
    if (isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isRealVideo, isPlaying, video.id]);

  // Keep simulated clock running when minimized
  useEffect(() => {
    if (isRealVideo || !isPlaying) return;
    const timer = window.setInterval(() => {
      onTimeUpdate(currentTime + 0.5 >= duration ? duration : currentTime + 0.5);
    }, 500);
    return () => window.clearInterval(timer);
  }, [isRealVideo, isPlaying, currentTime, duration, onTimeUpdate]);

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed bottom-20 lg:bottom-5 right-3 sm:right-5 z-40 w-[290px] sm:w-[330px] rounded-2xl overflow-hidden bg-[#14141b] border border-white/[0.12] shadow-2xl animate-modal-in"
      role="region"
      aria-label="Floating video player"
    >
      <div className="flex items-center">
        {/* Thumbnail / Live Video Preview */}
        <button
          onClick={onMaximize}
          className="relative w-32 aspect-video bg-black shrink-0 overflow-hidden group"
          aria-label="Maximize video"
        >
          {isRealVideo ? (
            <video
              ref={videoElRef}
              src={video.mediaUrl}
              playsInline
              onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className={`w-full h-full ${isPlaying ? 'animate-ken-burns' : ''}`}>
              <MediaVisual
                src={video.mediaUrl}
                alt={video.title}
                posterTheme={video.posterTheme}
              />
            </div>
          )}
          <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
            <Maximize2 className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </span>
        </button>

        {/* Info + Controls */}
        <div className="flex-1 min-w-0 px-3 py-2 flex flex-col justify-between gap-1.5">
          <button
            onClick={onMaximize}
            className="text-left min-w-0"
          >
            <p className="text-xs font-semibold text-white truncate">{video.title}</p>
            <p className="text-[11px] text-zinc-400 truncate">
              {creator.name} · <span className="font-mono tabular-nums">{formatDuration(currentTime)}</span>
            </p>
          </button>

          <div className="flex items-center justify-end gap-1">
            <button
              onClick={onTogglePlay}
              className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-white flex items-center justify-center transition-colors"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
            </button>
            <button
              onClick={onMaximize}
              className="w-7 h-7 rounded-full hover:bg-white/[0.1] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
              aria-label="Maximize player"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full hover:bg-white/[0.1] text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
              aria-label="Close mini-player"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Progress Hairline */}
      <div className="h-[2.5px] w-full bg-white/[0.1]">
        <div
          className="h-full bg-[#ff4747] transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
