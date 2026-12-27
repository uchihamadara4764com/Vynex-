import React, { useState } from 'react';
import {
  ArrowUpRight,
  Ban,
  BarChart3,
  Bookmark,
  Clapperboard,
  Clock,
  Download,
  Edit3,
  Film,
  Lock,
  LogOut,
  MapPin,
  MessageSquareText,
  Moon,
  Plus,
  QrCode,
  Shield,
  Smartphone,
  Sun,
  Trash2,
} from 'lucide-react';
import { IMG_COAST } from '../data/seed';
import {
  CommunityPost,
  Creator,
  DMPrivacy,
  DownloadedItem,
  MediaItem,
  PrivacySettings,
  ThemeMode,
  UserProfile,
  WatchHistoryEntry,
} from '../types';
import { formatCompact } from '../utils/format';
import { checkUsernameAvailability } from '../utils/username';
import { Avatar } from './Avatar';
import { CommunityPostCard } from './CommunityPostCard';
import { MediaVisual } from './MediaVisual';
import { UsernameField } from './UsernameField';

type ProfileTab = 'videos' | 'shorts' | 'community' | 'history' | 'saved' | 'downloads';

interface ProfileViewProps {
  profile: UserProfile;
  takenHandles: string[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onLogout: () => void;
  onOpenStudio: () => void;
  userItems: MediaItem[];
  savedItems: MediaItem[];
  historyEntries: WatchHistoryEntry[];
  downloadedRecords: DownloadedItem[];
  getMediaById: (id: string) => MediaItem | undefined;
  followingCount: number;
  onOpenVideo: (id: string) => void;
  onOpenShort: (id: string) => void;
  onOpenLive: (id: string) => void;
  onOpenUpload: () => void;
  onDeleteItem: (id: string) => void;
  onClearHistory: () => void;
  onRemoveHistoryItem: (id: string) => void;
  onRemoveDownload: (id: string) => void;
  showInstallButton?: boolean;
  onInstallApp?: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  userCommunityPosts: CommunityPost[];
  currentUserAsCreator: Creator;
  onVotePoll: (postId: string, optionId: string) => void;
  onTogglePollLike: (postId: string) => void;
  onDeletePoll: (postId: string) => void;
  onOpenCreatePoll: () => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenQR: () => void;
  // Privacy & Safety
  privacySettings: PrivacySettings;
  blockedCreators: Creator[];
  onTogglePrivateAccount: () => void;
  onSetDmPermission: (mode: DMPrivacy) => void;
  onUnblockCreator: (creatorId: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  takenHandles,
  onUpdateProfile,
  onLogout,
  onOpenStudio,
  userItems,
  savedItems,
  historyEntries,
  downloadedRecords,
  getMediaById,
  followingCount,
  onOpenVideo,
  onOpenShort,
  onOpenLive,
  onOpenUpload,
  onDeleteItem,
  onClearHistory,
  onRemoveHistoryItem,
  onRemoveDownload,
  showInstallButton = false,
  onInstallApp,
  theme,
  onToggleTheme,
  userCommunityPosts,
  currentUserAsCreator,
  onVotePoll,
  onTogglePollLike,
  onDeletePoll,
  onOpenCreatePoll,
  onOpenCreator,
  onOpenQR,
  privacySettings,
  blockedCreators,
  onTogglePrivateAccount,
  onSetDmPermission,
  onUnblockCreator,
}) => {
  const [tab, setTab] = useState<ProfileTab>('videos');
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [handleDraft, setHandleDraft] = useState(profile.handle.replace(/^@/, ''));
  const [bioDraft, setBioDraft] = useState(profile.bio);

  const handleStatus = checkUsernameAvailability(handleDraft, takenHandles, profile.handle);

  const videos = userItems.filter((i) => i.type === 'video' || i.type === 'live');
  const shorts = userItems.filter((i) => i.type === 'short');

  const openAny = (item: MediaItem) => {
    if (item.type === 'live') onOpenLive(item.id);
    else if (item.type === 'short') onOpenShort(item.id);
    else onOpenVideo(item.id);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    if (handleStatus.state !== 'available') return;
    onUpdateProfile({
      name: nameDraft.trim() || profile.name,
      handle: `@${handleStatus.normalized}`,
      bio: bioDraft.trim(),
    });
    setEditing(false);
  };

  const tabs: { id: ProfileTab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'videos', label: 'Videos', count: videos.length, icon: <Film className="w-4 h-4" /> },
    { id: 'shorts', label: 'Shorts', count: shorts.length, icon: <Clapperboard className="w-4 h-4" /> },
    {
      id: 'community',
      label: 'Community',
      count: userCommunityPosts.length,
      icon: <MessageSquareText className="w-4 h-4" />,
    },
    { id: 'history', label: 'History', count: historyEntries.length, icon: <Clock className="w-4 h-4" /> },
    { id: 'saved', label: 'Watch Later', count: savedItems.length, icon: <Bookmark className="w-4 h-4" /> },
    { id: 'downloads', label: 'Downloads', count: downloadedRecords.length, icon: <Download className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-24 lg:pb-14 animate-fade-slide-up">
      {/* Cover Banner */}
      <div className="relative h-36 sm:h-52 w-full sm:rounded-b-3xl overflow-hidden bg-[#15151c]">
        <img
          src={IMG_COAST}
          alt="Channel banner"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0d] via-[#0a0a0d]/30 to-transparent" />
      </div>

      {/* Profile Header */}
      <div className="px-4 sm:px-6 -mt-12 sm:-mt-14 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <Avatar
              initials={profile.initials}
              gradient={profile.avatarGradient}
              size="xl"
              className="ring-4 ring-[#0a0a0d] rounded-full"
            />
            <div className="pb-1 min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight truncate">
                {profile.name}
              </h1>
              <p className="text-sm text-zinc-400 truncate">
                {profile.handle}
                {profile.email ? ` · ${profile.email}` : ''}
              </p>
              {profile.location && (
                <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {profile.location}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-1">
            <button
              onClick={onOpenStudio}
              className="px-3.5 h-9 rounded-full bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#f43f5e] text-xs font-semibold text-white flex items-center gap-1.5 hover:opacity-95 transition-opacity whitespace-nowrap shadow-sm"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Vynex Studio
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setNameDraft(profile.name);
                setHandleDraft(profile.handle.replace(/^@/, ''));
                setBioDraft(profile.bio);
                setEditing((v) => !v);
              }}
              className="px-3.5 h-9 rounded-full bg-[#18181f] hover:bg-[#23232d] border border-white/[0.09] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editing ? 'Cancel' : 'Edit profile'}
            </button>
            <button
              type="button"
              onClick={onOpenQR}
              className="px-3.5 h-9 rounded-full bg-[#18181f] hover:bg-[#23232d] border border-white/[0.12] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
              aria-label="Open My QR Code and Scanner"
            >
              <QrCode className="w-3.5 h-3.5 text-[#ff4d6d]" />
              QR Code
            </button>
            <button
              onClick={onOpenUpload}
              className="px-3.5 h-9 rounded-full bg-[#ff4747] hover:bg-[#e63b3b] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Upload
            </button>
            {showInstallButton && onInstallApp && (
              <button
                onClick={onInstallApp}
                className="px-3.5 h-9 rounded-full bg-[#181822] hover:bg-[#242434] border border-[#6366f1]/40 text-xs font-semibold text-[#c7d2fe] hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#818cf8]" />
                Install Vynex App
              </button>
            )}
            <button
              onClick={onLogout}
              className="px-3.5 h-9 rounded-full bg-transparent hover:bg-white/[0.08] border border-white/[0.12] text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm tabular-nums">
          <span>
            <strong className="font-semibold text-white">
              {formatCompact(profile.baseFollowers)}
            </strong>{' '}
            <span className="text-zinc-400">Subscribers & Followers</span>
          </span>
          <span>
            <strong className="font-semibold text-white">
              {formatCompact(followingCount)}
            </strong>{' '}
            <span className="text-zinc-400">Following</span>
          </span>
          <span>
            <strong className="font-semibold text-white">{userItems.length}</strong>{' '}
            <span className="text-zinc-400">Uploads</span>
          </span>
        </div>

        {/* Bio / Inline Editor */}
        {editing ? (
          <form
            onSubmit={handleSaveBio}
            className="mt-4 max-w-xl rounded-2xl bg-[#131318] border border-white/[0.09] p-4 space-y-3"
          >
            <div>
              <label htmlFor="profile-name" className="block text-xs text-zinc-400 mb-1">
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#1a1a22] border border-white/[0.09] text-sm text-white focus:outline-none focus:border-white/30"
              />
            </div>
            <UsernameField
              id="profile-handle"
              value={handleDraft}
              onChange={setHandleDraft}
              takenHandles={takenHandles}
              currentOwnHandle={profile.handle}
            />
            <div>
              <label htmlFor="profile-bio" className="block text-xs text-zinc-400 mb-1">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1a1a22] border border-white/[0.09] text-sm text-white focus:outline-none focus:border-white/30 resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={handleStatus.state !== 'available'}
                className="px-4 py-1.5 rounded-lg bg-white disabled:bg-zinc-700 disabled:text-zinc-400 text-[#0a0a0d] text-xs font-semibold hover:bg-zinc-200 transition-colors"
              >
                Save changes
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-3.5 max-w-2xl text-sm text-zinc-300 leading-relaxed">
            {profile.bio || 'No bio added yet.'}
          </p>
        )}

        {/* Appearance / Theme Toggle (Dark Mode / Light Mode) */}
        <div className="mt-5 max-w-md rounded-2xl bg-[#181818] border border-white/[0.08] px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-100 shrink-0">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Appearance</p>
              <p className="text-xs text-zinc-400">
                {theme === 'dark' ? 'YouTube Dark Theme' : 'YouTube Light Theme'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            role="switch"
            aria-checked={theme === 'light'}
            aria-label="Toggle Light Mode"
            className="inline-flex items-center gap-2 shrink-0"
          >
            <span className="text-xs font-medium text-zinc-400">
              {theme === 'dark' ? 'Dark' : 'Light'}
            </span>
            <span
              className={`w-11 h-6 rounded-full relative transition-colors ${
                theme === 'light' ? 'bg-[#ff0033]' : 'bg-white/[0.16]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  theme === 'light' ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Privacy & Safety Settings Card */}
        <div className="mt-3 max-w-2xl rounded-2xl bg-[#181818] border border-white/[0.08] p-4 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-100 shrink-0">
              <Shield className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-white">Privacy &amp; Safety</h2>
              <p className="text-[11.5px] text-zinc-400">
                Control who can see your profile, message you, and manage blocked users.
              </p>
            </div>
          </div>

          <div className="h-px bg-white/[0.07]" />

          {/* Private Account Toggle */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-100 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                Private Account
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                {privacySettings.privateAccount
                  ? 'Only approved subscribers can view your activity.'
                  : 'Anyone on Vynex can view your public channel and videos.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onTogglePrivateAccount}
              role="switch"
              aria-checked={privacySettings.privateAccount}
              aria-label="Toggle Private Account"
              className={`w-11 h-6 rounded-full relative transition-colors shrink-0 ${
                privacySettings.privateAccount ? 'bg-[#ff0033]' : 'bg-white/[0.16]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  privacySettings.privateAccount ? 'left-[22px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Allow Direct Messages */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-sm font-medium text-zinc-100">Allow Direct Messages</p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Choose who can start a direct chat with you.
              </p>
            </div>
            <div
              className="inline-flex rounded-full bg-white/[0.07] p-1 shrink-0 self-start sm:self-auto"
              role="group"
              aria-label="Allow Direct Messages from"
            >
              {(['everyone', 'subscribers'] as DMPrivacy[]).map((mode) => {
                const active = privacySettings.dmPermission === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSetDmPermission(mode)}
                    className={`px-3 h-7 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {mode === 'everyone' ? 'Everyone' : 'Subscribers Only'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-white/[0.07]" />

          {/* Blocked Users List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-zinc-100 flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                Blocked Users
              </p>
              <span className="text-xs font-mono tabular-nums text-zinc-500">
                {blockedCreators.length}
              </span>
            </div>

            {blockedCreators.length === 0 ? (
              <p className="text-xs text-zinc-500 py-1">No blocked users.</p>
            ) : (
              <div className="space-y-2">
                {blockedCreators.map((creator) => (
                  <div
                    key={creator.id}
                    className="rounded-xl bg-[#121217] border border-white/[0.07] px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenCreator(creator.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left group"
                    >
                      <Avatar
                        initials={creator.initials}
                        gradient={creator.avatarGradient}
                        src={creator.avatarUrl}
                        alt={creator.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white group-hover:underline truncate">
                          {creator.name}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">{creator.handle}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUnblockCreator(creator.id)}
                      className="px-3 h-7 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-xs font-semibold text-white shrink-0 transition-colors"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content & Library Tabs */}
        <div className="mt-7 border-b border-white/[0.08] flex items-center gap-1 sm:gap-3 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative pb-3 px-2.5 flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span className="text-xs font-mono tabular-nums text-zinc-500">{t.count}</span>
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#ff4747] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="mt-6">
          {tab === 'videos' &&
            (videos.length === 0 ? (
              <EmptyGrid
                label="No videos or live broadcasts uploaded yet"
                action="Upload or Go Live"
                onAction={onOpenUpload}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {videos.map((v) => (
                  <div key={v.id} className="group relative">
                    <button
                      onClick={() => openAny(v)}
                      className="w-full aspect-video rounded-2xl overflow-hidden bg-[#15151b] block text-left relative"
                    >
                      <MediaVisual src={v.mediaUrl} alt={v.title} kind={v.mediaKind} posterTheme={v.posterTheme} />
                      {v.type === 'live' && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#ff4747] text-[10px] font-bold text-white">
                          LIVE
                        </span>
                      )}
                      {v.visibility === 'private' && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-medium text-zinc-200 inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          Private
                        </span>
                      )}
                    </button>
                    <div className="mt-2.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold text-white line-clamp-2">
                          {v.title}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          {formatCompact(v.views)} views · {v.uploadedAt}
                        </p>
                      </div>
                      {v.isUserUpload && (
                        <button
                          onClick={() => onDeleteItem(v.id)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-[#ff4747] hover:bg-white/[0.06] shrink-0"
                          aria-label="Delete upload"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {tab === 'shorts' &&
            (shorts.length === 0 ? (
              <EmptyGrid
                label="No Shorts or Reels uploaded yet"
                action="Upload a Short"
                onAction={onOpenUpload}
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {shorts.map((s) => (
                  <div key={s.id} className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-[#15151b]">
                    <button onClick={() => onOpenShort(s.id)} className="w-full h-full block text-left">
                      <MediaVisual src={s.mediaUrl} alt={s.title} kind={s.mediaKind} posterTheme={s.posterTheme} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <p className="text-xs font-semibold text-white line-clamp-2">{s.title}</p>
                        <p className="text-[11px] text-zinc-300 mt-0.5 tabular-nums">
                          {formatCompact(s.views)} views
                        </p>
                      </div>
                    </button>
                    {s.isUserUpload && (
                      <button
                        onClick={() => onDeleteItem(s.id)}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-zinc-200 hover:text-[#ff4747] flex items-center justify-center"
                        aria-label="Delete short"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ))}

          {tab === 'community' && (
            <div className="max-w-2xl space-y-4">
              <button
                type="button"
                onClick={onOpenCreatePoll}
                className="w-full py-3 rounded-xl border border-dashed border-white/[0.18] hover:border-[#ff0033]/70 bg-[#181818] text-sm font-medium text-zinc-200 flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4 text-[#ff0033]" />
                Create Community Poll
              </button>
              {userCommunityPosts.length === 0 ? (
                <div className="py-12 text-center rounded-2xl bg-[#111116] border border-white/[0.06] text-sm text-zinc-400">
                  Ask your subscribers a question using a Community poll.
                </div>
              ) : (
                userCommunityPosts.map((post) => (
                  <CommunityPostCard
                    key={post.id}
                    post={post}
                    creator={currentUserAsCreator}
                    onVote={onVotePoll}
                    onToggleLike={onTogglePollLike}
                    onOpenCreator={onOpenCreator}
                    canDelete
                    onDelete={onDeletePoll}
                  />
                ))
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-4">
              {historyEntries.length > 0 && (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-zinc-400">
                    Videos, Shorts, and live streams you recently watched
                  </p>
                  <button
                    onClick={onClearHistory}
                    className="px-3 py-1.5 rounded-lg bg-[#191921] hover:bg-[#24242f] border border-white/[0.08] text-xs font-semibold text-zinc-200 transition-colors"
                  >
                    Clear History
                  </button>
                </div>
              )}

              {historyEntries.length === 0 ? (
                <div className="py-14 text-center rounded-2xl bg-[#111116] border border-white/[0.06] text-sm text-zinc-400">
                  Your watch history is empty. Watch any video or Short to log it here.
                </div>
              ) : (
                <div className="space-y-3">
                  {historyEntries.map((entry) => {
                    const item = getMediaById(entry.itemId);
                    if (!item) return null;
                    return (
                      <div
                        key={entry.itemId}
                        className="rounded-2xl bg-[#121217] border border-white/[0.06] p-2.5 flex items-center gap-3.5 hover:bg-[#16161d] transition-colors"
                      >
                        <button
                          onClick={() => openAny(item)}
                          className="w-32 sm:w-40 aspect-video rounded-xl overflow-hidden bg-black shrink-0"
                        >
                          <MediaVisual
                            src={item.mediaUrl}
                            alt={item.title}
                            kind={item.mediaKind}
                            posterTheme={item.posterTheme}
                          />
                        </button>
                        <button
                          onClick={() => openAny(item)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <h3 className="font-display text-sm font-semibold text-white line-clamp-2">
                            {item.title}
                          </h3>
                          <p className="text-xs text-zinc-400 mt-1 capitalize">
                            {item.type} · Watched {entry.watchedLabel}
                          </p>
                        </button>
                        <button
                          onClick={() => onRemoveHistoryItem(entry.itemId)}
                          className="p-2 rounded-lg text-zinc-500 hover:text-[#ff4747] hover:bg-white/[0.06] shrink-0"
                          aria-label="Remove from history"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'saved' &&
            (savedItems.length === 0 ? (
              <div className="py-14 text-center rounded-2xl bg-[#111116] border border-white/[0.06] text-sm text-zinc-400">
                Tap the bookmark icon on any video, Short, or post to save it to Watch Later.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {savedItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => openAny(item)}
                    className="text-left group"
                  >
                    <div className="aspect-video rounded-2xl overflow-hidden bg-[#15151b]">
                      <MediaVisual
                        src={item.mediaUrl}
                        alt={item.title}
                        kind={item.mediaKind}
                        posterTheme={item.posterTheme}
                      />
                    </div>
                    <h3 className="mt-2 font-display text-sm font-semibold text-zinc-100 group-hover:text-white line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5 capitalize">{item.type}</p>
                  </button>
                ))}
              </div>
            ))}

          {tab === 'downloads' &&
            (downloadedRecords.length === 0 ? (
              <div className="py-14 text-center rounded-2xl bg-[#111116] border border-white/[0.06] text-sm text-zinc-400">
                No offline downloads yet. Tap Download on any video or Short to save it here.
              </div>
            ) : (
              <div className="space-y-3">
                {downloadedRecords.map((dl) => {
                  const item = getMediaById(dl.itemId);
                  if (!item) return null;
                  return (
                    <div
                      key={dl.itemId}
                      className="rounded-2xl bg-[#121217] border border-white/[0.06] p-2.5 flex items-center gap-3.5"
                    >
                      <button
                        onClick={() => openAny(item)}
                        className="w-32 sm:w-40 aspect-video rounded-xl overflow-hidden bg-black shrink-0"
                      >
                        <MediaVisual
                          src={item.mediaUrl}
                          alt={item.title}
                          kind={item.mediaKind}
                          posterTheme={item.posterTheme}
                        />
                      </button>
                      <button
                        onClick={() => openAny(item)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <h3 className="font-display text-sm font-semibold text-white line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs text-emerald-400 mt-1 tabular-nums">
                          Ready offline · {dl.quality} · {dl.sizeLabel}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Saved {dl.downloadedLabel}
                        </p>
                      </button>
                      <button
                        onClick={() => onRemoveDownload(dl.itemId)}
                        className="p-2 rounded-lg text-zinc-500 hover:text-[#ff4747] hover:bg-white/[0.06] shrink-0"
                        aria-label="Delete download"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

const EmptyGrid: React.FC<{ label: string; action: string; onAction: () => void }> = ({
  label,
  action,
  onAction,
}) => (
  <div className="py-14 text-center rounded-2xl bg-[#111116] border border-white/[0.06]">
    <p className="text-sm text-zinc-400">{label}</p>
    <button
      onClick={onAction}
      className="mt-4 px-4 py-2 rounded-xl bg-white text-[#0a0a0d] text-xs font-semibold hover:bg-zinc-200 transition-colors"
    >
      {action}
    </button>
  </div>
);
