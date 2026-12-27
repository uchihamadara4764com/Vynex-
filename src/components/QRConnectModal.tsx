import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  CameraOff,
  Check,
  Download,
  ImagePlus,
  QrCode,
  ScanLine,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { Creator, SavedGoogleAccount, StoredAccount, UserProfile } from '../types';
import { Avatar } from './Avatar';
import { VynexLogo } from './VynexLogo';

export type QRModalTab = 'my' | 'scan';

interface QRCardTheme {
  id: string;
  label: string;
  cssGradient: string;
  canvasStops: [string, string, string];
  qrDark: string;
}

const CARD_THEMES: QRCardTheme[] = [
  {
    id: 'vynex',
    label: 'Vynex Neon',
    cssGradient: 'linear-gradient(145deg, #4f46e5 0%, #9333ea 48%, #ff0033 100%)',
    canvasStops: ['#4f46e5', '#9333ea', '#ff0033'],
    qrDark: '#12101a',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    cssGradient: 'linear-gradient(145deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
    canvasStops: ['#0f172a', '#1e293b', '#334155'],
    qrDark: '#0f172a',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    cssGradient: 'linear-gradient(145deg, #f97316 0%, #e11d48 52%, #7c3aed 100%)',
    canvasStops: ['#f97316', '#e11d48', '#7c3aed'],
    qrDark: '#1f0d18',
  },
  {
    id: 'cyber',
    label: 'Ocean',
    cssGradient: 'linear-gradient(145deg, #0284c7 0%, #0d9488 55%, #10b981 100%)',
    canvasStops: ['#0284c7', '#0d9488', '#10b981'],
    qrDark: '#062028',
  },
];

interface QRConnectModalProps {
  open: boolean;
  initialTab?: QRModalTab;
  profile: UserProfile;
  creators: Creator[];
  storedAccounts: StoredAccount[];
  savedGoogleAccounts: SavedGoogleAccount[];
  onClose: () => void;
  onFriendFound: (creator: Creator) => void;
  onNotify: (message: string) => void;
}

function extractHandleFromPayload(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Full URL with ?u=... or ?friend=...
  try {
    const parsed = new URL(trimmed);
    const param = parsed.searchParams.get('u') || parsed.searchParams.get('friend');
    if (param) return param.replace(/^@/, '').trim().toLowerCase();
  } catch {
    // not a full URL
  }

  // Custom scheme vynex://user/handle
  const schemeMatch = trimmed.match(/vynex:\/\/user\/(@?[\w.-]+)/i);
  if (schemeMatch) return schemeMatch[1].replace(/^@/, '').toLowerCase();

  // Plain @handle or username
  const clean = trimmed.replace(/^@/, '').trim();
  if (/^[a-zA-Z0-9._-]{2,32}$/.test(clean)) {
    return clean.toLowerCase();
  }

  return null;
}

export const QRConnectModal: React.FC<QRConnectModalProps> = ({
  open,
  initialTab = 'my',
  profile,
  creators,
  storedAccounts,
  savedGoogleAccounts,
  onClose,
  onFriendFound,
  onNotify,
}) => {
  const [tab, setTab] = useState<QRModalTab>(initialTab);
  const [themeId, setThemeId] = useState<string>(CARD_THEMES[0].id);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Scanner state
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'denied'>('idle');
  const [scanError, setScanError] = useState<string | null>(null);
  const [handleInput, setHandleInput] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const scanHandledRef = useRef(false);

  const activeTheme = CARD_THEMES.find((t) => t.id === themeId) || CARD_THEMES[0];
  const cleanHandle = profile.handle.replace(/^@/, '');
  const profileUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?u=${encodeURIComponent(cleanHandle)}`
      : `https://vynex.app/?u=${encodeURIComponent(cleanHandle)}`;

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setScanError(null);
      setHandleInput('');
      scanHandledRef.current = false;
    }
  }, [open, initialTab]);

  // Generate real scannable QR code data URL whenever profile or theme changes
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toDataURL(profileUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 560,
      color: {
        dark: activeTheme.qrDark,
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, profileUrl, activeTheme.qrDark]);

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState('idle');
  }, []);

  const resolveFriendFromRaw = useCallback(
    (rawPayload: string, source: 'scan' | 'manual' | 'image') => {
      const normalized = extractHandleFromPayload(rawPayload);
      if (!normalized) {
        setScanError(
          source === 'image'
            ? 'Could not find a valid Vynex QR code in that image.'
            : 'Please enter a valid @username or scan a Vynex QR code.'
        );
        return false;
      }

      if (normalized === cleanHandle.toLowerCase()) {
        setScanError("That's your own Vynex QR code! Try scanning a friend's code.");
        return false;
      }

      // 1. Check seeded Vynex creators
      const foundCreator = creators.find(
        (c) => c.handle.replace(/^@/, '').toLowerCase() === normalized || c.id.toLowerCase() === normalized
      );
      if (foundCreator) {
        stopCamera();
        onFriendFound(foundCreator);
        return true;
      }

      // 2. Check registered local accounts or saved Gmail accounts
      const localAcc =
        storedAccounts.find((a) => a.handle.replace(/^@/, '').toLowerCase() === normalized) ||
        savedGoogleAccounts.find((a) => a.handle.replace(/^@/, '').toLowerCase() === normalized);

      if (localAcc) {
        const dynamicCreator: Creator = {
          id: `qr_${normalized}`,
          name: localAcc.name,
          handle: localAcc.handle.startsWith('@') ? localAcc.handle : `@${localAcc.handle}`,
          initials: localAcc.initials,
          avatarGradient: localAcc.avatarGradient,
          subscribers: 124,
          verified: false,
          bio: 'Vynex community member connected via QR Code.',
          online: true,
          replyPool: [
            'Hey! Great connecting via QR code!',
            'Just saw you added me on Vynex — welcome!',
            'Want to Watch Together sometime?',
          ],
        };
        stopCamera();
        onFriendFound(dynamicCreator);
        return true;
      }

      // 3. Valid external Vynex QR / username — build instant connectable friend card
      const prettyName = normalized
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      const initials = prettyName
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'VX';
      const fallbackFriend: Creator = {
        id: `qr_${normalized}`,
        name: prettyName,
        handle: `@${normalized}`,
        initials,
        avatarGradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #f43f5e 100%)',
        subscribers: 0,
        verified: false,
        bio: 'Found via Vynex QR Code scan.',
        online: true,
        replyPool: [
          'Hey! Thanks for scanning my Vynex QR code!',
          'Awesome connecting with you!',
        ],
      };
      stopCamera();
      onFriendFound(fallbackFriend);
      return true;
    },
    [cleanHandle, creators, storedAccounts, savedGoogleAccounts, stopCamera, onFriendFound]
  );

  // Start real camera stream when Scan tab is active
  useEffect(() => {
    if (!open || tab !== 'scan') {
      stopCamera();
      return;
    }

    let cancelled = false;
    scanHandledRef.current = false;
    setScanError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('denied');
      return;
    }

    setCameraState('starting');
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setCameraState('active');

        scanTimerRef.current = window.setInterval(() => {
          if (scanHandledRef.current) return;
          const video = videoRef.current;
          const canvas = scanCanvasRef.current;
          if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) return;

          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (decoded?.data) {
            scanHandledRef.current = true;
            const ok = resolveFriendFromRaw(decoded.data, 'scan');
            if (!ok) {
              // Allow another scan attempt after a brief pause
              window.setTimeout(() => {
                scanHandledRef.current = false;
              }, 1500);
            }
          }
        }, 200);
      })
      .catch(() => {
        if (!cancelled) setCameraState('denied');
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, tab, stopCamera, resolveFriendFromRaw]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownloadQR = async () => {
    try {
      const W = 720;
      const H = 960;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Gradient background
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, activeTheme.canvasStops[0]);
      grad.addColorStop(0.5, activeTheme.canvasStops[1]);
      grad.addColorStop(1, activeTheme.canvasStops[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Soft white inner QR card
      const cardX = 80;
      const cardY = 175;
      const cardW = W - 160;
      const cardH = 600;
      const r = 44;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cardX + r, cardY);
      ctx.arcTo(cardX + cardW, cardY, cardX + cardW, cardY + cardH, r);
      ctx.arcTo(cardX + cardW, cardY + cardH, cardX, cardY + cardH, r);
      ctx.arcTo(cardX, cardY + cardH, cardX, cardY, r);
      ctx.arcTo(cardX, cardY, cardX + cardW, cardY, r);
      ctx.closePath();
      ctx.fill();

      // Top Brand Label
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VYNEX', W / 2, 118);

      // QR Code inside card
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, profileUrl, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 440,
        color: {
          dark: activeTheme.qrDark,
          light: '#ffffff',
        },
      });
      ctx.drawImage(qrCanvas, (W - 440) / 2, 220, 440, 440);

      // User Name + Handle inside card
      ctx.fillStyle = '#0f0f13';
      ctx.font = 'bold 34px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(profile.name, W / 2, 706);

      ctx.fillStyle = '#60606b';
      ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
      ctx.fillText(profile.handle, W / 2, 744);

      // Footer tagline
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '500 24px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Scan to follow & chat on Vynex', W / 2, 855);

      const link = document.createElement('a');
      link.download = `vynex-qr-${cleanHandle}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify('QR code card downloaded!');
    } catch {
      onNotify('Unable to download QR image');
    }
  };

  const handleShareQR = async () => {
    const shareText = `Add me on Vynex! Scan my QR code or open ${profile.handle}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${profile.name} on Vynex`,
          text: shareText,
          url: profileUrl,
        });
        onNotify('Shared your Vynex QR link!');
        return;
      }
    } catch {
      // User dismissed or share unavailable — fall through to clipboard
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profileUrl);
      }
      setCopiedLink(true);
      onNotify('Profile QR link copied!');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      onNotify(profileUrl);
    }
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScanError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (decoded?.data) {
          resolveFriendFromRaw(decoded.data, 'image');
        } else {
          setScanError('No QR code detected in that image. Try a clearer screenshot.');
        }
      };
      img.onerror = () => setScanError('Could not read that image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setScanError(null);
    if (!handleInput.trim()) return;
    resolveFriendFromRaw(handleInput, 'manual');
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Vynex QR Code and Friend Scanner"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[420px] rounded-t-3xl sm:rounded-3xl bg-[#141418] border border-white/[0.1] shadow-2xl overflow-hidden animate-sheet-up sm:animate-modal-in max-h-[94dvh] flex flex-col"
      >
        {/* Top Header + Mode Tabs */}
        <div className="px-4 pt-3.5 pb-3 border-b border-white/[0.08] flex items-center gap-2 shrink-0">
          <div className="flex-1 inline-flex rounded-full bg-white/[0.07] p-1">
            <button
              type="button"
              onClick={() => setTab('my')}
              className={`flex-1 h-8 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                tab === 'my'
                  ? 'bg-[#f1f1f1] text-[#0f0f0f] shadow-sm'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              My QR Code
            </button>
            <button
              type="button"
              onClick={() => setTab('scan')}
              className={`flex-1 h-8 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                tab === 'scan'
                  ? 'bg-[#f1f1f1] text-[#0f0f0f] shadow-sm'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <ScanLine className="w-3.5 h-3.5" />
              Scan QR Code
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.1] shrink-0"
            aria-label="Close QR modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 pb-safe">
          {tab === 'my' ? (
            <div className="space-y-4">
              {/* Stylish Gradient QR Card */}
              <div
                className="keep-dark relative rounded-3xl p-5 sm:p-6 shadow-2xl overflow-hidden"
                style={{ background: activeTheme.cssGradient }}
              >
                {/* Soft ambient highlight */}
                <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-white/20 blur-2xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-black/20 blur-2xl pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center">
                  {/* Top Vynex Brand Strip */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 backdrop-blur-sm text-white text-[11px] font-bold tracking-[0.14em] uppercase mb-4">
                    <VynexLogo size={16} />
                    <span>Vynex Card</span>
                  </div>

                  {/* White Inner QR Plate */}
                  <div className="w-full max-w-[270px] rounded-[24px] bg-white px-4 pt-4 pb-5 shadow-xl flex flex-col items-center text-center">
                    <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={`QR code for ${profile.handle}`}
                          className="w-full h-full object-contain rounded-xl"
                        />
                      ) : (
                        <div className="w-full h-full rounded-xl bg-zinc-100 animate-pulse" />
                      )}
                      {/* Centered Vynex Emblem */}
                      <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="w-11 h-11 rounded-xl bg-white p-1 shadow-md flex items-center justify-center">
                          <VynexLogo size={32} />
                        </span>
                      </span>
                    </div>

                    {/* Avatar + Display Name + Handle */}
                    <div className="mt-2.5 flex items-center gap-2.5 max-w-full">
                      <Avatar
                        initials={profile.initials}
                        gradient={profile.avatarGradient}
                        src={profile.avatarUrl}
                        alt={profile.name}
                        size="sm"
                      />
                      <div className="min-w-0 text-left">
                        <p className="font-display text-sm font-bold text-[#0f0f13] truncate leading-tight">
                          {profile.name}
                        </p>
                        <p className="text-xs font-semibold text-zinc-500 truncate">
                          {profile.handle}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Theme Dots */}
                  <div className="mt-4 flex items-center gap-2.5">
                    {CARD_THEMES.map((t) => {
                      const active = t.id === themeId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          aria-label={`Switch QR card theme to ${t.label}`}
                          title={t.label}
                          className={`w-6 h-6 rounded-full transition-transform ${
                            active
                              ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-black/30'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ background: t.cssGradient }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Download QR & Share QR */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQR}
                  className="h-11 rounded-full bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.1] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
                >
                  <Download className="w-4 h-4" />
                  Download QR
                </button>
                <button
                  type="button"
                  onClick={handleShareQR}
                  className="h-11 rounded-full bg-[#ff0033] hover:bg-[#e0002d] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  {copiedLink ? 'Copied!' : 'Share QR'}
                </button>
              </div>

              <p className="text-center text-[11.5px] text-zinc-400">
                Friends can scan this with their camera or Vynex Scanner to follow &amp; chat instantly.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Camera Viewfinder with Glowing Scan Frame */}
              <div className="keep-dark relative w-full aspect-square max-h-[300px] mx-auto rounded-3xl overflow-hidden bg-black border border-white/[0.12] flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    cameraState === 'active' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <canvas ref={scanCanvasRef} className="hidden" />

                {/* Glowing Corner Brackets + Laser Scan Line */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-10">
                  <div className="relative w-full h-full max-w-[210px] max-h-[210px]">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-[3.5px] border-l-[3.5px] border-[#ff0033] rounded-tl-xl shadow-[0_0_14px_rgba(255,0,51,0.7)]" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-[3.5px] border-r-[3.5px] border-[#a855f7] rounded-tr-xl shadow-[0_0_14px_rgba(168,85,247,0.7)]" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3.5px] border-l-[3.5px] border-[#6366f1] rounded-bl-xl shadow-[0_0_14px_rgba(99,102,241,0.7)]" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3.5px] border-r-[3.5px] border-[#ff0033] rounded-br-xl shadow-[0_0_14px_rgba(255,0,51,0.7)]" />
                    {cameraState === 'active' && (
                      <span className="absolute inset-x-2 h-[2px] rounded-full bg-gradient-to-r from-[#6366f1] via-[#ff0033] to-[#a855f7] shadow-[0_0_12px_rgba(255,0,51,0.85)] animate-qr-scan" />
                    )}
                  </div>
                </div>

                {/* Camera State Overlay */}
                {cameraState === 'starting' && (
                  <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2 text-center px-6">
                    <Camera className="w-7 h-7 text-zinc-200 animate-pulse" />
                    <p className="text-xs font-medium text-zinc-200">Opening camera...</p>
                  </div>
                )}

                {cameraState === 'denied' && (
                  <div className="absolute inset-0 bg-[#0d0d12]/92 flex flex-col items-center justify-center gap-2.5 text-center px-6">
                    <span className="w-12 h-12 rounded-full bg-white/[0.08] flex items-center justify-center text-zinc-300">
                      <CameraOff className="w-6 h-6" />
                    </span>
                    <p className="text-sm font-semibold text-white">Camera unavailable</p>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-[240px]">
                      Upload a friend&apos;s QR code screenshot or enter their @username below.
                    </p>
                  </div>
                )}

                {cameraState === 'active' && (
                  <div className="absolute bottom-3 inset-x-0 flex justify-center">
                    <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-sm text-[11px] font-medium text-white border border-white/15">
                      Point at a Vynex QR code
                    </span>
                  </div>
                )}
              </div>

              {scanError && (
                <p className="text-xs text-[#ff6b6b] text-center bg-[#ff0033]/10 border border-[#ff0033]/25 rounded-xl px-3 py-2">
                  {scanError}
                </p>
              )}

              {/* Fallback: Upload QR Image */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-11 rounded-full bg-white/[0.09] hover:bg-white/[0.15] border border-white/[0.1] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ImagePlus className="w-4 h-4" />
                Upload QR Image
              </button>

              <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                <span className="flex-1 h-px bg-white/[0.08]" />
                <span>OR ENTER @USERNAME</span>
                <span className="flex-1 h-px bg-white/[0.08]" />
              </div>

              {/* Fallback: Enter @username */}
              <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={handleInput}
                    onChange={(e) => {
                      setHandleInput(e.target.value);
                      if (scanError) setScanError(null);
                    }}
                    placeholder="@kenjiframes"
                    className="w-full h-10 pl-10 pr-3 rounded-full bg-[#1e1e26] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!handleInput.trim()}
                  className="h-10 px-4 rounded-full bg-[#ff0033] hover:bg-[#e0002d] disabled:bg-zinc-800 disabled:text-zinc-500 text-xs font-semibold text-white shrink-0 transition-colors"
                >
                  Find
                </button>
              </form>

              {/* Quick Sample Friends for Instant Testing */}
              {creators.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-medium text-zinc-500 mb-2">
                    Quick connect on Vynex
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {creators.slice(0, 4).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => resolveFriendFromRaw(c.handle, 'manual')}
                        className="px-2.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] flex items-center gap-2 shrink-0 transition-colors"
                      >
                        <Avatar
                          initials={c.initials}
                          gradient={c.avatarGradient}
                          src={c.avatarUrl}
                          alt={c.name}
                          size="xs"
                        />
                        <span className="text-xs font-medium text-zinc-200 whitespace-nowrap">
                          {c.handle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
