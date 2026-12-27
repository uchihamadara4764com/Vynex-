import React from 'react';
import { Home, PlaySquare, Plus, Zap } from 'lucide-react';
import { NavTab, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface NavShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenUpload: () => void;
  isWatching?: boolean;
  subscriptionsCount: number;
  currentUser: UserProfile;
}

export const DesktopSidebar: React.FC<NavShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenUpload,
  isWatching,
  subscriptionsCount,
  currentUser,
}) => {
  const navItems: { id: NavTab; label: string; icon: (active: boolean) => React.ReactNode; meta?: string }[] = [
    {
      id: 'home',
      label: 'Home',
      icon: (active) => (
        <Home className={`w-5 h-5 ${active ? 'fill-white text-white stroke-[1.8]' : 'stroke-[1.6]'}`} />
      ),
    },
    {
      id: 'shorts',
      label: 'Shorts',
      icon: (active) => (
        <Zap className={`w-5 h-5 ${active ? 'fill-white text-white stroke-[1.8]' : 'stroke-[1.6]'}`} />
      ),
    },
    {
      id: 'subscriptions',
      label: 'Subscriptions',
      icon: (active) => (
        <PlaySquare className={`w-5 h-5 ${active ? 'stroke-[2.2] text-white' : 'stroke-[1.6]'}`} />
      ),
      meta: subscriptionsCount > 0 ? String(subscriptionsCount) : undefined,
    },
    {
      id: 'profile',
      label: 'You',
      icon: (active) => (
        <Avatar
          initials={currentUser.initials}
          gradient={currentUser.avatarGradient}
          src={currentUser.avatarUrl}
          alt={currentUser.name}
          size="xs"
          className={`!w-6 !h-6 [&>div]:!w-6 [&>div]:!h-6 [&>div]:!text-[9px] [&>img]:!w-6 [&>img]:!h-6 ${
            active ? 'ring-1.5 ring-white rounded-full' : ''
          }`}
        />
      ),
    },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-56 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] border-r border-white/[0.06] bg-[#0f0f0f] px-3 py-3 justify-between">
      <nav className="flex flex-col gap-0.5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const active = !isWatching && activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full h-10 px-3 rounded-xl flex items-center justify-between text-sm transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 ${
                active
                  ? 'bg-white/[0.1] text-white font-semibold'
                  : 'text-zinc-300 hover:text-white hover:bg-white/[0.06] font-normal'
              }`}
            >
              <span className="flex items-center gap-4">
                <span className="w-6 flex items-center justify-center">{item.icon(active)}</span>
                <span>{item.label}</span>
              </span>
              {item.meta && (
                <span className="text-xs font-mono tabular-nums text-zinc-500">{item.meta}</span>
              )}
            </button>
          );
        })}

        <div className="my-3 h-px bg-white/[0.08]" />

        <button
          onClick={onOpenUpload}
          className="w-full h-10 px-3.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] active:scale-[0.98] text-white text-sm font-medium flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <Plus className="w-4 h-4 stroke-[2]" />
          Create
        </button>
      </nav>

      <div className="px-3 pt-3 border-t border-white/[0.06] text-[11px] text-zinc-500 leading-relaxed">
        <p className="text-zinc-400 font-medium">Vynex</p>
        <p className="mt-0.5">Watch, stream, and chat.</p>
      </div>
    </aside>
  );
};

export const MobileBottomNav: React.FC<Omit<NavShellProps, 'subscriptionsCount'>> = ({
  activeTab,
  onSelectTab,
  onOpenUpload,
  isWatching,
  currentUser,
}) => {
  const isHome = !isWatching && activeTab === 'home';
  const isShorts = !isWatching && activeTab === 'shorts';
  const isSubs = !isWatching && activeTab === 'subscriptions';
  const isProfile = !isWatching && activeTab === 'profile';

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-[#0f0f0f]/82 backdrop-blur-xl border-t border-white/[0.08]"
    >
      <div className="h-full grid grid-cols-5 items-center max-w-lg mx-auto">
        <button
          onClick={() => onSelectTab('home')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            isHome ? 'text-white' : 'text-zinc-300/80 hover:text-white'
          }`}
          aria-label="Home"
        >
          <Home className={`w-[21px] h-[21px] ${isHome ? 'fill-white stroke-[1.6]' : 'stroke-[1.5]'}`} />
          <span className="text-[10px] font-medium tracking-tight">Home</span>
        </button>

        <button
          onClick={() => onSelectTab('shorts')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            isShorts ? 'text-white' : 'text-zinc-300/80 hover:text-white'
          }`}
          aria-label="Shorts"
        >
          <Zap className={`w-[21px] h-[21px] ${isShorts ? 'fill-white stroke-[1.6]' : 'stroke-[1.5]'}`} />
          <span className="text-[10px] font-medium tracking-tight">Shorts</span>
        </button>

        {/* Official YouTube circular outline + Create button */}
        <button
          onClick={onOpenUpload}
          className="min-h-[48px] flex items-center justify-center"
          aria-label="Create"
        >
          <span className="w-9 h-9 rounded-full border-[1.4px] border-zinc-200/85 hover:bg-white/[0.1] active:scale-95 text-white flex items-center justify-center transition-all">
            <Plus className="w-5 h-5 stroke-[1.6]" />
          </span>
        </button>

        <button
          onClick={() => onSelectTab('subscriptions')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            isSubs ? 'text-white' : 'text-zinc-300/80 hover:text-white'
          }`}
          aria-label="Subscriptions"
        >
          <PlaySquare className={`w-[21px] h-[21px] ${isSubs ? 'stroke-[2.2]' : 'stroke-[1.5]'}`} />
          <span className="text-[10px] font-medium tracking-tight">Subscriptions</span>
        </button>

        <button
          onClick={() => onSelectTab('profile')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
            isProfile ? 'text-white' : 'text-zinc-300/80 hover:text-white'
          }`}
          aria-label="You"
        >
          <span
            className={`w-[22px] h-[22px] rounded-full overflow-hidden flex items-center justify-center ${
              isProfile ? 'ring-[1.5px] ring-white ring-offset-1 ring-offset-[#0f0f0f]' : 'ring-1 ring-white/15'
            }`}
          >
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span
                className="w-full h-full flex items-center justify-center text-[8.5px] font-display font-bold text-white"
                style={{ background: currentUser.avatarGradient }}
              >
                {currentUser.initials}
              </span>
            )}
          </span>
          <span className="text-[10px] font-medium tracking-tight">You</span>
        </button>
      </div>
    </nav>
  );
};
