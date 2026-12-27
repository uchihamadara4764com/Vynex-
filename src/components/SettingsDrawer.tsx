import React, { useEffect } from 'react';
import {
  Ban,
  Lock,
  LogOut,
  Moon,
  Shield,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { Creator, DMPrivacy, PrivacySettings, ThemeMode, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  privacySettings: PrivacySettings;
  onTogglePrivateAccount: () => void;
  onSetDmPermission: (mode: DMPrivacy) => void;
  blockedCreators: Creator[];
  onUnblockCreator: (creatorId: string) => void;
  onOpenCreator: (creatorId: string) => void;
  showInstallButton?: boolean;
  onInstallApp?: () => void;
  onLogout: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  profile,
  theme,
  onToggleTheme,
  privacySettings,
  onTogglePrivateAccount,
  onSetDmPermission,
  blockedCreators,
  onUnblockCreator,
  onOpenCreator,
  showInstallButton = false,
  onInstallApp,
  onLogout,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[400px] h-full bg-[#0f0f13] border-l border-white/[0.08] flex flex-col shadow-2xl animate-drawer-right"
      >
        {/* Header */}
        <div className="h-14 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <h2 className="font-display text-base font-bold text-white tracking-[-0.01em]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Account Summary Strip */}
          <div className="rounded-2xl bg-[#181818] border border-white/[0.08] p-3.5 flex items-center gap-3">
            <Avatar
              initials={profile.initials}
              gradient={profile.avatarGradient}
              src={profile.avatarUrl}
              alt={profile.name}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{profile.name}</p>
              <p className="text-xs text-zinc-400 truncate">
                {profile.handle}
                {profile.email ? ` · ${profile.email}` : ''}
              </p>
            </div>
          </div>

          {/* Appearance / Theme Toggle */}
          <div className="rounded-2xl bg-[#181818] border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-100 shrink-0">
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">Appearance</p>
                <p className="text-xs text-zinc-400">
                  {theme === 'dark' ? 'YouTube Dark Theme' : 'YouTube Light Theme'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              role="switch"
              aria-checked={theme === 'light'}
              aria-label="Toggle Light Mode"
              className="inline-flex items-center gap-2 shrink-0"
            >
              <span className="text-xs font-medium text-zinc-400">
                {theme === 'dark' ? 'Dark' : 'Light'}
              </span>
              <span
                className={`w-11 h-6 rounded-full relative transition-colors ${
                  theme === 'light' ? 'bg-[#ff0033]' : 'bg-white/[0.16]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    theme === 'light' ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Privacy & Safety Card */}
          <div className="rounded-2xl bg-[#181818] border border-white/[0.08] p-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-100 shrink-0">
                <Shield className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-white">Privacy &amp; Safety</h3>
                <p className="text-[11.5px] text-zinc-400">
                  Control who can view your profile, message you, and manage blocked users.
                </p>
              </div>
            </div>

            <div className="h-px bg-white/[0.07]" />

            {/* Private Account Toggle */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-100 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  Private Account
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {privacySettings.privateAccount
                    ? 'Only approved subscribers can view your activity.'
                    : 'Anyone on Vynex can view your public channel and videos.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePrivateAccount}
                role="switch"
                aria-checked={privacySettings.privateAccount}
                aria-label="Toggle Private Account"
                className={`w-11 h-6 rounded-full relative transition-colors shrink-0 ${
                  privacySettings.privateAccount ? 'bg-[#ff0033]' : 'bg-white/[0.16]'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                    privacySettings.privateAccount ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Allow Direct Messages */}
            <div className="space-y-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-100">Allow Direct Messages</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Choose who can start a direct chat with you.
                </p>
              </div>
              <div
                className="inline-flex rounded-full bg-white/[0.07] p-1 shrink-0"
                role="group"
                aria-label="Allow Direct Messages from"
              >
                {(['everyone', 'subscribers'] as DMPrivacy[]).map((mode) => {
                  const active = privacySettings.dmPermission === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSetDmPermission(mode)}
                      className={`px-3 h-7 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {mode === 'everyone' ? 'Everyone' : 'Subscribers Only'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-white/[0.07]" />

            {/* Blocked Users List */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-zinc-100 flex items-center gap-1.5">
                  <Ban className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  Blocked Users
                </p>
                <span className="text-xs font-mono tabular-nums text-zinc-500">
                  {blockedCreators.length}
                </span>
              </div>

              {blockedCreators.length === 0 ? (
                <p className="text-xs text-zinc-500 py-1">No blocked users.</p>
              ) : (
                <div className="space-y-2">
                  {blockedCreators.map((creator) => (
                    <div
                      key={creator.id}
                      className="rounded-xl bg-[#121217] border border-white/[0.07] px-3 py-2 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenCreator(creator.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left group"
                      >
                        <Avatar
                          initials={creator.initials}
                          gradient={creator.avatarGradient}
                          src={creator.avatarUrl}
                          alt={creator.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white group-hover:underline truncate">
                            {creator.name}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">{creator.handle}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUnblockCreator(creator.id)}
                        className="px-3 h-7 rounded-full bg-white/[0.1] hover:bg-white/[0.18] text-xs font-semibold text-white shrink-0 transition-colors"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Install Vynex App */}
          {showInstallButton && onInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              className="w-full rounded-2xl bg-[#181822] hover:bg-[#222230] border border-[#6366f1]/40 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-[#6366f1]/15 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-[#818cf8]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Install Vynex App</p>
                  <p className="text-xs text-zinc-400">
                    Add to your home screen for quick access
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#818cf8] shrink-0">Install</span>
            </button>
          )}
        </div>

        {/* Footer: Log Out */}
        <div className="p-4 border-t border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full h-11 rounded-full bg-transparent hover:bg-[#ff0033]/10 border border-white/[0.14] hover:border-[#ff0033]/40 text-sm font-semibold text-zinc-200 hover:text-[#ff4747] flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
};
