import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { ChannelPage } from './components/ChannelPage';
import { DMDrawer } from './components/DMDrawer';
import { DownloadModal } from './components/DownloadModal';
import { ExploreView } from './components/ExploreView';
import { FriendProfilePopup } from './components/FriendProfilePopup';
import { Header } from './components/Header';
import { HomeFeed } from './components/HomeFeed';
import { InstallAppBanner, InstallGuideModal, OfflineIndicator } from './components/InstallAppUI';
import { LiveWatchRoom } from './components/LiveWatchRoom';
import { MiniPlayer } from './components/MiniPlayer';
import { DesktopSidebar, MobileBottomNav } from './components/NavShell';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { ProfileView } from './components/ProfileView';
import { QRConnectModal, QRModalTab } from './components/QRConnectModal';
import { ReportModal } from './components/ReportModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ShareSheet } from './components/ShareSheet';
import { ShortsPlayer } from './components/ShortsPlayer';
import { SplashScreen } from './components/SplashScreen';
import { StudioView } from './components/StudioView';
import { SubscriptionsView } from './components/SubscriptionsView';
import { UploadModal } from './components/UploadModal';
import { WatchPage } from './components/WatchPage';
import {
  DEFAULT_PROFILE,
  SEED_COMMUNITY_POSTS,
  SEED_CREATORS,
  SEED_MEDIA,
  SEED_NOTIFICATIONS,
  SEED_SUBSCRIBED_IDS,
  SEED_THREADS,
} from './data/seed';
import {
  ChatMessage,
  CommunityPost,
  Creator,
  DMPrivacy,
  DownloadQuality,
  DownloadedItem,
  FeedCategory,
  MediaItem,
  MediaType,
  NavTab,
  NotificationItem,
  PrivacySettings,
  ReportRecord,
  ReportTarget,
  SavedGoogleAccount,
  SharedMediaPreview,
  StoredAccount,
  ThemeMode,
  UserProfile,
  WatchHistoryEntry,
  WatchPartyState,
} from './types';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  addCloudComment,
  createCloudVideo,
  deleteCloudVideo,
  incrementCloudVideoShare,
  incrementCloudVideoView,
  loadPrivateUserAndChannel,
  makeChatId,
  sendCloudChatMessage,
  subscribeChatMessages,
  subscribeOwnPrivateVideos,
  subscribePublicChannels,
  subscribePublicVideos,
  subscribeSubscriptions,
  subscribeUserChats,
  subscribeVideoComments,
  toggleCloudMessageLike,
  toggleCloudSubscription,
  toggleCloudVideoReaction,
  updateChannelProfile,
  updateCloudVideo,
  updateUserPrivacySettings,
  upsertUserAndChannel,
} from './lib/cloudStore';
import { auth } from './lib/firebase';
import { formatClockNow, getInitials, makeId } from './utils/format';
import { bootstrapVynexPWA, useOnlineStatus, usePWAInstall } from './utils/pwa';
import {
  clearPersistentSession,
  loadPersistentSession,
  savePersistentSession,
  SESSION_STORAGE_KEY,
} from './utils/session';

const STORAGE_KEYS = {
  session: SESSION_STORAGE_KEY,
  accounts: 'veloce_accounts_v1',
  googleAccounts: 'veloce_google_accounts_v1',
  media: 'vynex_media_yt_v1',
  liked: 'veloce_liked_v1',
  disliked: 'veloce_disliked_v1',
  saved: 'vynex_saved_yt_v1',
  subscribed: 'veloce_subscribed_v1',
  threads: 'veloce_threads_v1',
  notifications: 'vynex_notifs_yt_v1',
  history: 'veloce_history_v1',
  downloads: 'veloce_downloads_v1',
  installBannerDismissed: 'vynex_install_dismissed_v1',
  theme: 'vynex_theme_v1',
  community: 'vynex_community_v1',
  autoplayNext: 'vynex_autoplay_next_v1',
  privacy: 'vynex_privacy_v1',
  blocked: 'vynex_blocked_v1',
  reports: 'vynex_reports_v1',
  watchParties: 'vynex_watch_parties_v1',
  extraFriends: 'vynex_qr_friends_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

interface MiniPlayerState {
  videoId: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
}

export default function App() {
  const [storedAccounts, setStoredAccounts] = useState<StoredAccount[]>(() =>
    readStorage(STORAGE_KEYS.accounts, [])
  );
  const [savedGoogleAccounts, setSavedGoogleAccounts] = useState<SavedGoogleAccount[]>(() =>
    readStorage(STORAGE_KEYS.googleAccounts, [])
  );
  const initialSession = useMemo(() => loadPersistentSession(), []);
  const sessionMetaRef = useRef<{ token?: string; loggedInAt?: number }>({
    token: initialSession?.token,
    loggedInAt: initialSession?.loggedInAt,
  });
  const [sessionUser, setSessionUser] = useState<UserProfile | null>(
    () => initialSession?.user || null
  );
  const [items, setItems] = useState<MediaItem[]>(() =>
    readStorage(STORAGE_KEYS.media, SEED_MEDIA)
  );
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.liked, ['vid_tokyo'])
  );
  const [dislikedIds, setDislikedIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.disliked, [])
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.saved, ['vid_tech'])
  );
  const [subscribedIds, setSubscribedIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.subscribed, SEED_SUBSCRIBED_IDS)
  );
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>(() =>
    readStorage(STORAGE_KEYS.threads, SEED_THREADS)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readStorage(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS)
  );
  const [historyEntries, setHistoryEntries] = useState<WatchHistoryEntry[]>(() =>
    readStorage(STORAGE_KEYS.history, [])
  );
  const [downloads, setDownloads] = useState<DownloadedItem[]>(() =>
    readStorage(STORAGE_KEYS.downloads, [])
  );
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(() =>
    readStorage(STORAGE_KEYS.community, SEED_COMMUNITY_POSTS)
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStorage<ThemeMode>(STORAGE_KEYS.theme, 'dark')
  );
  const [autoplayNext, setAutoplayNext] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.autoplayNext, true)
  );
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings>(() =>
    readStorage<PrivacySettings>(STORAGE_KEYS.privacy, {
      privateAccount: false,
      dmPermission: 'everyone',
    })
  );
  const [blockedIds, setBlockedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.blocked, [])
  );
  const [reports, setReports] = useState<ReportRecord[]>(() =>
    readStorage<ReportRecord[]>(STORAGE_KEYS.reports, [])
  );
  const [watchParties, setWatchParties] = useState<Record<string, WatchPartyState | null>>(() =>
    readStorage<Record<string, WatchPartyState | null>>(STORAGE_KEYS.watchParties, {})
  );
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [qrFriends, setQrFriends] = useState<Creator[]>(() =>
    readStorage<Creator[]>(STORAGE_KEYS.extraFriends, [])
  );
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrInitialTab, setQrInitialTab] = useState<QRModalTab>('my');
  const [scannedFriend, setScannedFriend] = useState<Creator | null>(null);

  // Cloud (Firebase Auth + Firestore) real-time state
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [cloudChannels, setCloudChannels] = useState<Creator[]>([]);
  const [cloudPublicVideos, setCloudPublicVideos] = useState<MediaItem[]>([]);
  const [cloudPrivateVideos, setCloudPrivateVideos] = useState<MediaItem[]>([]);
  const [cloudComments, setCloudComments] = useState<Record<string, MediaItem['comments']>>({});
  const [cloudSubscribedIds, setCloudSubscribedIds] = useState<string[]>([]);
  const [activeDmPeerId, setActiveDmPeerId] = useState<string | null>(null);
  const [cloudDmThreads, setCloudDmThreads] = useState<Record<string, ChatMessage[]>>({});

  // Session-only large media URLs & active live host camera stream
  const nonPersistableIdsRef = useRef<Set<string>>(new Set());
  const [hostMediaStream, setHostMediaStream] = useState<MediaStream | null>(null);

  // Navigation & UI state
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [studioOpen, setStudioOpen] = useState(false);
  const [watchingVideoId, setWatchingVideoId] = useState<string | null>(null);
  const [watchInitialTime, setWatchInitialTime] = useState(0);
  const [watchingLiveId, setWatchingLiveId] = useState<string | null>(null);
  const [viewingCreatorId, setViewingCreatorId] = useState<string | null>(null);
  const [initialShortId, setInitialShortId] = useState<string | null>(null);
  const [miniPlayer, setMiniPlayer] = useState<MiniPlayerState | null>(null);
  const [activeCategory, setActiveCategory] = useState<FeedCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dmOpen, setDmOpen] = useState(false);
  const [dmInitialCreatorId, setDmInitialCreatorId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<MediaItem | null>(null);
  const [notificationsDrawerOpen, setNotificationsDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.installBannerDismissed, false)
  );
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadInitialMode, setUploadInitialMode] = useState<MediaType | 'poll'>('video');
  const [downloadTarget, setDownloadTarget] = useState<MediaItem | null>(null);
  const [typingCreatorId, setTypingCreatorId] = useState<string | null>(null);
  const [unreadCreatorIds, setUnreadCreatorIds] = useState<string[]>(['c_maya']);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const replyTimersRef = useRef<number[]>([]);

  const { isInstalled, isIOS, triggerInstall } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const activeProfile = sessionUser || DEFAULT_PROFILE;

  useEffect(() => {
    bootstrapVynexPWA();
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.installBannerDismissed, installBannerDismissed);
  }, [installBannerDismissed]);

  // Apply Dark / Light Theme to <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    writeStorage(STORAGE_KEYS.theme, theme);
  }, [theme]);

  // Listen to real Firebase Auth state and hydrate cloud profile + private settings
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setFirebaseUid(fbUser.uid);
        try {
          const { user: cloudUser, channel } = await loadPrivateUserAndChannel(fbUser.uid);
          if (cloudUser) {
            setTheme(cloudUser.theme);
            setPrivacySettings({
              privateAccount: cloudUser.privateAccount,
              dmPermission: cloudUser.dmPermission,
            });
          }
          if (channel) {
            setSessionUser((prev) => ({
              id: 'me',
              uid: fbUser.uid,
              name: channel.name,
              handle: channel.handle,
              email: fbUser.email || prev?.email || '',
              initials: channel.initials,
              avatarGradient: channel.avatarGradient,
              avatarUrl: channel.avatarUrl || fbUser.photoURL || prev?.avatarUrl,
              bio: channel.bio,
              location: channel.location,
              website: prev?.website || '',
              baseFollowers: channel.subscribersCount,
              baseFollowing: prev?.baseFollowing || 0,
              authProvider:
                cloudUser?.authProvider ||
                (fbUser.providerData.some((p) => p.providerId === 'google.com')
                  ? 'google'
                  : 'email'),
            }));
          }
        } catch {
          // Non-fatal: keep existing local session while network recovers
        }
      } else {
        setFirebaseUid(null);
        setCloudPrivateVideos([]);
        setCloudSubscribedIds([]);
        setCloudDmThreads({});
      }
      setFirebaseAuthReady(true);
    });
    return unsub;
  }, []);

  // Real-time global public Videos, Shorts & Live Streams from Firestore
  useEffect(() => {
    if (!firebaseAuthReady) return;
    const unsubVideos = subscribePublicVideos(firebaseUid || undefined, setCloudPublicVideos);
    const unsubChannels = subscribePublicChannels(setCloudChannels);
    return () => {
      unsubVideos();
      unsubChannels();
    };
  }, [firebaseAuthReady, firebaseUid]);

  // Real-time private videos, subscriptions & chat summaries for the signed-in Firebase user
  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUid) return;
    const unsubPriv = subscribeOwnPrivateVideos(firebaseUid, setCloudPrivateVideos);
    const unsubSubs = subscribeSubscriptions(firebaseUid, setCloudSubscribedIds);
    const unsubChats = subscribeUserChats(firebaseUid, (summaries) => {
      const otherIds = summaries
        .flatMap((s) => s.participantIds)
        .filter((id) => id !== firebaseUid);
      setUnreadCreatorIds((prev) => {
        const next = new Set(prev);
        for (const s of summaries) {
          if (s.lastSenderId && s.lastSenderId !== firebaseUid && !dmOpen) {
            const other = s.participantIds.find((p) => p !== firebaseUid);
            if (other) next.add(other);
          }
        }
        return Array.from(next).filter((id) => !otherIds.includes(id) || next.has(id));
      });
    });
    return () => {
      unsubPriv();
      unsubSubs();
      unsubChats();
    };
  }, [firebaseAuthReady, firebaseUid, dmOpen]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.community, communityPosts);
  }, [communityPosts]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.autoplayNext, autoplayNext);
  }, [autoplayNext]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.privacy, privacySettings);
  }, [privacySettings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.blocked, blockedIds);
  }, [blockedIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.reports, reports);
  }, [reports]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.watchParties, watchParties);
  }, [watchParties]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.extraFriends, qrFriends);
  }, [qrFriends]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const pushNotification = useCallback((entry: Omit<NotificationItem, 'id' | 'read' | 'timeAgo'>) => {
    const next: NotificationItem = {
      ...entry,
      id: makeId('n'),
      timeAgo: 'Just now',
      read: false,
      bucket: entry.bucket || 'new',
    };
    setNotifications((prev) => [next, ...prev].slice(0, 40));
  }, []);

  const handleInstallApp = async () => {
    const result = await triggerInstall();
    if (result === 'guide') {
      setInstallGuideOpen(true);
    } else if (result === 'installed') {
      setInstallBannerDismissed(true);
      showToast('Vynex installed to your home screen!');
    }
  };

  // Persist slices to localStorage
  useEffect(() => {
    writeStorage(STORAGE_KEYS.accounts, storedAccounts);
  }, [storedAccounts]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.googleAccounts, savedGoogleAccounts);
  }, [savedGoogleAccounts]);

  // Keep session permanently in localStorage (`vynex_current_user`) + 365-day cookie.
  // Never clear inside a passive effect — clearing ONLY happens on explicit Log Out.
  useEffect(() => {
    if (!sessionUser) return;
    const saved = savePersistentSession(sessionUser, sessionMetaRef.current);
    sessionMetaRef.current = { token: saved.token, loggedInAt: saved.loggedInAt };
  }, [sessionUser]);

  useEffect(() => {
    const persistableItems = items.map((item) =>
      nonPersistableIdsRef.current.has(item.id) ? { ...item, mediaUrl: '' } : item
    );
    writeStorage(STORAGE_KEYS.media, persistableItems);
  }, [items]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.liked, likedIds);
  }, [likedIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.disliked, dislikedIds);
  }, [dislikedIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.saved, savedIds);
  }, [savedIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.subscribed, subscribedIds);
  }, [subscribedIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.threads, threads);
  }, [threads]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.history, historyEntries);
  }, [historyEntries]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.downloads, downloads);
  }, [downloads]);

  useEffect(() => {
    return () => {
      replyTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // All taken handles across creators + registered accounts + saved Gmail accounts
  const takenHandles = useMemo(() => {
    return [
      ...SEED_CREATORS.map((c) => c.handle),
      ...storedAccounts.map((a) => a.handle),
      ...savedGoogleAccounts.map((a) => a.handle),
    ];
  }, [storedAccounts, savedGoogleAccounts]);

  const currentUserAsCreator: Creator = useMemo(
    () => ({
      id: activeProfile.id,
      name: activeProfile.name,
      handle: activeProfile.handle,
      initials: activeProfile.initials,
      avatarGradient: activeProfile.avatarGradient,
      avatarUrl: activeProfile.avatarUrl,
      subscribers: activeProfile.baseFollowers,
      verified: true,
      bio: activeProfile.bio,
      online: true,
      replyPool: [],
    }),
    [activeProfile]
  );

  // Combine local seed items with live Firestore global videos (cloud videos first, deduplicated)
  const mergedItems = useMemo(() => {
    const byId = new Map<string, MediaItem>();
    for (const v of cloudPrivateVideos) {
      byId.set(v.id, {
        ...v,
        comments: cloudComments[v.id] || v.comments,
      });
    }
    for (const v of cloudPublicVideos) {
      if (!byId.has(v.id)) {
        byId.set(v.id, {
          ...v,
          comments: cloudComments[v.id] || v.comments,
        });
      }
    }
    for (const local of items) {
      if (!byId.has(local.id)) byId.set(local.id, local);
    }
    return Array.from(byId.values());
  }, [cloudPublicVideos, cloudPrivateVideos, cloudComments, items]);

  const effectiveSubscribedIds = useMemo(() => {
    const set = new Set([...subscribedIds, ...cloudSubscribedIds]);
    return Array.from(set);
  }, [subscribedIds, cloudSubscribedIds]);

  const cloudChannelIdSet = useMemo(
    () => new Set(cloudChannels.map((c) => c.id)),
    [cloudChannels]
  );

  // Subscribe to real-time comments whenever watching a cloud-backed video
  useEffect(() => {
    if (!watchingVideoId) return;
    const target = mergedItems.find((i) => i.id === watchingVideoId);
    if (!target?.cloudBacked) return;
    const unsub = subscribeVideoComments(watchingVideoId, (comments) => {
      setCloudComments((prev) => ({ ...prev, [watchingVideoId]: comments }));
    });
    return unsub;
  }, [watchingVideoId, mergedItems]);

  // Subscribe to real-time DM messages for the currently selected cloud peer
  useEffect(() => {
    if (!dmOpen || !firebaseUid || !activeDmPeerId) return;
    if (!cloudChannelIdSet.has(activeDmPeerId) || activeDmPeerId === firebaseUid) return;
    const chatId = makeChatId(firebaseUid, activeDmPeerId);
    const unsub = subscribeChatMessages(chatId, firebaseUid, (msgs) => {
      setCloudDmThreads((prev) => ({ ...prev, [activeDmPeerId]: msgs }));
    });
    return unsub;
  }, [dmOpen, firebaseUid, activeDmPeerId, cloudChannelIdSet]);

  const mergedThreads = useMemo(
    () => ({ ...threads, ...cloudDmThreads }),
    [threads, cloudDmThreads]
  );

  const allCreators = useMemo(() => {
    const map = new Map<string, Creator>();
    for (const c of cloudChannels) {
      if (c.id !== firebaseUid) map.set(c.id, c);
    }
    for (const c of SEED_CREATORS) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
    for (const f of qrFriends) {
      if (!map.has(f.id)) map.set(f.id, f);
    }
    return Array.from(map.values());
  }, [cloudChannels, qrFriends, firebaseUid]);

  const getCreator = useCallback(
    (id: string): Creator => {
      if (id === 'me' || (firebaseUid && id === firebaseUid)) return currentUserAsCreator;
      const found = allCreators.find((c) => c.id === id);
      if (found) return found;
      const vidWithSnap = mergedItems.find((i) => i.creatorId === id && i.cloudCreatorSnapshot);
      if (vidWithSnap?.cloudCreatorSnapshot) {
        return {
          ...vidWithSnap.cloudCreatorSnapshot,
          subscribers: 0,
          bio: 'Vynex creator',
          online: false,
          replyPool: [],
        };
      }
      return SEED_CREATORS[0];
    },
    [currentUserAsCreator, allCreators, firebaseUid, mergedItems]
  );

  const getCreatorOptional = useCallback(
    (id: string): Creator | undefined => {
      if (id === 'me' || (firebaseUid && id === firebaseUid)) return currentUserAsCreator;
      return allCreators.find((c) => c.id === id);
    },
    [currentUserAsCreator, allCreators, firebaseUid]
  );

  const getMediaById = useCallback(
    (id: string) => mergedItems.find((i) => i.id === id),
    [mergedItems]
  );

  // Public feed excludes user-marked private items, hidden ("Not interested") items, and blocked creators
  const publicItems = useMemo(
    () =>
      mergedItems.filter(
        (i) =>
          i.visibility !== 'private' &&
          !hiddenIds.includes(i.id) &&
          !blockedIds.includes(i.creatorId)
      ),
    [mergedItems, hiddenIds, blockedIds]
  );

  const visibleCommunityPosts = useMemo(
    () => communityPosts.filter((p) => !blockedIds.includes(p.creatorId)),
    [communityPosts, blockedIds]
  );

  const blockedCreators = useMemo(
    () => allCreators.filter((c) => blockedIds.includes(c.id)),
    [allCreators, blockedIds]
  );
  const allShorts = useMemo(() => publicItems.filter((i) => i.type === 'short'), [publicItems]);
  const liveStreams = useMemo(
    () => publicItems.filter((i) => i.type === 'live' && i.isLive !== false),
    [publicItems]
  );
  const downloadedIds = useMemo(() => downloads.map((d) => d.itemId), [downloads]);

  const filteredHomeItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publicItems.filter((item) => {
      if (activeCategory === 'Videos' && item.type !== 'video') return false;
      if (activeCategory === 'Shorts' && item.type !== 'short') return false;
      if (activeCategory === 'Live' && item.type !== 'live') return false;
      if (
        (activeCategory === 'Gaming' ||
          activeCategory === 'Music' ||
          activeCategory === 'Tech') &&
        item.category !== activeCategory
      ) {
        return false;
      }
      if (!q) {
        if (activeCategory === 'All' && (item.type === 'short' || item.type === 'live')) {
          return false;
        }
        return true;
      }
      const creator = getCreator(item.creatorId);
      return (
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        creator.name.toLowerCase().includes(q) ||
        creator.handle.toLowerCase().includes(q)
      );
    });
  }, [publicItems, activeCategory, searchQuery, getCreator]);

  const watchingVideo = useMemo(
    () => mergedItems.find((i) => i.id === watchingVideoId) || null,
    [mergedItems, watchingVideoId]
  );

  const watchingLive = useMemo(
    () => mergedItems.find((i) => i.id === watchingLiveId) || null,
    [mergedItems, watchingLiveId]
  );

  const miniPlayerVideo = useMemo(
    () => (miniPlayer ? mergedItems.find((i) => i.id === miniPlayer.videoId) || null : null),
    [mergedItems, miniPlayer]
  );

  const recommendedVideos = useMemo(
    () => publicItems.filter((i) => i.type === 'video' && i.id !== watchingVideoId),
    [publicItems, watchingVideoId]
  );

  const userItems = useMemo(
    () =>
      mergedItems.filter(
        (i) =>
          i.creatorId === activeProfile.id ||
          (firebaseUid !== null && i.creatorId === firebaseUid)
      ),
    [mergedItems, activeProfile.id, firebaseUid]
  );

  const savedItems = useMemo(
    () => mergedItems.filter((i) => savedIds.includes(i.id)),
    [mergedItems, savedIds]
  );

  // Watch History helper
  const recordWatchHistory = useCallback((itemId: string) => {
    setHistoryEntries((prev) => {
      const rest = prev.filter((h) => h.itemId !== itemId);
      return [
        { itemId, watchedAt: Date.now(), watchedLabel: formatClockNow() },
        ...rest,
      ].slice(0, 50);
    });
  }, []);

  // Auth handlers
  const handleAuthenticate = (
    profile: UserProfile,
    rememberAccount?: StoredAccount,
    rememberGoogle?: SavedGoogleAccount
  ) => {
    if (rememberAccount) {
      setStoredAccounts((prev) => [
        ...prev.filter((a) => a.email.toLowerCase() !== rememberAccount.email.toLowerCase()),
        rememberAccount,
      ]);
    }
    if (rememberGoogle) {
      setSavedGoogleAccounts((prev) => [
        rememberGoogle,
        ...prev.filter((a) => a.email.toLowerCase() !== rememberGoogle.email.toLowerCase()),
      ]);
    }
    const saved = savePersistentSession(profile);
    sessionMetaRef.current = { token: saved.token, loggedInAt: saved.loggedInAt };
    setSessionUser(profile);
    if (profile.uid) {
      setFirebaseUid(profile.uid);
      void upsertUserAndChannel(profile.uid, profile, {
        privateAccount: privacySettings.privateAccount,
        dmPermission: privacySettings.dmPermission,
        theme,
      }).catch(() => {});
    }
    setActiveTab('home');
    setStudioOpen(false);
    setWatchingVideoId(null);
    setWatchingLiveId(null);
    setMiniPlayer(null);
    showToast(`Signed in as ${profile.name}`);
  };

  const stopHostCamera = useCallback(() => {
    setHostMediaStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
  }, []);

  const handleLogout = () => {
    stopHostCamera();
    void signOut(auth).catch(() => {});
    clearPersistentSession();
    sessionMetaRef.current = {};
    setFirebaseUid(null);
    setSessionUser(null);
    setViewingCreatorId(null);
    setShareTarget(null);
    setDmInitialCreatorId(null);
    setActiveDmPeerId(null);
    setStudioOpen(false);
    setExploreOpen(false);
    setNotificationsDrawerOpen(false);
    setSettingsOpen(false);
    setWatchingVideoId(null);
    setWatchingLiveId(null);
    setMiniPlayer(null);
    setDmOpen(false);
    setUploadOpen(false);
  };

  // Auto-login verification right after the 3.5-second Splash Screen finishes
  const handleSplashFinish = useCallback(() => {
    const persisted = loadPersistentSession();
    if (persisted?.user) {
      sessionMetaRef.current = { token: persisted.token, loggedInAt: persisted.loggedInAt };
      setSessionUser((current) => current || persisted.user);
    }
    setShowSplash(false);
  }, []);

  // Navigation handlers
  const handleSelectTab = (tab: NavTab) => {
    if (watchingVideoId && watchingVideo) {
      setMiniPlayer((prev) =>
        prev?.videoId === watchingVideoId
          ? prev
          : {
              videoId: watchingVideoId,
              isPlaying: true,
              currentTime: watchInitialTime,
              duration: watchingVideo.durationSec || 240,
            }
      );
    }
    setWatchingVideoId(null);
    setWatchingLiveId(null);
    setViewingCreatorId(null);
    setStudioOpen(false);
    setExploreOpen(false);
    setActiveTab(tab);
    if (tab !== 'shorts') setInitialShortId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCreator = useCallback((creatorId: string) => {
    setViewingCreatorId(creatorId);
    setStudioOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleMessageCreator = useCallback((creatorId: string) => {
    setActiveDmPeerId(creatorId);
    setDmInitialCreatorId(creatorId);
    setUnreadCreatorIds((prev) => prev.filter((id) => id !== creatorId));
    setDmOpen(true);
  }, []);

  const handleOpenVideo = (id: string, startAt = 0) => {
    const target = mergedItems.find((i) => i.id === id);
    if (target?.type === 'live') {
      handleOpenLive(id);
      return;
    }
    setMiniPlayer(null);
    setWatchingLiveId(null);
    setViewingCreatorId(null);
    setStudioOpen(false);
    setExploreOpen(false);
    setWatchInitialTime(startAt);
    if (target?.cloudBacked && firebaseUid) {
      void incrementCloudVideoView(id);
    } else {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, views: item.views + 1 } : item))
      );
    }
    recordWatchHistory(id);
    setWatchingVideoId(id);
  };

  const handleMinimizeWatch = (
    videoId: string,
    isPlayingNow: boolean,
    currentTimeNow: number,
    durationNow: number
  ) => {
    if (isPlayingNow || currentTimeNow > 0) {
      setMiniPlayer({
        videoId,
        isPlaying: isPlayingNow,
        currentTime: currentTimeNow,
        duration: durationNow,
      });
    }
    setWatchingVideoId(null);
  };

  const handleBackFromWatch = (
    videoId: string,
    isPlayingNow: boolean,
    currentTimeNow: number,
    durationNow: number
  ) => {
    if (isPlayingNow) {
      setMiniPlayer({
        videoId,
        isPlaying: true,
        currentTime: currentTimeNow,
        duration: durationNow,
      });
    }
    setWatchingVideoId(null);
  };

  const handleOpenLive = (id: string) => {
    setMiniPlayer(null);
    setWatchingVideoId(null);
    setViewingCreatorId(null);
    setStudioOpen(false);
    setExploreOpen(false);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, views: item.views + 1 } : item))
    );
    recordWatchHistory(id);
    setWatchingLiveId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenShort = (id: string) => {
    setWatchingVideoId(null);
    setWatchingLiveId(null);
    setViewingCreatorId(null);
    setStudioOpen(false);
    setExploreOpen(false);
    setInitialShortId(id);
    setActiveTab('shorts');
    recordWatchHistory(id);
  };

  const handleToggleLike = (id: string) => {
    const alreadyLiked = likedIds.includes(id);
    const alreadyDisliked = dislikedIds.includes(id);
    setLikedIds((prev) => (alreadyLiked ? prev.filter((x) => x !== id) : [...prev, id]));
    setDislikedIds((prev) => prev.filter((x) => x !== id));
    const target = mergedItems.find((i) => i.id === id);
    if (target?.cloudBacked && firebaseUid) {
      const prevKind = alreadyLiked ? 'like' : alreadyDisliked ? 'dislike' : null;
      const nextKind = alreadyLiked ? null : 'like';
      void toggleCloudVideoReaction(id, firebaseUid, nextKind, prevKind).catch(() => {});
    }
  };

  const handleToggleDislike = (id: string) => {
    const alreadyLiked = likedIds.includes(id);
    const alreadyDisliked = dislikedIds.includes(id);
    setDislikedIds((prev) => (alreadyDisliked ? prev.filter((x) => x !== id) : [...prev, id]));
    setLikedIds((prev) => prev.filter((x) => x !== id));
    const target = mergedItems.find((i) => i.id === id);
    if (target?.cloudBacked && firebaseUid) {
      const prevKind = alreadyLiked ? 'like' : alreadyDisliked ? 'dislike' : null;
      const nextKind = alreadyDisliked ? null : 'dislike';
      void toggleCloudVideoReaction(id, firebaseUid, nextKind, prevKind).catch(() => {});
    }
  };

  const handleToggleSave = (id: string) => {
    const already = savedIds.includes(id);
    setSavedIds((prev) => (already ? prev.filter((x) => x !== id) : [...prev, id]));
    showToast(already ? 'Removed from Watch Later' : 'Saved to Watch Later');
  };

  const handleToggleSubscribe = (creatorId: string) => {
    const already = effectiveSubscribedIds.includes(creatorId);
    const creator = getCreator(creatorId);
    if (firebaseUid && creatorId !== firebaseUid && creatorId !== 'me') {
      void toggleCloudSubscription(
        firebaseUid,
        creatorId,
        already,
        cloudChannelIdSet.has(creatorId)
      ).catch(() => {});
    }
    setSubscribedIds((prev) =>
      already ? prev.filter((x) => x !== creatorId) : [...prev, creatorId]
    );
    showToast(already ? `Unsubscribed from ${creator.name}` : `Subscribed to ${creator.name}`);
  };

  const handleHideItem = (id: string) => {
    setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    showToast("We'll show fewer videos like this");
  };

  // Privacy & Safety handlers
  const handleTogglePrivateAccount = () => {
    setPrivacySettings((prev) => {
      const next = !prev.privateAccount;
      if (firebaseUid) {
        void updateUserPrivacySettings(firebaseUid, { privateAccount: next }).catch(() => {});
      }
      showToast(next ? 'Private Account enabled' : 'Account is now Public');
      return { ...prev, privateAccount: next };
    });
  };

  const handleSetDmPermission = (dmPermission: DMPrivacy) => {
    setPrivacySettings((prev) => ({ ...prev, dmPermission }));
    if (firebaseUid) {
      void updateUserPrivacySettings(firebaseUid, { dmPermission }).catch(() => {});
    }
    showToast(
      dmPermission === 'subscribers'
        ? 'Direct messages: Subscribers Only'
        : 'Direct messages: Everyone'
    );
  };

  const handleBlockCreator = (creatorId: string) => {
    if (creatorId === 'me') return;
    const creator = getCreator(creatorId);
    setBlockedIds((prev) => (prev.includes(creatorId) ? prev : [...prev, creatorId]));
    setSubscribedIds((prev) => prev.filter((id) => id !== creatorId));
    setUnreadCreatorIds((prev) => prev.filter((id) => id !== creatorId));
    setWatchParties((prev) => {
      if (!prev[creatorId]) return prev;
      const next = { ...prev };
      delete next[creatorId];
      return next;
    });
    showToast(`Blocked ${creator.name}`);
  };

  const handleUnblockCreator = (creatorId: string) => {
    const creator = getCreator(creatorId);
    setBlockedIds((prev) => prev.filter((id) => id !== creatorId));
    showToast(`Unblocked ${creator.name}`);
  };

  const handleOpenReportVideo = (item: MediaItem) => {
    setReportTarget({ kind: 'video', id: item.id, label: item.title });
  };

  const handleOpenReportCreator = (creator: Creator) => {
    setReportTarget({ kind: 'user', id: creator.id, label: `${creator.name} (${creator.handle})` });
  };

  const handleSubmitReport = (target: ReportTarget, reason: string, note: string) => {
    const record: ReportRecord = {
      id: makeId('rep'),
      targetKind: target.kind,
      targetId: target.id,
      targetLabel: target.label,
      reason,
      note: note || undefined,
      reportedAt: Date.now(),
    };
    setReports((prev) => [record, ...prev].slice(0, 50));
    showToast(`Thanks — ${target.kind === 'video' ? 'video' : 'user'} reported for review`);
  };

  // Watch Together co-watching inside DM chats
  const handleStartWatchParty = (creatorId: string, videoId: string) => {
    const video = items.find((i) => i.id === videoId);
    if (!video) return;
    setWatchParties((prev) => ({
      ...prev,
      [creatorId]: {
        videoId,
        startedBy: 'me',
        startedAt: Date.now(),
      },
    }));
    const partyMsg: ChatMessage = {
      id: makeId('m'),
      senderId: 'me',
      text: `Started a Watch Party: ${video.title}`,
      timestamp: formatClockNow(),
      seen: true,
    };
    setThreads((prev) => ({
      ...prev,
      [creatorId]: [...(prev[creatorId] || []), partyMsg],
    }));
    const creator = getCreator(creatorId);
    showToast(`Watching with ${creator.name.split(' ')[0]}`);
  };

  const handleCloseWatchParty = (creatorId: string) => {
    setWatchParties((prev) => {
      if (!prev[creatorId]) return prev;
      const next = { ...prev };
      delete next[creatorId];
      return next;
    });
    showToast('Watch Party ended');
  };

  // QR Code & Friend Scanner handlers
  const handleOpenQR = useCallback((mode: QRModalTab) => {
    setQrInitialTab(mode);
    setQrModalOpen(true);
  }, []);

  const handleFriendFound = useCallback((friend: Creator) => {
    setQrModalOpen(false);
    if (friend.id.startsWith('qr_')) {
      setQrFriends((prev) => (prev.some((f) => f.id === friend.id) ? prev : [friend, ...prev]));
    }
    setScannedFriend(friend);
  }, []);

  // Support opening a scanned Vynex QR deep link (/?u=@username)
  useEffect(() => {
    if (!sessionUser) return;
    const params = new URLSearchParams(window.location.search);
    const targetParam = (params.get('u') || params.get('friend') || '').replace(/^@/, '').trim().toLowerCase();
    if (!targetParam) return;
    if (targetParam === activeProfile.handle.replace(/^@/, '').toLowerCase()) return;

    const matched = allCreators.find(
      (c) => c.handle.replace(/^@/, '').toLowerCase() === targetParam || c.id.toLowerCase() === targetParam
    );
    if (matched) {
      setScannedFriend(matched);
    } else {
      const prettyName = targetParam
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      const dynamicFriend: Creator = {
        id: `qr_${targetParam}`,
        name: prettyName,
        handle: `@${targetParam}`,
        initials: prettyName
          .split(/\s+/)
          .map((p) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase() || 'VX',
        avatarGradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #f43f5e 100%)',
        subscribers: 0,
        verified: false,
        bio: 'Connected via Vynex QR Code link.',
        online: true,
        replyPool: ['Hey! Thanks for opening my Vynex QR link!'],
      };
      setQrFriends((prev) =>
        prev.some((f) => f.id === dynamicFriend.id) ? prev : [dynamicFriend, ...prev]
      );
      setScannedFriend(dynamicFriend);
    }
    // Clear query param cleanly so refresh doesn't keep reopening it
    const nextUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, '', nextUrl);
  }, [sessionUser?.id]);

  // Open Share Bottom Sheet on Videos, Shorts, and Live Streams
  const handleShare = (item: MediaItem) => {
    setShareTarget(item);
  };

  const handleCopyShareLink = async (item: MediaItem) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${window.location.origin}/?item=${item.id}`);
      }
      showToast('Link copied to clipboard');
    } catch {
      showToast(`Ready to share: ${item.title}`);
    }
    if (item.cloudBacked) {
      void incrementCloudVideoShare(item.id);
    } else {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, shares: i.shares + 1 } : i))
      );
    }
  };

  const handleSendMediaToDM = (creatorId: string, item: MediaItem) => {
    const owner = getCreator(item.creatorId);
    const sharedMedia: SharedMediaPreview = {
      itemId: item.id,
      title: item.title,
      type: item.type,
      creatorId: owner.id,
      creatorName: owner.name,
      thumbnailUrl: item.mediaUrl,
      mediaKind: item.mediaKind,
      duration: item.duration,
      isLive: item.isLive,
      posterTheme: item.posterTheme,
    };
    const outMsg: ChatMessage = {
      id: makeId('m'),
      senderId: 'me',
      text: `Shared ${item.type === 'live' ? 'a live stream' : item.type === 'short' ? 'a Short' : 'a video'}: ${item.title}`,
      timestamp: formatClockNow(),
      seen: true,
      sharedMedia,
    };
    setThreads((prev) => ({
      ...prev,
      [creatorId]: [...(prev[creatorId] || []), outMsg],
    }));
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, shares: i.shares + 1 } : i))
    );
    const recipient = getCreator(creatorId);
    showToast(`Sent to ${recipient.name}`);

    // Friendly simulated reply inside DM
    setTypingCreatorId(creatorId);
    const timer = window.setTimeout(() => {
      const replyText =
        item.type === 'live'
          ? 'Whoa thanks for sending this live — jumping in right now!'
          : 'Just tapped it, looks awesome! Thanks for sharing 🔥';
      const inMsg: ChatMessage = {
        id: makeId('m'),
        senderId: creatorId,
        text: replyText,
        timestamp: formatClockNow(),
        seen: true,
      };
      setThreads((prev) => ({
        ...prev,
        [creatorId]: [...(prev[creatorId] || []), inMsg],
      }));
      setTypingCreatorId((cur) => (cur === creatorId ? null : cur));
      if (!dmOpen) {
        setUnreadCreatorIds((prev) => (prev.includes(creatorId) ? prev : [...prev, creatorId]));
      }
      pushNotification({
        creatorId,
        kind: 'dm',
        bucket: 'new',
        text: `replied to your shared ${item.type}: "${replyText}"`,
      });
    }, 2100);
    replyTimersRef.current.push(timer);
  };

  const handleOpenSharedMedia = (media: SharedMediaPreview) => {
    const existing = items.find((i) => i.id === media.itemId);
    if (!existing) {
      showToast('This video is no longer available');
      return;
    }
    if (existing.type === 'live') handleOpenLive(existing.id);
    else if (existing.type === 'short') handleOpenShort(existing.id);
    else handleOpenVideo(existing.id, 0);
  };

  // Community Poll handlers
  const handleCreatePoll = (newPoll: CommunityPost) => {
    setCommunityPosts((prev) => [newPoll, ...prev]);
    showToast('Community poll posted!');
  };

  const handleVotePoll = (postId: string, optionId: string) => {
    setCommunityPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const prevVote = post.votedOptionId;
        if (prevVote === optionId) return post;
        return {
          ...post,
          votedOptionId: optionId,
          options: post.options.map((opt) => {
            if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
            if (opt.id === prevVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
            return opt;
          }),
        };
      })
    );
  };

  const handleTogglePollLike = (postId: string) => {
    setCommunityPosts((prev) =>
      prev.map((post) => (post.id === postId ? { ...post, liked: !post.liked } : post))
    );
  };

  const handleDeletePoll = (postId: string) => {
    setCommunityPosts((prev) => prev.filter((p) => p.id !== postId));
    showToast('Community poll removed');
  };

  const handleAddComment = (itemId: string, text: string) => {
    const target = mergedItems.find((i) => i.id === itemId);
    if (target?.cloudBacked && firebaseUid) {
      void addCloudComment(itemId, firebaseUid, activeProfile, text).catch(() => {});
      return;
    }
    const newComment = {
      id: makeId('cm'),
      authorId: activeProfile.id,
      authorName: activeProfile.name,
      authorHandle: activeProfile.handle,
      authorInitials: activeProfile.initials,
      authorGradient: activeProfile.avatarGradient,
      authorAvatarUrl: activeProfile.avatarUrl,
      text,
      createdAt: 'Just now',
      likes: 0,
    };
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, comments: [newComment, ...item.comments] } : item
      )
    );
  };

  const handleToggleCommentLike = (itemId: string, commentId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          comments: item.comments.map((cm) =>
            cm.id === commentId ? { ...cm, liked: !cm.liked } : cm
          ),
        };
      })
    );
  };

  const handlePublishUpload = (newItem: MediaItem, persistable: boolean) => {
    const isCloudUpload = Boolean(firebaseUid);
    if (isCloudUpload && firebaseUid) {
      void createCloudVideo(firebaseUid, activeProfile, {
        ...newItem,
        creatorId: firebaseUid,
        visibility: 'public',
      }).catch(() => {
        showToast('Saved locally — cloud sync failed. Please check your connection.');
      });
    } else {
      if (!persistable) nonPersistableIdsRef.current.add(newItem.id);
      setItems((prev) => [{ ...newItem, visibility: 'public' }, ...prev]);
    }
    setWatchingVideoId(null);
    setWatchingLiveId(null);
    setStudioOpen(false);
    setExploreOpen(false);
    if (newItem.type === 'short') {
      setInitialShortId(newItem.id);
      setActiveTab('shorts');
      showToast(
        isCloudUpload
          ? 'Published to global Shorts feed!'
          : 'Published to Shorts & your profile'
      );
    } else {
      setActiveCategory('All');
      setSearchQuery('');
      setActiveTab('home');
      showToast(
        isCloudUpload
          ? 'Published to global Vynex feed!'
          : 'Video published to Home & You'
      );
    }
  };

  const handleStartLive = (liveItem: MediaItem, stream: MediaStream | null) => {
    stopHostCamera();
    setHostMediaStream(stream);
    setMiniPlayer(null);
    setStudioOpen(false);
    if (firebaseUid) {
      void createCloudVideo(firebaseUid, activeProfile, {
        ...liveItem,
        creatorId: firebaseUid,
        visibility: 'public',
      }).catch(() => {});
    } else {
      setItems((prev) => [{ ...liveItem, visibility: 'public' }, ...prev]);
    }
    setWatchingVideoId(null);
    setWatchingLiveId(liveItem.id);
    recordWatchHistory(liveItem.id);
    showToast('You are now live!');
  };

  const handleEndBroadcast = (streamId: string) => {
    stopHostCamera();
    const target = mergedItems.find((i) => i.id === streamId);
    if (target?.cloudBacked && firebaseUid) {
      void updateCloudVideo(streamId, { isLive: false }).catch(() => {});
    } else {
      setItems((prev) =>
        prev.map((i) =>
          i.id === streamId
            ? { ...i, type: 'video', isLive: false, uploadedAt: 'Stream replay · Just ended' }
            : i
        )
      );
    }
    setWatchingLiveId(null);
    setActiveTab('profile');
    showToast('Broadcast ended — replay saved to your profile');
  };

  const handleDownloadComplete = useCallback(
    (itemId: string, quality: DownloadQuality, sizeLabel: string) => {
      setDownloads((prev) => {
        const rest = prev.filter((d) => d.itemId !== itemId);
        return [
          {
            itemId,
            quality,
            sizeLabel,
            downloadedAt: Date.now(),
            downloadedLabel: formatClockNow(),
          },
          ...rest,
        ];
      });
    },
    []
  );

  // Studio actions
  const handleEditItemTitle = (itemId: string, nextTitle: string) => {
    const target = mergedItems.find((i) => i.id === itemId);
    if (target?.cloudBacked && firebaseUid) {
      void updateCloudVideo(itemId, { title: nextTitle }).catch(() => {});
    } else {
      setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, title: nextTitle } : i)));
    }
    showToast('Title updated');
  };

  const handleToggleItemVisibility = (itemId: string) => {
    const target = mergedItems.find((i) => i.id === itemId);
    if (target?.cloudBacked && firebaseUid) {
      const next = target.visibility === 'private' ? 'public' : 'private';
      void updateCloudVideo(itemId, { visibility: next }).catch(() => {});
      showToast(next === 'private' ? 'Set to Private' : 'Set to Public');
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== itemId) return i;
        const next = i.visibility === 'private' ? 'public' : 'private';
        showToast(next === 'private' ? 'Set to Private' : 'Set to Public');
        return { ...i, visibility: next };
      })
    );
  };

  const handleDeleteItem = (id: string) => {
    const target = mergedItems.find((i) => i.id === id);
    if (target?.cloudBacked && firebaseUid) {
      void deleteCloudVideo(id).catch(() => {});
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSavedIds((prev) => prev.filter((x) => x !== id));
    setLikedIds((prev) => prev.filter((x) => x !== id));
    setDownloads((prev) => prev.filter((d) => d.itemId !== id));
    setHistoryEntries((prev) => prev.filter((h) => h.itemId !== id));
    if (watchingVideoId === id) setWatchingVideoId(null);
    if (miniPlayer?.videoId === id) setMiniPlayer(null);
    if (watchingLiveId === id) {
      stopHostCamera();
      setWatchingLiveId(null);
    }
    showToast('Upload removed');
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setSessionUser((prev) => {
      if (!prev) return prev;
      const nextName = patch.name ?? prev.name;
      const updated = {
        ...prev,
        ...patch,
        initials: getInitials(nextName),
      };
      if (firebaseUid) {
        void updateChannelProfile(firebaseUid, {
          name: updated.name,
          handle: updated.handle,
          initials: updated.initials,
          avatarGradient: updated.avatarGradient,
          avatarUrl: updated.avatarUrl,
          bio: updated.bio,
          location: updated.location,
        }).catch(() => {});
      }
      if (updated.authProvider === 'google') {
        setSavedGoogleAccounts((list) =>
          list.map((g) =>
            g.email.toLowerCase() === updated.email.toLowerCase()
              ? { ...g, name: updated.name, handle: updated.handle, initials: updated.initials }
              : g
          )
        );
      }
      return updated;
    });
    showToast('Profile updated');
  };

  const handleMarkAllNotifsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    if (notif.kind === 'dm') {
      setDmOpen(true);
      return;
    }
    if (notif.targetItemId) {
      const target = items.find((i) => i.id === notif.targetItemId);
      if (target) {
        if (target.type === 'live') handleOpenLive(target.id);
        else if (target.type === 'short') handleOpenShort(target.id);
        else handleOpenVideo(target.id);
        return;
      }
    }
    if (notif.targetTab) {
      handleSelectTab(notif.targetTab);
    } else {
      setDmOpen(true);
    }
  };

  // Direct Messages: real-time Firestore for cloud users, simulated reply for demo creators
  const handleSendMessage = (creatorId: string, text: string) => {
    if (firebaseUid && cloudChannelIdSet.has(creatorId) && creatorId !== firebaseUid) {
      void sendCloudChatMessage(firebaseUid, creatorId, text).catch(() => {
        showToast('Failed to send message. Please check your connection.');
      });
      return;
    }

    const outMsg: ChatMessage = {
      id: makeId('m'),
      senderId: 'me',
      text,
      timestamp: formatClockNow(),
      seen: true,
    };
    setThreads((prev) => ({
      ...prev,
      [creatorId]: [...(prev[creatorId] || []), outMsg],
    }));

    setTypingCreatorId(creatorId);
    const creator = getCreator(creatorId);

    const timer = window.setTimeout(() => {
      const pool = creator.replyPool;
      const replyText =
        pool.length > 0
          ? pool[Math.floor(Math.random() * pool.length)]
          : 'Appreciate you reaching out!';
      const inMsg: ChatMessage = {
        id: makeId('m'),
        senderId: creatorId,
        text: replyText,
        timestamp: formatClockNow(),
        seen: true,
      };
      setThreads((prev) => ({
        ...prev,
        [creatorId]: [...(prev[creatorId] || []), inMsg],
      }));
      setTypingCreatorId((cur) => (cur === creatorId ? null : cur));
      if (!dmOpen) {
        setUnreadCreatorIds((prev) => (prev.includes(creatorId) ? prev : [...prev, creatorId]));
      }
      pushNotification({
        creatorId,
        kind: 'dm',
        bucket: 'new',
        text: `sent you a message: "${replyText}"`,
      });
    }, 2000);

    replyTimersRef.current.push(timer);
  };

  const handleToggleMessageLike = (creatorId: string, messageId: string) => {
    if (firebaseUid && cloudChannelIdSet.has(creatorId)) {
      const existingMsg = (cloudDmThreads[creatorId] || []).find((m) => m.id === messageId);
      if (existingMsg) {
        void toggleCloudMessageLike(
          makeChatId(firebaseUid, creatorId),
          messageId,
          !existingMsg.liked
        ).catch(() => {});
        return;
      }
    }
    setThreads((prev) => ({
      ...prev,
      [creatorId]: (prev[creatorId] || []).map((m) =>
        m.id === messageId ? { ...m, liked: !m.liked } : m
      ),
    }));
  };

  const handleSelectDMContact = (creatorId: string) => {
    setActiveDmPeerId(creatorId);
    setUnreadCreatorIds((prev) => prev.filter((id) => id !== creatorId));
  };

  const viewingCreator = useMemo(
    () => (viewingCreatorId ? getCreator(viewingCreatorId) : null),
    [viewingCreatorId, getCreator]
  );

  // Full-screen Auth Gate before entering the app
  if (!sessionUser) {
    return (
      <>
        <AuthScreen
          storedAccounts={storedAccounts}
          savedGoogleAccounts={savedGoogleAccounts}
          takenHandles={takenHandles}
          onAuthenticate={handleAuthenticate}
        />
        {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
      </>
    );
  }

  return (
    <div className="vynex-shell min-h-screen bg-[#0f0f0f] text-[#f1f1f1] flex flex-col transition-colors duration-200">
      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
      <OfflineIndicator isOnline={isOnline} />

      <Header
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim() && (watchingVideoId || watchingLiveId || studioOpen)) {
            setWatchingVideoId(null);
            setWatchingLiveId(null);
            setStudioOpen(false);
          }
          if (q.trim()) {
            setExploreOpen(true);
          }
        }}
        onFocusSearch={() => {
          setWatchingVideoId(null);
          setWatchingLiveId(null);
          setStudioOpen(false);
          setExploreOpen(true);
        }}
        onLogoClick={() => {
          setSearchQuery('');
          handleSelectTab('home');
        }}
        unreadNotifs={notifications.filter((n) => !n.read).length}
        onOpenNotifications={() => setNotificationsDrawerOpen(true)}
        onOpenDM={() => {
          setDmInitialCreatorId(null);
          setDmOpen(true);
        }}
        unreadDMCount={unreadCreatorIds.length}
        onOpenQRScan={() => handleOpenQR('scan')}
        showSettings={
          activeTab === 'profile' &&
          !watchingVideo &&
          !watchingLive &&
          !studioOpen &&
          !viewingCreator &&
          !exploreOpen
        }
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex flex-1 min-w-0">
        <DesktopSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenUpload={() => {
            setUploadInitialMode('video');
            setUploadOpen(true);
          }}
          isWatching={Boolean(watchingVideo || watchingLive || studioOpen || viewingCreator)}
          subscriptionsCount={effectiveSubscribedIds.length}
          currentUser={activeProfile}
        />

        <main className="flex-1 min-w-0">
          {viewingCreator ? (
            <ChannelPage
              creator={viewingCreator}
              items={publicItems.filter((i) => i.creatorId === viewingCreator.id)}
              communityPosts={communityPosts.filter((p) => p.creatorId === viewingCreator.id)}
              isOwnChannel={
                viewingCreator.id === activeProfile.id ||
                (firebaseUid !== null && viewingCreator.id === firebaseUid)
              }
              subscribed={effectiveSubscribedIds.includes(viewingCreator.id)}
              savedIds={savedIds}
              onBack={() => setViewingCreatorId(null)}
              onToggleSubscribe={handleToggleSubscribe}
              onMessageCreator={handleMessageCreator}
              onOpenVideo={(id) => handleOpenVideo(id, 0)}
              onOpenShort={handleOpenShort}
              onOpenLive={handleOpenLive}
              onOpenCreator={handleOpenCreator}
              onToggleSave={handleToggleSave}
              onOpenDownload={(item) => setDownloadTarget(item)}
              onShare={handleShare}
              onHideItem={handleHideItem}
              onVotePoll={handleVotePoll}
              onTogglePollLike={handleTogglePollLike}
              onDeletePoll={handleDeletePoll}
              onOpenCreatePoll={() => {
                setUploadInitialMode('poll');
                setUploadOpen(true);
              }}
              isBlocked={blockedIds.includes(viewingCreator.id)}
              onReportVideo={handleOpenReportVideo}
              onReportCreator={handleOpenReportCreator}
              onBlockCreator={handleBlockCreator}
              onUnblockCreator={handleUnblockCreator}
            />
          ) : exploreOpen && !studioOpen && !watchingLive && !watchingVideo ? (
            <ExploreView
              items={publicItems}
              creators={allCreators}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onClose={() => {
                setExploreOpen(false);
                setSearchQuery('');
              }}
              subscribedIds={effectiveSubscribedIds}
              getCreator={getCreator}
              onOpenVideo={(id) => handleOpenVideo(id, 0)}
              onOpenShort={handleOpenShort}
              onOpenLive={handleOpenLive}
              onToggleSubscribe={handleToggleSubscribe}
              onOpenCreator={handleOpenCreator}
            />
          ) : studioOpen ? (
            <StudioView
              profile={activeProfile}
              userItems={userItems}
              onBack={() => setStudioOpen(false)}
              onOpenUpload={() => {
                setUploadInitialMode('video');
                setUploadOpen(true);
              }}
              onEditTitle={handleEditItemTitle}
              onToggleVisibility={handleToggleItemVisibility}
              onDeleteItem={handleDeleteItem}
            />
          ) : watchingLive ? (
            <LiveWatchRoom
              stream={watchingLive}
              creator={getCreator(watchingLive.creatorId)}
              currentUser={activeProfile}
              hostMediaStream={hostMediaStream}
              subscribed={effectiveSubscribedIds.includes(watchingLive.creatorId)}
              liked={likedIds.includes(watchingLive.id)}
              onBack={() => setWatchingLiveId(null)}
              onEndBroadcast={handleEndBroadcast}
              onToggleSubscribe={handleToggleSubscribe}
              onToggleLike={handleToggleLike}
              onShare={handleShare}
              onOpenCreator={handleOpenCreator}
            />
          ) : watchingVideo ? (
            <WatchPage
              video={watchingVideo}
              creator={getCreator(watchingVideo.creatorId)}
              recommended={recommendedVideos}
              getCreator={getCreator}
              liked={likedIds.includes(watchingVideo.id)}
              disliked={dislikedIds.includes(watchingVideo.id)}
              saved={savedIds.includes(watchingVideo.id)}
              isDownloaded={downloadedIds.includes(watchingVideo.id)}
              subscribed={effectiveSubscribedIds.includes(watchingVideo.creatorId)}
              isOwnVideo={
                watchingVideo.creatorId === activeProfile.id ||
                (firebaseUid !== null && watchingVideo.creatorId === firebaseUid)
              }
              initialTime={watchInitialTime}
              onBack={(playing, time, dur) =>
                handleBackFromWatch(watchingVideo.id, playing, time, dur)
              }
              onMinimize={(playing, time, dur) =>
                handleMinimizeWatch(watchingVideo.id, playing, time, dur)
              }
              onSelectVideo={(id) => handleOpenVideo(id, 0)}
              onOpenCreator={handleOpenCreator}
              onToggleLike={handleToggleLike}
              onToggleDislike={handleToggleDislike}
              onToggleSave={handleToggleSave}
              onOpenDownload={(item) => setDownloadTarget(item)}
              onToggleSubscribe={handleToggleSubscribe}
              onShare={handleShare}
              onAddComment={handleAddComment}
              onToggleCommentLike={handleToggleCommentLike}
              currentUserInitials={activeProfile.initials}
              currentUserGradient={activeProfile.avatarGradient}
              currentUserAvatarUrl={activeProfile.avatarUrl}
              autoplayNext={autoplayNext}
              onToggleAutoplayNext={() => setAutoplayNext((v) => !v)}
            />
          ) : activeTab === 'home' ? (
            <HomeFeed
              items={filteredHomeItems}
              allShorts={allShorts}
              liveStreams={liveStreams}
              communityPosts={visibleCommunityPosts}
              currentUserId={activeProfile.id}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              getCreator={getCreator}
              savedIds={savedIds}
              onOpenVideo={(id) => handleOpenVideo(id, 0)}
              onOpenShort={handleOpenShort}
              onOpenLive={handleOpenLive}
              onOpenCreator={handleOpenCreator}
              onToggleSave={handleToggleSave}
              onOpenDownload={(item) => setDownloadTarget(item)}
              onShare={handleShare}
              onHideItem={handleHideItem}
              onVotePoll={handleVotePoll}
              onTogglePollLike={handleTogglePollLike}
              onDeletePoll={handleDeletePoll}
              onReportVideo={handleOpenReportVideo}
              onReportCreator={handleOpenReportCreator}
              onBlockCreator={handleBlockCreator}
            />
          ) : activeTab === 'shorts' ? (
            <ShortsPlayer
              shorts={allShorts}
              initialShortId={initialShortId}
              getCreator={getCreator}
              likedIds={likedIds}
              savedIds={savedIds}
              downloadedIds={downloadedIds}
              subscribedIds={effectiveSubscribedIds}
              currentUserId={activeProfile.id}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onOpenDownload={(item) => setDownloadTarget(item)}
              onToggleSubscribe={handleToggleSubscribe}
              onShare={handleShare}
              onAddComment={handleAddComment}
              onTrackView={recordWatchHistory}
              onOpenCreator={handleOpenCreator}
            />
          ) : activeTab === 'subscriptions' ? (
            <SubscriptionsView
              creators={allCreators.filter((c) => !blockedIds.includes(c.id))}
              subscribedIds={effectiveSubscribedIds}
              items={publicItems}
              savedIds={savedIds}
              getCreator={getCreator}
              onToggleSubscribe={handleToggleSubscribe}
              onOpenVideo={(id) => handleOpenVideo(id, 0)}
              onOpenShort={handleOpenShort}
              onOpenLive={handleOpenLive}
              onToggleSave={handleToggleSave}
              onOpenDownload={(item) => setDownloadTarget(item)}
              onShare={handleShare}
              onHideItem={handleHideItem}
              onOpenCreator={handleOpenCreator}
              onReportVideo={handleOpenReportVideo}
              onReportCreator={handleOpenReportCreator}
              onBlockCreator={handleBlockCreator}
            />
          ) : (
            <ProfileView
              profile={activeProfile}
              takenHandles={takenHandles}
              onUpdateProfile={handleUpdateProfile}
              onOpenStudio={() => {
                setStudioOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              userItems={userItems}
              savedItems={savedItems}
              historyEntries={historyEntries}
              downloadedRecords={downloads}
              getMediaById={getMediaById}
              followingCount={activeProfile.baseFollowing + effectiveSubscribedIds.length}
              onOpenVideo={(id) => handleOpenVideo(id, 0)}
              onOpenShort={handleOpenShort}
              onOpenLive={handleOpenLive}
              onDeleteItem={handleDeleteItem}
              onClearHistory={() => {
                setHistoryEntries([]);
                showToast('Watch history cleared');
              }}
              onRemoveHistoryItem={(id) =>
                setHistoryEntries((prev) => prev.filter((h) => h.itemId !== id))
              }
              onRemoveDownload={(id) => {
                setDownloads((prev) => prev.filter((d) => d.itemId !== id));
                showToast('Removed from offline downloads');
              }}
              onOpenQR={() => handleOpenQR('my')}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenUpload={() => {
          setUploadInitialMode('video');
          setUploadOpen(true);
        }}
        isWatching={Boolean(watchingVideo || watchingLive || studioOpen || viewingCreator)}
        currentUser={activeProfile}
      />

      {/* Floating Bottom-Right Mini-Player */}
      {miniPlayer && miniPlayerVideo && !watchingVideo && !watchingLive && (
        <MiniPlayer
          video={miniPlayerVideo}
          creator={getCreator(miniPlayerVideo.creatorId)}
          isPlaying={miniPlayer.isPlaying}
          currentTime={miniPlayer.currentTime}
          duration={miniPlayer.duration}
          onTogglePlay={() =>
            setMiniPlayer((prev) => (prev ? { ...prev, isPlaying: !prev.isPlaying } : prev))
          }
          onTimeUpdate={(t) =>
            setMiniPlayer((prev) => (prev ? { ...prev, currentTime: t } : prev))
          }
          onMaximize={() => handleOpenVideo(miniPlayer.videoId, miniPlayer.currentTime)}
          onClose={() => setMiniPlayer(null)}
        />
      )}

      <DMDrawer
        open={dmOpen}
        onClose={() => {
          setDmOpen(false);
          setDmInitialCreatorId(null);
        }}
        creators={allCreators}
        threads={mergedThreads}
        typingCreatorId={typingCreatorId}
        unreadCreatorIds={unreadCreatorIds}
        initialCreatorId={dmInitialCreatorId}
        onSelectContact={handleSelectDMContact}
        onSendMessage={handleSendMessage}
        onToggleMessageLike={handleToggleMessageLike}
        onOpenCreator={handleOpenCreator}
        onOpenSharedMedia={handleOpenSharedMedia}
        allVideos={publicItems}
        watchParties={watchParties}
        onStartWatchParty={handleStartWatchParty}
        onCloseWatchParty={handleCloseWatchParty}
        blockedIds={blockedIds}
        subscribedIds={effectiveSubscribedIds}
        dmPermission={privacySettings.dmPermission}
        onReportCreator={handleOpenReportCreator}
        onBlockCreator={handleBlockCreator}
        onUnblockCreator={handleUnblockCreator}
        onToggleSubscribe={handleToggleSubscribe}
      />

      <QRConnectModal
        open={qrModalOpen}
        initialTab={qrInitialTab}
        profile={activeProfile}
        creators={allCreators}
        storedAccounts={storedAccounts}
        savedGoogleAccounts={savedGoogleAccounts}
        onClose={() => setQrModalOpen(false)}
        onFriendFound={handleFriendFound}
        onNotify={showToast}
      />

      <FriendProfilePopup
        friend={scannedFriend}
        isSubscribed={scannedFriend ? effectiveSubscribedIds.includes(scannedFriend.id) : false}
        onClose={() => setScannedFriend(null)}
        onToggleSubscribe={handleToggleSubscribe}
        onStartChat={handleMessageCreator}
        onViewChannel={handleOpenCreator}
      />

      <ReportModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={handleSubmitReport}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={activeProfile}
        theme={theme}
        onToggleTheme={() =>
          setTheme((t) => {
            const next = t === 'dark' ? 'light' : 'dark';
            if (firebaseUid) {
              void updateUserPrivacySettings(firebaseUid, { theme: next }).catch(() => {});
            }
            return next;
          })
        }
        privacySettings={privacySettings}
        onTogglePrivateAccount={handleTogglePrivateAccount}
        onSetDmPermission={handleSetDmPermission}
        blockedCreators={blockedCreators}
        onUnblockCreator={handleUnblockCreator}
        onOpenCreator={(id) => {
          setSettingsOpen(false);
          handleOpenCreator(id);
        }}
        showInstallButton={!isInstalled}
        onInstallApp={handleInstallApp}
        onLogout={handleLogout}
      />

      <ShareSheet
        item={shareTarget}
        creators={SEED_CREATORS}
        onClose={() => setShareTarget(null)}
        onSendToDM={handleSendMediaToDM}
        onCopyLink={handleCopyShareLink}
        onOpenChatWith={handleMessageCreator}
      />

      <UploadModal
        open={uploadOpen}
        initialMode={uploadInitialMode}
        onClose={() => setUploadOpen(false)}
        onPublish={handlePublishUpload}
        onStartLive={handleStartLive}
        onCreatePoll={handleCreatePoll}
        currentUserId={activeProfile.id}
      />

      <NotificationsDrawer
        open={notificationsDrawerOpen}
        onClose={() => setNotificationsDrawerOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotifsRead}
        onNotificationClick={handleNotificationClick}
        getCreator={getCreatorOptional}
        getMediaById={getMediaById}
      />

      <DownloadModal
        item={downloadTarget}
        alreadyDownloaded={downloadTarget ? downloadedIds.includes(downloadTarget.id) : false}
        onClose={() => setDownloadTarget(null)}
        onComplete={handleDownloadComplete}
      />

      {!showSplash &&
        !isInstalled &&
        !installBannerDismissed &&
        !watchingVideo &&
        !watchingLive &&
        activeTab !== 'shorts' && (
          <InstallAppBanner
            onInstall={handleInstallApp}
            onDismiss={() => setInstallBannerDismissed(true)}
          />
        )}

      <InstallGuideModal
        open={installGuideOpen}
        isIOS={isIOS}
        onClose={() => setInstallGuideOpen(false)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[90] px-4 py-2.5 rounded-full bg-zinc-100 text-[#0a0a0d] text-xs font-semibold shadow-2xl whitespace-nowrap animate-toast-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
