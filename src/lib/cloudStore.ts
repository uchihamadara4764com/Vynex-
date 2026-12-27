import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ChatMessage,
  CommentItem,
  Creator,
  DMPrivacy,
  MediaCategory,
  MediaItem,
  ThemeMode,
  UserProfile,
} from '../types';
import { formatDuration } from '../utils/format';
import { OperationType, db, handleFirestoreError } from './firebase';

// Length & pattern helpers matching firebase-blueprint.json verbatim
const ID_RE = /^[a-zA-Z0-9_-]+$/;

function clamp(val: string | undefined | null, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function safeHttps(val: string | undefined | null, maxLen: number): string {
  const clean = clamp(val, maxLen);
  return clean.startsWith('https://') ? clean : '';
}

function sanitizeId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return ID_RE.test(clean) && clean.length > 0 ? clean : `id_${Date.now()}`;
}

export function makeChatId(uidA: string, uidB: string): string {
  const sorted = [sanitizeId(uidA), sanitizeId(uidB)].sort();
  return `${sorted[0]}_${sorted[1]}`.slice(0, 260);
}

function formatRelativeTs(ts: unknown): string {
  if (!(ts instanceof Timestamp)) return 'Just now';
  const diffMs = Date.now() - ts.toMillis();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

function formatClockTs(ts: unknown): string {
  if (!(ts instanceof Timestamp)) {
    return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return ts.toDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function toMillis(ts: unknown): number {
  return ts instanceof Timestamp ? ts.toMillis() : Date.now();
}

export interface CloudUserDoc {
  uid: string;
  email: string;
  authProvider: 'google' | 'email';
  privateAccount: boolean;
  dmPermission: DMPrivacy;
  theme: ThemeMode;
}

export interface CloudChannelDoc {
  uid: string;
  name: string;
  handle: string;
  initials: string;
  avatarGradient: string;
  avatarUrl: string;
  bio: string;
  location: string;
  subscribersCount: number;
  verified: boolean;
  online: boolean;
  visibility: 'public';
}

export interface CloudChatSummary {
  id: string;
  participantIds: string[];
  lastMessage: string;
  lastSenderId: string;
  updatedAtMs: number;
}

export async function loadPrivateUserAndChannel(
  uid: string
): Promise<{ user: CloudUserDoc | null; channel: CloudChannelDoc | null }> {
  const safeUid = sanitizeId(uid);
  try {
    const [uSnap, cSnap] = await Promise.all([
      getDoc(doc(db, 'users', safeUid)),
      getDoc(doc(db, 'channels', safeUid)),
    ]);
    return {
      user: uSnap.exists() ? (uSnap.data() as CloudUserDoc) : null,
      channel: cSnap.exists() ? (cSnap.data() as CloudChannelDoc) : null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${safeUid}`);
  }
}

export async function upsertUserAndChannel(
  uid: string,
  profile: UserProfile,
  prefs?: { privateAccount?: boolean; dmPermission?: DMPrivacy; theme?: ThemeMode }
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const provider: 'google' | 'email' = profile.authProvider === 'google' ? 'google' : 'email';
  try {
    const userRef = doc(db, 'users', safeUid);
    const channelRef = doc(db, 'channels', safeUid);
    const [uSnap, cSnap] = await Promise.all([getDoc(userRef), getDoc(channelRef)]);

    if (!uSnap.exists()) {
      await setDoc(userRef, {
        uid: safeUid,
        email: clamp(profile.email, 254),
        authProvider: provider,
        privateAccount: prefs?.privateAccount ?? false,
        dmPermission: prefs?.dmPermission ?? 'everyone',
        theme: prefs?.theme ?? 'dark',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (!cSnap.exists()) {
      const cleanName = clamp(profile.name, 80) || 'Vynex Creator';
      const rawHandle = profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`;
      const cleanHandle = clamp(rawHandle, 40) || '@creator';
      await setDoc(channelRef, {
        uid: safeUid,
        name: cleanName,
        handle: cleanHandle.length >= 2 ? cleanHandle : '@creator',
        initials: clamp(profile.initials, 4) || 'VX',
        avatarGradient:
          clamp(profile.avatarGradient, 200) ||
          'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
        avatarUrl: safeHttps(profile.avatarUrl, 1000),
        bio: clamp(profile.bio, 500),
        location: clamp(profile.location, 100),
        subscribersCount: 0,
        verified: false,
        online: true,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(channelRef, {
        online: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `channels/${safeUid}`);
  }
}

export async function updateChannelProfile(
  uid: string,
  patch: Partial<Pick<UserProfile, 'name' | 'handle' | 'initials' | 'avatarGradient' | 'avatarUrl' | 'bio' | 'location'>>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) payload.name = clamp(patch.name, 80) || 'Creator';
  if (patch.handle !== undefined) {
    const h = patch.handle.startsWith('@') ? patch.handle : `@${patch.handle}`;
    payload.handle = clamp(h, 40);
  }
  if (patch.initials !== undefined) payload.initials = clamp(patch.initials, 4) || 'VX';
  if (patch.avatarGradient !== undefined) payload.avatarGradient = clamp(patch.avatarGradient, 200);
  if (patch.avatarUrl !== undefined) payload.avatarUrl = safeHttps(patch.avatarUrl, 1000);
  if (patch.bio !== undefined) payload.bio = clamp(patch.bio, 500);
  if (patch.location !== undefined) payload.location = clamp(patch.location, 100);
  try {
    await updateDoc(doc(db, 'channels', safeUid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `channels/${safeUid}`);
  }
}

export async function updateUserPrivacySettings(
  uid: string,
  patch: { privateAccount?: boolean; dmPermission?: DMPrivacy; theme?: ThemeMode }
): Promise<void> {
  const safeUid = sanitizeId(uid);
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${safeUid}`);
  }
}

export function subscribePublicChannels(
  onUpdate: (channels: Creator[]) => void
): () => void {
  const path = 'channels';
  const q = query(collection(db, path), where('visibility', '==', 'public'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: Creator[] = snap.docs.map((d) => {
        const data = d.data() as CloudChannelDoc;
        return {
          id: data.uid || d.id,
          name: data.name || 'Creator',
          handle: data.handle || '@creator',
          initials: data.initials || 'VX',
          avatarGradient:
            data.avatarGradient || 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
          avatarUrl: data.avatarUrl || undefined,
          subscribers: typeof data.subscribersCount === 'number' ? data.subscribersCount : 0,
          verified: Boolean(data.verified),
          bio: data.bio || '',
          online: Boolean(data.online),
          replyPool: [],
        };
      });
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

function channelDocToCreator(id: string, data: CloudChannelDoc): Creator {
  return {
    id: data.uid || id,
    name: data.name || 'Creator',
    handle: data.handle || '@creator',
    initials: data.initials || 'VX',
    avatarGradient:
      data.avatarGradient || 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
    avatarUrl: data.avatarUrl || undefined,
    subscribers: typeof data.subscribersCount === 'number' ? data.subscribersCount : 0,
    verified: Boolean(data.verified),
    bio: data.bio || '',
    online: Boolean(data.online),
    replyPool: [],
  };
}

export async function fetchCloudChannelByHandle(rawHandle: string): Promise<Creator | null> {
  const normalized = rawHandle.replace(/^@/, '').trim().toLowerCase();
  if (!normalized) return null;
  const path = 'channels';
  try {
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(100));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const data = d.data() as CloudChannelDoc;
      const docHandle = (data.handle || '').replace(/^@/, '').trim().toLowerCase();
      if (docHandle === normalized || (data.uid || d.id).toLowerCase() === normalized) {
        return channelDocToCreator(d.id, data);
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchCloudChannelByUid(uid: string): Promise<Creator | null> {
  const safeUid = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'channels', safeUid));
    if (!snap.exists()) return null;
    return channelDocToCreator(snap.id, snap.data() as CloudChannelDoc);
  } catch {
    return null;
  }
}

function docToMediaItem(docId: string, data: Record<string, unknown>, ownUid?: string): MediaItem {
  const type = (data.type as MediaItem['type']) || 'video';
  const durationSec = typeof data.durationSec === 'number' ? data.durationSec : 0;
  const mediaUrl = typeof data.mediaUrl === 'string' ? data.mediaUrl : '';
  const isOwner = Boolean(ownUid && data.creatorId === ownUid);
  return {
    id: (data.id as string) || docId,
    type,
    creatorId: (data.creatorId as string) || '',
    title: (data.title as string) || 'Untitled',
    caption: (data.caption as string) || '',
    description: (data.description as string) || '',
    category: ((data.category as MediaCategory) || 'Tech'),
    mediaUrl,
    mediaKind: (data.mediaKind as 'image' | 'video') || 'image',
    posterTheme: !mediaUrl
      ? {
          bg: 'linear-gradient(135deg, #231618 0%, #111115 60%, #191d28 100%)',
          accent: '#ff4747',
          label: type === 'short' ? 'Vynex Short' : type === 'live' ? 'Live Studio' : 'Vynex Video',
          motif: type === 'short' ? 'rings' : 'grid',
        }
      : undefined,
    duration: (data.duration as string) || (durationSec > 0 ? formatDuration(durationSec) : undefined),
    durationSec,
    audioLabel: type === 'short' ? 'Original audio' : undefined,
    isLive: Boolean(data.isLive),
    aspectRatio: (data.aspectRatio as '16:9' | '9:16') || (type === 'short' ? '9:16' : '16:9'),
    isUserHost: isOwner && type === 'live',
    views: typeof data.views === 'number' ? data.views : 0,
    likes: typeof data.likesCount === 'number' ? data.likesCount : 0,
    dislikes: typeof data.dislikesCount === 'number' ? data.dislikesCount : 0,
    shares: typeof data.sharesCount === 'number' ? data.sharesCount : 0,
    uploadedAt: formatRelativeTs(data.createdAt),
    createdAtTs: toMillis(data.createdAt),
    isUserUpload: isOwner,
    visibility: (data.visibility as 'public' | 'private') || 'public',
    comments: [],
    cloudBacked: true,
    cloudCreatorSnapshot: {
      id: (data.creatorId as string) || '',
      name: (data.creatorName as string) || 'Vynex Creator',
      handle: (data.creatorHandle as string) || '@creator',
      initials: (data.creatorInitials as string) || 'VX',
      avatarGradient:
        (data.creatorGradient as string) ||
        'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
      avatarUrl: (data.creatorAvatarUrl as string) || undefined,
    },
  };
}

export function subscribePublicVideos(
  ownUid: string | undefined,
  onUpdate: (items: MediaItem[]) => void
): () => void {
  const path = 'videos';
  const q = query(
    collection(db, path),
    where('visibility', '==', 'public'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToMediaItem(d.id, d.data() as Record<string, unknown>, ownUid))
        .sort((a, b) => b.createdAtTs - a.createdAtTs);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeOwnPrivateVideos(
  uid: string,
  onUpdate: (items: MediaItem[]) => void
): () => void {
  const path = 'videos';
  const q = query(
    collection(db, path),
    where('creatorId', '==', sanitizeId(uid)),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToMediaItem(d.id, d.data() as Record<string, unknown>, uid))
        .filter((i) => i.visibility === 'private')
        .sort((a, b) => b.createdAtTs - a.createdAtTs);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createCloudVideo(
  uid: string,
  profile: UserProfile,
  item: MediaItem
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeVideoId = sanitizeId(item.id);
  const path = `videos/${safeVideoId}`;
  try {
    await setDoc(doc(db, 'videos', safeVideoId), {
      id: safeVideoId,
      type: item.type,
      creatorId: safeUid,
      creatorName: clamp(profile.name, 80) || 'Vynex Creator',
      creatorHandle: clamp(
        profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`,
        40
      ),
      creatorInitials: clamp(profile.initials, 4) || 'VX',
      creatorGradient:
        clamp(profile.avatarGradient, 200) ||
        'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
      creatorAvatarUrl: safeHttps(profile.avatarUrl, 1000),
      title: clamp(item.title, 160) || 'Untitled',
      caption: clamp(item.caption, 1000),
      description: clamp(item.description || item.caption, 2000),
      category: clamp(item.category, 40) || 'Tech',
      mediaUrl: safeHttps(item.mediaUrl, 2000),
      mediaKind: item.mediaKind,
      duration: clamp(item.duration, 20),
      durationSec: Math.min(86400, Math.max(0, Math.round(item.durationSec || 0))),
      isLive: Boolean(item.type === 'live' && item.isLive !== false),
      aspectRatio: item.aspectRatio || (item.type === 'short' ? '9:16' : '16:9'),
      views: 1,
      likesCount: 0,
      dislikesCount: 0,
      sharesCount: 0,
      commentsCount: 0,
      visibility: item.visibility === 'private' ? 'private' : 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudVideo(
  videoId: string,
  patch: Partial<{
    title: string;
    caption: string;
    description: string;
    category: string;
    visibility: 'public' | 'private';
    isLive: boolean;
  }>
): Promise<void> {
  const safeVideoId = sanitizeId(videoId);
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) payload.title = clamp(patch.title, 160) || 'Untitled';
  if (patch.caption !== undefined) payload.caption = clamp(patch.caption, 1000);
  if (patch.description !== undefined) payload.description = clamp(patch.description, 2000);
  if (patch.category !== undefined) payload.category = clamp(patch.category, 40);
  if (patch.visibility !== undefined) payload.visibility = patch.visibility;
  if (patch.isLive !== undefined) payload.isLive = patch.isLive;
  try {
    await updateDoc(doc(db, 'videos', safeVideoId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `videos/${safeVideoId}`);
  }
}

export async function deleteCloudVideo(videoId: string): Promise<void> {
  const safeVideoId = sanitizeId(videoId);
  try {
    await deleteDoc(doc(db, 'videos', safeVideoId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `videos/${safeVideoId}`);
  }
}

export async function incrementCloudVideoView(videoId: string): Promise<void> {
  const safeVideoId = sanitizeId(videoId);
  try {
    await updateDoc(doc(db, 'videos', safeVideoId), {
      views: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal telemetry failure
  }
}

export async function incrementCloudVideoShare(videoId: string): Promise<void> {
  const safeVideoId = sanitizeId(videoId);
  try {
    await updateDoc(doc(db, 'videos', safeVideoId), {
      sharesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal telemetry failure
  }
}

export async function toggleCloudVideoReaction(
  videoId: string,
  uid: string,
  nextKind: 'like' | 'dislike' | null,
  prevKind: 'like' | 'dislike' | null
): Promise<void> {
  const safeVideoId = sanitizeId(videoId);
  const safeUid = sanitizeId(uid);
  const videoRef = doc(db, 'videos', safeVideoId);
  const reactionRef = doc(db, 'videos', safeVideoId, 'likes', safeUid);
  const batch = writeBatch(db);

  let likeDelta = 0;
  let dislikeDelta = 0;
  if (prevKind === 'like') likeDelta -= 1;
  if (prevKind === 'dislike') dislikeDelta -= 1;
  if (nextKind === 'like') likeDelta += 1;
  if (nextKind === 'dislike') dislikeDelta += 1;

  if (nextKind === null) {
    batch.delete(reactionRef);
  } else if (prevKind === null) {
    batch.set(reactionRef, {
      userId: safeUid,
      videoId: safeVideoId,
      kind: nextKind,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.update(reactionRef, { kind: nextKind });
  }

  const countPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (likeDelta !== 0) countPatch.likesCount = increment(likeDelta);
  if (dislikeDelta !== 0) countPatch.dislikesCount = increment(dislikeDelta);
  batch.update(videoRef, countPatch);

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `videos/${safeVideoId}/likes/${safeUid}`);
  }
}

export function subscribeVideoComments(
  videoId: string,
  onUpdate: (comments: CommentItem[]) => void
): () => void {
  const safeVideoId = sanitizeId(videoId);
  const path = `videos/${safeVideoId}/comments`;
  const q = query(
    collection(db, path),
    where('videoId', '==', safeVideoId),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: (data.id as string) || d.id,
            authorId: (data.authorId as string) || '',
            authorName: (data.authorName as string) || 'Viewer',
            authorHandle: (data.authorHandle as string) || '@viewer',
            authorInitials: (data.authorInitials as string) || 'VX',
            authorGradient:
              (data.authorGradient as string) ||
              'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            authorAvatarUrl: (data.authorAvatarUrl as string) || undefined,
            text: (data.text as string) || '',
            createdAt: formatRelativeTs(data.createdAt),
            likes: typeof data.likesCount === 'number' ? data.likesCount : 0,
            _ts: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts)
        .map(({ _ts: _ignored, ...rest }) => rest);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function addCloudComment(
  videoId: string,
  uid: string,
  profile: UserProfile,
  text: string
): Promise<void> {
  const safeVideoId = sanitizeId(videoId);
  const safeUid = sanitizeId(uid);
  const commentId = sanitizeId(`cm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const batch = writeBatch(db);
  batch.set(doc(db, 'videos', safeVideoId, 'comments', commentId), {
    id: commentId,
    videoId: safeVideoId,
    authorId: safeUid,
    authorName: clamp(profile.name, 80) || 'Viewer',
    authorHandle: clamp(
      profile.handle.startsWith('@') ? profile.handle : `@${profile.handle}`,
      40
    ),
    authorInitials: clamp(profile.initials, 4) || 'VX',
    authorGradient:
      clamp(profile.avatarGradient, 200) ||
      'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
    authorAvatarUrl: safeHttps(profile.avatarUrl, 1000),
    text: clamp(text, 1000),
    likesCount: 0,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'videos', safeVideoId), {
    commentsCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `videos/${safeVideoId}/comments/${commentId}`);
  }
}

export function subscribeSubscriptions(
  uid: string,
  onUpdate: (creatorIds: string[]) => void
): () => void {
  const path = 'subscriptions';
  const q = query(
    collection(db, path),
    where('subscriberId', '==', sanitizeId(uid)),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => String(d.data().creatorId || '')).filter(Boolean));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function toggleCloudSubscription(
  uid: string,
  creatorId: string,
  isCurrentlySubscribed: boolean,
  isCloudCreator: boolean
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeCreatorId = sanitizeId(creatorId);
  if (safeUid === safeCreatorId) return;
  const subId = `${safeUid}_${safeCreatorId}`.slice(0, 128);
  const subRef = doc(db, 'subscriptions', subId);
  const batch = writeBatch(db);
  if (isCurrentlySubscribed) {
    batch.delete(subRef);
  } else {
    batch.set(subRef, {
      subscriberId: safeUid,
      creatorId: safeCreatorId,
      createdAt: serverTimestamp(),
    });
  }
  if (isCloudCreator) {
    batch.update(doc(db, 'channels', safeCreatorId), {
      subscribersCount: increment(isCurrentlySubscribed ? -1 : 1),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `subscriptions/${subId}`);
  }
}

export function subscribeUserChats(
  uid: string,
  onUpdate: (chats: CloudChatSummary[]) => void
): () => void {
  const safeUid = sanitizeId(uid);
  const path = 'chats';
  const q = query(
    collection(db, path),
    where('participantIds', 'array-contains', safeUid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: (data.id as string) || d.id,
            participantIds: Array.isArray(data.participantIds)
              ? (data.participantIds as string[])
              : [],
            lastMessage: (data.lastMessage as string) || '',
            lastSenderId: (data.lastSenderId as string) || '',
            updatedAtMs: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onUpdate(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeChatMessages(
  chatId: string,
  ownUid: string,
  onUpdate: (messages: ChatMessage[]) => void
): () => void {
  const safeChatId = sanitizeId(chatId);
  const path = `chats/${safeChatId}/messages`;
  const q = query(
    collection(db, path),
    where('chatId', '==', safeChatId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs: ChatMessage[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const sender = String(data.senderId || '');
          return {
            id: (data.id as string) || d.id,
            senderId: sender === ownUid ? 'me' : sender,
            text: String(data.text || ''),
            timestamp: formatClockTs(data.createdAt),
            liked: Boolean(data.liked),
            seen: Boolean(data.seen),
            _ts: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => a._ts - b._ts)
        .map(({ _ts: _ignored, ...rest }) => rest);
      onUpdate(msgs);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function sendCloudChatMessage(
  senderUid: string,
  recipientUid: string,
  text: string
): Promise<string> {
  const safeSender = sanitizeId(senderUid);
  const safeRecipient = sanitizeId(recipientUid);
  const chatId = makeChatId(safeSender, safeRecipient);
  const chatRef = doc(db, 'chats', chatId);
  const cleanText = clamp(text, 2000);
  if (!cleanText) return chatId;

  try {
    const existingChat = await getDoc(chatRef);
    if (!existingChat.exists()) {
      const sorted = [safeSender, safeRecipient].sort();
      await setDoc(chatRef, {
        id: chatId,
        participantIds: sorted,
        lastMessage: clamp(cleanText, 1000),
        lastSenderId: safeSender,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(chatRef, {
        lastMessage: clamp(cleanText, 1000),
        lastSenderId: safeSender,
        updatedAt: serverTimestamp(),
      });
    }

    const msgId = sanitizeId(`m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    await setDoc(doc(db, 'chats', chatId, 'messages', msgId), {
      id: msgId,
      chatId,
      senderId: safeSender,
      text: cleanText,
      liked: false,
      seen: true,
      createdAt: serverTimestamp(),
    });
    return chatId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `chats/${chatId}/messages`);
  }
}

export async function toggleCloudMessageLike(
  chatId: string,
  messageId: string,
  liked: boolean
): Promise<void> {
  const safeChatId = sanitizeId(chatId);
  const safeMsgId = sanitizeId(messageId);
  try {
    await updateDoc(doc(db, 'chats', safeChatId, 'messages', safeMsgId), { liked });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `chats/${safeChatId}/messages/${safeMsgId}`);
  }
}
