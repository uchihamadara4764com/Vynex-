import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  DollarSign,
  Eye,
  Heart,
  Radio,
  Send,
  Share2,
  Smile,
  StopCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AVATAR_GRADIENTS, SIMULATED_LIVE_CHAT_POOL } from '../data/seed';
import { Creator, LiveChatMessage, MediaItem, UserProfile } from '../types';
import { formatClockNow, formatCompact, getInitials, makeId } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

const EMOJIS = ['🔥', '❤️', '👏', '✨', '🙌', '😍', '🎵', '💯'];
const SUPER_AMOUNTS = [2, 5, 10, 25];

interface LiveWatchRoomProps {
  stream: MediaItem;
  creator: Creator;
  currentUser: UserProfile;
  hostMediaStream: MediaStream | null;
  subscribed: boolean;
  liked: boolean;
  onBack: () => void;
  onEndBroadcast: (streamId: string) => void;
  onToggleSubscribe: (creatorId: string) => void;
  onToggleLike: (id: string) => void;
  onShare: (item: MediaItem) => void;
  onOpenCreator: (creatorId: string) => void;
}

interface FloatingHeart {
  id: string;
  leftPct: number;
}

export const LiveWatchRoom: React.FC<LiveWatchRoomProps> = ({
  stream,
  creator,
  currentUser,
  hostMediaStream,
  subscribed,
  liked,
  onBack,
  onEndBroadcast,
  onToggleSubscribe,
  onToggleLike,
  onShare,
  onOpenCreator,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [muted, setMuted] = useState(stream.isUserHost ? true : false);
  const [viewers, setViewers] = useState(stream.viewerCount || (stream.isUserHost ? 12 : 480));
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([
    {
      id: 'lc_welcome',
      authorName: 'Vynex Live',
      authorInitials: 'VL',
      authorGradient: 'linear-gradient(135deg, #ff4747 0%, #9b2c2c 100%)',
      text: `Welcome to ${creator.name}'s live room. Be kind and enjoy the stream.`,
      timestamp: formatClockNow(),
    },
    {
      id: 'lc_seed_1',
      authorName: 'Sora Sato',
      authorInitials: 'SS',
      authorGradient: AVATAR_GRADIENTS[2],
      text: 'Just tuned in — looking super clean!',
      timestamp: formatClockNow(),
    },
  ]);
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [superOpen, setSuperOpen] = useState(false);
  const [superAmount, setSuperAmount] = useState(5);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);

  const isVertical = stream.aspectRatio === '9:16';

  // Attach host webcam stream if broadcasting
  useEffect(() => {
    if (videoRef.current && hostMediaStream && stream.isUserHost) {
      videoRef.current.srcObject = hostMediaStream;
      videoRef.current.play().catch(() => {});
    }
  }, [hostMediaStream, stream.isUserHost]);

  // Simulate live viewer fluctuations and incoming chat comments
  useEffect(() => {
    const viewerInterval = window.setInterval(() => {
      setViewers((prev) => {
        const delta = Math.floor(Math.random() * 19) - 7;
        return Math.max(stream.isUserHost ? 5 : 40, prev + delta);
      });
    }, 3200);

    const chatInterval = window.setInterval(() => {
      const sample =
        SIMULATED_LIVE_CHAT_POOL[
          Math.floor(Math.random() * SIMULATED_LIVE_CHAT_POOL.length)
        ];
      const msg: LiveChatMessage = {
        id: makeId('lc'),
        authorName: sample.authorName,
        authorInitials: getInitials(sample.authorName),
        authorGradient:
          AVATAR_GRADIENTS[Math.floor(Math.random() * AVATAR_GRADIENTS.length)],
        text: sample.text,
        timestamp: formatClockNow(),
      };
      setChatMessages((prev) => [...prev.slice(-60), msg]);
    }, 3800);

    return () => {
      window.clearInterval(viewerInterval);
      window.clearInterval(chatInterval);
    };
  }, [stream.isUserHost]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  const spawnHeart = () => {
    const id = makeId('ht');
    const leftPct = 15 + Math.random() * 70;
    setFloatingHearts((prev) => [...prev.slice(-12), { id, leftPct }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1950);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const msg: LiveChatMessage = {
      id: makeId('lc'),
      authorName: currentUser.name,
      authorInitials: currentUser.initials,
      authorGradient: currentUser.avatarGradient,
      text,
      timestamp: formatClockNow(),
      isHost: stream.isUserHost,
      superChatAmount: superOpen ? superAmount : undefined,
    };
    setChatMessages((prev) => [...prev.slice(-60), msg]);
    setDraft('');
    setEmojiOpen(false);
    if (superOpen) {
      setSuperOpen(false);
      spawnHeart();
      spawnHeart();
    }
  };

  return (
    <div className="max-w-[1460px] mx-auto px-3 sm:px-6 py-4 pb-24 lg:pb-10 animate-fade-slide-up">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-1.5 -ml-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to feed
        </button>

        {stream.isUserHost && (
          <button
            onClick={() => onEndBroadcast(stream.id)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#ff4747] hover:bg-[#e63b3b] text-xs font-semibold text-white transition-colors"
          >
            <StopCircle className="w-4 h-4" />
            End Broadcast
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start">
        {/* Live Stage */}
        <div className="min-w-0">
          <div className="keep-dark w-full rounded-2xl overflow-hidden bg-black ring-1 ring-white/[0.08] shadow-2xl flex items-center justify-center relative">
            <div
              className={`relative overflow-hidden bg-[#0e0e13] ${
                isVertical
                  ? 'h-[65vh] max-h-[680px] aspect-[9/16] mx-auto'
                  : 'w-full aspect-video'
              }`}
            >
              {stream.isUserHost && hostMediaStream ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted={muted}
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="w-full h-full animate-ken-burns">
                  <MediaVisual
                    src={stream.mediaUrl}
                    alt={stream.title}
                    posterTheme={
                      stream.posterTheme || {
                        bg: 'linear-gradient(135deg, #2a1216 0%, #101015 55%, #161826 100%)',
                        accent: '#ff4747',
                        label: stream.isUserHost ? 'Your Live Broadcast' : 'Live Stream',
                        motif: 'rings',
                      }
                    }
                  />
                </div>
              )}

              {/* Subtle Top Contrast Scrim */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 to-transparent" />

              {/* Live Badge & Viewer Count */}
              <div className="absolute top-3.5 left-3.5 flex items-center gap-2 z-10">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ff4747] text-[11px] font-bold tracking-wide text-white shadow">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  LIVE
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-sm text-xs font-mono tabular-nums text-white">
                  <Eye className="w-3.5 h-3.5 text-zinc-300" />
                  {formatCompact(viewers)}
                </span>
              </div>

              {/* Mute Control */}
              <button
                onClick={() => setMuted((m) => !m)}
                className="absolute bottom-3.5 right-3.5 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-sm text-white flex items-center justify-center transition-colors z-10"
                aria-label={muted ? 'Unmute stream' : 'Mute stream'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {/* Floating Live Heart Bursts */}
              <div className="pointer-events-none absolute bottom-14 right-2 w-24 h-56 overflow-hidden z-20">
                {floatingHearts.map((ht) => (
                  <Heart
                    key={ht.id}
                    className="w-6 h-6 text-[#ff4747] fill-[#ff4747] absolute bottom-0 animate-live-heart drop-shadow"
                    style={{ left: `${ht.leftPct}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Stream Meta & Controls */}
          <h1 className="mt-4 font-display text-xl sm:text-2xl font-bold text-white leading-snug">
            {stream.title}
          </h1>

          <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onOpenCreator(creator.id)}
                className="flex items-center gap-3 min-w-0 text-left group rounded-full pr-1"
                aria-label={`Open ${creator.name}'s channel`}
              >
                <Avatar
                  initials={creator.initials}
                  gradient={creator.avatarGradient}
                  src={creator.avatarUrl}
                  alt={creator.name}
                  size="md"
                  online
                />
                <div className="min-w-0">
                  <p className="font-display text-[15px] font-semibold text-white group-hover:underline flex items-center gap-1 truncate">
                    {creator.name}
                    {creator.verified && <BadgeCheck className="w-4 h-4 text-zinc-400 shrink-0" />}
                  </p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    {formatCompact(viewers)} watching now · {isVertical ? 'Mobile Live' : 'HD Live'}
                  </p>
                </div>
              </button>
              {!stream.isUserHost && (
                <button
                  onClick={() => onToggleSubscribe(creator.id)}
                  className={`ml-2 px-4 h-9 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    subscribed
                      ? 'bg-white/[0.1] text-white hover:bg-white/[0.15]'
                      : 'bg-white text-[#0a0a0d] hover:bg-zinc-200'
                  }`}
                >
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onToggleLike(stream.id);
                  spawnHeart();
                }}
                className={`h-9 px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  liked
                    ? 'bg-[#ff4747]/15 border-[#ff4747]/50 text-[#ff4747]'
                    : 'bg-[#17171d] border-white/[0.08] text-zinc-200 hover:bg-[#22222b]'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                <span className="tabular-nums">
                  {formatCompact(stream.likes + (liked ? 1 : 0))}
                </span>
              </button>

              <button
                onClick={spawnHeart}
                className="h-9 px-3.5 rounded-full bg-[#17171d] hover:bg-[#22222b] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition-colors"
                aria-label="Send heart reaction"
              >
                <Heart className="w-4 h-4 text-[#ff4747] fill-[#ff4747]" />
                React
              </button>

              <button
                onClick={() => onShare(stream)}
                className="h-9 px-3.5 rounded-full bg-[#17171d] hover:bg-[#22222b] border border-white/[0.08] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>

          {stream.caption && (
            <div className="mt-4 rounded-2xl bg-[#131318] border border-white/[0.06] p-4 text-sm text-zinc-300 leading-relaxed">
              {stream.caption}
            </div>
          )}
        </div>

        {/* Live Chat Panel */}
        <aside className="xl:sticky xl:top-20 rounded-2xl bg-[#121217] border border-white/[0.08] flex flex-col h-[480px] xl:h-[calc(100vh-7.5rem)] overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#ff4747]" />
              <h2 className="font-display text-sm font-semibold text-white">Live Chat</h2>
            </div>
            <span className="text-[11px] font-mono tabular-nums text-zinc-400">
              {formatCompact(viewers)} online
            </span>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.superChatAmount
                    ? 'rounded-xl bg-gradient-to-r from-amber-500/20 to-[#ff4747]/15 border border-amber-400/35 p-2.5'
                    : 'flex items-start gap-2.5 text-[13px]'
                }
              >
                {msg.superChatAmount ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-amber-200 flex items-center gap-1.5">
                        <Avatar initials={msg.authorInitials} gradient={msg.authorGradient} size="xs" />
                        {msg.authorName}
                      </span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        ${msg.superChatAmount}
                      </span>
                    </div>
                    <p className="text-sm text-white leading-snug">{msg.text}</p>
                  </div>
                ) : (
                  <>
                    <Avatar initials={msg.authorInitials} gradient={msg.authorGradient} size="xs" />
                    <div className="flex-1 min-w-0 leading-snug">
                      <span
                        className={`font-semibold mr-1.5 ${
                          msg.isHost ? 'text-[#ff6b6b]' : 'text-zinc-300'
                        }`}
                      >
                        {msg.authorName}
                        {msg.isHost ? ' (Host)' : ''}
                      </span>
                      <span className="text-zinc-100 break-words">{msg.text}</span>
                    </div>
                  </>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Super Chat Picker */}
          {superOpen && (
            <div className="px-3.5 py-2.5 border-t border-white/[0.07] bg-[#18161a] flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-amber-300">Super Chat</span>
              <div className="flex items-center gap-1.5">
                {SUPER_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSuperAmount(amt)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-colors ${
                      superAmount === amt
                        ? 'bg-amber-400 text-[#0a0a0d]'
                        : 'bg-white/[0.08] text-zinc-200 hover:bg-white/[0.14]'
                    }`}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Emoji Picker */}
          {emojiOpen && (
            <div className="px-3 py-2 border-t border-white/[0.06] bg-[#15151c] flex items-center gap-1 overflow-x-auto no-scrollbar">
              {EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setDraft((d) => `${d}${em}`)}
                  className="w-8 h-8 rounded-lg hover:bg-white/[0.08] text-base flex items-center justify-center shrink-0"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSendChat}
            className="p-2.5 border-t border-white/[0.07] bg-[#0f0f14] flex items-center gap-1.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => {
                setEmojiOpen((v) => !v);
                setSuperOpen(false);
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                emojiOpen ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
              }`}
              aria-label="Emoji picker"
            >
              <Smile className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSuperOpen((v) => !v);
                setEmojiOpen(false);
              }}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                superOpen ? 'bg-amber-400/20 text-amber-300' : 'text-zinc-400 hover:text-amber-300 hover:bg-white/[0.06]'
              }`}
              aria-label="Send Super Chat"
            >
              <DollarSign className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={superOpen ? `Add a $${superAmount} message...` : 'Chat live...'}
              className="flex-1 min-w-0 h-9 px-3 rounded-full bg-[#1a1a22] text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={!draft.trim()}
              className="w-9 h-9 rounded-full bg-[#ff4747] hover:bg-[#e63b3b] disabled:bg-zinc-800 disabled:text-zinc-500 text-white flex items-center justify-center shrink-0 transition-colors"
              aria-label="Send chat message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
};
