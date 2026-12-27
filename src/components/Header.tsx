import React, { useEffect, useRef, useState } from 'react';
import { Bell, MessageCircle, Mic, MicOff, ScanLine, Search, Settings, X } from 'lucide-react';
import { VynexLogo } from './VynexLogo';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onFocusSearch: () => void;
  onLogoClick: () => void;
  unreadNotifs: number;
  onOpenNotifications: () => void;
  onOpenDM: () => void;
  unreadDMCount: number;
  onOpenQRScan: () => void;
  showSettings?: boolean;
  onOpenSettings?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onFocusSearch,
  onLogoClick,
  unreadNotifs,
  onOpenNotifications,
  onOpenDM,
  unreadDMCount,
  onOpenQRScan,
  showSettings = false,
  onOpenSettings,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [voiceFallbackInput, setVoiceFallbackInput] = useState('');

  const mobileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (mobileSearchOpen) mobileInputRef.current?.focus();
  }, [mobileSearchOpen]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const startVoiceSearch = () => {
    setVoiceOpen(true);
    setVoiceTranscript('');
    setVoiceFallbackInput('');

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceSupported(false);
      setListening(false);
      return;
    }

    try {
      setVoiceSupported(true);
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || '';
        }
        setVoiceTranscript(transcript);
        if (transcript.trim()) {
          onFocusSearch();
          onSearchChange(transcript.trim());
        }
      };

      rec.onerror = () => {
        setListening(false);
        setVoiceSupported(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setVoiceSupported(false);
      setListening(false);
    }
  };

  const closeVoiceModal = () => {
    stopVoice();
    setVoiceOpen(false);
  };

  const handleFallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceFallbackInput.trim()) return;
    onFocusSearch();
    onSearchChange(voiceFallbackInput.trim());
    closeVoiceModal();
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/[0.06]">
        <div className="h-full px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Vynex Logo */}
          {!mobileSearchOpen && (
            <button
              onClick={onLogoClick}
              className="flex items-center gap-2 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded-lg pr-1 py-1"
              aria-label="Vynex home"
            >
              <VynexLogo size={28} className="transition-transform duration-150 group-hover:scale-105" />
              <span className="font-display text-[19px] font-bold tracking-[-0.025em] text-white">
                Vynex
              </span>
            </button>
          )}

          {/* Center: Sleek YouTube Search Pill (Desktop / Tablet) */}
          <div className="hidden md:flex flex-1 max-w-[540px] mx-auto items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onFocus={onFocusSearch}
                onClick={onFocusSearch}
                onChange={(e) => {
                  onFocusSearch();
                  onSearchChange(e.target.value);
                }}
                placeholder="Search Vynex"
                className="w-full h-9 pl-10 pr-16 rounded-full bg-[#121212] border border-white/[0.12] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/30 focus:bg-[#1a1a1a] transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-9 top-1/2 -translate-y-1/2 p-1 rounded-full text-zinc-400 hover:text-white transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenQRScan}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.1] transition-colors"
                aria-label="Scan friend QR code"
                title="Scan QR Code"
              >
                <ScanLine className="w-4 h-4 stroke-[1.9]" />
              </button>
            </div>
            <button
              onClick={startVoiceSearch}
              className="w-9 h-9 rounded-full bg-[#222222] hover:bg-[#303030] text-zinc-100 flex items-center justify-center shrink-0 transition-colors"
              aria-label="Search with your voice"
              title="Voice search"
            >
              <Mic className="w-[17px] h-[17px] stroke-[1.9]" />
            </button>
          </div>

          {/* Mobile Expandable Search Input */}
          {mobileSearchOpen && (
            <div className="flex md:hidden flex-1 items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={mobileInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    onFocusSearch();
                    onSearchChange(e.target.value);
                  }}
                  placeholder="Search Vynex"
                  className="w-full h-9 pl-9 pr-8 rounded-full bg-[#212121] text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-white/25"
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchChange('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                onClick={startVoiceSearch}
                className="w-9 h-9 rounded-full bg-[#222222] text-zinc-100 flex items-center justify-center shrink-0"
                aria-label="Voice search"
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMobileSearchOpen(false)}
                className="text-xs font-medium text-zinc-300 px-1.5 py-1.5 whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Right: Search (mobile), Voice Mic (mobile), Notifications Bell, Instagram-style DM Chat */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {!mobileSearchOpen && (
              <>
                <button
                  onClick={() => {
                    onFocusSearch();
                    setMobileSearchOpen(true);
                  }}
                  className="md:hidden min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-100 hover:bg-white/[0.08] transition-colors"
                  aria-label="Search"
                >
                  <Search className="w-[21px] h-[21px] stroke-[1.75]" />
                </button>
                <button
                  onClick={onOpenQRScan}
                  className="md:hidden min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-100 hover:bg-white/[0.08] transition-colors"
                  aria-label="Scan friend QR code"
                  title="Scan QR Code"
                >
                  <ScanLine className="w-[20px] h-[20px] stroke-[1.75]" />
                </button>
                <button
                  onClick={startVoiceSearch}
                  className="md:hidden min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-100 hover:bg-white/[0.08] transition-colors"
                  aria-label="Voice search"
                >
                  <Mic className="w-[21px] h-[21px] stroke-[1.75]" />
                </button>
              </>
            )}

            {/* Notifications Bell */}
            <button
              onClick={onOpenNotifications}
              className="relative min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-100 hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              aria-label="Notifications"
            >
              <Bell className="w-[21px] h-[21px] stroke-[1.75]" />
              {unreadNotifs > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ff0033] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums leading-none ring-2 ring-[#0f0f0f]">
                  {unreadNotifs}
                </span>
              )}
            </button>

            {/* Instagram-style Direct Message (Chat) Icon */}
            <button
              onClick={onOpenDM}
              className="relative min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-100 hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              aria-label="Direct messages"
              title="Messages"
            >
              <MessageCircle className="w-[21px] h-[21px] stroke-[1.75]" />
              {unreadDMCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ff0033] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums leading-none ring-2 ring-[#0f0f0f]">
                  {unreadDMCount}
                </span>
              )}
            </button>

            {/* Settings Gear Icon (shown on the "You" Profile tab) */}
            {showSettings && onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-zinc-100 hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                aria-label="Settings"
                title="Settings"
              >
                <Settings className="w-[21px] h-[21px] stroke-[1.75]" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Voice Search Listening Modal */}
      {voiceOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeVoiceModal}
          role="dialog"
          aria-modal="true"
          aria-label="Voice search"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#212121] border border-white/[0.1] p-6 text-center shadow-2xl space-y-5 animate-modal-in"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Voice search</span>
              <button
                onClick={closeVoiceModal}
                className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08]"
                aria-label="Close voice search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {voiceSupported ? (
              <div className="space-y-4">
                <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                  {listening && (
                    <span className="absolute inset-0 rounded-full bg-[#ff0033]/25 animate-ping" />
                  )}
                  <button
                    onClick={() => (listening ? stopVoice() : startVoiceSearch())}
                    className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                      listening ? 'bg-[#ff0033] text-white' : 'bg-[#303030] text-zinc-200'
                    }`}
                    aria-label={listening ? 'Stop listening' : 'Start listening'}
                  >
                    {listening ? <Mic className="w-7 h-7" /> : <MicOff className="w-7 h-7" />}
                  </button>
                </div>

                {listening && (
                  <div className="flex items-center justify-center gap-1 h-5">
                    {[0, 120, 240, 360, 180].map((delay, idx) => (
                      <span
                        key={idx}
                        className="w-1 h-4 rounded-full bg-[#ff0033] animate-voice-bar"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                )}

                <p className="text-sm font-medium text-white min-h-[24px]">
                  {voiceTranscript || (listening ? 'Listening...' : 'Tap the mic to speak again')}
                </p>

                {voiceTranscript && (
                  <button
                    onClick={closeVoiceModal}
                    className="px-4 py-2 rounded-full bg-white text-[#0f0f0f] text-xs font-semibold hover:bg-zinc-200 transition-colors"
                  >
                    View results
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleFallbackSubmit} className="space-y-3 text-left">
                <p className="text-xs text-zinc-400 text-center">
                  Voice recognition isn&apos;t available in this browser or mic access was denied. Type your search below:
                </p>
                <input
                  type="text"
                  autoFocus
                  value={voiceFallbackInput}
                  onChange={(e) => setVoiceFallbackInput(e.target.value)}
                  placeholder="Try: Tokyo, OLED, gaming, synth..."
                  className="w-full h-10 px-3.5 rounded-xl bg-[#121212] border border-white/[0.12] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-full bg-[#ff0033] hover:bg-[#e0002d] text-xs font-semibold text-white transition-colors"
                >
                  Search
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
