import React, { useState } from 'react';
import { Download, Smartphone, Copy, Check, ExternalLink } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../../hooks/usePWAInstall';
import { NeuButton, NeuModal } from '../ui/NeumorphicPrimitives';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  onOpenGuide?: () => void;
}

export const PWAInstallGuideModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  isIOS?: boolean;
}> = ({ isOpen, onClose, isIOS: isIOSProp }) => {
  const { isIOS: detectedIOS } = usePWAInstall();
  const isIOS = isIOSProp ?? detectedIOS;
  const [copiedUrl, setCopiedUrl] = useState(false);

  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : '';
  const pwabuilderUrl = appUrl
    ? `https://www.pwabuilder.com/?url=${encodeURIComponent(appUrl)}`
    : 'https://www.pwabuilder.com/';

  const handleCopyUrl = () => {
    if (!appUrl) return;
    navigator.clipboard?.writeText(appUrl).then(() => {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    });
  };

  return (
    <NeuModal
      isOpen={isOpen}
      onClose={onClose}
      title="Download / Install App sa Chrome"
      subtitle="I-install nang direkta sa Android Chrome o i-download bilang .APK"
      footer={
        <NeuButton variant="primary" onClick={onClose}>
          Isara
        </NeuButton>
      }
    >
      <div className="space-y-4 text-xs text-[#475569] dark:text-[#CBD5E1]">
        {isIOS ? (
          <div className="neu-inset rounded-xl p-3.5 space-y-1.5">
            <div className="font-bold text-[#172B4D] dark:text-[#F1F5F9]">
              Para sa iPhone / iPad (Safari):
            </div>
            <p>
              1. Buksan ang app URL sa <strong>Safari</strong>.<br />
              2. I-tap ang <strong>Share</strong> icon sa ibaba.<br />
              3. Piliin ang <strong>Add to Home Screen</strong>.
            </p>
          </div>
        ) : (
          <div className="neu-inset rounded-xl p-3.5 space-y-2">
            <div className="font-bold text-[#172B4D] dark:text-[#F1F5F9]">
              Option 1 — Direkta nang I-download / I-install sa Google Chrome:
            </div>
            <p>
              1. Buksan ang link sa sariling Chrome tab (kung naka-preview frame).<br />
              2. Sa Android Chrome, i-tap ang <strong>⋮ Menu → Install app</strong> (o <strong>Add to Home screen</strong>).<br />
              3. Awtomatikong magda-download at mai-install ng Chrome ang Android WebAPK na may app icon sa home screen.
            </p>
            {appUrl && (
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buksan sa Bagong Chrome Tab</span>
              </a>
            )}
          </div>
        )}

        <div className="neu-inset rounded-xl p-3.5 space-y-2">
          <div className="font-bold text-[#172B4D] dark:text-[#F1F5F9] flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-[#3478F6]" />
            <span>Option 2 — Gumawa at Mag-download ng .APK file gamit ang Chrome:</span>
          </div>
          <p>
            1. Kopyahin ang App URL sa ibaba (gamitin ang published/shared URL kapag naka-share).<br />
            2. Pumunta sa <strong>PWABuilder</strong>, i-click ang <strong>Package For Stores → Android → Generate Package</strong> para ma-download ang <strong>.apk</strong> file sa Chrome.
          </p>
          {appUrl && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={appUrl}
                aria-label="App URL"
                className="neu-inset w-full sm:w-auto sm:flex-1 min-w-0 rounded-lg px-2.5 py-1.5 text-[11px] font-mono-tabular text-[#172B4D] dark:text-[#F1F5F9]"
              />
              <NeuButton
                size="sm"
                icon={copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={handleCopyUrl}
              >
                {copiedUrl ? 'Copied' : 'Copy'}
              </NeuButton>
              <a
                href={pwabuilderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="neu-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#3478F6] dark:text-[#60A5FA]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open PWABuilder</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </NeuModal>
  );
};

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
  onOpenGuide,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleActionClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (onOpenGuide) {
      onOpenGuide();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleActionClick}
        title="Install / Download TeleHealth App via Chrome"
        className={`neu-btn inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold text-[#16865C] dark:text-[#34D399] hover:bg-[#16865C]/10 transition-colors cursor-pointer ${
          fullWidth
            ? 'w-full px-3 py-2.5 text-xs'
            : compact
              ? 'px-2.5 py-1.5 text-xs'
              : 'px-3 py-2 text-xs sm:text-sm'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {!onOpenGuide && (
        <PWAInstallGuideModal
          isOpen={showGuideModal}
          onClose={() => setShowGuideModal(false)}
          isIOS={isIOS}
        />
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>Offline Mode — Cached app shell active.</span>
    </div>
  );
};
