import React, { useState } from 'react';
import { Download, Monitor, Share, Smartphone, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall, type InstallPlatform } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'settings' | 'floating' | 'compact';
  className?: string;
}

const PLATFORM_LABELS: Record<InstallPlatform, string> = {
  android: 'أندرويد',
  ios: 'آيفون / آيباد',
  desktop: 'الكمبيوتر',
};

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'floating',
  className = '',
}) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<InstallPlatform>(platform);
  const [justInstalled, setJustInstalled] = useState(false);

  // Hide completely when already running as an installed app
  if (isInstalled && !justInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        setJustInstalled(true);
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }
    setActiveTab(platform);
    setShowGuide(true);
  };

  const renderGuideModal = () => {
    if (!showGuide) return null;

    return (
      <div
        dir="rtl"
        onClick={() => setShowGuide(false)}
        className="fixed inset-0 z-[100080] flex items-center justify-center bg-black/80 p-6 backdrop-blur-xs font-['Cairo',_sans-serif]"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[640px] rounded-[28px] border-[3px] border-[#facc15] bg-gradient-to-b from-[#0d2240] via-[#09182e] to-[#040c1a] p-7 text-white shadow-[0_24px_64px_rgba(0,0,0,0.9),0_0_32px_rgba(250,204,21,0.22)]"
        >
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="إغلاق"
            className="absolute top-5 left-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X size={24} />
          </button>

          <div className="flex items-center gap-4 mb-5">
            <img
              src="/icon-192.png"
              alt="ملوك الأعماق"
              width={72}
              height={72}
              className="rounded-2xl border-2 border-[#facc15] shadow-lg shrink-0"
            />
            <div>
              <h3 className="m-0 text-[28px] font-black text-[#fde047] leading-tight">
                تثبيت تطبيق ملوك الأعماق
              </h3>
              <p className="m-0 mt-1 text-[18px] text-sky-200/90 font-semibold">
                يعمل كتطبيق كامل بملء الشاشة على جميع الأجهزة
              </p>
            </div>
          </div>

          {/* Platform selector tabs */}
          <div className="grid grid-cols-3 gap-2.5 mb-5">
            {(['android', 'ios', 'desktop'] as InstallPlatform[]).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-[19px] font-black transition cursor-pointer ${
                    active
                      ? 'border-[#fde047] bg-gradient-to-b from-[#eab308] to-[#b45309] text-[#110b02] shadow-md'
                      : 'border-sky-700/60 bg-slate-900/70 text-sky-100 hover:bg-slate-800/80'
                  }`}
                >
                  {tab === 'desktop' ? <Monitor size={21} /> : <Smartphone size={21} />}
                  <span>{PLATFORM_LABELS[tab]}</span>
                </button>
              );
            })}
          </div>

          {/* Step-by-step instructions per platform */}
          <div className="rounded-2xl border border-sky-500/35 bg-[#061325]/90 p-5 text-[20px] leading-relaxed text-slate-100 space-y-3">
            {activeTab === 'android' && (
              <>
                <p className="m-0 font-bold text-[#fde047]">خطوات التثبيت على أندرويد (Chrome):</p>
                <p className="m-0">1. اضغط على زر القائمة <strong>(⋮)</strong> أعلى المتصفح.</p>
                <p className="m-0">2. اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</p>
                <p className="m-0">3. أكد التثبيت لتظهر أيقونة <strong>ملوك الأعماق</strong> مع تطبيقات هاتفك.</p>
              </>
            )}

            {activeTab === 'ios' && (
              <>
                <p className="m-0 font-bold text-[#fde047]">خطوات التثبيت على آيفون وآيباد (Safari):</p>
                <p className="m-0 flex items-center gap-2 flex-wrap">
                  <span>1. افتح اللعبة في متصفح <strong>Safari</strong> ثم اضغط على زر المشاركة</span>
                  <span className="inline-flex items-center justify-center rounded-lg bg-sky-500/20 border border-sky-400/50 px-2 py-0.5 text-sky-300">
                    <Share size={18} />
                  </span>
                </p>
                <p className="m-0">2. مرر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> (Add to Home Screen).</p>
                <p className="m-0">3. اضغط <strong>«إضافة»</strong> أعلى الشاشة لتثبيت التطبيق فوراً.</p>
              </>
            )}

            {activeTab === 'desktop' && (
              <>
                <p className="m-0 font-bold text-[#fde047]">خطوات التثبيت على الكمبيوتر (Chrome / Edge):</p>
                <p className="m-0">1. ابحث عن أيقونة التثبيت <strong>(⊕ / شاشة وسهم)</strong> يمين شريط العنوان.</p>
                <p className="m-0">2. أو افتح قائمة المتصفح <strong>(⋮)</strong> ← <strong>«تثبيت ملوك الأعماق»</strong>.</p>
                <p className="m-0">3. ستُضاف أيقونة اللعبة على سطح المكتب وشريط المهام كبرنامج مستقل.</p>
              </>
            )}
          </div>

          {isInstallable && (
            <button
              type="button"
              onClick={async () => {
                const outcome = await install();
                if (outcome === 'accepted') {
                  setJustInstalled(true);
                  setShowGuide(false);
                }
              }}
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border-[3px] border-[#fef08a] bg-gradient-to-b from-[#4ade80] via-[#16a34a] to-[#14532d] py-3.5 text-[22px] font-black text-white shadow-xl hover:brightness-110 active:scale-[0.985] cursor-pointer"
            >
              <Download size={26} />
              <span>تثبيت مباشر الآن</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="mt-3 w-full rounded-xl border border-amber-400/40 bg-white/10 py-3 text-[20px] font-bold text-[#fde68a] hover:bg-white/15 cursor-pointer"
          >
            حسناً، فهمت
          </button>
        </div>
      </div>
    );
  };

  if (justInstalled) {
    return (
      <div
        dir="rtl"
        className={`flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400/70 bg-emerald-950/90 px-5 py-3 text-[20px] font-black text-emerald-200 ${className}`}
      >
        <CheckCircle2 size={24} className="text-emerald-400" />
        <span>تم تثبيت تطبيق ملوك الأعماق بنجاح!</span>
      </div>
    );
  }

  if (variant === 'settings') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          dir="rtl"
          className={`relative flex h-[90px] w-full items-center justify-center gap-4 overflow-hidden rounded-full border-[4px] border-[#F3C85A] px-7 text-[31px] font-black text-white transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer ${className}`}
          style={{
            background:
              'linear-gradient(180deg, #0ea5e9 0%, #0284c7 46%, #0369a1 52%, #0c4a6e 100%)',
            boxShadow:
              '0 8px 20px rgba(0,0,0,0.65), inset 0 3px 0 rgba(186,230,253,0.7), inset 0 -3px 6px rgba(0,0,0,0.45)',
          }}
        >
          <Download
            size={38}
            strokeWidth={2.7}
            className="shrink-0 text-[#FDE047] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
          />
          <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
            {isInstallable
              ? 'تحميل وتثبيت التطبيق الآن'
              : 'تثبيت كتطبيق (أندرويد • آيفون • كمبيوتر)'}
          </span>
        </button>
        {renderGuideModal()}
      </>
    );
  }

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          dir="rtl"
          className={`inline-flex items-center gap-2 rounded-full border-2 border-[#facc15] bg-gradient-to-b from-[#0ea5e9] to-[#0369a1] px-4 py-2 text-[17px] font-black text-white shadow-lg hover:brightness-110 active:scale-95 cursor-pointer ${className}`}
        >
          <Download size={19} className="text-[#fde047]" />
          <span>تحميل التطبيق</span>
        </button>
        {renderGuideModal()}
      </>
    );
  }

  // Default: Floating pill bar on login/register screens
  return (
    <>
      <div
        dir="rtl"
        className={`fixed bottom-4 left-1/2 z-[100040] -translate-x-1/2 ${className}`}
      >
        <button
          type="button"
          onClick={handleClick}
          className="flex items-center gap-3 rounded-full border-[2.5px] border-[#facc15] bg-gradient-to-r from-[#071a33]/95 via-[#0c355c]/95 to-[#071a33]/95 px-6 py-3 text-[20px] font-black text-[#fef08a] shadow-[0_12px_32px_rgba(0,0,0,0.85),0_0_20px_rgba(56,189,248,0.35)] backdrop-blur-xs transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap font-['Cairo',_sans-serif]"
        >
          <img
            src="/icon-192.png"
            alt=""
            width={34}
            height={34}
            className="rounded-lg border border-[#facc15]/80"
          />
          <Download size={22} className="text-sky-300" />
          <span>
            {isInstallable
              ? 'تحميل التطبيق مجاناً'
              : 'تثبيت اللعبة (أندرويد • آيفون • كمبيوتر)'}
          </span>
        </button>
      </div>
      {renderGuideModal()}
    </>
  );
};

export default PWAInstallButton;
