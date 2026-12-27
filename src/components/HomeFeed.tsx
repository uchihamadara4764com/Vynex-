import React from 'react';
import { MoreVertical, Zap } from 'lucide-react';
import { CommunityPost, Creator, FeedCategory, MediaItem } from '../types';
import { formatCompact } from '../utils/format';
import { CommunityPostCard } from './CommunityPostCard';
import { MediaVisual } from './MediaVisual';
import { VideoCard } from './VideoCard';

const CATEGORIES: FeedCategory[] = [
  'All',
  'Videos',
  'Shorts',
  'Live',
  'Gaming',
  'Music',
  'Tech',
];

interface HomeFeedProps {
  items: MediaItem[];
  allShorts: MediaItem[];
  liveStreams: MediaItem[];
  communityPosts: CommunityPost[];
  currentUserId: string;
  activeCategory: FeedCategory;
  onSelectCategory: (cat: FeedCategory) => void;
  searchQuery: string;
  onClearSearch: () => void;
  getCreator: (id: string) => Creator;
  savedIds: string[];
  onOpenVideo: (id: string) => void;
  onOpenShort: (id: string) => void;
  onOpenLive: (id: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onToggleSave: (id: string) => void;
  onOpenDownload: (item: MediaItem) => void;
  onShare: (item: MediaItem) => void;
  onHideItem: (id: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onTogglePollLike: (postId: string) => void;
  onDeletePoll: (postId: string) => void;
  onReportVideo?: (item: MediaItem) => void;
  onReportCreator?: (creator: Creator) => void;
  onBlockCreator?: (creatorId: string) => void;
}

export const HomeFeed: React.FC<HomeFeedProps> = ({
  items,
  allShorts,
  liveStreams,
  communityPosts,
  currentUserId,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onClearSearch,
  getCreator,
  savedIds,
  onOpenVideo,
  onOpenShort,
  onOpenLive,
  onOpenCreator,
  onToggleSave,
  onOpenDownload,
  onShare,
  onHideItem,
  onVotePoll,
  onTogglePollLike,
  onDeletePoll,
  onReportVideo,
  onReportCreator,
  onBlockCreator,
}) => {
  const videos = items.filter((i) => i.type === 'video');
  const filteredShorts = items.filter((i) => i.type === 'short');
  const filteredLives = items.filter((i) => i.type === 'live');

  const isAllMode = activeCategory === 'All' && !searchQuery;
  const isShortsOnly = activeCategory === 'Shorts';
  const isLiveOnly = activeCategory === 'Live';

  const topVideos = isAllMode ? videos.slice(0, 2) : [];
  const restVideos = isAllMode ? [...videos.slice(2), ...liveStreams] : [...filteredLives, ...videos];

  const hasAnyResults = isShortsOnly
    ? filteredShorts.length > 0
    : isLiveOnly
    ? filteredLives.length > 0
    : items.length > 0 || (isAllMode && (allShorts.length > 0 || liveStreams.length > 0));

  const renderVideoCard = (vid: MediaItem) => (
    <VideoCard
      key={vid.id}
      item={vid}
      creator={getCreator(vid.creatorId)}
      onOpen={vid.type === 'live' ? onOpenLive : onOpenVideo}
      onOpenCreator={onOpenCreator}
      edgeToEdge
      saved={savedIds.includes(vid.id)}
      onToggleSave={onToggleSave}
      onDownload={vid.type === 'live' ? undefined : onOpenDownload}
      onShare={onShare}
      onHide={onHideItem}
      onReportVideo={onReportVideo}
      onReportCreator={onReportCreator}
      onBlockCreator={onBlockCreator}
    />
  );

  const feedPoll = isAllMode && communityPosts.length > 0 ? communityPosts[0] : null;
  const restBatchA = isAllMode ? restVideos.slice(0, 3) : restVideos;
  const restBatchB = isAllMode ? restVideos.slice(3) : [];

  return (
    <div className="max-w-[1440px] mx-auto pb-24 lg:pb-12">
      {/* Sleek Official YouTube Category Pills */}
      <div className="sticky top-14 z-30 bg-[#0f0f0f]/95 backdrop-blur-md px-3 sm:px-5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => onSelectCategory(cat)}
              className={`h-8 px-3 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                active
                  ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                  : 'bg-white/[0.1] text-[#f1f1f1] hover:bg-white/[0.16]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {searchQuery && (
        <div className="px-3 sm:px-5 py-3 flex items-center justify-between gap-3 text-sm text-zinc-400">
          <p>
            Results for <span className="text-white font-medium">&ldquo;{searchQuery}&rdquo;</span>
          </p>
          <button
            onClick={onClearSearch}
            className="text-xs font-medium text-sky-400 hover:underline whitespace-nowrap"
          >
            Clear search
          </button>
        </div>
      )}

      {!hasAnyResults ? (
        <div className="py-20 px-6 text-center max-w-sm mx-auto">
          <p className="font-display text-lg font-semibold text-white">No videos found</p>
          <p className="mt-1.5 text-sm text-zinc-400">
            Try switching categories or clearing your search.
          </p>
          <button
            onClick={() => {
              onSelectCategory('All');
              onClearSearch();
            }}
            className="mt-5 px-4 h-9 rounded-full bg-white text-[#0f0f0f] text-sm font-semibold hover:bg-zinc-200 transition-colors"
          >
            Back to All
          </button>
        </div>
      ) : isShortsOnly ? (
        /* Shorts Category View */
        <section className="px-3 sm:px-5 pt-2">
          <div className="flex items-center gap-2 mb-3.5">
            <span className="w-6 h-6 rounded-md bg-[#ff0033] flex items-center justify-center text-white shrink-0">
              <Zap className="w-3.5 h-3.5 fill-current" />
            </span>
            <h2 className="font-display text-lg font-bold text-white tracking-tight">Shorts</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {filteredShorts.map((short) => (
              <ShortShelfCard
                key={short.id}
                short={short}
                onOpen={onOpenShort}
                onShare={onShare}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="sm:px-5 pt-1 sm:pt-2 space-y-6 sm:space-y-8">
          {/* Top 16:9 Videos (edge-to-edge on mobile) */}
          {isAllMode && topVideos.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-y-6 sm:gap-x-4 sm:gap-y-8">
              {topVideos.map(renderVideoCard)}
            </section>
          )}

          {/* Clean Horizontal Shorts Shelf in Between Videos */}
          {isAllMode && allShorts.length > 0 && (
            <section className="pt-1 pb-2">
              <div className="px-3 sm:px-0 flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#ff0033] flex items-center justify-center text-white shrink-0">
                    <Zap className="w-3.5 h-3.5 fill-current" />
                  </span>
                  <h2 className="font-display text-[17px] font-bold text-white tracking-tight">
                    Shorts
                  </h2>
                </div>
                <button
                  onClick={() => onSelectCategory('Shorts')}
                  className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
                >
                  View all
                </button>
              </div>

              <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar px-3 sm:px-0 pb-1">
                {allShorts.map((short) => (
                  <div
                    key={short.id}
                    className="w-[154px] sm:w-[190px] lg:w-[215px] shrink-0"
                  >
                    <ShortShelfCard
                      short={short}
                      onOpen={onOpenShort}
                      onShare={onShare}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Remaining Videos & Live Streams Grid */}
          {restBatchA.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-y-6 sm:gap-x-4 sm:gap-y-8">
              {restBatchA.map(renderVideoCard)}
            </section>
          )}

          {/* Occasional Community Poll inside Home Feed */}
          {feedPoll && (
            <section className="max-w-2xl">
              <div className="px-3 sm:px-0 mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  Community Poll
                </span>
              </div>
              <CommunityPostCard
                post={feedPoll}
                creator={getCreator(feedPoll.creatorId)}
                onVote={onVotePoll}
                onToggleLike={onTogglePollLike}
                onOpenCreator={onOpenCreator}
                canDelete={feedPoll.creatorId === currentUserId || feedPoll.isUserPost}
                onDelete={onDeletePoll}
                edgeToEdge
              />
            </section>
          )}

          {restBatchB.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-y-6 sm:gap-x-4 sm:gap-y-8">
              {restBatchB.map(renderVideoCard)}
            </section>
          )}

          {/* Category-Filtered Shorts Shelf (e.g. Gaming / Music / Tech) */}
          {!isAllMode && !isLiveOnly && filteredShorts.length > 0 && (
            <section className="pt-2">
              <div className="px-3 sm:px-0 flex items-center gap-2 mb-3">
                <span className="w-6 h-6 rounded-md bg-[#ff0033] flex items-center justify-center text-white shrink-0">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                </span>
                <h2 className="font-display text-[17px] font-bold text-white tracking-tight">
                  Shorts
                </h2>
              </div>
              <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar px-3 sm:px-0 pb-1">
                {filteredShorts.map((short) => (
                  <div
                    key={short.id}
                    className="w-[154px] sm:w-[190px] lg:w-[215px] shrink-0"
                  >
                    <ShortShelfCard
                      short={short}
                      onOpen={onOpenShort}
                      onShare={onShare}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

interface ShortShelfCardProps {
  short: MediaItem;
  onOpen: (id: string) => void;
  onShare: (item: MediaItem) => void;
}

const ShortShelfCard: React.FC<ShortShelfCardProps> = ({ short, onOpen, onShare }) => (
  <div className="keep-dark relative aspect-[9/16] rounded-xl overflow-hidden bg-[#181818] group">
    <button
      onClick={() => onOpen(short.id)}
      className="w-full h-full block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      aria-label={`Play Short: ${short.title}`}
    >
      <MediaVisual
        src={short.mediaUrl}
        alt={short.title}
        kind={short.mediaKind}
        posterTheme={short.posterTheme}
        className="transition-transform duration-500 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 pr-8">
        <p className="font-display text-[13px] font-semibold text-white leading-snug line-clamp-2 drop-shadow-sm">
          {short.title}
        </p>
        <p className="mt-1 text-[11px] text-zinc-200/90 tabular-nums">
          {formatCompact(short.views)} views
        </p>
      </div>
    </button>
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onShare(short);
      }}
      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center transition-colors"
      aria-label="Share Short"
      title="Share"
    >
      <MoreVertical className="w-4 h-4" />
    </button>
  </div>
);
