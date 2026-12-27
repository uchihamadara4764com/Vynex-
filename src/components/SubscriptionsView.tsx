import React from 'react';
import { BadgeCheck, Zap } from 'lucide-react';
import { Creator, MediaItem } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';
import { VideoCard } from './VideoCard';

interface SubscriptionsViewProps {
  creators: Creator[];
  subscribedIds: string[];
  items: MediaItem[];
  savedIds: string[];
  getCreator: (id: string) => Creator;
  onToggleSubscribe: (creatorId: string) => void;
  onOpenVideo: (id: string) => void;
  onOpenShort: (id: string) => void;
  onOpenLive: (id: string) => void;
  onToggleSave: (id: string) => void;
  onOpenDownload: (item: MediaItem) => void;
  onShare: (item: MediaItem) => void;
  onHideItem: (id: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onReportVideo?: (item: MediaItem) => void;
  onReportCreator?: (creator: Creator) => void;
  onBlockCreator?: (creatorId: string) => void;
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({
  creators,
  subscribedIds,
  items,
  savedIds,
  getCreator,
  onToggleSubscribe,
  onOpenVideo,
  onOpenShort,
  onOpenLive,
  onToggleSave,
  onOpenDownload,
  onShare,
  onHideItem,
  onOpenCreator,
  onReportVideo,
  onReportCreator,
  onBlockCreator,
}) => {
  const followedCreators = creators.filter((c) => subscribedIds.includes(c.id));
  const discoverCreators = creators.filter((c) => !subscribedIds.includes(c.id));

  const subVideos = items.filter(
    (i) => (i.type === 'video' || i.type === 'live') && subscribedIds.includes(i.creatorId)
  );
  const subShorts = items.filter(
    (i) => i.type === 'short' && subscribedIds.includes(i.creatorId)
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-5 pb-24 lg:pb-12 space-y-8 animate-fade-slide-up">
      {/* Subscribed Channels Strip */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white">Subscriptions</h1>
          <span className="text-xs text-zinc-400 tabular-nums">
            {followedCreators.length} {followedCreators.length === 1 ? 'channel' : 'channels'}
          </span>
        </div>

        {followedCreators.length === 0 ? (
          <p className="text-sm text-zinc-400 py-4">
            You haven&apos;t subscribed to any channels yet — pick a creator below.
          </p>
        ) : (
          <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-2">
            {followedCreators.map((creator) => (
              <div
                key={creator.id}
                className="w-[78px] shrink-0 flex flex-col items-center text-center"
              >
                <button
                  type="button"
                  onClick={() => onOpenCreator(creator.id)}
                  className="flex flex-col items-center group focus-visible:outline-none"
                  aria-label={`Open ${creator.name}'s channel`}
                >
                  <Avatar
                    initials={creator.initials}
                    gradient={creator.avatarGradient}
                    src={creator.avatarUrl}
                    alt={creator.name}
                    size="lg"
                    online={creator.online}
                    className="group-hover:scale-105 transition-transform"
                  />
                  <p className="mt-1.5 text-[11.5px] font-medium text-zinc-200 group-hover:underline truncate w-[74px]">
                    {creator.name.split(' ')[0]}
                  </p>
                </button>
                <button
                  onClick={() => onToggleSubscribe(creator.id)}
                  className="mt-1 text-[10.5px] text-zinc-500 hover:text-zinc-200 transition-colors"
                >
                  Subscribed
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Latest Videos from Subscriptions */}
      {subVideos.length > 0 && (
        <section>
          <h2 className="font-display text-base sm:text-lg font-semibold text-white mb-4">
            Latest Videos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-8 -mx-3 sm:mx-0">
            {subVideos.map((vid) => (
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
            ))}
          </div>
        </section>
      )}

      {/* Latest Shorts from Subscriptions */}
      {subShorts.length > 0 && (
        <section className="pt-2 border-t border-white/[0.06]">
          <div className="flex items-center gap-2 mb-3.5">
            <span className="w-6 h-6 rounded-md bg-[#ff0033] flex items-center justify-center text-white shrink-0">
              <Zap className="w-3.5 h-3.5 fill-current" />
            </span>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">Shorts</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {subShorts.map((short) => (
              <button
                key={short.id}
                onClick={() => onOpenShort(short.id)}
                className="keep-dark relative w-[154px] sm:w-[190px] aspect-[9/16] rounded-xl overflow-hidden bg-[#181818] shrink-0 text-left group"
              >
                <MediaVisual
                  src={short.mediaUrl}
                  alt={short.title}
                  kind={short.mediaKind}
                  posterTheme={short.posterTheme}
                  className="transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-2.5">
                  <p className="font-display text-[12.5px] font-semibold text-white line-clamp-2 leading-snug">
                    {short.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-zinc-300 tabular-nums">
                    {formatCompact(short.views)} views
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Discover More Channels */}
      {discoverCreators.length > 0 && (
        <section className="pt-4 border-t border-white/[0.06]">
          <h2 className="font-display text-base sm:text-lg font-semibold text-white mb-4">
            Channels to Discover
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {discoverCreators.map((creator) => (
              <div
                key={creator.id}
                className="rounded-xl bg-[#181818] border border-white/[0.07] p-3.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenCreator(creator.id)}
                  className="flex items-center gap-3 min-w-0 text-left group flex-1"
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
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white group-hover:underline truncate flex items-center gap-1">
                      {creator.name}
                      {creator.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      )}
                    </p>
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {formatCompact(creator.subscribers)} subscribers
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => onToggleSubscribe(creator.id)}
                  className="px-3.5 h-8 rounded-full bg-[#f1f1f1] text-[#0f0f0f] hover:bg-white text-xs font-semibold shrink-0 transition-colors"
                >
                  Subscribe
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
