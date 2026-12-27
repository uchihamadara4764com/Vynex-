import React, { useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Film,
  Heart,
  MessageCircle,
  Radio,
  Send,
  UserPlus,
  X,
} from 'lucide-react';
import { Creator, MediaItem, NotificationBucket, NotificationItem, NotificationKind } from '../types';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onNotificationClick: (notif: NotificationItem) => void;
  getCreator: (id: string) => Creator | undefined;
  getMediaById: (id: string) => MediaItem | undefined;
}

const BUCKET_META: { key: NotificationBucket; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
];

function inferBucket(notif: NotificationItem): NotificationBucket {
  if (notif.bucket) return notif.bucket;
  const t = notif.timeAgo.toLowerCase();
  if (!notif.read || t === 'live' || t.includes('just now') || t.includes('m ago')) return 'new';
  if (t.includes('h ago') || t.includes('today')) return 'today';
  return 'week';
}

function inferKind(notif: NotificationItem): NotificationKind {
  if (notif.kind) return notif.kind;
  const txt = notif.text.toLowerCase();
  if (txt.includes('live')) return 'live';
  if (txt.includes('follow') || txt.includes('subscrib')) return 'follow';
  if (txt.includes('liked')) return 'like';
  if (txt.includes('comment') || txt.includes('replied')) return 'comment';
  if (txt.includes('message') || txt.includes('dm')) return 'dm';
  return 'upload';
}

const KindBadge: React.FC<{ kind: NotificationKind }> = ({ kind }) => {
  switch (kind) {
    case 'live':
      return (
        <span className="w-4 h-4 rounded-full bg-[#ff4747] ring-2 ring-[#111116] flex items-center justify-center text-white">
          <Radio className="w-2.5 h-2.5" />
        </span>
      );
    case 'follow':
      return (
        <span className="w-4 h-4 rounded-full bg-[#6366f1] ring-2 ring-[#111116] flex items-center justify-center text-white">
          <UserPlus className="w-2.5 h-2.5" />
        </span>
      );
    case 'like':
      return (
        <span className="w-4 h-4 rounded-full bg-[#f43f5e] ring-2 ring-[#111116] flex items-center justify-center text-white">
          <Heart className="w-2.5 h-2.5 fill-current" />
        </span>
      );
    case 'comment':
      return (
        <span className="w-4 h-4 rounded-full bg-sky-500 ring-2 ring-[#111116] flex items-center justify-center text-white">
          <MessageCircle className="w-2.5 h-2.5 fill-current" />
        </span>
      );
    case 'dm':
      return (
        <span className="w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-[#111116] flex items-center justify-center text-white">
          <Send className="w-2.5 h-2.5" />
        </span>
      );
    default:
      return (
        <span className="w-4 h-4 rounded-full bg-[#a855f7] ring-2 ring-[#111116] flex items-center justify-center text-white">
          <Film className="w-2.5 h-2.5" />
        </span>
      );
  }
};

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  onClose,
  notifications,
  onMarkAllRead,
  onNotificationClick,
  getCreator,
  getMediaById,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const grouped: Record<NotificationBucket, NotificationItem[]> = {
    new: [],
    today: [],
    week: [],
  };
  notifications.forEach((n) => {
    grouped[inferBucket(n)].push(n);
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Notifications Activity Panel"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="fixed top-0 inset-x-0 max-h-[82vh] rounded-b-3xl sm:rounded-none sm:max-h-none sm:top-0 sm:bottom-0 sm:right-0 sm:left-auto sm:w-[400px] bg-[#111116] border-b sm:border-b-0 sm:border-l border-white/[0.09] shadow-2xl flex flex-col overflow-hidden animate-slide-down sm:animate-drawer-right"
      >
        {/* Drawer Header */}
        <div className="px-4 sm:px-5 h-14 shrink-0 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#111116]/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="font-display text-base font-bold text-white truncate">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#ff4747]/15 text-[#ff6b6b] text-[11px] font-semibold tabular-nums shrink-0">
                {unreadCount} new
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllRead}
                className="px-2.5 h-8 rounded-full text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.07] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#818cf8]" />
                Mark all as read
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Categorized Activity Feed */}
        <div className="flex-1 overflow-y-auto pb-6">
          {notifications.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.05] text-zinc-500 flex items-center justify-center mx-auto mb-3">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-zinc-200">You&apos;re all caught up</p>
              <p className="text-xs text-zinc-500">
                New followers, likes, comments, live alerts, and replies will appear here.
              </p>
            </div>
          ) : (
            BUCKET_META.map(({ key, label }) => {
              const groupItems = grouped[key];
              if (groupItems.length === 0) return null;

              return (
                <section key={key} className="pt-4">
                  <h3 className="px-4 sm:px-5 pb-2 text-xs font-semibold tracking-wide uppercase text-zinc-400">
                    {label}
                  </h3>
                  <div className="divide-y divide-white/[0.04]">
                    {groupItems.map((notif) => {
                      const creator = getCreator(notif.creatorId);
                      const targetMedia = notif.targetItemId
                        ? getMediaById(notif.targetItemId)
                        : undefined;
                      const kind = inferKind(notif);
                      const isLive = notif.timeAgo === 'Live' || kind === 'live';

                      return (
                        <button
                          key={notif.id}
                          onClick={() => {
                            onNotificationClick(notif);
                            onClose();
                          }}
                          className={`w-full px-4 sm:px-5 py-3 flex items-center gap-3 text-left transition-colors hover:bg-white/[0.05] ${
                            !notif.read ? 'bg-white/[0.03]' : ''
                          }`}
                        >
                          {/* Unread indicator dot */}
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              !notif.read ? 'bg-[#ff4747]' : 'bg-transparent'
                            }`}
                            aria-hidden="true"
                          />

                          {/* Creator Avatar + Activity Kind Badge */}
                          <div className="relative shrink-0">
                            <Avatar
                              initials={creator?.initials || 'VX'}
                              gradient={
                                creator?.avatarGradient ||
                                'linear-gradient(135deg,#3f3f46,#18181b)'
                              }
                              src={creator?.avatarUrl}
                              alt={creator?.name || 'Creator'}
                              size="sm"
                            />
                            <span className="absolute -bottom-0.5 -right-0.5">
                              <KindBadge kind={kind} />
                            </span>
                          </div>

                          {/* Copy */}
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] leading-snug text-zinc-200 line-clamp-2">
                              <span className="font-semibold text-white">
                                {creator?.name || 'Creator'}
                              </span>{' '}
                              {notif.text}
                            </p>
                            <p
                              className={`mt-1 text-[11px] tabular-nums ${
                                isLive ? 'text-[#ff4747] font-semibold' : 'text-zinc-500'
                              }`}
                            >
                              {isLive && (
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#ff4747] mr-1.5 animate-pulse align-middle" />
                              )}
                              {notif.timeAgo}
                            </p>
                          </div>

                          {/* Target Post/Video Thumbnail */}
                          {targetMedia && (
                            <div
                              className={`shrink-0 rounded-lg overflow-hidden bg-[#1b1b24] border border-white/[0.08] ${
                                targetMedia.type === 'short'
                                  ? 'w-10 h-14'
                                  : 'w-16 h-10'
                              }`}
                            >
                              <MediaVisual
                                src={targetMedia.mediaUrl}
                                alt={targetMedia.title}
                                kind={targetMedia.mediaKind}
                                posterTheme={targetMedia.posterTheme}
                                objectPosition={targetMedia.imageObjectPosition}
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};
