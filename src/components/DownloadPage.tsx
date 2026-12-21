import React, { useState } from 'react';
import {
  Anchor,
  ChevronDown,
  Download,
  ExternalLink,
  Gamepad2,
  Monitor,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import {
  ANDROID_APK_URL,
  WINDOWS_APP_URL,
  sanitizeDownloadUrl,
} from '../config/downloads';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadPageProps {
  onPlayNow: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'كيف أثبّت اللعبة على أندرويد إذا ظهر تحذير «المصدر غير معروف»؟',
    a: 'هذا التحذير طبيعي عند تنزيل أي ملف APK من خارج متجر Google Play. بعد اكتمال التحميل اضغط على الملف ← اختر «الإعدادات» ← فعّل «السماح من هذا المصدر» للمتصفح الذي استخدمته ← ثم عد واضغط «تثبيت». إذا لم يتوفر ملف APK حالياً يمكنك التثبيت مباشرة عبر زر تثبيت التطبيق من متصفح Chrome.',
  },
  {
    q: 'هل لعبة ملوك الأعماق مجانية وتعمل أونلاين؟',
    a: 'نعم، اللعبة مجانية بالكامل للتحميل واللعب، وتعمل أونلاين في الوقت الفعلي مع لاعبين حقيقيين لحفظ تقدمك وسفنك وقبيلتك بأمان على السحابة من أي جهاز.',
  },
  {
    q: 'كيف أثبّت اللعبة على آيفون أو آيباد بدون App Store؟',
    a: 'افتح هذه الصفحة عبر متصفح Safari ثم اضغط على زر المشاركة في الشريط السفلي واختر «إضافة إلى الشاشة الرئيسية»، لتظهر أيقونة «ملوك الأعماق» كتطبيق مستقل بملء الشاشة.',
  },
  {
    q: 'هل يمكنني اللعب مباشرة من المتصفح دون تحميل؟',
    a: 'بالتأكيد! اضغط على زر «العب الآن مباشرة من المتصفح» في الأعلى للانتقال فوراً إلى الميناء وبدء اللعب بحسابك.',
  },
];

export const DownloadPage: React.FC<DownloadPageProps> = ({ onPlayNow }) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showBrowserInstallGuide, setShowBrowserInstallGuide] = useState<'android' | 'desktop' | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [installSuccessMsg, setInstallSuccessMsg] = useState('');

  const safeAndroidUrl = sanitizeDownloadUrl(ANDROID_APK_URL);
  const safeWindowsUrl = sanitizeDownloadUrl(WINDOWS_APP_URL);

  const handleTriggerPwaInstall = async (target: 'android' | 'desktop') => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        setInstallSuccessMsg('تم تثبيت تطبيق ملوك الأعماق بنجاح! يمكنك فتحه الآن من جهازك.');
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }
    setShowBrowserInstallGuide(target);
  };

  return (
    <div
      dir="rtl"
      className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden font-['Cairo',_sans-serif] text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 0%, rgba(14, 116, 144, 0.42) 0%, rgba(7, 25, 52, 0.96) 42%, #030914 100%)',
      }}
    >
      {/* Subtle atmospheric ocean backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-18"
        style={{
          backgroundImage: 'url("/backgrounds/harbor_main.webp")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(7px) saturate(1.1)',
        }}
      />

      <main className="relative z-10 mx-auto flex min-h-full w-full max-w-[980px] flex-col px-7 py-10">
        {/* ==================== HERO SECTION ==================== */}
        <header className="flex flex-col items-center text-center">
          <div
            className="mb-5 overflow-hidden rounded-[32px] border-[4px] border-[#facc15] bg-[#062044]"
            style={{
              width: '132px',
              height: '132px',
              boxShadow: '0 16px 42px rgba(0,0,0,0.75), 0 0 32px rgba(250,204,21,0.32)',
            }}
          >
            <img
              src="/icon-512.png"
              alt="شعار لعبة ملوك الأعماق"
              width={132}
              height={132}
              className="h-full w-full object-cover"
            />
          </div>

          <h1
            className="m-0 text-[44px] font-black leading-tight text-[#fef08a]"
            style={{
              textShadow: '0 4px 18px rgba(0,0,0,0.85), 0 0 22px rgba(250,204,21,0.25)',
            }}
          >
            ملوك الأعماق — لعبة استراتيجية بحرية
          </h1>

          <p className="m-0 mt-3 max-w-[740px] text-[22px] font-bold leading-relaxed text-sky-100/95">
            ابنِ ميناءك الخاص، اصطد أندر الأسماك، طوّر أسطولك من السفن والغواصات، وانضم إلى أقوى القبائل في معارك بحرية مباشرة مع لاعبين حقيقيين.
          </p>

          {/* Primary Play-Now CTA */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onPlayNow}
              className="flex items-center justify-center gap-3 rounded-2xl border-[3px] border-[#fef08a] px-9 py-4 text-[24px] font-black text-[#140d02] transition-transform hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
              style={{
                background: 'linear-gradient(180deg, #fef08a 0%, #facc15 48%, #d97706 100%)',
                boxShadow:
                  '0 12px 30px rgba(0,0,0,0.65), 0 0 24px rgba(250,204,21,0.38), inset 0 2px 0 rgba(255,255,255,0.8)',
              }}
            >
              <Gamepad2 size={30} strokeWidth={2.5} />
              <span>العب الآن مباشرة من المتصفح</span>
            </button>
          </div>

          {/* Quick Trust Highlights */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-7 text-[18px] font-bold text-sky-200/90">
            <span className="flex items-center gap-2">
              <Sparkles size={20} className="text-amber-300" />
              <span>مجانية 100%</span>
            </span>
            <span className="flex items-center gap-2">
              <Wifi size={20} className="text-emerald-300" />
              <span>تعمل أونلاين</span>
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-sky-300" />
              <span>حفظ سحابي آمن لحسابك</span>
            </span>
          </div>

          {installSuccessMsg && (
            <div className="mt-5 rounded-2xl border-2 border-emerald-400 bg-emerald-950/90 px-6 py-3 text-[20px] font-black text-emerald-200 shadow-lg">
              {installSuccessMsg}
            </div>
          )}
        </header>

        {/* ==================== 3 APP PACKAGE CARDS ==================== */}
        <section
          aria-label="حزم تحميل لعبة ملوك الأعماق"
          className="mt-10 grid w-full grid-cols-3 gap-5"
        >
          {/* Card 1: Android APK */}
          <article
            className="relative flex flex-col items-center justify-between rounded-[26px] border-[3px] p-6 text-center transition-transform duration-200 hover:-translate-y-1"
            style={{
              borderColor: platform === 'android' ? '#34d399' : 'rgba(52, 211, 153, 0.45)',
              background:
                'linear-gradient(180deg, rgba(10, 32, 58, 0.94) 0%, rgba(4, 14, 29, 0.97) 100%)',
              boxShadow:
                platform === 'android'
                  ? '0 20px 44px rgba(0,0,0,0.75), 0 0 26px rgba(16,185,129,0.28)'
                  : '0 14px 32px rgba(0,0,0,0.65)',
            }}
          >
            {platform === 'android' && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-emerald-400 px-3.5 py-0.5 text-[15px] font-black text-[#041b13] shadow">
                مناسب لجهازك
              </div>
            )}

            <div className="flex flex-col items-center pt-1">
              <div className="mb-4 flex h-[78px] w-[78px] items-center justify-center rounded-2xl border-2 border-emerald-400/60 bg-[#061830]">
                <Smartphone size={40} strokeWidth={2.3} className="text-emerald-300" />
              </div>
              <h2 className="m-0 text-[26px] font-black text-white">أندرويد (Android APK)</h2>
              <p className="m-0 mt-2 text-[17px] font-semibold text-sky-200/85">
                {safeAndroidUrl
                  ? 'ملف تثبيت مباشر لجميع هواتف أندرويد.'
                  : 'ملف APK قريباً — يمكنك التثبيت المؤقت فوراً عبر المتصفح.'}
              </p>
            </div>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              {safeAndroidUrl ? (
                <a
                  href={safeAndroidUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200/60 px-4 py-3.5 text-[20px] font-black text-white no-underline transition hover:brightness-110 active:scale-[0.97]"
                  style={{
                    background: 'linear-gradient(180deg, #34d399 0%, #10b981 48%, #047857 100%)',
                    boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
                  }}
                >
                  <Download size={22} />
                  <span>تحميل APK</span>
                  <ExternalLink size={17} />
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    disabled
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-600/70 bg-slate-800/80 px-4 py-3 text-[19px] font-black text-slate-300 cursor-not-allowed"
                  >
                    <span>تحميل APK (قريباً)</span>
                  </button>
                  {!isInstalled && (
                    <button
                      type="button"
                      onClick={() => handleTriggerPwaInstall('android')}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-300/70 px-4 py-3 text-[19px] font-black text-white transition hover:brightness-110 active:scale-[0.97] cursor-pointer"
                      style={{
                        background: 'linear-gradient(180deg, #34d399 0%, #059669 100%)',
                        boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
                      }}
                    >
                      <Download size={20} />
                      <span>تثبيت مؤقت (PWA)</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </article>

          {/* Card 2: Windows PC */}
          <article
            className="relative flex flex-col items-center justify-between rounded-[26px] border-[3px] p-6 text-center transition-transform duration-200 hover:-translate-y-1"
            style={{
              borderColor: platform === 'desktop' ? '#facc15' : 'rgba(250, 204, 21, 0.45)',
              background:
                'linear-gradient(180deg, rgba(10, 32, 58, 0.94) 0%, rgba(4, 14, 29, 0.97) 100%)',
              boxShadow:
                platform === 'desktop'
                  ? '0 20px 44px rgba(0,0,0,0.75), 0 0 26px rgba(250,204,21,0.26)'
                  : '0 14px 32px rgba(0,0,0,0.65)',
            }}
          >
            {platform === 'desktop' && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-amber-300 px-3.5 py-0.5 text-[15px] font-black text-[#181002] shadow">
                مناسب لجهازك
              </div>
            )}

            <div className="flex flex-col items-center pt-1">
              <div className="mb-4 flex h-[78px] w-[78px] items-center justify-center rounded-2xl border-2 border-amber-300/60 bg-[#061830]">
                <Monitor size={40} strokeWidth={2.3} className="text-amber-300" />
              </div>
              <h2 className="m-0 text-[26px] font-black text-white">الكمبيوتر (Windows PC)</h2>
              <p className="m-0 mt-2 text-[17px] font-semibold text-sky-200/85">
                {safeWindowsUrl
                  ? 'مثبّت رسمي لنظام Windows مع أيقونة على سطح المكتب.'
                  : 'ثبّت اللعبة كبرنامج مستقل على سطح المكتب عبر Chrome أو Edge.'}
              </p>
            </div>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              {safeWindowsUrl ? (
                <a
                  href={safeWindowsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-amber-100/70 px-4 py-3.5 text-[20px] font-black text-[#140d02] no-underline transition hover:brightness-110 active:scale-[0.97]"
                  style={{
                    background: 'linear-gradient(180deg, #fde047 0%, #eab308 48%, #b45309 100%)',
                    boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
                  }}
                >
                  <Download size={22} />
                  <span>تحميل للكمبيوتر</span>
                  <ExternalLink size={17} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleTriggerPwaInstall('desktop')}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-amber-100/70 px-4 py-3.5 text-[19px] font-black text-[#140d02] transition hover:brightness-110 active:scale-[0.97] cursor-pointer"
                  style={{
                    background: 'linear-gradient(180deg, #fde047 0%, #eab308 48%, #b45309 100%)',
                    boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
                  }}
                >
                  <Download size={21} />
                  <span>{isInstallable ? 'تحميل للكمبيوتر' : 'تثبيت التطبيق عبر المتصفح'}</span>
                </button>
              )}
            </div>
          </article>

          {/* Card 3: iPhone & iPad (iOS) */}
          <article
            className="relative flex flex-col items-center justify-between rounded-[26px] border-[3px] p-6 text-center transition-transform duration-200 hover:-translate-y-1"
            style={{
              borderColor: platform === 'ios' ? '#60a5fa' : 'rgba(96, 165, 250, 0.45)',
              background:
                'linear-gradient(180deg, rgba(10, 32, 58, 0.94) 0%, rgba(4, 14, 29, 0.97) 100%)',
              boxShadow:
                platform === 'ios'
                  ? '0 20px 44px rgba(0,0,0,0.75), 0 0 26px rgba(59,130,246,0.28)'
                  : '0 14px 32px rgba(0,0,0,0.65)',
            }}
          >
            {platform === 'ios' && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-sky-400 px-3.5 py-0.5 text-[15px] font-black text-[#041428] shadow">
                مناسب لجهازك
              </div>
            )}

            <div className="flex flex-col items-center pt-1">
              <div className="mb-4 flex h-[78px] w-[78px] items-center justify-center rounded-2xl border-2 border-sky-400/60 bg-[#061830]">
                <Smartphone size={40} strokeWidth={2.3} className="text-sky-300" />
              </div>
              <h2 className="m-0 text-[26px] font-black text-white">آيفون وآيباد (iOS)</h2>
              <p className="m-0 mt-2 text-[17px] font-semibold text-sky-200/85">
                إضافة مباشرة على الشاشة الرئيسية لتعمل كتطبيق كامل عبر Safari.
              </p>
            </div>

            <div className="mt-6 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-sky-200/60 px-4 py-3.5 text-[20px] font-black text-white transition hover:brightness-110 active:scale-[0.97] cursor-pointer"
                style={{
                  background: 'linear-gradient(180deg, #60a5fa 0%, #2563eb 48%, #1d4ed8 100%)',
                  boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
                }}
              >
                <Share size={21} />
                <span>تثبيت على آيفون</span>
              </button>
            </div>
          </article>
        </section>

        {/* ==================== FAQ SECTION ==================== */}
        <section
          aria-label="الأسئلة الشائعة"
          className="mt-10 w-full rounded-[26px] border-2 border-sky-500/35 bg-[#061529]/90 p-7 shadow-2xl"
        >
          <div className="mb-4 flex items-center gap-3">
            <Anchor size={28} className="text-[#facc15]" />
            <h2 className="m-0 text-[28px] font-black text-[#fef08a]">الأسئلة الشائعة</h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-sky-600/35 bg-[#091d36]/90"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right text-[21px] font-black text-white hover:bg-white/5 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={24}
                      className={`shrink-0 text-amber-300 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-sky-500/20 px-5 py-4 text-[19px] font-semibold leading-relaxed text-sky-100/90">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <footer className="mt-8 pb-4 text-center text-[16px] font-semibold text-slate-400">
          جميع الحقوق محفوظة © ملوك الأعماق
        </footer>
      </main>

      {/* ==================== iOS GUIDE MODAL ==================== */}
      {showIOSGuide && (
        <div
          dir="rtl"
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-[100090] flex items-center justify-center bg-black/82 p-6 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[620px] rounded-[28px] border-[3px] border-[#60a5fa] bg-gradient-to-b from-[#0d2240] via-[#08172b] to-[#030b17] p-8 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="إغلاق"
              className="absolute top-5 left-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X size={24} />
            </button>

            <h3 className="m-0 mb-4 text-[29px] font-black text-[#fde047]">
              تثبيت «ملوك الأعماق» على آيفون وآيباد
            </h3>

            <ol className="m-0 list-none space-y-3.5 rounded-2xl border border-sky-500/35 bg-[#051224] p-5 text-[21px] leading-relaxed text-slate-100">
              <li className="flex items-start gap-3">
                <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400 text-[17px] font-black text-[#041428]">
                  1
                </span>
                <span>افتح هذه الصفحة في متصفح <strong>Safari</strong>.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400 text-[17px] font-black text-[#041428]">
                  2
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <span>اضغط على زر <strong>مشاركة</strong></span>
                  <span className="inline-flex items-center justify-center rounded-md border border-sky-400/60 bg-sky-500/20 px-2 py-0.5 text-sky-200">
                    <Share size={18} />
                  </span>
                  <span>أسفل المتصفح.</span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400 text-[17px] font-black text-[#041428]">
                  3
                </span>
                <span>اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط <strong>«إضافة»</strong>.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl border border-sky-300/40 bg-white/10 py-3.5 text-[20px] font-bold text-white hover:bg-white/15 cursor-pointer"
            >
              حسناً، فهمت
            </button>
          </div>
        </div>
      )}

      {/* ==================== CHROMIUM PWA FALLBACK GUIDE MODAL ==================== */}
      {showBrowserInstallGuide && (
        <div
          dir="rtl"
          onClick={() => setShowBrowserInstallGuide(null)}
          className="fixed inset-0 z-[100090] flex items-center justify-center bg-black/82 p-6 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[620px] rounded-[28px] border-[3px] border-[#facc15] bg-gradient-to-b from-[#0d2240] via-[#08172b] to-[#030b17] p-8 text-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setShowBrowserInstallGuide(null)}
              aria-label="إغلاق"
              className="absolute top-5 left-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X size={24} />
            </button>

            <h3 className="m-0 mb-4 text-[29px] font-black text-[#fde047]">
              {showBrowserInstallGuide === 'android'
                ? 'تثبيت اللعبة عبر المتصفح (أندرويد)'
                : 'تثبيت اللعبة على الكمبيوتر (PWA)'}
            </h3>

            <ol className="m-0 list-none space-y-3.5 rounded-2xl border border-amber-400/30 bg-[#051224] p-5 text-[21px] leading-relaxed text-slate-100">
              {showBrowserInstallGuide === 'android' ? (
                <>
                  <li>1. افتح الرابط في متصفح <strong>Google Chrome</strong>.</li>
                  <li>2. اضغط على القائمة <strong>(⋮)</strong> أعلى المتصفح.</li>
                  <li>3. اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li>
                </>
              ) : (
                <>
                  <li>1. افتح الرابط في متصفح <strong>Chrome</strong> أو <strong>Microsoft Edge</strong>.</li>
                  <li>2. اضغط على أيقونة التثبيت الموجودة داخل شريط العنوان.</li>
                  <li>3. أو من القائمة <strong>(⋮)</strong> اختر <strong>«تثبيت ملوك الأعماق»</strong>.</li>
                </>
              )}
            </ol>

            <button
              type="button"
              onClick={() => setShowBrowserInstallGuide(null)}
              className="mt-5 w-full rounded-xl border border-amber-300/40 bg-white/10 py-3.5 text-[20px] font-bold text-[#fde68a] hover:bg-white/15 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DownloadPage;
