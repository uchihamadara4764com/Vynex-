import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Flag,
  Heart,
  MoreVertical,
  Pause,
  Play,
  Radio,
  Send,
  ShieldCheck,
  Smile,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ChatMessage,
  Creator,
  DMPrivacy,
  MediaItem,
  SharedMediaPreview,
  WatchPartyState,
} from '../types';
import { formatCompact, formatDuration } from '../utils/format';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

const QUICK_EMOJIS = ['🔥', '❤️', '👏', '😂', '✨', '🎬', '☕', '🙌', '😍', '💯'];

interface DMDrawerProps {
  open: boolean;
  onClose: () => void;
  creators: Creator[];
  threads: Record<string, ChatMessage[]>;
  typingCreatorId: string | null;
  unreadCreatorIds: string[];
  initialCreatorId?: string | null;
  onSelectContact: (creatorId: string) => void;
  onSendMessage: (creatorId: string, text: string) => void;
  onToggleMessageLike: (creatorId: string, messageId: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenSharedMedia: (media: SharedMediaPreview) => void;
  // Watch Together co-watching
  allVideos: MediaItem[];
  watchParties: Record<string, WatchPartyState | null>;
  onStartWatchParty: (creatorId: string, videoId: string) => void;
  onCloseWatchParty: (creatorId: string) => void;
  // Privacy & Safety
  blockedIds: string[];
  subscribedIds: string[];
  dmPermission: DMPrivacy;
  onReportCreator: (creator: Creator) => void;
  onBlockCreator: (creatorId: string) => void;
  onUnblockCreator: (creatorId: string) => void;
  onToggleSubscribe?: (creatorId: string) => void;
}

export const DMDrawer: React.FC<DMDrawerProps> = ({
  open,
  onClose,
  creators,
  threads,
  typingCreatorId,
  unreadCreatorIds,
  initialCreatorId,
  onSelectContact,
  onSendMessage,
  onToggleMessageLike,
  onOpenCreator,
  onOpenSharedMedia,
  allVideos,
  watchParties,
  onStartWatchParty,
  onCloseWatchParty,
  blockedIds,
  subscribedIds,
  dmPermission,
  onReportCreator,
  onBlockCreator,
  onUnblockCreator,
  onToggleSubscribe,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialCreatorId || creators[0]?.id || '');
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(initialCreatorId));
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  // Synchronized Watch Party mini-theater playback state
  const [wpPlaying, setWpPlaying] = useState(true);
  const [wpMuted, setWpMuted] = useState(false);
  const [wpTime, setWpTime] = useState(0);
  const [wpDuration, setWpDuration] = useState(240);
  const wpVideoRef = useRef<HTMLVideoElement | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastTapRef = useRef<Record<string, number>>({});

  const selectedCreator = creators.find((c) => c.id === selectedId) || creators[0];
  const messages = selectedCreator ? threads[selectedCreator.id] || [] : [];
  const activeParty = selectedCreator ? watchParties[selectedCreator.id] || null : null;
  const activePartyVideo = activeParty
    ? allVideos.find((v) => v.id === activeParty.videoId) || null
    : null;
  const isBlocked = selectedCreator ? blockedIds.includes(selectedCreator.id) : false;
  const isSubscribed = selectedCreator ? subscribedIds.includes(selectedCreator.id) : true;
  const dmRestrictedByPrivacy =
    !isBlocked && dmPermission === 'subscribers' && Boolean(selectedCreator) && !isSubscribed;

  const pickerList = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const eligible = allVideos.filter((v) => v.type === 'video' || v.type === 'live');
    if (!q) return eligible;
    return eligible.filter(
      (v) => v.title.toLowerCase().includes(q) || v.category.toLowerCase().includes(q)
    );
  }, [allVideos, pickerQuery]);

  useEffect(() => {
    if (open && initialCreatorId) {
      setSelectedId(initialCreatorId);
      setMobileShowChat(true);
      onSelectContact(initialCreatorId);
    }
  }, [open, initialCreatorId]);

  useEffect(() => {
    if (open && selectedCreator) {
      onSelectContact(selectedCreator.id);
    }
    setMenuOpen(false);
    setPickerOpen(false);
  }, [open, selectedCreator?.id]);

  // Reset Watch Party playback clock when switching video or thread
  useEffect(() => {
    if (activePartyVideo) {
      setWpTime(0);
      setWpDuration(activePartyVideo.durationSec || 240);
      setWpPlaying(true);
    }
  }, [activePartyVideo?.id, selectedCreator?.id]);

  // Sync HTML5 video play/pause & mute
  useEffect(() => {
    const el = wpVideoRef.current;
    if (!el || !activePartyVideo || activePartyVideo.mediaKind !== 'video') return;
    el.muted = wpMuted;
    if (wpPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [wpPlaying, wpMuted, activePartyVideo?.id, activePartyVideo?.mediaKind]);

  // Simulated clock for poster/image videos in mini-theater
  useEffect(() => {
    if (!open || !activePartyVideo || activePartyVideo.mediaKind === 'video' || !wpPlaying) return;
    const id = window.setInterval(() => {
      setWpTime((prev) => (prev + 1 >= wpDuration ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, activePartyVideo?.id, activePartyVideo?.mediaKind, wpPlaying, wpDuration]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typingCreatorId, selectedId, open, activePartyVideo?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pickerOpen) setPickerOpen(false);
        else if (menuOpen) setMenuOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, pickerOpen, menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  if (!open) return null;

  const handleChooseCreator = (id: string) => {
    setSelectedId(id);
    setMobileShowChat(true);
    setEmojiOpen(false);
    setPickerOpen(false);
    setMenuOpen(false);
    onSelectContact(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCreator || isBlocked || dmRestrictedByPrivacy) return;
    const text = draft.trim();
    if (!text) return;
    onSendMessage(selectedCreator.id, text);
    setDraft('');
    setEmojiOpen(false);
  };

  const handleMessageTap = (msgId: string) => {
    if (!selectedCreator) return;
    const now = Date.now();
    const prev = lastTapRef.current[msgId] || 0;
    if (now - prev < 320) {
      onToggleMessageLike(selectedCreator.id, msgId);
    }
    lastTapRef.current[msgId] = now;
  };

  const handleSeek = (nextSec: number) => {
    setWpTime(nextSec);
    if (wpVideoRef.current && activePartyVideo?.mediaKind === 'video') {
      wpVideoRef.current.currentTime = nextSec;
    }
  };

  const progressPct = wpDuration > 0 ? Math.min(100, (wpTime / wpDuration) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Direct messages"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[680px] lg:w-[760px] h-full bg-[#0f0f13] border-l border-white/[0.08] flex flex-col shadow-2xl animate-fade-slide-up"
      >
        {/* Top Drawer Bar */}
        <div className="h-14 px-4 border-b border-white/[0.07] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            {mobileShowChat && (
              <button
                onClick={() => setMobileShowChat(false)}
                className="sm:hidden w-9 h-9 -ml-2 rounded-full flex items-center justify-center text-zinc-300 hover:bg-white/[0.07]"
                aria-label="Back to contacts"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="font-display text-base font-semibold text-white">Messages</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
            aria-label="Close messages"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 min-h-0 flex">
          {/* Contacts List */}
          <div
            className={`${
              mobileShowChat ? 'hidden sm:flex' : 'flex'
            } w-full sm:w-64 lg:w-72 shrink-0 flex-col border-r border-white/[0.07] bg-[#0d0d11] overflow-y-auto`}
          >
            <div className="px-4 py-3 text-xs font-medium text-zinc-500">
              Active now · {creators.filter((c) => c.online && !blockedIds.includes(c.id)).length}
            </div>
            <div className="flex-1 divide-y divide-white/[0.04]">
              {creators.map((creator) => {
                const thread = threads[creator.id] || [];
                const last = thread[thread.length - 1];
                const isSelected = selectedCreator?.id === creator.id;
                const isUnread = unreadCreatorIds.includes(creator.id);
                const contactBlocked = blockedIds.includes(creator.id);
                const hasParty = Boolean(watchParties[creator.id]);

                return (
                  <button
                    key={creator.id}
                    onClick={() => handleChooseCreator(creator.id)}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors ${
                      isSelected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <Avatar
                      initials={creator.initials}
                      gradient={creator.avatarGradient}
                      src={creator.avatarUrl}
                      alt={creator.name}
                      size="md"
                      online={creator.online && !contactBlocked}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm truncate flex items-center gap-1.5 ${
                            contactBlocked
                              ? 'text-zinc-500 line-through'
                              : isUnread
                                ? 'font-bold text-white'
                                : 'font-semibold text-zinc-100'
                          }`}
                        >
                          <span className="truncate">{creator.name}</span>
                          {hasParty && !contactBlocked && (
                            <span
                              className="inline-flex w-1.5 h-1.5 rounded-full bg-[#ff0033] animate-pulse shrink-0"
                              title="Watch Party active"
                            />
                          )}
                        </span>
                        {last && (
                          <span className="text-[11px] text-zinc-500 shrink-0 tabular-nums">
                            {last.timestamp}
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          contactBlocked
                            ? 'text-zinc-500'
                            : typingCreatorId === creator.id
                              ? 'text-[#ff4747]'
                              : isUnread
                                ? 'text-zinc-200 font-medium'
                                : 'text-zinc-400'
                        }`}
                      >
                        {contactBlocked
                          ? 'Blocked'
                          : typingCreatorId === creator.id
                            ? 'Typing...'
                            : last
                              ? last.text
                              : creator.online
                                ? 'Active now'
                                : creator.lastSeen || 'Say hello'}
                      </p>
                    </div>
                    {isUnread && !contactBlocked && (
                      <span
                        className="w-2 h-2 rounded-full bg-[#ff4747] shrink-0"
                        aria-label="Unread message"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Thread Pane */}
          <div
            className={`${
              mobileShowChat ? 'flex' : 'hidden sm:flex'
            } flex-1 min-w-0 flex-col bg-[#101015] relative`}
          >
            {selectedCreator && (
              <>
                {/* Active Contact Header */}
                <div className="px-3.5 sm:px-4 py-2.5 border-b border-white/[0.06] flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreator(selectedCreator.id);
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left group rounded-full pr-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                    aria-label={`Open ${selectedCreator.name}'s channel`}
                  >
                    <Avatar
                      initials={selectedCreator.initials}
                      gradient={selectedCreator.avatarGradient}
                      src={selectedCreator.avatarUrl}
                      alt={selectedCreator.name}
                      size="sm"
                      online={selectedCreator.online && !isBlocked}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white group-hover:underline truncate">
                        {selectedCreator.name}
                      </p>
                      <p className="text-[11.5px] text-zinc-400 truncate">
                        {isBlocked
                          ? 'Blocked user'
                          : `${selectedCreator.handle} • ${
                              selectedCreator.online
                                ? 'Active now'
                                : selectedCreator.lastSeen || 'Offline'
                            }`}
                      </p>
                    </div>
                  </button>

                  {/* Right Actions: Watch Together + 3-Dot Menu */}
                  <div className="ml-auto flex items-center gap-1 shrink-0">
                    {!isBlocked && (
                      <button
                        type="button"
                        onClick={() => setPickerOpen((v) => !v)}
                        className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                          pickerOpen || activePartyVideo
                            ? 'bg-[#ff0033] text-white'
                            : 'bg-white/[0.08] hover:bg-white/[0.15] text-zinc-100'
                        }`}
                        aria-label="Watch Together"
                        title="Watch Together"
                      >
                        <Tv className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Watch</span>
                      </button>
                    )}

                    <div className="relative" ref={menuRef}>
                      <button
                        type="button"
                        onClick={() => setMenuOpen((v) => !v)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.1] transition-colors"
                        aria-label="Chat options"
                        aria-expanded={menuOpen}
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {menuOpen && (
                        <div
                          className="absolute right-0 mt-1.5 w-48 rounded-xl bg-[#212121] border border-white/[0.1] shadow-2xl py-1.5 z-30 animate-modal-in"
                          role="menu"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              onReportCreator(selectedCreator);
                            }}
                            className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] text-zinc-100 hover:bg-white/[0.08] text-left transition-colors"
                          >
                            <Flag className="w-4 h-4 text-zinc-300 shrink-0" />
                            <span>Report User</span>
                          </button>
                          <div className="my-1 h-px bg-white/[0.08]" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              if (isBlocked) onUnblockCreator(selectedCreator.id);
                              else onBlockCreator(selectedCreator.id);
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
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Watch Together Video Picker Popover */}
                {pickerOpen && !isBlocked && (
                  <div className="absolute inset-x-3 top-14 z-30 rounded-2xl bg-[#18181f] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[68%] animate-modal-in">
                    <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Tv className="w-4 h-4 text-[#ff0033] shrink-0" />
                        <p className="font-display text-sm font-semibold text-white truncate">
                          Pick a video to Watch Together
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickerOpen(false)}
                        className="w-7 h-7 rounded-full hover:bg-white/[0.1] flex items-center justify-center text-zinc-400 hover:text-white shrink-0"
                        aria-label="Close video picker"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-2.5 border-b border-white/[0.06]">
                      <input
                        type="text"
                        value={pickerQuery}
                        onChange={(e) => setPickerQuery(e.target.value)}
                        placeholder="Search Vynex videos..."
                        className="w-full h-9 px-3 rounded-xl bg-[#101016] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                      />
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                      {pickerList.length === 0 ? (
                        <p className="text-xs text-zinc-400 text-center py-6">
                          No matching videos found.
                        </p>
                      ) : (
                        pickerList.map((vid) => (
                          <button
                            key={vid.id}
                            type="button"
                            onClick={() => {
                              onStartWatchParty(selectedCreator.id, vid.id);
                              setPickerOpen(false);
                              setPickerQuery('');
                            }}
                            className="w-full p-2 rounded-xl hover:bg-white/[0.08] flex items-center gap-3 text-left transition-colors"
                          >
                            <div className="keep-dark relative w-24 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
                              <MediaVisual
                                src={vid.mediaUrl}
                                alt={vid.title}
                                kind={vid.mediaKind}
                                posterTheme={vid.posterTheme}
                              />
                              {vid.isLive ? (
                                <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-[#ff0033] text-[9px] font-bold text-white leading-none">
                                  LIVE
                                </span>
                              ) : (
                                vid.duration && (
                                  <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[9px] font-mono text-white leading-none">
                                    {vid.duration}
                                  </span>
                                )
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-zinc-100 line-clamp-2 leading-snug">
                                {vid.title}
                              </p>
                              <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                                {vid.category} • {formatCompact(vid.views)} views
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Pinned Synchronized Mini-Theater Watch Party Player */}
                {activePartyVideo && !isBlocked && (
                  <div className="keep-dark shrink-0 bg-[#070709] border-b border-white/[0.1]">
                    <div className="relative w-full aspect-video max-h-[210px] sm:max-h-[230px] bg-black overflow-hidden">
                      {activePartyVideo.mediaKind === 'video' ? (
                        <video
                          ref={wpVideoRef}
                          src={activePartyVideo.mediaUrl}
                          playsInline
                          muted={wpMuted}
                          onTimeUpdate={(e) => setWpTime(e.currentTarget.currentTime)}
                          onLoadedMetadata={(e) => {
                            if (Number.isFinite(e.currentTarget.duration)) {
                              setWpDuration(e.currentTarget.duration);
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <MediaVisual
                          src={activePartyVideo.mediaUrl}
                          alt={activePartyVideo.title}
                          kind={activePartyVideo.mediaKind}
                          posterTheme={activePartyVideo.posterTheme}
                        />
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/60 pointer-events-none" />

                      {/* Top Status Badge & Close Watch Party */}
                      <div className="absolute top-2 inset-x-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-sm border border-white/15 text-[11px] font-semibold text-white min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#ff0033] animate-pulse shrink-0" />
                          <span className="truncate">
                            Watching with {selectedCreator.name.split(' ')[0]}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCloseWatchParty(selectedCreator.id)}
                          className="h-7 px-2.5 rounded-full bg-black/70 hover:bg-black/90 border border-white/15 text-[11px] font-semibold text-zinc-100 inline-flex items-center gap-1 shrink-0 transition-colors"
                          aria-label="Close Watch Party"
                        >
                          <X className="w-3.5 h-3.5" />
                          Close
                        </button>
                      </div>

                      {/* Center Quick Tap Play/Pause */}
                      <button
                        type="button"
                        onClick={() => setWpPlaying((p) => !p)}
                        className="absolute inset-0 flex items-center justify-center group"
                        aria-label={wpPlaying ? 'Pause watch party' : 'Play watch party'}
                      >
                        <span
                          className={`w-11 h-11 rounded-full bg-black/55 backdrop-blur-sm text-white flex items-center justify-center border border-white/20 transition-opacity ${
                            wpPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                          }`}
                        >
                          {wpPlaying ? (
                            <Pause className="w-5 h-5 fill-current" />
                          ) : (
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          )}
                        </span>
                      </button>

                      {/* Bottom Controls & Scrubber */}
                      <div className="absolute bottom-0 inset-x-0 px-3 pb-2 pt-4 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-white">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => setWpPlaying((p) => !p)}
                              className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center shrink-0"
                              aria-label={wpPlaying ? 'Pause' : 'Play'}
                            >
                              {wpPlaying ? (
                                <Pause className="w-3.5 h-3.5 fill-current" />
                              ) : (
                                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setWpMuted((m) => !m)}
                              className="w-6 h-6 rounded-full hover:bg-white/20 flex items-center justify-center shrink-0"
                              aria-label={wpMuted ? 'Unmute' : 'Mute'}
                            >
                              {wpMuted ? (
                                <VolumeX className="w-3.5 h-3.5" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <span className="font-medium truncate">{activePartyVideo.title}</span>
                          </div>
                          <span className="font-mono tabular-nums text-[10px] text-zinc-300 shrink-0">
                            {formatDuration(wpTime)} / {formatDuration(wpDuration)}
                          </span>
                        </div>
                        <div className="relative h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 bg-[#ff0033] rounded-full"
                            style={{ width: `${progressPct}%` }}
                          />
                          <input
                            type="range"
                            min={0}
                            max={Math.max(1, wpDuration)}
                            step={0.5}
                            value={wpTime}
                            onChange={(e) => handleSeek(Number(e.target.value))}
                            aria-label="Seek watch party video"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Blocked User Notice */}
                {isBlocked && (
                  <div className="px-4 py-2.5 bg-[#ff0033]/10 border-b border-[#ff0033]/25 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <Ban className="w-4 h-4 text-[#ff4d4d] shrink-0" />
                      <p className="text-xs text-zinc-200 truncate">
                        You blocked {selectedCreator.name}. Unblock to message again.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnblockCreator(selectedCreator.id)}
                      className="px-3 h-7 rounded-full bg-white text-[#0f0f0f] text-[11px] font-semibold hover:bg-zinc-200 shrink-0"
                    >
                      Unblock
                    </button>
                  </div>
                )}

                {/* Subscribers Only DM Privacy Notice */}
                {dmRestrictedByPrivacy && (
                  <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/25 flex items-center justify-between gap-3 shrink-0">
                    <p className="text-xs text-amber-200/95 truncate">
                      DM setting: <strong>Subscribers Only</strong>
                    </p>
                    {onToggleSubscribe && (
                      <button
                        type="button"
                        onClick={() => onToggleSubscribe(selectedCreator.id)}
                        className="px-3 h-7 rounded-full bg-white text-[#0f0f0f] text-[11px] font-semibold hover:bg-zinc-200 shrink-0"
                      >
                        Subscribe
                      </button>
                    )}
                  </div>
                )}

                {/* Messages Scroll */}
                <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <Avatar
                        initials={selectedCreator.initials}
                        gradient={selectedCreator.avatarGradient}
                        src={selectedCreator.avatarUrl}
                        alt={selectedCreator.name}
                        size="lg"
                        online={selectedCreator.online && !isBlocked}
                      />
                      <p className="mt-3 font-display text-sm font-semibold text-white">
                        {selectedCreator.name}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400 max-w-[220px]">
                        {selectedCreator.bio}
                      </p>
                      <p className="mt-4 text-xs text-zinc-500">Send a note to start chatting.</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.senderId === 'me';
                      const shared = msg.sharedMedia;

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div className="relative group max-w-[82%] sm:max-w-[74%]">
                            {shared ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenSharedMedia(shared);
                                }}
                                className="keep-dark block w-60 sm:w-64 rounded-2xl overflow-hidden bg-[#1b1b22] border border-white/[0.12] text-left shadow-lg hover:scale-[1.015] active:scale-[0.99] transition-transform"
                              >
                                <div
                                  className={`relative w-full overflow-hidden bg-black ${
                                    shared.type === 'short' ? 'aspect-[4/5]' : 'aspect-video'
                                  }`}
                                >
                                  <MediaVisual
                                    src={shared.thumbnailUrl}
                                    alt={shared.title}
                                    kind={shared.mediaKind}
                                    posterTheme={shared.posterTheme}
                                  />
                                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                                    <span className="w-11 h-11 rounded-full bg-black/65 backdrop-blur-sm text-white flex items-center justify-center border border-white/20">
                                      <Play className="w-5 h-5 fill-current ml-0.5" />
                                    </span>
                                  </div>
                                  {shared.isLive ? (
                                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#ff0033] text-[10px] font-bold text-white inline-flex items-center gap-1">
                                      <Radio className="w-2.5 h-2.5 animate-pulse" />
                                      LIVE
                                    </span>
                                  ) : (
                                    shared.duration && (
                                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white">
                                        {shared.duration}
                                      </span>
                                    )
                                  )}
                                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 text-[9.5px] font-semibold uppercase tracking-wide text-zinc-100">
                                    {shared.type === 'live' ? 'Live' : shared.type}
                                  </span>
                                </div>
                                <div className="p-2.5 bg-[#1b1b22]">
                                  <p className="text-[12.5px] font-semibold text-white line-clamp-2 leading-snug">
                                    {shared.title}
                                  </p>
                                  <p className="mt-1 text-[11px] text-zinc-400 truncate">
                                    {shared.creatorName} • Tap to play
                                  </p>
                                </div>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleMessageTap(msg.id)}
                                className={`text-left px-3.5 py-2.5 rounded-2xl text-[14px] leading-snug select-none transition-transform active:scale-[0.98] ${
                                  isMe
                                    ? 'bg-[#ff4747] text-white rounded-br-md'
                                    : 'bg-[#1f1f27] text-zinc-100 rounded-bl-md'
                                }`}
                                title="Double-tap to heart"
                              >
                                {msg.text}
                              </button>
                            )}

                            {msg.liked && (
                              <span
                                className={`absolute -bottom-2.5 ${
                                  isMe ? 'left-2' : 'right-2'
                                } w-5 h-5 rounded-full bg-[#14141a] ring-1 ring-white/15 flex items-center justify-center animate-msg-heart`}
                              >
                                <Heart className="w-3 h-3 text-[#ff4747] fill-[#ff4747]" />
                              </span>
                            )}
                          </div>

                          <span
                            className={`text-[10.5px] text-zinc-500 tabular-nums px-1 ${
                              msg.liked ? 'mt-3.5' : 'mt-1'
                            }`}
                          >
                            {msg.timestamp}
                          </span>
                        </div>
                      );
                    })
                  )}

                  {typingCreatorId === selectedCreator.id && !isBlocked && (
                    <div className="flex items-start">
                      <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-[#1f1f27] inline-flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-typing-dot"
                          style={{ animationDelay: '0ms' }}
                        />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-typing-dot"
                          style={{ animationDelay: '180ms' }}
                        />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-typing-dot"
                          style={{ animationDelay: '360ms' }}
                        />
                      </div>
                    </div>
                  )}

                  <div ref={endRef} />
                </div>

                {/* Quick Emoji Bar */}
                {emojiOpen && !isBlocked && !dmRestrictedByPrivacy && (
                  <div className="px-4 py-2 border-t border-white/[0.06] bg-[#13131a] flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setDraft((d) => `${d}${emoji}`)}
                        className="w-9 h-9 rounded-lg hover:bg-white/[0.08] text-lg flex items-center justify-center shrink-0 transition-transform active:scale-90"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input Row */}
                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-white/[0.07] bg-[#0e0e13] flex items-center gap-2 shrink-0"
                >
                  <button
                    type="button"
                    disabled={isBlocked || dmRestrictedByPrivacy}
                    onClick={() => setEmojiOpen((e) => !e)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 disabled:opacity-40 ${
                      emojiOpen
                        ? 'bg-white/[0.12] text-white'
                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
                    }`}
                    aria-label="Toggle emoji picker"
                  >
                    <Smile className="w-5 h-5" />
                  </button>
                  <input
                    type="text"
                    value={draft}
                    disabled={isBlocked || dmRestrictedByPrivacy}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      isBlocked
                        ? 'Unblock user to send messages'
                        : dmRestrictedByPrivacy
                          ? 'Subscribe to message (Subscribers Only)'
                          : `Message ${selectedCreator.name.split(' ')[0]}...`
                    }
                    className="flex-1 h-10 px-4 rounded-full bg-[#1a1a22] border border-white/[0.07] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 disabled:opacity-55"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || isBlocked || dmRestrictedByPrivacy}
                    className="w-10 h-10 rounded-full bg-[#ff4747] hover:bg-[#e63b3b] disabled:bg-zinc-800 disabled:text-zinc-500 text-white flex items-center justify-center transition-colors shrink-0"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

