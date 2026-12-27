import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Bell,
  BellRing,
  Clapperboard,
  Film,
  Flag,
  Home,
  MessageCircle,
  MessageSquareText,
  MoreVertical,
  Plus,
  Radio,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { IMG_COAST } from '../data/seed';
import { CommunityPost, Creator, MediaItem } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';
import { CommunityPostCard } from './CommunityPostCard';
import { MediaVisual } from './MediaVisual';
import { VideoCard } from './VideoCard';

type ChannelTab = 'home' | 'videos' | 'shorts' | 'live' | 'community';

interface ChannelPageProps {
  creator: Creator;
  items: MediaItem[];
  communityPosts: CommunityPost[];
  isOwnChannel: boolean;
  subscribed: boolean;
  savedIds: string[];
  onBack: () => void;
  onToggleSubscribe: (creatorId: string) => void;
  onMessageCreator: (creatorId: string) => void;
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
  onDeletePoll?: (postId: string) => void;
  onOpenCreatePoll?: () => void;
  isBlocked?: boolean;
  onReportVideo?: (item: MediaItem) => void;
  onReportCreator?: (creator: Creator) => void;
  onBlockCreator?: (creatorId: string) => void;
  onUnblockCreator?: (creatorId: string) => void;
}

export const ChannelPage: React.FC<ChannelPageProps> = ({
  creator,
  items,
  communityPosts,
  isOwnChannel,
  subscribed,
  savedIds,
  onBack,
  onToggleSubscribe,
  onMessageCreator,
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
  onOpenCreatePoll,
  isBlocked = false,
  onReportVideo,
  onReportCreator,
  onBlockCreator,
  onUnblockCreator,
}) => {
  const [tab, setTab] = useState<ChannelTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  const videos = items.filter((i) => i.type === 'video');
  const shorts = items.filter((i) => i.type === 'short');
  const liveStreams = items.filter((i) => i.type === 'live');
  const totalUploads = items.length;
  const subCount = creator.subscribers + (subscribed && !isOwnChannel ? 1 : 0);

  const tabs: { id: ChannelTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'videos', label: 'Videos', icon: <Film className="w-4 h-4" />, count: videos.length },
    { id: 'shorts', label: 'Shorts', icon: <Clapperboard className="w-4 h-4" />, count: shorts.length },
    { id: 'live', label: 'Live', icon: <Radio className="w-4 h-4" />, count: liveStreams.length },
    {
      id: 'community',
      label: 'Community',
      icon: <MessageSquareText className="w-4 h-4" />,
      count: communityPosts.length,
    },
  ];

  const featuredVideo = liveStreams[0] || videos[0] || null;

  return (
    <div className="max-w-6xl mx-auto pb-24 lg:pb-14 animate-fade-slide-up">
      {/* Top Bar with Back Arrow */}
      <div className="sticky top-14 z-30 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/[0.06] px-3 sm:px-5 h-12 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 -ml-1.5 rounded-full hover:bg-white/[0.1] text-zinc-100 flex items-center justify-center transition-colors shrink-0"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-white truncate flex items-center gap-1">
            {creator.name}
            {creator.verified && <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
          </p>
          <p className="text-[11px] text-zinc-400 tabular-nums leading-none">
            {totalUploads} {totalUploads === 1 ? 'video' : 'videos'}
          </p>
        </div>
      </div>

      {/* Cover Banner */}
      <div className="relative h-36 sm:h-52 lg:h-56 w-full sm:rounded-b-3xl overflow-hidden bg-[#181818]">
        <img
          src={creator.bannerUrl || IMG_COAST}
          alt={`${creator.name} channel banner`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
      </div>

      {/* Channel Header Info */}
      <div className="px-4 sm:px-6 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5">
          <Avatar
            initials={creator.initials}
            gradient={creator.avatarGradient}
            src={creator.avatarUrl}
            alt={creator.name}
            size="xl"
            online={creator.online}
            className="shrink-0 -mt-12 sm:-mt-14 ring-4 ring-[#0f0f0f] rounded-full"
          />

          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white flex items-center gap-1.5 leading-tight">
              <span className="truncate">{creator.name}</span>
              {creator.verified && <BadgeCheck className="w-5 h-5 text-zinc-400 shrink-0" />}
            </h1>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-zinc-400 tabular-nums">
              <span className="font-medium text-zinc-300">{creator.handle}</span>
              <span aria-hidden="true">•</span>
              <span>{formatCompact(subCount)} subscribers</span>
              <span aria-hidden="true">•</span>
              <span>
                {totalUploads} {totalUploads === 1 ? 'video' : 'videos'}
              </span>
            </div>

            <p className="mt-2 max-w-2xl text-sm text-zinc-300 leading-relaxed">
              {creator.bio}
            </p>

            {/* Action Buttons: Subscribe/Subscribed + Direct Message */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {!isOwnChannel ? (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleSubscribe(creator.id)}
                    className={`h-9 px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-all active:scale-95 ${
                      subscribed
                        ? 'bg-white/[0.12] text-white hover:bg-white/[0.18]'
                        : 'bg-[#f1f1f1] text-[#0f0f0f] hover:bg-white'
                    }`}
                  >
                    {subscribed ? (
                      <>
                        <BellRing className="w-4 h-4" />
                        Subscribed
                      </>
                    ) : (
                      <>
                        <Bell className="w-4 h-4" />
                        Subscribe
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onMessageCreator(creator.id)}
                    className="h-9 px-4 rounded-full bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.1] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </button>

                  {(onReportCreator || onBlockCreator || onUnblockCreator) && (
                    <div className="relative" ref={menuRef}>
                      <button
                        type="button"
                        onClick={() => setMenuOpen((v) => !v)}
                        className="w-9 h-9 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-200 hover:text-white flex items-center justify-center transition-colors"
                        aria-label="Channel options"
                        aria-expanded={menuOpen}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {menuOpen && (
                        <div
                          className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-48 rounded-xl bg-[#212121] border border-white/[0.1] shadow-2xl py-1.5 z-30 animate-modal-in"
                          role="menu"
                        >
                          {onReportCreator && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMenuOpen(false);
                                onReportCreator(creator);
                              }}
                              className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] text-zinc-100 hover:bg-white/[0.08] text-left transition-colors"
                            >
                              <Flag className="w-4 h-4 text-zinc-300 shrink-0" />
                              <span>Report User</span>
                            </button>
                          )}
                          {(onBlockCreator || onUnblockCreator) && (
                            <>
                              <div className="my-1 h-px bg-white/[0.08]" />
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setMenuOpen(false);
                                  if (isBlocked) onUnblockCreator?.(creator.id);
                                  else onBlockCreator?.(creator.id);
                                }}
                                className={`w-full px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] hover:bg-white/[0.08] text-left transition-colors ${
                                  isBlocked ? 'text-emerald-400' : 'text-[#ff4d4d]'
                                }`}
                              >
                                {isBlocked ? (
                                  <>
                                    <ShieldCheck className="w-4 h-4 shrink-0" />
                                    <span>Unblock User</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban className="w-4 h-4 shrink-0" />
                                    <span>Block User</span>
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                onOpenCreatePoll && (
                  <button
                    type="button"
                    onClick={onOpenCreatePoll}
                    className="h-9 px-4 rounded-full bg-[#ff0033] hover:bg-[#e0002d] text-sm font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create Poll
                  </button>
                )
              )}
            </div>

            {isBlocked && !isOwnChannel && (
              <div className="mt-4 max-w-xl rounded-xl bg-[#ff0033]/10 border border-[#ff0033]/25 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs text-zinc-200 flex items-center gap-2">
                  <Ban className="w-4 h-4 text-[#ff4d4d] shrink-0" />
                  You blocked this user. Their videos are hidden from your feeds.
                </span>
                {onUnblockCreator && (
                  <button
                    type="button"
                    onClick={() => onUnblockCreator(creator.id)}
                    className="px-3 h-7 rounded-full bg-white text-[#0f0f0f] text-[11px] font-semibold hover:bg-zinc-200 shrink-0"
                  >
                    Unblock
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Channel Content Tabs */}
        <div className="mt-6 border-b border-white/[0.08] flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative pb-3 px-3 flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {typeof t.count === 'number' && t.count > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-zinc-500">
                    {t.count}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#ff0033] rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="mt-6 space-y-8">
        {tab === 'home' && (
          <div className="space-y-8">
            {/* Featured / Latest Upload */}
            {featuredVideo && (
              <section className="px-3 sm:px-6">
                <h2 className="font-display text-base font-bold text-white mb-3">
                  {featuredVideo.type === 'live' ? 'Live Now' : 'Latest Video'}
                </h2>
                <div className="max-w-3xl">
                  <VideoCard
                    item={featuredVideo}
                    creator={creator}
                    onOpen={featuredVideo.type === 'live' ? onOpenLive : onOpenVideo}
                    onOpenCreator={onOpenCreator}
                    saved={savedIds.includes(featuredVideo.id)}
                    onToggleSave={onToggleSave}
                    onDownload={featuredVideo.type === 'live' ? undefined : onOpenDownload}
                    onShare={onShare}
                    onHide={onHideItem}
                    onReportVideo={onReportVideo}
                    onReportCreator={onReportCreator}
                    onBlockCreator={onBlockCreator}
                  />
                </div>
              </section>
            )}

            {/* Shorts Shelf */}
            {shorts.length > 0 && (
              <section>
                <div className="px-3 sm:px-6 flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#ff0033] flex items-center justify-center text-white shrink-0">
                      <Zap className="w-3.5 h-3.5 fill-current" />
                    </span>
                    <h2 className="font-display text-base font-bold text-white">Shorts</h2>
                  </div>
                  <button
                    onClick={() => setTab('shorts')}
                    className="text-xs font-medium text-zinc-400 hover:text-white"
                  >
                    View all
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto no-scrollbar px-3 sm:px-6 pb-1">
                  {shorts.map((short) => (
                    <button
                      key={short.id}
                      onClick={() => onOpenShort(short.id)}
                      className="keep-dark relative w-[150px] sm:w-[185px] aspect-[9/16] rounded-xl overflow-hidden bg-[#181818] shrink-0 text-left group"
                    >
                      <MediaVisual
                        src={short.mediaUrl}
                        alt={short.title}
                        kind={short.mediaKind}
                        posterTheme={short.posterTheme}
                        className="transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-2.5">
                        <p className="font-display text-xs font-semibold text-white line-clamp-2 leading-snug">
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

            {/* Latest Community Poll Preview */}
            {communityPosts.length > 0 && (
              <section className="px-3 sm:px-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-base font-bold text-white">Community</h2>
                  <button
                    onClick={() => setTab('community')}
                    className="text-xs font-medium text-zinc-400 hover:text-white"
                  >
                    View all
                  </button>
                </div>
                <div className="max-w-2xl">
                  <CommunityPostCard
                    post={communityPosts[0]}
                    creator={creator}
                    onVote={onVotePoll}
                    onToggleLike={onTogglePollLike}
                    onOpenCreator={onOpenCreator}
                    canDelete={isOwnChannel || communityPosts[0].isUserPost}
                    onDelete={onDeletePoll}
                  />
                </div>
              </section>
            )}

            {!featuredVideo && shorts.length === 0 && communityPosts.length === 0 && (
              <div className="px-4 py-16 text-center text-sm text-zinc-400">
                No uploads from {creator.name} yet.
              </div>
            )}
          </div>
        )}

        {tab === 'videos' && (
          <div className="px-0 sm:px-6">
            {videos.length === 0 ? (
              <div className="mx-3 sm:mx-0 py-14 text-center rounded-2xl bg-[#181818] border border-white/[0.06] text-sm text-zinc-400">
                No long videos published yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-6 sm:gap-x-4 sm:gap-y-8">
                {videos.map((v) => (
                  <VideoCard
                    key={v.id}
                    item={v}
                    creator={creator}
                    onOpen={onOpenVideo}
                    onOpenCreator={onOpenCreator}
                    edgeToEdge
                    saved={savedIds.includes(v.id)}
                    onToggleSave={onToggleSave}
                    onDownload={onOpenDownload}
                    onShare={onShare}
                    onHide={onHideItem}
                    onReportVideo={onReportVideo}
                    onReportCreator={onReportCreator}
                    onBlockCreator={onBlockCreator}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'shorts' && (
          <div className="px-3 sm:px-6">
            {shorts.length === 0 ? (
              <div className="py-14 text-center rounded-2xl bg-[#181818] border border-white/[0.06] text-sm text-zinc-400">
                No Shorts published yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {shorts.map((short) => (
                  <button
                    key={short.id}
                    onClick={() => onOpenShort(short.id)}
                    className="keep-dark relative aspect-[9/16] rounded-xl overflow-hidden bg-[#181818] text-left group"
                  >
                    <MediaVisual
                      src={short.mediaUrl}
                      alt={short.title}
                      kind={short.mediaKind}
                      posterTheme={short.posterTheme}
                      className="transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-2.5">
                      <p className="font-display text-xs font-semibold text-white line-clamp-2 leading-snug">
                        {short.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-300 tabular-nums">
                        {formatCompact(short.views)} views
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'live' && (
          <div className="px-0 sm:px-6">
            {liveStreams.length === 0 ? (
              <div className="mx-3 sm:mx-0 py-14 text-center rounded-2xl bg-[#181818] border border-white/[0.06] text-sm text-zinc-400">
                {creator.name} is not live right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-6 sm:gap-x-4 sm:gap-y-8">
                {liveStreams.map((stream) => (
                  <VideoCard
                    key={stream.id}
                    item={stream}
                    creator={creator}
                    onOpen={onOpenLive}
                    onOpenCreator={onOpenCreator}
                    edgeToEdge
                    saved={savedIds.includes(stream.id)}
                    onToggleSave={onToggleSave}
                    onShare={onShare}
                    onHide={onHideItem}
                    onReportVideo={onReportVideo}
                    onReportCreator={onReportCreator}
                    onBlockCreator={onBlockCreator}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'community' && (
          <div className="px-0 sm:px-6 max-w-2xl space-y-4">
            {isOwnChannel && onOpenCreatePoll && (
              <div className="px-3 sm:px-0">
                <button
                  type="button"
                  onClick={onOpenCreatePoll}
                  className="w-full py-3 rounded-xl border border-dashed border-white/[0.18] hover:border-[#ff0033]/70 bg-[#181818] text-sm font-medium text-zinc-200 flex items-center justify-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#ff0033]" />
                  Ask your subscribers a poll question
                </button>
              </div>
            )}

            {communityPosts.length === 0 ? (
              <div className="mx-3 sm:mx-0 py-14 text-center rounded-2xl bg-[#181818] border border-white/[0.06] text-sm text-zinc-400">
                No Community polls yet.
              </div>
            ) : (
              communityPosts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  post={post}
                  creator={creator}
                  onVote={onVotePoll}
                  onToggleLike={onTogglePollLike}
                  onOpenCreator={onOpenCreator}
                  canDelete={isOwnChannel || post.isUserPost}
                  onDelete={onDeletePoll}
                  edgeToEdge
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
