import React from 'react';
import { BadgeCheck, CheckCircle2, MessageSquare, ThumbsUp, Trash2 } from 'lucide-react';
import { CommunityPost, Creator } from '../types';
import { formatCompact } from '../utils/format';
import { Avatar } from './Avatar';

interface CommunityPostCardProps {
  post: CommunityPost;
  creator: Creator;
  onVote: (postId: string, optionId: string) => void;
  onToggleLike: (postId: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onDelete?: (postId: string) => void;
  canDelete?: boolean;
  edgeToEdge?: boolean;
}

export const CommunityPostCard: React.FC<CommunityPostCardProps> = ({
  post,
  creator,
  onVote,
  onToggleLike,
  onOpenCreator,
  onDelete,
  canDelete = false,
  edgeToEdge = false,
}) => {
  const totalVotes = post.options.reduce((sum, opt) => sum + opt.votes, 0);
  const hasVoted = Boolean(post.votedOptionId);

  return (
    <article
      className={`bg-[#181818] border border-white/[0.08] p-4 transition-colors ${
        edgeToEdge ? 'rounded-none border-x-0 sm:border-x sm:rounded-2xl' : 'rounded-2xl'
      }`}
    >
      {/* Creator Row */}
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpenCreator(creator.id)}
          className="flex items-center gap-2.5 min-w-0 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded-full pr-1"
        >
          <Avatar
            initials={creator.initials}
            gradient={creator.avatarGradient}
            src={creator.avatarUrl}
            alt={creator.name}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-[13.5px] font-semibold text-white group-hover:underline flex items-center gap-1 truncate">
              {creator.name}
              {creator.verified && <BadgeCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
            </p>
            <p className="text-[11.5px] text-zinc-400 truncate">
              {creator.handle} • {post.createdAt}
            </p>
          </div>
        </button>

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(post.id)}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-[#ff4747] hover:bg-white/[0.08] transition-colors shrink-0"
            aria-label="Delete community poll"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Poll Question */}
      <p className="mt-3 text-[15px] font-medium text-[#f1f1f1] leading-snug">
        {post.question}
      </p>

      {/* Poll Options */}
      <div className="mt-3.5 space-y-2">
        {post.options.map((opt) => {
          const isSelected = post.votedOptionId === opt.id;
          const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVote(post.id, opt.id)}
              className={`relative w-full overflow-hidden rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                isSelected
                  ? 'border-[#ff0033]/70 bg-white/[0.04]'
                  : 'border-white/[0.12] hover:border-white/[0.25] bg-transparent'
              }`}
              aria-pressed={isSelected}
            >
              {/* Animated percentage fill bar */}
              {hasVoted && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                    isSelected ? 'bg-[#ff0033]/22' : 'bg-white/[0.09]'
                  }`}
                  style={{ width: `${pct}%` }}
                  aria-hidden="true"
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 min-w-0">
                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-[#ff0033] shrink-0" />
                  )}
                  <span
                    className={`text-[13.5px] leading-snug ${
                      isSelected ? 'font-semibold text-white' : 'text-zinc-200'
                    }`}
                  >
                    {opt.text}
                  </span>
                </span>

                {hasVoted && (
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      isSelected ? 'font-bold text-white' : 'text-zinc-400'
                    }`}
                  >
                    {pct}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Meta & Engagement Footer */}
      <div className="mt-3.5 pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-3 text-xs text-zinc-400">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            className={`inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-full transition-colors ${
              post.liked
                ? 'text-[#ff0033] bg-[#ff0033]/10'
                : 'text-zinc-300 hover:bg-white/[0.08]'
            }`}
            aria-label="Like poll"
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${post.liked ? 'fill-current' : ''}`} />
            <span className="tabular-nums font-medium">
              {formatCompact(post.likes + (post.liked ? 1 : 0))}
            </span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-zinc-400">
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="tabular-nums">{formatCompact(post.commentsCount)}</span>
          </span>
        </div>

        <span className="tabular-nums text-[11.5px] text-zinc-400">
          {formatCompact(totalVotes)} {totalVotes === 1 ? 'vote' : 'votes'}
          {hasVoted ? ' • You voted' : ''}
        </span>
      </div>
    </article>
  );
};
