import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Monitor,
  Share,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall, type InstallPlatform } from '../hooks/usePWAInstall';

interface AppDownloadGateProps {
  children: React.ReactNode;
}

const getSafeDownloadUrl = (raw?: string): string => {
  const value = String(raw || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
};

const ANDROID_PACKAGE_URL = getSafeDownloadUrl(import.meta.env.VITE_ANDROID_APK_URL);
const IOS_PACKAGE_URL = getSafeDownloadUrl(import.meta.env.VITE_IOS_APP_URL);
const DESKTOP_PACKAGE_URL = getSafeDownloadUrl(import.meta.env.VITE_DESKTOP_INSTALLER_URL);

interface PackageMeta {
  id: InstallPlatform;
  title: string;
  subtitle: string;
  formatLabel: string;
  externalUrl: string;
  actionLabel: string;
  accentBorder: string;
  accentGlow: string;
  buttonBg: string;
  icon: React.ReactNode;
  stepsTitle: string;
  steps: React.ReactNode[];
}

export const AppDownloadGate: React.FC<AppDownloadGateProps> = ({ children }) => {
  const { isInstalled, isInstallable, platform, install } = usePWAInstall();
  const [guidePlatform, setGuidePlatform] = useState<InstallPlatform | null>(null);
  const [installDoneFor, setInstallDoneFor] = useState<InstallPlatform | null>(null);

  // Inside the installed app (Android, iPhone, Desktop, or TWA/Native wrapper), open the game directly.
  if (isInstalled && !installDoneFor) {
    return <>{children}</>;
  }

  const packages: PackageMeta[] = [
    {
      id: 'android',
      title: 'حزمة أندرويد',
      subtitle: 'هواتف وأجهزة Android اللوحية',
      formatLabel: ANDROID_PACKAGE_URL ? 'ملف APK مباشر' : 'تطبيق أندرويد مستقل',
      externalUrl: ANDROID_PACKAGE_URL,
      actionLabel: ANDROID_PACKAGE_URL ? 'تنزيل حزمة APK' : 'تثبيت حزمة أندرويد',
      accentBorder: '#34d399',
      accentGlow: 'rgba(16, 185, 129, 0.28)',
      buttonBg: 'linear-gradient(180deg, #34d399 0%, #10b981 48%, #047857 100%)',
      icon: <Smartphone size={42} strokeWidth={2.3} className="text-emerald-300" />,
      stepsTitle: 'تثبيت حزمة أندرويد (Android)',
      steps: [
        <>افتح هذا الرابط في متصفح <strong>Google Chrome</strong> على هاتفك.</>,
        <>اضغط على زر القائمة <strong>(⋮)</strong> أعلى يمين أو يسار المتصفح.</>,
        <>اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</>,
        <>بعد التثبيت، افتح أيقونة <strong>ملوك الأعماق</strong> من الشاشة الرئيسية لتعمل اللعبة مباشرة.</>,
      ],
    },
    {
      id: 'ios',
      title: 'حزمة آيفون وآيباد',
      subtitle: 'أجهزة iPhone و iPad بنظام iOS',
      formatLabel: IOS_PACKAGE_URL ? 'متجر التطبيقات / TestFlight' : 'تطبيق iOS مستقل',
      externalUrl: IOS_PACKAGE_URL,
      actionLabel: IOS_PACKAGE_URL ? 'تحميل حزمة آيفون' : 'تثبيت حزمة آيفون',
      accentBorder: '#60a5fa',
      accentGlow: 'rgba(59, 130, 246, 0.28)',
      buttonBg: 'linear-gradient(180deg, #60a5fa 0%, #2563eb 48%, #1d4ed8 100%)',
      icon: <Smartphone size={42} strokeWidth={2.3} className="text-sky-300" />,
      stepsTitle: 'تثبيت حزمة آيفون وآيباد (iOS)',
      steps: [
        <>افتح هذا الرابط باستخدام متصفح <strong>Safari</strong> الرسمي على جهازك.</>,
        <span className="inline-flex items-center gap-2 flex-wrap">
          <span>اضغط على زر المشاركة</span>
          <span className="inline-flex items-center justify-center rounded-md border border-sky-400/60 bg-sky-500/20 px-2 py-0.5 text-sky-200">
            <Share size={18} />
          </span>
          <span>في شريط المتصفح.</span>
        </span>,
        <>مرر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط <strong>«إضافة»</strong>.</>,
        <>افتح أيقونة <strong>ملوك الأعماق</strong> من شاشتك الرئيسية لتبدأ اللعبة فوراً بدون متصفح.</>,
      ],
    },
    {
      id: 'desktop',
      title: 'حزمة الكمبيوتر',
      subtitle: 'أجهزة Windows و macOS و Linux',
      formatLabel: DESKTOP_PACKAGE_URL ? 'مثبّت سطح مكتب مباشر' : 'برنامج سطح مكتب مستقل',
      externalUrl: DESKTOP_PACKAGE_URL,
      actionLabel: DESKTOP_PACKAGE_URL ? 'تنزيل حزمة الكمبيوتر' : 'تثبيت حزمة الكمبيوتر',
      accentBorder: '#facc15',
      accentGlow: 'rgba(250, 204, 21, 0.26)',
      buttonBg: 'linear-gradient(180deg, #fde047 0%, #eab308 48%, #b45309 100%)',
      icon: <Monitor size={42} strokeWidth={2.3} className="text-amber-300" />,
      stepsTitle: 'تثبيت حزمة الكمبيوتر (PC / Mac)',
      steps: [
        <>افتح الرابط في متصفح <strong>Chrome</strong> أو <strong>Microsoft Edge</strong>.</>,
        <>اضغط على أيقونة التثبيت الموجودة داخل شريط العنوان أعلى الشاشة.</>,
        <>أو افتح قائمة المتصفح <strong>(⋮)</strong> واختر <strong>«تثبيت ملوك الأعماق»</strong>.</>,
        <>شغّل أيقونة <strong>ملوك الأعماق</strong> من سطح المكتب لتعمل كبرنامج مستقل تماماً.</>,
      ],
    },
  ];

  const handleSelectPackage = async (pkg: PackageMeta) => {
    if (pkg.externalUrl) {
      const link = document.createElement('a');
      link.href = pkg.externalUrl;
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    if ((pkg.id === 'android' || pkg.id === 'desktop') && isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        setInstallDoneFor(pkg.id);
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }

    setGuidePlatform(pkg.id);
  };

  const activeGuide = packages.find((p) => p.id === guidePlatform) || null;

  return (
    <div
      dir="rtl"
      className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden font-['Cairo',_sans-serif] text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 12%, rgba(14, 116, 144, 0.38) 0%, rgba(7, 25, 52, 0.96) 44%, #030914 100%)',
      }}
    >
      {/* Subtle atmospheric ocean backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage: 'url("/backgrounds/harbor_main.webp")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(6px) saturate(1.1)',
        }}
      />

      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-[980px] flex-col items-center justify-between px-8 py-12">
        {/* Header / Brand Identity */}
        <header className="flex flex-col items-center text-center">
          <div
            className="mb-5 overflow-hidden rounded-[34px] border-[4px] border-[#facc15] bg-[#062044]"
            style={{
              width: '148px',
              height: '148px',
              boxShadow:
                '0 18px 46px rgba(0,0,0,0.75), 0 0 36px rgba(250,204,21,0.32)',
            }}
          >
            <img
              src="/icon-512.png"
              alt="شعار لعبة ملوك الأعماق"
              width={148}
              height={148}
              className="h-full w-full object-cover"
            />
          </div>

          <h1
            className="m-0 text-[52px] font-black tracking-tight text-[#fef08a] leading-tight"
            style={{
              textShadow: '0 4px 18px rgba(0,0,0,0.85), 0 0 24px rgba(250,204,21,0.28)',
            }}
          >
            ملوك الأعماق
          </h1>

          <p className="m-0 mt-3 max-w-[700px] text-[24px] font-bold leading-relaxed text-sky-100/95">
            اللعبة متاحة عبر التطبيق المثبّت فقط. اختر الحزمة المناسبة لجهازك لتثبيت اللعبة وتشغيلها مباشرة بدون متصفح.
          </p>
        </header>

        {/* Installed confirmation state */}
        {installDoneFor && (
          <div className="my-8 flex w-full max-w-[740px] flex-col items-center rounded-[26px] border-[3px] border-emerald-400 bg-emerald-950/90 p-8 text-center shadow-2xl">
            <CheckCircle2 size={56} className="mb-3 text-emerald-400" />
            <h2 className="m-0 text-[32px] font-black text-emerald-200">
              تم تثبيت تطبيق ملوك الأعماق بنجاح
            </h2>
            <p className="m-0 mt-3 text-[22px] font-semibold text-emerald-100/90 leading-relaxed">
              أغلق هذا المتصفح الآن، ثم افتح أيقونة <strong>ملوك الأعماق</strong> من الشاشة الرئيسية أو سطح المكتب لتبدأ اللعب فوراً.
            </p>
          </div>
        )}

        {/* 3 Official Package Cards */}
        <section
          aria-label="حزم تثبيت ملوك الأعماق"
          className="my-10 grid w-full grid-cols-3 gap-6"
        >
          {packages.map((pkg) => {
            const isRecommended = platform === pkg.id;
            const isDarkBtnText = pkg.id === 'desktop';
            return (
              <article
                key={pkg.id}
                className="relative flex flex-col items-center justify-between rounded-[28px] border-[3px] p-7 text-center transition-transform duration-200 hover:-translate-y-1"
                style={{
                  borderColor: isRecommended ? pkg.accentBorder : 'rgba(148, 163, 184, 0.35)',
                  background:
                    'linear-gradient(180deg, rgba(10, 29, 58, 0.94) 0%, rgba(4, 14, 30, 0.97) 100%)',
                  boxShadow: isRecommended
                    ? `0 20px 44px rgba(0,0,0,0.75), 0 0 28px ${pkg.accentGlow}`
                    : '0 16px 36px rgba(0,0,0,0.65)',
                }}
              >
                {isRecommended && (
                  <div
                    className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-4 py-1 text-[16px] font-black text-[#071324] rounded-lg"
                    style={{
                      background: pkg.accentBorder,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                    }}
                  >
                    موصى بها لجهازك
                  </div>
                )}

                <div className="flex flex-col items-center pt-2">
                  <div
                    className="mb-4 flex h-[86px] w-[86px] items-center justify-center rounded-2xl border-2 bg-[#061830]"
                    style={{ borderColor: `${pkg.accentBorder}88` }}
                  >
                    {pkg.icon}
                  </div>

                  <h2 className="m-0 text-[28px] font-black text-white leading-snug">
                    {pkg.title}
                  </h2>

                  <p className="m-0 mt-2 text-[18px] font-semibold text-sky-200/85 leading-snug">
                    {pkg.subtitle}
                  </p>

                  <p className="m-0 mt-3 text-[16px] font-bold text-[#fde68a]">
                    {pkg.formatLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPackage(pkg)}
                  className={`mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-white/40 px-4 py-4 text-[21px] font-black transition-all hover:brightness-110 active:scale-[0.97] cursor-pointer ${
                    isDarkBtnText ? 'text-[#140d02]' : 'text-white'
                  }`}
                  style={{
                    background: pkg.buttonBg,
                    boxShadow: '0 8px 20px rgba(0,0,0,0.55)',
                  }}
                >
                  {pkg.externalUrl ? <ExternalLink size={22} /> : <Download size={22} />}
                  <span>{pkg.actionLabel}</span>
                </button>
              </article>
            );
          })}
        </section>

        {/* Bottom Guarantee Note */}
        <footer className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center justify-center gap-2.5 text-[19px] font-bold text-emerald-300">
            <ShieldCheck size={24} className="shrink-0" />
            <span>
              بعد تثبيت أي حزمة وفتح أيقونة اللعبة من جهازك ستعمل مباشرة بملء الشاشة
            </span>
          </div>
          <p className="m-0 text-[16px] font-semibold text-slate-300/80">
            جميع الحزم مجانية وتُحدّث تلقائياً عند كل دخول إلى اللعبة
          </p>
        </footer>
      </main>

      {/* Step-by-step installation guide modal for selected package */}
      {activeGuide && (
        <div
          dir="rtl"
          onClick={() => setGuidePlatform(null)}
          className="fixed inset-0 z-[100090] flex items-center justify-center bg-black/82 p-6 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[680px] rounded-[28px] border-[3px] border-[#facc15] bg-gradient-to-b from-[#0d2240] via-[#08172b] to-[#030b17] p-8 text-white shadow-[0_24px_70px_rgba(0,0,0,0.92)]"
          >
            <button
              type="button"
              onClick={() => setGuidePlatform(null)}
              aria-label="إغلاق"
              className="absolute top-5 left-5 flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X size={26} />
            </button>

            <div className="mb-5 flex items-center gap-4">
              <div
                className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-2xl border-2 bg-[#061830]"
                style={{ borderColor: activeGuide.accentBorder }}
              >
                {activeGuide.icon}
              </div>
              <div>
                <h3 className="m-0 text-[30px] font-black text-[#fde047]">
                  {activeGuide.stepsTitle}
                </h3>
                <p className="m-0 mt-1 text-[18px] font-semibold text-sky-200/90">
                  خطوات التثبيت لتشغيل اللعبة خارج المتصفح
                </p>
              </div>
            </div>

            <ol className="m-0 space-y-3 rounded-2xl border border-sky-500/35 bg-[#051224] p-6 text-[21px] leading-relaxed text-slate-100 list-none">
              {activeGuide.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span
                    className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[17px] font-black text-[#071324]"
                    style={{ background: activeGuide.accentBorder }}
                  >
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            {(activeGuide.id === 'android' || activeGuide.id === 'desktop') && isInstallable && (
              <button
                type="button"
                onClick={async () => {
                  const outcome = await install();
                  if (outcome === 'accepted') {
                    setInstallDoneFor(activeGuide.id);
                    setGuidePlatform(null);
                  }
                }}
                className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#fef08a] bg-gradient-to-b from-[#34d399] to-[#047857] py-4 text-[23px] font-black text-white shadow-xl hover:brightness-110 cursor-pointer"
              >
                <Download size={26} />
                <span>تثبيت الحزمة الآن</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGuidePlatform(null)}
              className="mt-4 w-full rounded-xl border border-amber-400/40 bg-white/10 py-3.5 text-[20px] font-bold text-[#fde68a] hover:bg-white/15 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppDownloadGate;
