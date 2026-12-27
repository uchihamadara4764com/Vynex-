import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  DollarSign,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Plus,
  Trash2,
  TrendingUp,
  Users,
  Clock,
  X,
} from 'lucide-react';
import { MediaItem, UserProfile } from '../types';
import { formatCompact } from '../utils/format';
import { MediaVisual } from './MediaVisual';

type MetricKey = 'views' | 'engagement' | 'watchHours';

interface StudioViewProps {
  profile: UserProfile;
  userItems: MediaItem[];
  onBack: () => void;
  onOpenUpload: () => void;
  onEditTitle: (itemId: string, nextTitle: string) => void;
  onToggleVisibility: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const StudioView: React.FC<StudioViewProps> = ({
  profile,
  userItems,
  onBack,
  onOpenUpload,
  onEditTitle,
  onToggleVisibility,
  onDeleteItem,
}) => {
  const [metric, setMetric] = useState<MetricKey>('views');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');

  // Derived realistic studio metrics anchored on user uploads + base channel stats
  const totalViews = useMemo(
    () => userItems.reduce((sum, i) => sum + i.views, 48200),
    [userItems]
  );
  const watchHours = useMemo(() => Math.round(totalViews * 0.068), [totalViews]);
  const estRevenue = useMemo(() => Math.round(totalViews * 0.0042 * 100) / 100, [totalViews]);

  const seriesData = useMemo(() => {
    const viewBase = Math.max(1200, Math.round(totalViews / 14));
    const multipliers = [0.68, 0.84, 0.76, 1.05, 1.18, 1.32, 1.48];
    return DAYS.map((day, idx) => {
      const views = Math.round(viewBase * multipliers[idx]);
      const engagement = Math.round(views * (0.072 + idx * 0.004));
      const hours = Math.round(views * 0.068);
      return { day, views, engagement, watchHours: hours };
    });
  }, [totalViews]);

  const maxVal = useMemo(
    () => Math.max(...seriesData.map((d) => d[metric]), 1),
    [seriesData, metric]
  );

  const selectedDay = seriesData[selectedDayIdx];

  const startEdit = (item: MediaItem) => {
    setEditingId(item.id);
    setTitleDraft(item.title);
  };

  const commitEdit = (id: string) => {
    if (titleDraft.trim()) onEditTitle(id, titleDraft.trim());
    setEditingId(null);
  };

  const kpis = [
    {
      label: 'Subscribers & Followers',
      value: formatCompact(profile.baseFollowers),
      trend: '+8.4%',
      icon: <Users className="w-4 h-4 text-[#818cf8]" />,
    },
    {
      label: 'Total Views',
      value: formatCompact(totalViews),
      trend: '+14.2%',
      icon: <Eye className="w-4 h-4 text-[#c084fc]" />,
    },
    {
      label: 'Watch Time (Hours)',
      value: formatCompact(watchHours),
      trend: '+11.6%',
      icon: <Clock className="w-4 h-4 text-amber-400" />,
    },
    {
      label: 'Estimated Revenue',
      value: `$${estRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      trend: '+19.3%',
      icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
    },
  ];

  // Build SVG line overlay coordinates
  const linePoints = seriesData
    .map((d, idx) => {
      const x = ((idx + 0.5) / DAYS.length) * 100;
      const y = 100 - (d[metric] / maxVal) * 84;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-14 space-y-8 animate-fade-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white mb-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Profile
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Vynex Studio
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Channel analytics & content management for {profile.handle}
          </p>
        </div>

        <button
          onClick={onOpenUpload}
          className="self-start sm:self-auto px-4 h-10 rounded-xl bg-[#ff4747] hover:bg-[#e63b3b] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Upload
        </button>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-[#121217] border border-white/[0.07] p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">{kpi.label}</span>
              {kpi.icon}
            </div>
            <div className="flex items-end justify-between gap-2">
              <span className="font-display text-2xl font-bold text-white tabular-nums">
                {kpi.value}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 tabular-nums">
                <TrendingUp className="w-3.5 h-3.5" />
                {kpi.trend}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive 7-Day Growth Chart */}
      <section className="rounded-2xl bg-[#121217] border border-white/[0.07] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              7-Day Growth Overview
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
              {selectedDay.day}:{' '}
              <span className="text-white font-semibold">
                {selectedDay[metric].toLocaleString()}{' '}
                {metric === 'views'
                  ? 'views'
                  : metric === 'engagement'
                    ? 'likes & comments'
                    : 'watch hours'}
              </span>
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#0c0c11] border border-white/[0.06]">
            {([
              { id: 'views', label: 'Views' },
              { id: 'engagement', label: 'Engagement' },
              { id: 'watchHours', label: 'Watch Hrs' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMetric(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  metric === tab.id
                    ? 'bg-white text-[#0a0a0d]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Area */}
        <div className="relative h-56 pt-4">
          {/* Subtle gridlines */}
          <div className="absolute inset-x-0 top-4 bottom-8 flex flex-col justify-between pointer-events-none">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="w-full h-px bg-white/[0.05]" />
            ))}
          </div>

          {/* Trend Line SVG */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-x-0 top-4 bottom-8 w-full h-[calc(100%-3rem)] pointer-events-none z-10 overflow-visible"
            aria-hidden="true"
          >
            <polyline
              fill="none"
              stroke="url(#vx-chart-line)"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={linePoints}
            />
            <defs>
              <linearGradient id="vx-chart-line" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="50%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#f43f5e" />
              </linearGradient>
            </defs>
          </svg>

          {/* Interactive Day Bars */}
          <div className="relative h-full grid grid-cols-7 gap-2 sm:gap-4 items-end pb-8">
            {seriesData.map((d, idx) => {
              const heightPct = Math.max(8, (d[metric] / maxVal) * 86);
              const active = idx === selectedDayIdx;
              return (
                <button
                  key={d.day}
                  type="button"
                  onMouseEnter={() => setSelectedDayIdx(idx)}
                  onClick={() => setSelectedDayIdx(idx)}
                  className="h-full flex flex-col items-center justify-end group focus-visible:outline-none"
                >
                  <span
                    className={`w-full max-w-[44px] rounded-t-lg transition-all duration-300 ${
                      active
                        ? 'bg-gradient-to-t from-[#6366f1]/80 via-[#a855f7]/80 to-[#f43f5e]/90'
                        : 'bg-white/[0.08] group-hover:bg-white/[0.16]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span
                    className={`mt-2 text-[11.5px] font-medium absolute bottom-1 ${
                      active ? 'text-white' : 'text-zinc-500'
                    }`}
                  >
                    {d.day}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Content Manager */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">
            Content Manager
          </h2>
          <span className="text-xs text-zinc-400 tabular-nums">
            {userItems.length} {userItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {userItems.length === 0 ? (
          <div className="rounded-2xl bg-[#121217] border border-white/[0.06] py-14 text-center space-y-3">
            <p className="text-sm text-zinc-400">
              You haven&apos;t uploaded any Videos, Shorts, or Live streams yet.
            </p>
            <button
              onClick={onOpenUpload}
              className="px-4 py-2 rounded-xl bg-white text-[#0a0a0d] text-xs font-semibold hover:bg-zinc-200 transition-colors"
            >
              Publish your first upload
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#121217] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
            {userItems.map((item) => {
              const isPrivate = item.visibility === 'private';
              const isEditing = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 hover:bg-white/[0.02] transition-colors"
                >
                  {/* Thumbnail + Title */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-24 sm:w-28 aspect-video rounded-xl overflow-hidden bg-black shrink-0">
                      <MediaVisual
                        src={item.mediaUrl}
                        alt={item.title}
                        kind={item.mediaKind}
                        posterTheme={item.posterTheme}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            autoFocus
                            value={titleDraft}
                            onChange={(e) => setTitleDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit(item.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#1c1c25] border border-white/25 text-xs sm:text-sm text-white focus:outline-none"
                          />
                          <button
                            onClick={() => commitEdit(item.id)}
                            className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0"
                            aria-label="Save title"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="w-8 h-8 rounded-lg bg-white/[0.07] text-zinc-300 flex items-center justify-center shrink-0"
                            aria-label="Cancel editing"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <p className="font-display text-sm font-semibold text-white truncate">
                          {item.title}
                        </p>
                      )}
                      <p className="text-xs text-zinc-400 mt-0.5 capitalize tabular-nums">
                        {item.type} · {formatCompact(item.views)} views · {formatCompact(item.likes)} likes · {item.uploadedAt}
                      </p>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <button
                      onClick={() => onToggleVisibility(item.id)}
                      className={`px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        isPrivate
                          ? 'bg-zinc-800/80 border-zinc-700 text-zinc-300'
                          : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                      }`}
                      title="Toggle visibility"
                    >
                      {isPrivate ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Private
                        </>
                      ) : (
                        <>
                          <Globe className="w-3.5 h-3.5" />
                          Public
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => startEdit(item)}
                      className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                      aria-label="Edit title"
                      title="Edit title"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => onDeleteItem(item.id)}
                      className="w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-[#ff4747]/20 text-zinc-400 hover:text-[#ff6b6b] flex items-center justify-center transition-colors"
                      aria-label="Delete item"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
          <EyeOff className="w-3.5 h-3.5" />
          Private uploads stay visible only inside your Profile and Vynex Studio.
        </p>
      </section>
    </div>
  );
};
