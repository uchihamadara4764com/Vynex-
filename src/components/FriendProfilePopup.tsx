import React, { useEffect } from 'react';
import {
  BadgeCheck,
  Check,
  MessageCircle,
  QrCode,
  UserPlus,
  X,
} from 'lucide-react';
import { Creator } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';

interface FriendProfilePopupProps {
  friend: Creator | null;
  isSubscribed: boolean;
  onClose: () => void;
  onToggleSubscribe: (creatorId: string) => void;
  onStartChat: (creatorId: string) => void;
  onViewChannel: (creatorId: string) => void;
}

export const FriendProfilePopup: React.FC<FriendProfilePopupProps> = ({
  friend,
  isSubscribed,
  onClose,
  onToggleSubscribe,
  onStartChat,
  onViewChannel,
}) => {
  useEffect(() => {
    if (!friend) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [friend, onClose]);

  if (!friend) return null;

  const isSeededChannel = !friend.id.startsWith('qr_');

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Connect with ${friend.name}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[380px] rounded-t-3xl sm:rounded-3xl bg-[#18181f] border border-white/[0.12] shadow-2xl overflow-hidden animate-sheet-up sm:animate-modal-in pb-safe"
      >
        {/* Gradient Top Banner */}
        <div
          className="keep-dark relative h-28 flex items-start justify-between p-4"
          style={{
            background: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 52%, #ff0033 100%)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-sm text-[11px] font-semibold text-white">
            <QrCode className="w-3.5 h-3.5" />
            QR Match
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors"
            aria-label="Close friend popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar + Identity */}
        <div className="px-6 pb-6 -mt-12 flex flex-col items-center text-center relative z-10">
          <Avatar
            initials={friend.initials}
            gradient={friend.avatarGradient}
            src={friend.avatarUrl}
            alt={friend.name}
            size="xl"
            online={friend.online}
            className="ring-4 ring-[#18181f] rounded-full shadow-xl"
          />

          <h2 className="mt-3 font-display text-xl font-bold text-white flex items-center justify-center gap-1.5">
            <span className="truncate">{friend.name}</span>
            {friend.verified && <BadgeCheck className="w-5 h-5 text-sky-400 shrink-0" />}
          </h2>

          <p className="text-sm font-medium text-zinc-400">{friend.handle}</p>

          <p className="mt-2.5 text-xs text-zinc-300 leading-relaxed max-w-[290px]">
            {friend.bio}
          </p>

          {friend.subscribers > 0 && (
            <div className="mt-3 px-3 py-1 rounded-full bg-white/[0.06] text-xs font-medium text-zinc-300 tabular-nums">
              {formatCompact(friend.subscribers + (isSubscribed ? 1 : 0))} subscribers &amp; friends
            </div>
          )}

          {/* Big One-Tap Instant Friendship Buttons */}
          <div className="mt-5 w-full space-y-2.5">
            <button
              type="button"
              onClick={() => onToggleSubscribe(friend.id)}
              className={`w-full h-11 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                isSubscribed
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25'
                  : 'bg-[#ff0033] hover:bg-[#e0002d] text-white shadow-lg shadow-[#ff0033]/25'
              }`}
            >
              {isSubscribed ? (
                <>
                  <Check className="w-4 h-4" />
                  Following &amp; Subscribed
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Follow / Subscribe Back
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onStartChat(friend.id);
              }}
              className="w-full h-11 rounded-full bg-[#f1f1f1] hover:bg-white text-[#0f0f0f] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4" />
              Start Chatting
            </button>
          </div>

          {isSeededChannel && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewChannel(friend.id);
              }}
              className="mt-3.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
            >
              View Full Channel
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
