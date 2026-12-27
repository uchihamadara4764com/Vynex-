import React, { useEffect, useState } from 'react';
import { Check, Copy, MessageCircle, Send, X } from 'lucide-react';
import { Creator, MediaItem } from '../types';
import { Avatar } from './Avatar';
import { MediaVisual } from './MediaVisual';

interface ShareSheetProps {
  item: MediaItem | null;
  creators: Creator[];
  onClose: () => void;
  onSendToDM: (creatorId: string, item: MediaItem) => void;
  onCopyLink: (item: MediaItem) => void;
  onOpenChatWith?: (creatorId: string) => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({
  item,
  creators,
  onClose,
  onSendToDM,
  onCopyLink,
  onOpenChatWith,
}) => {
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSentIds([]);
    setCopied(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const isLive = item.type === 'live' || item.isLive;
  const lastSentCreatorId = sentIds[sentIds.length - 1];

  const handleSend = (creatorId: string) => {
    if (sentIds.includes(creatorId)) return;
    setSentIds((prev) => [...prev, creatorId]);
    onSendToDM(creatorId, item);
  };

  const handleCopy = () => {
    onCopyLink(item);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share video"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#181818] border border-white/[0.1] shadow-2xl overflow-hidden animate-sheet-up sm:animate-modal-in pb-safe"
      >
        {/* Drag handle on mobile */}
        <div className="pt-2.5 flex justify-center sm:hidden">
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-3 flex items-center justify-between border-b border-white/[0.08]">
          <h2 className="font-display text-base font-bold text-white">Share</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.1] transition-colors"
            aria-label="Close share sheet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Preview Card */}
        <div className="px-5 pt-3.5 pb-2 flex items-center gap-3">
          <div className="keep-dark relative w-20 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
            <MediaVisual
              src={item.mediaUrl}
              alt={item.title}
              kind={item.mediaKind}
              posterTheme={item.posterTheme}
            />
            {isLive ? (
              <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-[#ff0033] text-[8px] font-bold text-white leading-none">
                LIVE
              </span>
            ) : (
              item.duration && (
                <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[9px] font-mono text-white leading-none">
                  {item.duration}
                </span>
              )
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white line-clamp-2 leading-snug">
              {item.title}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400 capitalize">
              Vynex {item.type === 'live' ? 'Live Stream' : item.type}
            </p>
          </div>
        </div>

        {/* Vynex Direct Message Contacts Row */}
        <div className="pt-3 pb-3">
          <div className="px-5 flex items-center justify-between mb-2.5">
            <p className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-[#ff0033]" />
              Send in Direct Messages
            </p>
            {lastSentCreatorId && onOpenChatWith && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenChatWith(lastSentCreatorId);
                }}
                className="text-xs font-semibold text-[#ff0033] hover:underline"
              >
                Open chat
              </button>
            )}
          </div>

          <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-5 pb-1">
            {creators.map((creator) => {
              const sent = sentIds.includes(creator.id);
              return (
                <button
                  key={creator.id}
                  type="button"
                  onClick={() => handleSend(creator.id)}
                  className="w-[68px] shrink-0 flex flex-col items-center text-center group focus-visible:outline-none"
                >
                  <div className="relative">
                    <Avatar
                      initials={creator.initials}
                      gradient={creator.avatarGradient}
                      src={creator.avatarUrl}
                      alt={creator.name}
                      size="lg"
                      online={creator.online && !sent}
                      className={`transition-transform duration-150 ${
                        sent ? 'scale-95 opacity-80' : 'group-hover:scale-105'
                      }`}
                    />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full ring-2 ring-[#181818] flex items-center justify-center transition-colors ${
                        sent ? 'bg-emerald-500 text-white' : 'bg-[#ff0033] text-white'
                      }`}
                    >
                      {sent ? (
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      ) : (
                        <Send className="w-2.5 h-2.5" />
                      )}
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11.5px] font-medium text-zinc-200 truncate w-full">
                    {sent ? 'Sent!' : creator.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Copy Link Action */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 h-11 px-4 rounded-xl bg-white/[0.1] hover:bg-white/[0.16] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Link
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
