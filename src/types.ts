export type MediaType = 'video' | 'short' | 'live';

export type ThemeMode = 'dark' | 'light';

export type VideoQuality = 'Auto' | '1080p HD' | '720p' | '480p';

export type DMPrivacy = 'everyone' | 'subscribers';

export interface PrivacySettings {
  privateAccount: boolean;
  dmPermission: DMPrivacy;
}

export interface ReportTarget {
  kind: 'video' | 'user';
  id: string;
  label: string;
}

export interface ReportRecord {
  id: string;
  targetKind: 'video' | 'user';
  targetId: string;
  targetLabel: string;
  reason: string;
  note?: string;
  reportedAt: number;
}

export interface WatchPartyState {
  videoId: string;
  startedBy: 'me' | string;
  startedAt: number;
}

export type NavTab = 'home' | 'shorts' | 'subscriptions' | 'profile';

export type FeedCategory =
  | 'All'
  | 'Videos'
  | 'Shorts'
  | 'Live'
  | 'Gaming'
  | 'Music'
  | 'Tech';

export type MediaCategory =
  | 'Gaming'
  | 'Music'
  | 'Tech'
  | 'Filmmaking'
  | 'Travel'
  | 'Design'
  | 'Coffee';

export type DownloadQuality = '1080p' | '720p' | '360p';

export interface CommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  authorGradient: string;
  authorAvatarUrl?: string;
  text: string;
  createdAt: string;
  likes: number;
  liked?: boolean;
}

export interface Creator {
  id: string;
  name: string;
  handle: string;
  initials: string;
  avatarGradient: string;
  avatarUrl?: string;
  bannerUrl?: string;
  subscribers: number;
  verified?: boolean;
  bio: string;
  online: boolean;
  lastSeen?: string;
  replyPool: string[];
}

export interface CommunityPollOption {
  id: string;
  text: string;
  votes: number;
}

export interface CommunityPost {
  id: string;
  creatorId: string;
  question: string;
  options: CommunityPollOption[];
  votedOptionId?: string | null;
  createdAt: string;
  createdAtTs: number;
  likes: number;
  liked?: boolean;
  commentsCount: number;
  isUserPost?: boolean;
}

export interface SharedMediaPreview {
  itemId: string;
  title: string;
  type: MediaType;
  creatorId: string;
  creatorName: string;
  thumbnailUrl: string;
  mediaKind: 'image' | 'video';
  duration?: string;
  isLive?: boolean;
  posterTheme?: PosterTheme;
}

export interface PosterTheme {
  bg: string;
  accent: string;
  label: string;
  motif: 'waves' | 'grid' | 'rings' | 'aperture' | 'lines';
}

export interface MediaItem {
  id: string;
  type: MediaType;
  creatorId: string;
  title: string;
  caption: string;
  description?: string;
  category: MediaCategory;
  mediaUrl: string;
  mediaKind: 'image' | 'video';
  posterTheme?: PosterTheme;
  imageObjectPosition?: string;
  duration?: string;
  durationSec?: number;
  audioLabel?: string;
  location?: string;
  // Live stream specifics
  isLive?: boolean;
  aspectRatio?: '16:9' | '9:16';
  viewerCount?: number;
  isUserHost?: boolean;
  // Metrics
  views: number;
  likes: number;
  dislikes: number;
  shares: number;
  uploadedAt: string;
  createdAtTs: number;
  isUserUpload?: boolean;
  visibility?: 'public' | 'private';
  comments: CommentItem[];
  cloudBacked?: boolean;
  cloudCreatorSnapshot?: {
    id: string;
    name: string;
    handle: string;
    initials: string;
    avatarGradient: string;
    avatarUrl?: string;
  };
}

export interface SavedGoogleAccount {
  name: string;
  handle: string;
  email: string;
  initials: string;
  avatarGradient: string;
  lastUsedAt: number;
}

export interface LiveChatMessage {
  id: string;
  authorName: string;
  authorInitials: string;
  authorGradient: string;
  text: string;
  timestamp: string;
  superChatAmount?: number;
  isHost?: boolean;
}

export interface WatchHistoryEntry {
  itemId: string;
  watchedAt: number;
  watchedLabel: string;
}

export interface DownloadedItem {
  itemId: string;
  quality: DownloadQuality;
  sizeLabel: string;
  downloadedAt: number;
  downloadedLabel: string;
}

export interface ChatMessage {
  id: string;
  senderId: string; // 'me' or creatorId
  text: string;
  timestamp: string;
  liked?: boolean;
  seen?: boolean;
  sharedMedia?: SharedMediaPreview;
}

export type NotificationBucket = 'new' | 'today' | 'week';
export type NotificationKind = 'follow' | 'like' | 'comment' | 'live' | 'dm' | 'upload';

export interface NotificationItem {
  id: string;
  creatorId: string;
  text: string;
  timeAgo: string;
  read: boolean;
  bucket?: NotificationBucket;
  kind?: NotificationKind;
  targetItemId?: string;
  targetTab?: NavTab;
  targetCreatorId?: string;
}

export interface UserProfile {
  id: 'me';
  uid?: string;
  name: string;
  handle: string;
  email: string;
  initials: string;
  avatarGradient: string;
  avatarUrl?: string;
  bio: string;
  location: string;
  website: string;
  baseFollowers: number;
  baseFollowing: number;
  authProvider: 'google' | 'email' | 'guest';
}

export interface StoredAccount {
  name: string;
  handle: string;
  email: string;
  password: string;
  initials: string;
  avatarGradient: string;
}
