import { useEffect, useState } from 'react';

const VYNEX_ICON_SVG = `<svg width="512" height="512" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="vx-b" x1="8" y1="6" x2="112" y2="114" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="50%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#f43f5e"/>
    </linearGradient>
    <linearGradient id="vx-bg" x1="14" y1="10" x2="106" y2="110" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1b1830"/>
      <stop offset="52%" stop-color="#0f0e17"/>
      <stop offset="100%" stop-color="#1b111c"/>
    </linearGradient>
    <linearGradient id="vx-m" x1="40" y1="30" x2="92" y2="92" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#818cf8"/>
      <stop offset="52%" stop-color="#c084fc"/>
      <stop offset="100%" stop-color="#fb7185"/>
    </linearGradient>
    <linearGradient id="vx-s" x1="76" y1="22" x2="96" y2="42" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#fda4af"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="112" height="112" rx="28" fill="url(#vx-b)"/>
  <rect x="8.5" y="8.5" width="103" height="103" rx="24.5" fill="url(#vx-bg)"/>
  <path d="M60 91.5L92.2 37.5C94.3 34 91.8 29.5 87.7 29.5H77.4C74.6 29.5 72.1 31 70.7 33.4L56.2 58.6C54.9 60.8 54.6 63.4 55.2 65.9L60 91.5Z" fill="url(#vx-m)"/>
  <path d="M27.6 33.2C26.1 30.7 27.9 27.5 30.8 27.5H43.6C46.3 27.5 48.8 28.9 50.1 31.3L66.8 60.7C68.2 63.2 67.3 66.3 64.9 67.8L60 91.5C58.1 91.5 56.3 90.4 55.3 88.7L27.6 33.2Z" fill="#ffffff"/>
  <path d="M49.5 47.2C49.5 45.1 51.8 43.8 53.6 44.9L69.2 54.5C70.9 55.5 70.9 58 69.2 59.1L53.6 68.7C51.8 69.8 49.5 68.5 49.5 66.4V47.2Z" fill="#0f0e17" fill-opacity="0.88"/>
  <path d="M52.5 50.8C52.5 49.8 53.6 49.2 54.5 49.7L64.4 55.7C65.2 56.2 65.2 57.4 64.4 57.9L54.5 63.9C53.6 64.4 52.5 63.8 52.5 62.8V50.8Z" fill="#ffffff"/>
  <path d="M87.5 18.5C88.3 22.7 90.3 24.7 94.5 25.5C90.3 26.3 88.3 28.3 87.5 32.5C86.7 28.3 84.7 26.3 80.5 25.5C84.7 24.7 86.7 22.7 87.5 18.5Z" fill="url(#vx-s)"/>
</svg>`;

function renderSvgToPngDataUrl(svg: string, size: number, maskable = false): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(encoded);
        return;
      }
      if (maskable) {
        // Full-bleed dark background + 12% safe-zone margin for Android maskable icons
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, size, size);
        const pad = Math.round(size * 0.12);
        ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      } else {
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
      }
      try {
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(encoded);
      }
    };
    img.onerror = () => resolve(encoded);
    img.src = encoded;
  });
}

let pwaBootstrapped = false;

export async function bootstrapVynexPWA(): Promise<void> {
  if (pwaBootstrapped || typeof window === 'undefined') return;
  pwaBootstrapped = true;

  try {
    const [icon180, icon192, icon512, maskable512] = await Promise.all([
      renderSvgToPngDataUrl(VYNEX_ICON_SVG, 180, false),
      renderSvgToPngDataUrl(VYNEX_ICON_SVG, 192, false),
      renderSvgToPngDataUrl(VYNEX_ICON_SVG, 512, false),
      renderSvgToPngDataUrl(VYNEX_ICON_SVG, 512, true),
    ]);

    // Attach iOS apple-touch-icon PNG
    let appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (!appleLink) {
      appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      document.head.appendChild(appleLink);
    }
    appleLink.href = icon180;

    // Dynamically generate Web App Manifest
    const manifest = {
      id: '/',
      name: 'Vynex',
      short_name: 'Vynex',
      description: 'Video, Shorts, Stories, Live Streams & Direct Messages.',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait-primary',
      theme_color: '#09090b',
      background_color: '#09090b',
      icons: [
        { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: maskable512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };

    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const manifestUrl = URL.createObjectURL(blob);

    let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
    }
    manifestLink.href = manifestUrl;

    // Register service worker if supported
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  } catch {
    // non-fatal
  }
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const triggerInstall = async (): Promise<'installed' | 'dismissed' | 'guide'> => {
    if (!deferredPrompt) return 'guide';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return 'installed';
    }
    return 'dismissed';
  };

  return {
    canPromptNative: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    triggerInstall,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return isOnline;
}
