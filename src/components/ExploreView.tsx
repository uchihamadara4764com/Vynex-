import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Flame,
  Play,
  Radio,
  SearchX,
  X,
} from 'lucide-react';
import { Creator, MediaItem } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

const EXPLORE_TAGS = [
  'All',
  'Gaming',
  'Music',
  'Tech',
  'Live',
  'Filmmaking',
  'Travel',
] as const;

type ExploreTag = (typeof EXPLORE_TAGS)[number];

interface ExploreViewProps {
  items: MediaItem[];
  creators: Creator[];
  searchQuery: string;
  onClearSearch: () => void;
  onClose: () => void;
  subscribedIds: string[];
  getCreator: (id: string) => Creator;
  onOpenVideo: (id: string) => void;
  onOpenShort: (id: string) => void;
  onOpenLive: (id: string) => void;
  onToggleSubscribe: (creatorId: string) => void;
  onOpenCreator: (creatorId: string) => void;
}

function matchesTag(item: MediaItem, tag: ExploreTag): boolean {
  if (tag === 'All') return true;
  if (tag === 'Live') return item.type === 'live';
  return item.category === tag;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  items,
  creators,
  searchQuery,
  onClearSearch,
  onClose,
  subscribedIds,
  getCreator,
  onOpenVideo,
  onOpenShort,
  onOpenLive,
  onToggleSubscribe,
  onOpenCreator,
}) => {
  const [selectedTag, setSelectedTag] = useState<ExploreTag>('All');
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const matchingCreators = useMemo(() => {
    if (!trimmedQuery) return [];
    return creators.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmedQuery) ||
        c.handle.toLowerCase().includes(trimmedQuery) ||
        c.bio.toLowerCase().includes(trimmedQuery)
    );
  }, [creators, trimmedQuery]);

  const filteredItems = useMemo(() => {
    const pool = items.filter((item) => {
      if (!matchesTag(item, selectedTag)) return false;
      if (!trimmedQuery) return true;
      const creator = getCreator(item.creatorId);
      return (
        item.title.toLowerCase().includes(trimmedQuery) ||
        item.caption.toLowerCase().includes(trimmedQuery) ||
        item.category.toLowerCase().includes(trimmedQuery) ||
        (item.description || '').toLowerCase().includes(trimmedQuery) ||
        creator.name.toLowerCase().includes(trimmedQuery) ||
        creator.handle.toLowerCase().includes(trimmedQuery)
      );
    });

    if (selectedTag === 'All' && !trimmedQuery) {
      return [...pool].sort((a, b) => {
        const score = (m: MediaItem) => (m.isLive ? 1.4 : 1) * (m.views + m.likes * 3);
        return score(b) - score(a);
      });
    }
    return pool;
  }, [items, selectedTag, trimmedQuery, getCreator]);

  const handleOpenItem = (item: MediaItem) => {
    if (item.type === 'live') onOpenLive(item.id);
    else if (item.type === 'short') onOpenShort(item.id);
    else onOpenVideo(item.id);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-4 pb-24 lg:pb-14 animate-fade-slide-up">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 flex items-center justify-center shrink-0 transition-colors"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold text-white flex items-center gap-2 truncate">
              <Flame className="w-5 h-5 text-[#ff0033] shrink-0" />
              {trimmedQuery ? `Results for "${searchQuery.trim()}"` : 'Explore & Trending'}
            </h1>
            <p className="text-xs text-zinc-400 tabular-nums">
              {filteredItems.length} {filteredItems.length === 1 ? 'result' : 'results'}
              {trimmedQuery && matchingCreators.length > 0
                ? ` • ${matchingCreators.length} ${matchingCreators.length === 1 ? 'channel' : 'channels'}`
                : ` • ${selectedTag}`}
            </p>
          </div>
        </div>

        {(trimmedQuery || selectedTag !== 'All') && (
          <button
            onClick={() => {
              onClearSearch();
              setSelectedTag('All');
            }}
            className="px-3 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-zinc-100 inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Clean YouTube Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-4 border-b border-white/[0.06]">
        {EXPLORE_TAGS.map((tag) => {
          const active = selectedTag === tag;
          return (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`px-3 h-8 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                  : 'bg-white/[0.1] text-[#f1f1f1] hover:bg-white/[0.16]'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      {/* Matching Channels */}
      {trimmedQuery && matchingCreators.length > 0 && (
        <section className="mb-6">
          <h2 className="font-display text-sm font-semibold text-zinc-200 mb-3">Channels</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchingCreators.map((creator) => {
              const isSub = subscribedIds.includes(creator.id);
              return (
                <div
                  key={creator.id}
                  className="rounded-xl bg-[#181818] border border-white/[0.07] p-3.5 flex items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCreator(creator.id)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left group"
                    aria-label={`Open ${creator.name}'s channel`}
                  >
                    <Avatar
                      initials={creator.initials}
                      gradient={creator.avatarGradient}
                      src={creator.avatarUrl}
                      alt={creator.name}
                      size="md"
                      online={creator.online}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-sm font-semibold text-white group-hover:underline flex items-center gap-1 truncate">
                        {creator.name}
                        {creator.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                        )}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {creator.handle} • {formatCompact(creator.subscribers)}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => onToggleSubscribe(creator.id)}
                    className={`px-3 h-8 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                      isSub
                        ? 'bg-white/[0.12] text-zinc-100 hover:bg-white/[0.18]'
                        : 'bg-[#f1f1f1] text-[#0f0f0f] hover:bg-white'
                    }`}
                  >
                    {isSub ? 'Subscribed' : 'Subscribe'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* YouTube Videos & Shorts Discovery Grid */}
      {filteredItems.length === 0 ? (
        <div className="py-20 px-6 text-center rounded-2xl bg-[#161616] border border-white/[0.06]">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.06] text-zinc-400 flex items-center justify-center mx-auto mb-3">
            <SearchX className="w-5 h-5" />
          </div>
          <p className="font-display text-base font-semibold text-white">No videos found</p>
          <p className="text-xs text-zinc-400 mt-1">
            Try another keyword or switch back to All to browse trending videos and Shorts.
          </p>
          <button
            onClick={() => {
              onClearSearch();
              setSelectedTag('All');
            }}
            className="mt-4 px-4 h-9 rounded-full bg-[#f1f1f1] text-[#0f0f0f] text-xs font-semibold hover:bg-white transition-colors"
          >
            Show all trending
          </button>
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
          {filteredItems.map((item) => {
            const creator = getCreator(item.creatorId);
            const aspectClass = item.type === 'short' ? 'aspect-[9/16]' : 'aspect-video';

            return (
              <div
                key={item.id}
                onClick={() => handleOpenItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenItem(item);
                  }
                }}
                role="button"
                tabIndex={0}
                className="keep-dark group relative block w-full break-inside-avoid rounded-xl overflow-hidden bg-[#181818] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <div className={`relative w-full ${aspectClass} overflow-hidden`}>
                  <MediaVisual
                    src={item.mediaUrl}
                    alt={item.title}
                    kind={item.mediaKind}
                    posterTheme={item.posterTheme}
                    objectPosition={item.imageObjectPosition}
                    className="transition-transform duration-300 group-hover:scale-[1.04]"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                  {item.type === 'live' && (
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#ff0033] text-[10px] font-bold text-white inline-flex items-center gap-1">
                      <Radio className="w-2.5 h-2.5 animate-pulse" />
                      LIVE
                    </span>
                  )}

                  {item.type === 'short' && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-semibold text-white inline-flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 fill-current" />
                      Short
                    </span>
                  )}

                  {item.type === 'video' && item.duration && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono font-medium text-white tabular-nums">
                      {item.duration}
                    </span>
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                    <p className="font-display text-xs sm:text-[13px] font-semibold text-white leading-snug line-clamp-2">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-300 tabular-nums truncate">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCreator(creator.id);
                        }}
                        className="hover:text-white hover:underline transition-colors"
                      >
                        {creator.name}
                      </button>{' '}
                      •{' '}
                      {formatCompact(
                        item.type === 'live' && item.viewerCount
                          ? item.viewerCount
                          : item.views
                      )}{' '}
                      {item.type === 'live' ? 'watching' : 'views'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
