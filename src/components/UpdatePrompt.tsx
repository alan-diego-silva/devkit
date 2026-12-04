import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../i18n';

const NOTIFIED_KEY = 'devkit-offline-notified';

/** Tells the user once that the site works offline, and offers a reload when a new version is deployed. */
export function UpdatePrompt() {
  const { t } = useI18n();
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  const [alreadyNotified, setAlreadyNotified] = useState(() => {
    try {
      return localStorage.getItem(NOTIFIED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!offlineReady || alreadyNotified) return;
    try {
      localStorage.setItem(NOTIFIED_KEY, '1');
    } catch {
      // Without storage the note may show again next time; that's fine.
    }
  }, [offlineReady, alreadyNotified]);

  const showOffline = offlineReady && !alreadyNotified;
  if (!needRefresh && !showOffline) return null;

  const dismiss = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
    setAlreadyNotified(true);
  };

  return (
    <div role="status" className="jk-card fixed end-4 bottom-4 z-50 flex max-w-sm items-center gap-3 p-3 text-sm" data-testid="pwa-toast">
      <span className="flex-1">{needRefresh ? t.common.updateAvailable : t.common.offlineReady}</span>
      {needRefresh && (
        <button type="button" className="jk-btn jk-btn-primary text-xs" onClick={() => updateServiceWorker(true)}>
          {t.common.reload}
        </button>
      )}
      <button type="button" className="jk-btn size-8 p-0" onClick={dismiss} aria-label={t.common.dismiss}>
        <X className="size-4" />
      </button>
    </div>
  );
}
