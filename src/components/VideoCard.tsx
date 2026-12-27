import React, { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Ban,
  Bookmark,
  BookmarkCheck,
  Clock,
  Download,
  EyeOff,
  Flag,
  MoreVertical,
  Play,
  Share2,
} from 'lucide-react';
import { Creator, MediaItem } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

interface VideoCardProps {
  item: MediaItem;
  creator: Creator;
  onOpen: (id: string) => void;
  onOpenCreator?: (creatorId: string) => void;
  compact?: boolean;
  edgeToEdge?: boolean;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
  onDownload?: (item: MediaItem) => void;
  onShare?: (item: MediaItem) => void;
  onHide?: (id: string) => void;
  onReportVideo?: (item: MediaItem) => void;
  onReportCreator?: (creator: Creator) => void;
  onBlockCreator?: (creatorId: string) => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  item,
  creator,
  onOpen,
  onOpenCreator,
  compact,
  edgeToEdge = false,
  saved = false,
  onToggleSave,
  onDownload,
  onShare,
  onHide,
  onReportVideo,
  onReportCreator,
  onBlockCreator,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const isLive = item.type === 'live' || item.isLive;

  if (compact) {
    return (
      <div
        onClick={() => onOpen(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(item.id);
          }
        }}
        role="button"
        tabIndex={0}
        className="w-full flex gap-3 text-left group rounded-xl p-1.5 -mx-1.5 hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25"
      >
        <div className="keep-dark relative w-40 sm:w-44 aspect-video rounded-lg overflow-hidden bg-[#181818] shrink-0">
          <MediaVisual
            src={item.mediaUrl}
            alt={item.title}
            kind={item.mediaKind}
            posterTheme={item.posterTheme}
            objectPosition={item.imageObjectPosition}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {isLive ? (
            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#ff0033] text-[10px] font-bold tracking-wide text-white leading-none">
              LIVE
            </span>
          ) : (
            item.duration && (
              <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/82 text-[11px] font-mono tabular-nums text-white leading-none">
                {item.duration}
              </span>
            )
          )}
        </div>
        <div className="flex-1 min-w-0 py-0.5">
          <h4 className="font-display text-[13.5px] font-semibold text-zinc-100 leading-snug line-clamp-2 group-hover:text-white">
            {item.title}
          </h4>
          {onOpenCreator ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenCreator(creator.id);
              }}
              className="mt-1 text-xs text-zinc-400 hover:text-white hover:underline truncate flex items-center gap-1 max-w-full"
            >
              <span className="truncate">{creator.name}</span>
              {creator.verified && <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
            </button>
          ) : (
            <p className="mt-1 text-xs text-zinc-400 truncate flex items-center gap-1">
              <span>{creator.name}</span>
              {creator.verified && <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
            </p>
          )}
          <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
            {isLive
              ? `${formatCompact(item.viewerCount || 1)} watching`
              : `${formatCompact(item.views)} views • ${item.uploadedAt}`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <article className="flex flex-col group">
      {/* Crisp 16:9 Thumbnail — edge-to-edge on mobile when edgeToEdge is enabled */}
      <button
        onClick={() => onOpen(item.id)}
        className={`keep-dark relative w-full aspect-video overflow-hidden bg-[#181818] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
          edgeToEdge ? 'rounded-none sm:rounded-xl' : 'rounded-xl'
        }`}
        aria-label={`Watch ${item.title}`}
      >
        <MediaVisual
          src={item.mediaUrl}
          alt={item.title}
          kind={item.mediaKind}
          posterTheme={item.posterTheme}
          objectPosition={item.imageObjectPosition}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.025]"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 hidden sm:flex items-center justify-center">
          <span className="w-12 h-12 rounded-full bg-black/65 backdrop-blur-sm text-white flex items-center justify-center opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
        </div>

        {/* Bottom-right duration or LIVE badge */}
        {isLive ? (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[#ff0033] text-[10px] font-bold tracking-wide text-white leading-snug inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        ) : (
          item.duration && (
            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/82 text-[11.5px] font-mono tabular-nums font-medium text-white leading-snug">
              {item.duration}
            </span>
          )
        )}
      </button>

      {/* Channel Avatar + Title/Metadata + 3-Dot Options Menu */}
      <div
        className={`mt-2.5 flex gap-3 items-start ${
          edgeToEdge ? 'px-3 sm:px-0.5' : 'px-0.5'
        }`}
      >
        <button
          onClick={() => (onOpenCreator ? onOpenCreator(creator.id) : onOpen(item.id))}
          className="shrink-0 mt-0.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 hover:opacity-90 transition-opacity"
          aria-label={`Open ${creator.name}'s channel`}
        >
          <Avatar
            initials={creator.initials}
            gradient={creator.avatarGradient}
            src={creator.avatarUrl}
            alt={creator.name}
            size="sm"
          />
        </button>

        <div className="flex-1 min-w-0">
          <button
            onClick={() => onOpen(item.id)}
            className="text-left w-full focus-visible:outline-none"
          >
            <h3 className="font-display text-[15px] font-semibold text-[#f1f1f1] leading-[1.32] line-clamp-2 group-hover:text-white transition-colors">
              {item.title}
            </h3>
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[12.5px] text-zinc-400">
            {onOpenCreator ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCreator(creator.id);
                }}
                className="inline-flex items-center gap-1 hover:text-white hover:underline transition-colors"
              >
                <span>{creator.name}</span>
                {creator.verified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1">
                <span>{creator.name}</span>
                {creator.verified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                )}
              </span>
            )}
            <span aria-hidden="true">•</span>
            {isLive ? (
              <span className="text-zinc-300 tabular-nums">
                {formatCompact(item.viewerCount || 1)} watching
              </span>
            ) : (
              <>
                <span className="tabular-nums">{formatCompact(item.views)} views</span>
                <span aria-hidden="true">•</span>
                <span>{item.uploadedAt}</span>
              </>
            )}
          </div>
        </div>

        {/* 3-Dot Options Menu */}
        <div className="relative shrink-0 -mr-1.5" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            aria-label="More options"
            aria-expanded={menuOpen}
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 mt-1 w-52 rounded-xl bg-[#212121] border border-white/[0.1] shadow-2xl py-1.5 z-30 animate-modal-in"
              role="menu"
            >
              {onToggleSave && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleSave(item.id);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-100 hover:bg-white/[0.08] text-left transition-colors"
                >
                  {saved ? (
                    <BookmarkCheck className="w-4 h-4 text-white shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-zinc-300 shrink-0" />
                  )}
                  <span>{saved ? 'Remove from Watch Later' : 'Save to Watch Later'}</span>
                </button>
              )}

              {onDownload && !isLive && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDownload(item);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-100 hover:bg-white/[0.08] text-left transition-colors"
                >
                  <Download className="w-4 h-4 text-zinc-300 shrink-0" />
                  <span>Download video</span>
                </button>
              )}

              {onShare && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onShare(item);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-100 hover:bg-white/[0.08] text-left transition-colors"
                >
                  <Share2 className="w-4 h-4 text-zinc-300 shrink-0" />
                  <span>Share</span>
                </button>
              )}

              {onToggleSave && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleSave(item.id);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-100 hover:bg-white/[0.08] text-left transition-colors"
                >
                  <Bookmark className="w-4 h-4 text-zinc-300 shrink-0" />
                  <span>{saved ? 'Saved in Library' : 'Save to Library'}</span>
                </button>
              )}

              {onHide && (
                <>
                  <div className="my-1 h-px bg-white/[0.08]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onHide(item.id);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-300 hover:text-white hover:bg-white/[0.08] text-left transition-colors"
                  >
                    <EyeOff className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>Not interested</span>
                  </button>
                </>
              )}

              {(onReportVideo || onReportCreator || (onBlockCreator && creator.id !== 'me')) && (
                <>
                  <div className="my-1 h-px bg-white/[0.08]" />
                  {onReportVideo && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onReportVideo(item);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-200 hover:text-white hover:bg-white/[0.08] text-left transition-colors"
                    >
                      <Flag className="w-4 h-4 text-zinc-400 shrink-0" />
                      <span>Report video</span>
                    </button>
                  )}
                  {onReportCreator && creator.id !== 'me' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onReportCreator(creator);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-zinc-200 hover:text-white hover:bg-white/[0.08] text-left transition-colors"
                    >
                      <Flag className="w-4 h-4 text-zinc-400 shrink-0" />
                      <span>Report user</span>
                    </button>
                  )}
                  {onBlockCreator && creator.id !== 'me' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onBlockCreator(creator.id);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-3 text-[13px] text-[#ff4d4d] hover:bg-white/[0.08] text-left transition-colors"
                    >
                      <Ban className="w-4 h-4 shrink-0" />
                      <span>Block user</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
