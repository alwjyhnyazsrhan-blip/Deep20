import React, { useState } from 'react';
import { ChevronDown, Download, Share, X } from 'lucide-react';
import heroSceneImg from '../assets/images/landing_hero_scene_1797870644180.jpg';
import oceanMidImg from '../assets/images/landing_ocean_mid_1797870649553.jpg';
import footerTreasureImg from '../assets/images/landing_footer_treasure_1797870644873.jpg';
import {
  ANDROID_APK_URL,
  WINDOWS_APP_URL,
  sanitizeDownloadUrl,
} from '../config/downloads';
import { usePWAInstall } from '../hooks/usePWAInstall';

const FAQ_ITEMS = [
  {
    q: 'كيف أبدأ اللعب على أندرويد إذا ظهر تحذير بالمصدر غير معروف؟',
    a: 'هذا التحذير طبيعي عند تثبيت ملف APK من خارج متجر Google Play. بعد اكتمال التحميل افتح الملف ← اضغط «الإعدادات» ← فعّل «السماح من هذا المصدر» للمتصفح ← ثم عد واضغط «تثبيت». وإذا لم يتوفر ملف APK حالياً يمكنك التثبيت مباشرة عبر زر «تثبيت عبر (PWA)».',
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
    q: 'أين أفتح اللعبة بعد التثبيت؟',
    a: 'بعد تثبيت أي حزمة (أندرويد أو Windows أو آيفون)، أغلق المتصفح وافتح أيقونة «ملوك الأعماق» مباشرة من الشاشة الرئيسية أو سطح المكتب لتعمل اللعبة فوراً بملء الشاشة.',
  },
];

/* ==================== PLATFORM ICONS (Crisp Multi-Gradient SVGs) ==================== */

const AndroidMascotIcon: React.FC = () => (
  <svg
    viewBox="0 0 120 120"
    width={88}
    height={88}
    aria-hidden="true"
    className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
  >
    <defs>
      <linearGradient id="androidBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#d9f99d" />
        <stop offset="28%" stopColor="#a3e635" />
        <stop offset="72%" stopColor="#65a30d" />
        <stop offset="100%" stopColor="#3f6212" />
      </linearGradient>
    </defs>
    {/* Antennas */}
    <path d="M40 24 L31 11" stroke="url(#androidBodyGrad)" strokeWidth="5.5" strokeLinecap="round" />
    <path d="M80 24 L89 11" stroke="url(#androidBodyGrad)" strokeWidth="5.5" strokeLinecap="round" />
    {/* Head */}
    <path
      d="M32 45 C32 25 88 25 88 45 L88 47 L32 47 Z"
      fill="url(#androidBodyGrad)"
    />
    {/* Eyes */}
    <circle cx="46" cy="36" r="4.2" fill="#032114" />
    <circle cx="74" cy="36" r="4.2" fill="#032114" />
    <circle cx="47.2" cy="34.8" r="1.3" fill="#ecfccb" />
    <circle cx="75.2" cy="34.8" r="1.3" fill="#ecfccb" />
    {/* Torso */}
    <path
      d="M32 52 L88 52 L88 86 C88 91 84 95 79 95 L41 95 C36 95 32 91 32 86 Z"
      fill="url(#androidBodyGrad)"
    />
    {/* Arms */}
    <rect x="15" y="51" width="12" height="34" rx="6" fill="url(#androidBodyGrad)" />
    <rect x="93" y="51" width="12" height="34" rx="6" fill="url(#androidBodyGrad)" />
    {/* Legs */}
    <rect x="43" y="90" width="12" height="22" rx="6" fill="url(#androidBodyGrad)" />
    <rect x="65" y="90" width="12" height="22" rx="6" fill="url(#androidBodyGrad)" />
  </svg>
);

const WindowsFlagIcon: React.FC = () => (
  <svg
    viewBox="0 0 120 120"
    width={88}
    height={88}
    aria-hidden="true"
    className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
  >
    <defs>
      <linearGradient id="winRed" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ff8a5b" />
        <stop offset="55%" stopColor="#ef4444" />
        <stop offset="100%" stopColor="#b91c1c" />
      </linearGradient>
      <linearGradient id="winGreen" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#bef264" />
        <stop offset="55%" stopColor="#84cc16" />
        <stop offset="100%" stopColor="#4d7c0f" />
      </linearGradient>
      <linearGradient id="winBlue" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#7dd3fc" />
        <stop offset="55%" stopColor="#0ea5e9" />
        <stop offset="100%" stopColor="#0369a1" />
      </linearGradient>
      <linearGradient id="winYellow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="55%" stopColor="#facc15" />
        <stop offset="100%" stopColor="#ca8a04" />
      </linearGradient>
    </defs>
    {/* Top-left Red Pane */}
    <path d="M18 28 C32 20 48 18 62 24 L54 57 C41 51 25 53 10 61 Z" fill="url(#winRed)" />
    {/* Top-right Green Pane */}
    <path d="M68 27 C82 34 97 34 111 26 L103 59 C89 67 74 67 60 60 Z" fill="url(#winGreen)" />
    {/* Bottom-left Blue Pane */}
    <path d="M9 68 C24 60 39 58 53 64 L45 97 C31 91 16 93 2 101 Z" fill="url(#winBlue)" transform="translate(5 0)" />
    {/* Bottom-right Yellow Pane */}
    <path d="M58 67 C72 74 87 74 102 66 L94 99 C79 107 64 107 50 100 Z" fill="url(#winYellow)" transform="translate(5 0)" />
  </svg>
);

const AppleChromeIcon: React.FC = () => (
  <svg
    viewBox="0 0 120 120"
    width={88}
    height={88}
    aria-hidden="true"
    className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
  >
    <defs>
      <linearGradient id="appleSilver" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="32%" stopColor="#e2e8f0" />
        <stop offset="62%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#f8fafc" />
      </linearGradient>
    </defs>
    {/* Leaf */}
    <path
      d="M61 32 C61 19 71 10 83 10 C84 22 74 33 61 32 Z"
      fill="url(#appleSilver)"
    />
    {/* Apple body */}
    <path
      d="M89.5 64.5 C89.3 51.8 99.8 45.6 100.3 45.3 C94.4 36.7 85.2 35.5 82 35.4 C74.3 34.6 66.8 40 62.9 40 C58.9 40 52.8 35.5 46.3 35.6 C37.8 35.7 29.9 40.6 25.6 48.2 C16.6 63.8 23.3 86.9 32 99.5 C36.3 105.7 41.4 112.6 48.1 112.3 C54.6 112 57.1 108.1 65 108.1 C72.8 108.1 75.1 112.3 81.9 112.2 C88.9 112.1 93.3 106 97.5 99.8 C102.5 92.6 104.5 85.6 104.6 85.2 C104.4 85.1 89.7 79.4 89.5 64.5 Z"
      fill="url(#appleSilver)"
    />
  </svg>
);

/* ==================== ORNATE GOLD DIAMOND FINIAL ==================== */
const GoldFinial: React.FC<{ side: 'left' | 'right' }> = ({ side }) => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 36 28"
      width={30}
      height={24}
      aria-hidden="true"
      className={`shrink-0 ${side === 'left' ? '-scale-x-100' : ''}`}
      style={{ filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.85))' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff7b2" />
          <stop offset="48%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      <path
        d="M2 14 L13 4 L21 14 L13 24 Z M21 14 L34 10 L30 14 L34 18 Z"
        fill={`url(#${gradId})`}
        stroke="#451a03"
        strokeWidth="1.2"
      />
    </svg>
  );
};

const NOTCHED_CLIP =
  'polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)';

const NOTCHED_CLIP_INNER =
  'polygon(13px 0, calc(100% - 13px) 0, 100% 13px, 100% calc(100% - 13px), calc(100% - 13px) 100%, 13px 100%, 0 calc(100% - 13px), 0 13px)';

export const DownloadPage: React.FC = () => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showBrowserInstallGuide, setShowBrowserInstallGuide] = useState<'android' | 'desktop' | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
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
      className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#020f24] font-['Cairo',_'Changa',_sans-serif] text-white"
    >
      {/* ==================== FULL-PAGE STORMY OCEAN CANVAS ==================== */}
      <div className="relative w-full min-h-full bg-[#02122b]">
        {/* Middle Ocean Layer (fixed-feel painted backdrop behind cards & FAQ) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `url("${oceanMidImg}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 42%',
            backgroundRepeat: 'no-repeat',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,14,34,0.35) 0%, rgba(3,20,48,0.48) 46%, rgba(2,14,32,0.72) 78%, rgba(2,10,24,0.92) 100%)',
          }}
        />

        {/* ==================== TOP HERO SCENE (Crowned Skull, Twin Ships, Full Moon, Kraken) ==================== */}
        <header className="relative w-full overflow-hidden">
          <div className="relative mx-auto w-full max-w-[1024px]">
            <img
              src={heroSceneImg}
              alt="ملوك الأعماق — معركة القراصنة في البحار العاصفة"
              referrerPolicy="no-referrer"
              className="block h-auto w-full"
            />
            {/* Smooth bottom seam fade into ocean backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[190px]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(2,18,43,0) 0%, rgba(2,18,43,0.68) 65%, rgba(2,18,43,0.98) 100%)',
              }}
            />
            {/* Seamless left & right blends for wide desktop monitors */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[90px]"
              style={{
                background: 'linear-gradient(90deg, rgba(2,18,43,0.95) 0%, rgba(2,18,43,0) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[90px]"
              style={{
                background: 'linear-gradient(270deg, rgba(2,18,43,0.95) 0%, rgba(2,18,43,0) 100%)',
              }}
            />
          </div>

          {/* Ornate Title Plaque + Subtitle Ribbon Overlapping Lower Hero */}
          <div className="relative z-10 mx-auto -mt-[210px] flex w-full max-w-[960px] flex-col items-center px-6 pb-4 text-center">
            {/* Primary Carved Gold Title Banner */}
            <div
              className="relative flex items-center justify-center"
              style={{ filter: 'drop-shadow(0 16px 26px rgba(0,0,0,0.88)) drop-shadow(0 0 24px rgba(250,204,21,0.32))' }}
            >
              <GoldFinial side="right" />
              <div
                className="relative px-1.5 py-1.5"
                style={{
                  clipPath: NOTCHED_CLIP,
                  background:
                    'linear-gradient(180deg, #fff3a1 0%, #f59e0b 28%, #92400e 65%, #facc15 100%)',
                }}
              >
                <div
                  className="px-14 py-2.5"
                  style={{
                    clipPath: NOTCHED_CLIP_INNER,
                    background:
                      'linear-gradient(180deg, #2b1506 0%, #120802 52%, #2a1405 100%)',
                    boxShadow: 'inset 0 2px 14px rgba(250,204,21,0.32)',
                  }}
                >
                  <h1
                    className="m-0 whitespace-nowrap font-['Changa',_'Cairo',_sans-serif] text-[72px] font-extrabold leading-none tracking-tight text-transparent bg-clip-text"
                    style={{
                      backgroundImage:
                        'linear-gradient(180deg, #fffde4 0%, #fde047 36%, #f59e0b 74%, #b45309 100%)',
                      filter: 'drop-shadow(0 4px 0 rgba(40,16,2,0.95)) drop-shadow(0 8px 18px rgba(0,0,0,0.85))',
                    }}
                  >
                    ملوك الأعماق
                  </h1>
                </div>
              </div>
              <GoldFinial side="left" />
            </div>

            {/* Secondary Ornate Ribbon Plaque */}
            <div
              className="relative z-10 -mt-2 flex items-center justify-center"
              style={{ filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.82))' }}
            >
              <GoldFinial side="right" />
              <div
                className="px-1 py-1"
                style={{
                  clipPath: NOTCHED_CLIP,
                  background: 'linear-gradient(180deg, #fef08a 0%, #b45309 100%)',
                }}
              >
                <div
                  className="px-8 py-1.5"
                  style={{
                    clipPath: NOTCHED_CLIP_INNER,
                    background: 'linear-gradient(180deg, #1f1206 0%, #0d0702 100%)',
                  }}
                >
                  <p className="m-0 whitespace-nowrap text-[28px] font-black text-[#fef08a]">
                    أشهر لعبة إستراتيجية بحرية
                  </p>
                </div>
              </div>
              <GoldFinial side="left" />
            </div>

            {/* Tagline over stormy ocean */}
            <p
              className="m-0 mt-5 text-[24px] font-extrabold tracking-wide text-white"
              style={{
                textShadow: '0 3px 10px rgba(0,0,0,0.95), 0 0 18px rgba(14,165,233,0.45)',
              }}
            >
              صل إلى القمة .. ابنِ سفينتك .. اجمع الذهب .. وواجه الأعداء
            </p>

            {installSuccessMsg && (
              <div className="mt-4 rounded-xl border-2 border-emerald-400 bg-emerald-950/90 px-6 py-2.5 text-[20px] font-black text-emerald-200 shadow-lg">
                {installSuccessMsg}
              </div>
            )}
          </div>
        </header>

        {/* ==================== MAIN CONTENT CONTAINER ==================== */}
        <main className="relative z-10 mx-auto w-full max-w-[960px] px-6 pb-8 pt-6">
          {/* ==================== 3 ORNATE GOLD-FRAMED PLATFORM CARDS ==================== */}
          <section
            aria-label="حزم تحميل لعبة ملوك الأعماق"
            className="grid w-full grid-cols-3 items-stretch gap-5"
          >
            {/* Card 1 (Right in RTL): Android APK */}
            <div
              className="transition-transform duration-200 hover:-translate-y-1"
              style={{ filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.82)) drop-shadow(0 0 18px rgba(16,185,129,0.22))' }}
            >
              <article
                className="relative h-full p-[4px]"
                style={{
                  clipPath: NOTCHED_CLIP,
                  background:
                    'linear-gradient(180deg, #fef08a 0%, #d97706 24%, #78350f 52%, #f59e0b 82%, #fef08a 100%)',
                }}
              >
              <div
                className="flex h-full flex-col items-center justify-between px-5 pb-6 pt-7 text-center"
                style={{
                  clipPath: NOTCHED_CLIP_INNER,
                  background:
                    'radial-gradient(circle at 50% 0%, rgba(16,185,129,0.24) 0%, rgba(3,44,27,0.96) 44%, rgba(2,20,14,0.98) 100%)',
                  boxShadow: 'inset 0 2px 20px rgba(52,211,153,0.22), inset 0 -18px 28px rgba(0,0,0,0.55)',
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="mb-3 flex h-[96px] w-[96px] items-center justify-center">
                    <AndroidMascotIcon />
                  </div>
                  <h2
                    className="m-0 text-[34px] font-black leading-tight text-[#fde047]"
                    style={{ textShadow: '0 3px 8px rgba(0,0,0,0.9)' }}
                  >
                    أندرويد
                  </h2>
                  <div className="mt-0.5 text-[24px] font-extrabold text-white" dir="ltr">
                    (APK)
                  </div>
                  <p className="m-0 mt-3 text-[19px] font-bold leading-snug text-emerald-50/95">
                    ملف APK للعبة
                    <br />
                    على أجهزة الأندرويد
                  </p>
                </div>

                <div className="mt-6 flex w-full flex-col gap-2.5">
                  {safeAndroidUrl ? (
                    <a
                      href={safeAndroidUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full border-[2px] border-[#d9f99d]/80 px-4 py-2.5 text-[21px] font-black text-white no-underline whitespace-nowrap transition duration-150 hover:brightness-110 active:scale-[0.97]"
                      style={{
                        background:
                          'linear-gradient(180deg, #84cc16 0%, #4d7c0f 48%, #166534 100%)',
                        boxShadow: '0 6px 14px rgba(0,0,0,0.6), inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <Download size={22} strokeWidth={2.7} />
                      <span>تحميل APK</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTriggerPwaInstall('android')}
                      className="flex w-full items-center justify-center gap-2 rounded-full border-[2px] border-[#d9f99d]/80 px-4 py-2.5 text-[21px] font-black text-white whitespace-nowrap transition duration-150 hover:brightness-110 active:scale-[0.97] cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(180deg, #84cc16 0%, #4d7c0f 48%, #166534 100%)',
                        boxShadow: '0 6px 14px rgba(0,0,0,0.6), inset 0 2px 3px rgba(255,255,255,0.45)',
                      }}
                    >
                      <Download size={22} strokeWidth={2.7} />
                      <span>تحميل APK</span>
                    </button>
                  )}

                  {!isInstalled && (
                    <button
                      type="button"
                      onClick={() => handleTriggerPwaInstall('android')}
                      className="flex w-full items-center justify-center rounded-full border-[2px] border-[#86efac]/75 px-4 py-2 text-[19px] font-black text-white whitespace-nowrap transition duration-150 hover:brightness-110 active:scale-[0.97] cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(180deg, #22c55e 0%, #15803d 52%, #14532d 100%)',
                        boxShadow: '0 6px 14px rgba(0,0,0,0.58), inset 0 2px 3px rgba(255,255,255,0.35)',
                      }}
                    >
                      <span>تثبيت عبر (PWA)</span>
                    </button>
                  )}
                </div>
              </div>
            </article>

            </div>

            {/* Card 2 (Center): Windows PC */}
            <div
              className="transition-transform duration-200 hover:-translate-y-1"
              style={{ filter: 'drop-shadow(0 20px 34px rgba(0,0,0,0.86)) drop-shadow(0 0 22px rgba(56,189,248,0.26))' }}
            >
              <article
                className="relative h-full p-[4px]"
                style={{
                  clipPath: NOTCHED_CLIP,
                  background:
                    'linear-gradient(180deg, #fef08a 0%, #f59e0b 26%, #78350f 52%, #eab308 82%, #fef08a 100%)',
                }}
              >
              {/* Crisp cyan highlight gleam on top center rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-[6px] w-[110px] -translate-x-1/2 bg-gradient-to-r from-transparent via-cyan-200 to-transparent opacity-90"
              />
              <div
                className="flex h-full flex-col items-center justify-between px-5 pb-6 pt-7 text-center"
                style={{
                  clipPath: NOTCHED_CLIP_INNER,
                  background:
                    'radial-gradient(circle at 50% 0%, rgba(14,165,233,0.26) 0%, rgba(5,32,68,0.96) 44%, rgba(2,14,34,0.98) 100%)',
                  boxShadow: 'inset 0 2px 20px rgba(56,189,248,0.24), inset 0 -18px 28px rgba(0,0,0,0.55)',
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="mb-3 flex h-[96px] w-[96px] items-center justify-center">
                    <WindowsFlagIcon />
                  </div>
                  <h2
                    className="m-0 text-[34px] font-black leading-tight text-[#fde047]"
                    style={{ textShadow: '0 3px 8px rgba(0,0,0,0.9)' }}
                  >
                    الكمبيوتر
                  </h2>
                  <div className="mt-0.5 text-[24px] font-extrabold text-white" dir="ltr">
                    (PC)
                  </div>
                  <p className="m-0 mt-3 text-[19px] font-bold leading-snug text-sky-50/95">
                    العب اللعبة على نظام
                    <br />
                    <span dir="ltr">Windows</span>
                  </p>
                </div>

                <div className="mt-6 flex w-full flex-col gap-2.5">
                  {safeWindowsUrl ? (
                    <a
                      href={safeWindowsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full border-[2px] border-[#d9f99d]/85 px-4 py-3 text-[21px] font-black text-white no-underline whitespace-nowrap transition duration-150 hover:brightness-110 active:scale-[0.97]"
                      style={{
                        background:
                          'linear-gradient(180deg, #84cc16 0%, #4d7c0f 48%, #166534 100%)',
                        boxShadow: '0 6px 16px rgba(0,0,0,0.62), inset 0 2px 3px rgba(255,255,255,0.48)',
                      }}
                    >
                      <Download size={22} strokeWidth={2.7} />
                      <span>تحميل للكمبيوتر</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTriggerPwaInstall('desktop')}
                      className="flex w-full items-center justify-center gap-2 rounded-full border-[2px] border-[#d9f99d]/85 px-4 py-3 text-[21px] font-black text-white whitespace-nowrap transition duration-150 hover:brightness-110 active:scale-[0.97] cursor-pointer"
                      style={{
                        background:
                          'linear-gradient(180deg, #84cc16 0%, #4d7c0f 48%, #166534 100%)',
                        boxShadow: '0 6px 16px rgba(0,0,0,0.62), inset 0 2px 3px rgba(255,255,255,0.48)',
                      }}
                    >
                      <Download size={22} strokeWidth={2.7} />
                      <span>تحميل للكمبيوتر</span>
                    </button>
                  )}
                </div>
              </div>
            </article>

            </div>

            {/* Card 3 (Left in RTL): iPhone & iPad (iOS) */}
            <div
              className="transition-transform duration-200 hover:-translate-y-1"
              style={{ filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.82)) drop-shadow(0 0 20px rgba(59,130,246,0.26))' }}
            >
              <article
                className="relative h-full p-[4px]"
                style={{
                  clipPath: NOTCHED_CLIP,
                  background:
                    'linear-gradient(180deg, #fef08a 0%, #d97706 24%, #78350f 52%, #f59e0b 82%, #fef08a 100%)',
                }}
              >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-[6px] w-[110px] -translate-x-1/2 bg-gradient-to-r from-transparent via-sky-200 to-transparent opacity-85"
              />
              <div
                className="flex h-full flex-col items-center justify-between px-5 pb-6 pt-7 text-center"
                style={{
                  clipPath: NOTCHED_CLIP_INNER,
                  background:
                    'radial-gradient(circle at 50% 0%, rgba(59,130,246,0.3) 0%, rgba(7,37,79,0.96) 44%, rgba(3,15,38,0.98) 100%)',
                  boxShadow: 'inset 0 2px 20px rgba(96,165,250,0.24), inset 0 -18px 28px rgba(0,0,0,0.55)',
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="mb-3 flex h-[96px] w-[96px] items-center justify-center">
                    <AppleChromeIcon />
                  </div>
                  <h2
                    className="m-0 text-[31px] font-black leading-tight text-[#fde047]"
                    style={{ textShadow: '0 3px 8px rgba(0,0,0,0.9)' }}
                  >
                    آيفون وآيباد
                  </h2>
                  <div className="mt-0.5 text-[24px] font-extrabold text-white" dir="ltr">
                    (iOS)
                  </div>
                  <p className="m-0 mt-3 text-[19px] font-bold leading-snug text-sky-50/95">
                    لتحميل اللعبة على أجهزة
                    <br />
                    آيفون وآيباد
                  </p>
                </div>

                <div className="mt-6 flex w-full flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(true)}
                    className="flex w-full items-center justify-center gap-2 rounded-full border-[2px] border-[#93c5fd]/85 px-4 py-3 text-[21px] font-black text-white whitespace-nowrap transition duration-150 hover:brightness-110 active:scale-[0.97] cursor-pointer"
                    style={{
                      background:
                        'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 50%, #1e3a8a 100%)',
                      boxShadow: '0 6px 16px rgba(0,0,0,0.62), inset 0 2px 3px rgba(255,255,255,0.45)',
                    }}
                  >
                    <Download size={22} strokeWidth={2.7} />
                    <span>تثبيت على آيفون</span>
                  </button>
                </div>
              </div>
            </article>
            </div>
          </section>

          {/* ==================== ORNATE FAQ ACCORDION PANEL ==================== */}
          <section
            aria-label="الأسئلة الشائعة"
            className="relative mt-14 w-full"
            style={{ filter: 'drop-shadow(0 22px 34px rgba(0,0,0,0.85))' }}
          >
            {/* Overlapping Ornate Golden Header Plaque */}
            <div className="relative z-20 mx-auto -mb-[26px] flex items-center justify-center">
              <GoldFinial side="right" />
              <div
                className="px-[3px] py-[3px]"
                style={{
                  clipPath: NOTCHED_CLIP,
                  background: 'linear-gradient(180deg, #fef08a 0%, #d97706 52%, #fef08a 100%)',
                }}
              >
                <div
                  className="flex items-center gap-3 px-10 py-2"
                  style={{
                    clipPath: NOTCHED_CLIP_INNER,
                    background: 'linear-gradient(180deg, #1b140d 0%, #090604 100%)',
                  }}
                >
                  <span
                    className="text-[36px] font-black leading-none text-[#fde047]"
                    style={{ textShadow: '0 2px 10px rgba(250,204,21,0.55)' }}
                  >
                    ؟
                  </span>
                  <h2
                    className="m-0 whitespace-nowrap text-[31px] font-black text-[#fef08a]"
                    style={{ textShadow: '0 3px 8px rgba(0,0,0,0.9)' }}
                  >
                    الأسئلة الشائعة
                  </h2>
                </div>
              </div>
              <GoldFinial side="left" />
            </div>

            {/* Outer Gold Frame */}
            <div
              className="p-[4px]"
              style={{
                clipPath: NOTCHED_CLIP,
                background:
                  'linear-gradient(180deg, #fef08a 0%, #b45309 28%, #78350f 55%, #f59e0b 84%, #fef08a 100%)',
              }}
            >
              <div
                className="flex flex-col gap-3 px-7 pb-8 pt-12"
                style={{
                  clipPath: NOTCHED_CLIP_INNER,
                  background:
                    'linear-gradient(180deg, rgba(6,28,58,0.96) 0%, rgba(3,16,36,0.98) 100%)',
                  boxShadow: 'inset 0 2px 18px rgba(56,189,248,0.18)',
                }}
              >
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={item.q}
                      className="overflow-hidden rounded-xl border border-sky-400/35 bg-[#051a36]/90 shadow-[inset_0_1px_0_rgba(125,211,252,0.16)]"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-right text-[21px] font-extrabold text-white transition-colors duration-150 hover:bg-sky-400/10 cursor-pointer"
                      >
                        <span className="leading-snug">{item.q}</span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-black/35 text-[#fbbf24]">
                          <ChevronDown
                            size={24}
                            strokeWidth={3}
                            className={`transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </button>
                      {isOpen && (
                        <div className="border-t border-sky-400/25 bg-[#031227]/95 px-5 py-4 text-[19px] font-bold leading-relaxed text-sky-100/95">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </main>

        {/* ==================== BOTTOM TREASURE CHEST & WOODEN PLANK FOOTER ==================== */}
        <footer className="relative mt-2 w-full overflow-hidden">
          <div className="relative mx-auto w-full max-w-[1024px]">
            <img
              src={footerTreasureImg}
              alt="صندوق كنز ذهبي — انضم الآن إلى ملوك الأعماق"
              referrerPolicy="no-referrer"
              className="block h-auto w-full"
            />
            {/* Seamless top blend into dark ocean waves above */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[120px]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(2,14,32,0.96) 0%, rgba(2,14,32,0.48) 55%, rgba(2,14,32,0) 100%)',
              }}
            />
            {/* Seamless left & right blends for wide desktop monitors */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[72px]"
              style={{
                background: 'linear-gradient(90deg, rgba(2,12,28,0.92) 0%, rgba(2,12,28,0) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-[72px]"
              style={{
                background: 'linear-gradient(270deg, rgba(2,12,28,0.92) 0%, rgba(2,12,28,0) 100%)',
              }}
            />
            {/* Subtle bottom vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[64px]"
              style={{
                background:
                  'linear-gradient(0deg, rgba(1,8,20,0.94) 0%, rgba(1,8,20,0) 100%)',
              }}
            />

            {/* Arabic CTA Text Overlaid Dead-Center Inside the Blank Weathered Wooden Plank */}
            <div
              className="pointer-events-none absolute flex flex-col items-center justify-center px-3 text-center"
              style={{
                left: '44%',
                right: '9%',
                top: '35%',
                bottom: '32%',
              }}
            >
              <div
                className="whitespace-nowrap font-['Changa',_'Cairo',_sans-serif] text-[58px] font-extrabold leading-none text-transparent bg-clip-text"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, #fffde4 0%, #fde047 42%, #f59e0b 82%, #b45309 100%)',
                  filter: 'drop-shadow(0 4px 0 rgba(28,12,2,0.95)) drop-shadow(0 6px 14px rgba(0,0,0,0.9))',
                }}
              >
                ملوك الأعماق
              </div>
              <div
                className="mt-2 whitespace-nowrap text-[28px] font-black text-[#fef08a]"
                style={{
                  textShadow: '0 3px 10px rgba(0,0,0,0.98), 0 0 12px rgba(0,0,0,0.85)',
                }}
              >
                انضم الآن وكن من الأساطير
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-3 text-center text-[15px] font-bold text-sky-100/80" style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}>
              جميع الحقوق محفوظة © ملوك الأعماق
            </div>
          </div>
        </footer>
      </div>

      {/* ==================== iOS GUIDE MODAL ==================== */}
      {showIOSGuide && (
        <div
          dir="rtl"
          onClick={() => setShowIOSGuide(false)}
          className="fixed inset-0 z-[100090] flex items-center justify-center bg-black/82 p-6 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[620px] p-[4px] shadow-2xl"
            style={{
              clipPath: NOTCHED_CLIP,
              background: 'linear-gradient(180deg, #fef08a 0%, #d97706 52%, #fef08a 100%)',
            }}
          >
            <div
              className="relative bg-gradient-to-b from-[#0d2240] via-[#08172b] to-[#030b17] p-8 text-white"
              style={{ clipPath: NOTCHED_CLIP_INNER }}
            >
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="إغلاق"
                className="absolute left-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X size={24} />
              </button>

              <h3 className="m-0 mb-4 text-[28px] font-black text-[#fde047]">
                تثبيت «ملوك الأعماق» على آيفون وآيباد
              </h3>

              <ol className="m-0 list-none space-y-3.5 rounded-xl border border-sky-500/35 bg-[#051224] p-5 text-[21px] leading-relaxed text-slate-100">
                <li className="flex items-start gap-3">
                  <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400 text-[17px] font-black text-[#041428]">
                    1
                  </span>
                  <span>
                    افتح هذه الصفحة في متصفح <strong>Safari</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400 text-[17px] font-black text-[#041428]">
                    2
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span>
                      اضغط على زر <strong>مشاركة</strong>
                    </span>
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
                  <span>
                    اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط <strong>«إضافة»</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-full border-2 border-[#93c5fd]/75 py-3 text-[20px] font-black text-white hover:brightness-110 cursor-pointer"
                style={{
                  background: 'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)',
                }}
              >
                حسناً، فهمت
              </button>
            </div>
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
            className="relative w-full max-w-[620px] p-[4px] shadow-2xl"
            style={{
              clipPath: NOTCHED_CLIP,
              background: 'linear-gradient(180deg, #fef08a 0%, #d97706 52%, #fef08a 100%)',
            }}
          >
            <div
              className="relative bg-gradient-to-b from-[#0d2240] via-[#08172b] to-[#030b17] p-8 text-white"
              style={{ clipPath: NOTCHED_CLIP_INNER }}
            >
              <button
                type="button"
                onClick={() => setShowBrowserInstallGuide(null)}
                aria-label="إغلاق"
                className="absolute left-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X size={24} />
              </button>

              <h3 className="m-0 mb-4 text-[28px] font-black text-[#fde047]">
                {showBrowserInstallGuide === 'android'
                  ? 'تثبيت اللعبة على أندرويد (APK / PWA)'
                  : 'تثبيت اللعبة على الكمبيوتر (Windows / PWA)'}
              </h3>

              <ol className="m-0 list-none space-y-3.5 rounded-xl border border-amber-400/30 bg-[#051224] p-5 text-[21px] leading-relaxed text-slate-100">
                {showBrowserInstallGuide === 'android' ? (
                  <>
                    <li>
                      1. افتح الرابط في متصفح <strong>Google Chrome</strong>.
                    </li>
                    <li>
                      2. اضغط على القائمة <strong>(⋮)</strong> أعلى المتصفح.
                    </li>
                    <li>
                      3. اختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      1. افتح الرابط في متصفح <strong>Chrome</strong> أو <strong>Microsoft Edge</strong>.
                    </li>
                    <li>2. اضغط على أيقونة التثبيت الموجودة داخل شريط العنوان.</li>
                    <li>
                      3. أو من القائمة <strong>(⋮)</strong> اختر <strong>«تثبيت ملوك الأعماق»</strong>.
                    </li>
                  </>
                )}
              </ol>

              <button
                type="button"
                onClick={() => setShowBrowserInstallGuide(null)}
                className="mt-5 w-full rounded-full border-2 border-[#d9f99d]/75 py-3 text-[20px] font-black text-white hover:brightness-110 cursor-pointer"
                style={{
                  background: 'linear-gradient(180deg, #84cc16 0%, #166534 100%)',
                }}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DownloadPage;
