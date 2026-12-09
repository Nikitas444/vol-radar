import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n';
import { Icon } from './ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'vol-radar:install-dismissed';
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** "New version available" (service-worker update) + "Install app" (Chrome/Edge/Android) / iOS hint. */
export function PwaPrompts() {
  const { t } = useI18n();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // long-lived tabs / installed apps: look for a new deploy every 30 min
      if (reg) window.setInterval(() => void reg.update(), 30 * 60_000);
    },
  });

  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIos, setShowIos] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return Date.now() - Number(localStorage.getItem(DISMISS_KEY) ?? 0) < 14 * 86_400_000;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isStandalone()) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    // iOS Safari never fires beforeinstallprompt — offer instructions after a short visit
    const timer = isIos() ? window.setTimeout(() => setShowIos(true), 20_000) : 0;
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    setShowIos(false);
    setInstallEvt(null);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  };

  if (needRefresh) {
    return (
      <Toast>
        <span className="flex-1 text-[13px] font-semibold text-white">{t('pwa.update')}</span>
        <button type="button" onClick={() => setNeedRefresh(false)} className="rounded-lg px-2.5 py-2 text-[12px] font-semibold text-slate-400 hover:text-white">
          {t('pwa.later')}
        </button>
        <button type="button" onClick={() => void updateServiceWorker(true)} className="rounded-lg bg-up px-3 py-2 text-[12px] font-bold text-[#101010]">
          {t('pwa.reload')}
        </button>
      </Toast>
    );
  }

  if (dismissed || (!installEvt && !showIos)) return null;

  return (
    <Toast>
      <img src="/pwa-192.png" alt="" width={32} height={32} className="rounded-lg" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-white">{t('pwa.install')}</span>
        <span className="block text-[11px] leading-snug text-slate-400">{installEvt ? t('pwa.installHint') : t('pwa.iosHint')}</span>
      </span>
      {installEvt && (
        <button
          type="button"
          onClick={async () => {
            await installEvt.prompt();
            const { outcome } = await installEvt.userChoice;
            if (outcome === 'accepted') setInstallEvt(null);
            else dismiss();
          }}
          className="shrink-0 rounded-lg bg-up px-3 py-2 text-[12px] font-bold text-[#101010]"
        >
          {t('pwa.installBtn')}
        </button>
      )}
      <button type="button" onClick={dismiss} aria-label={t('close')} className="shrink-0 rounded-lg p-2 text-slate-400 hover:text-white">
        <Icon.X width={14} height={14} />
      </button>
    </Toast>
  );
}

function Toast({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-3 sm:bottom-14">
      <div role="status" className="glass pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl py-2 pe-2 ps-3 shadow-2xl">
        {children}
      </div>
    </div>
  );
}
