import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  Trash2,
  User,
} from 'lucide-react';
import { auth } from '../firebase';

interface SettingsViewProps {
  playerId: string;
  userEmail?: string;
  handleSendPasswordReset: () => Promise<void> | void;
  handleLogout: () => Promise<void> | void;
  handleDeleteAccountPermanently: () => Promise<void> | void;
  showToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onClose: () => void;
}

type ActiveModal = 'password' | 'logout' | 'delete' | null;

export const SettingsView: React.FC<SettingsViewProps> = ({
  playerId,
  userEmail,
  handleSendPasswordReset,
  handleLogout,
  handleDeleteAccountPermanently,
  showToast,
  onClose,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Change password modal states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [resetLinkLoading, setResetLinkLoading] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Action loading states
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const resolvedPlayerId = playerId || auth.currentUser?.uid || '';
  const resolvedEmail = userEmail || auth.currentUser?.email || '';

  const handleCopyPlayerId = async () => {
    if (!resolvedPlayerId) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(resolvedPlayerId);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = resolvedPlayerId;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedId(true);
      showToast('تم نسخ معرّف اللاعب بنجاح', 'success');
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      showToast('تعذر نسخ معرّف اللاعب', 'error');
    }
  };

  const openPasswordModal = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswords(false);
    setPasswordFeedback(null);
    setActiveModal('password');
  };

  const handleSubmitPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (!currentPassword.trim()) {
      setPasswordFeedback({ type: 'error', text: 'يرجى إدخال كلمة المرور الحالية.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordFeedback({ type: 'error', text: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'كلمة المرور الجديدة وتأكيدها غير متطابقتين.' });
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      setPasswordFeedback({ type: 'error', text: 'لا يوجد حساب متصل بالبريد الإلكتروني حالياً.' });
      return;
    }

    setPasswordLoading(true);
    try {
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = await import('firebase/auth');
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({ type: 'success', text: 'تم تغيير كلمة المرور بنجاح.' });
      showToast('تم تغيير كلمة المرور بنجاح', 'success');
    } catch (err: any) {
      const code = String(err?.code || '');
      let msg = 'تعذر تغيير كلمة المرور. يرجى التحقق من البيانات والمحاولة مجدداً.';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        msg = 'كلمة المرور الحالية غير صحيحة.';
      } else if (code === 'auth/weak-password') {
        msg = 'كلمة المرور الجديدة ضعيفة جداً. اختر كلمة مرور أقوى.';
      } else if (code === 'auth/requires-recent-login') {
        msg = 'يرجى إعادة تسجيل الدخول ثم المحاولة مرة أخرى.';
      } else if (code === 'auth/too-many-requests') {
        msg = 'تم تجاوز عدد المحاولات المسموح بها. يرجى الانتظار قليلاً.';
      }
      setPasswordFeedback({ type: 'error', text: msg });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSendResetEmailClick = async () => {
    setPasswordFeedback(null);
    setResetLinkLoading(true);
    try {
      await handleSendPasswordReset();
      setPasswordFeedback({
        type: 'success',
        text: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.',
      });
    } catch {
      setPasswordFeedback({
        type: 'error',
        text: 'تعذر إرسال رابط إعادة التعيين حالياً.',
      });
    } finally {
      setResetLinkLoading(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutLoading(true);
    try {
      await handleLogout();
    } finally {
      setLogoutLoading(false);
      setActiveModal(null);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleteLoading(true);
    try {
      await handleDeleteAccountPermanently();
    } finally {
      setDeleteLoading(false);
      setActiveModal(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9990] flex flex-col bg-[#F5EFE0] text-[#203222] select-none overflow-hidden"
      style={{ fontFamily: "'Cairo', system-ui, -apple-system, sans-serif" }}
    >
      {/* Top Header Bar */}
      <header
        dir="ltr"
        className="w-full shrink-0 border-b-[4px] border-[#C69A2B] bg-gradient-to-b from-[#F0E6CE] to-[#E5D7B7] shadow-[0_4px_16px_rgba(140,108,39,0.16)]"
      >
        <div className="flex h-[136px] w-full items-center justify-between px-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="العودة"
            className="flex h-[82px] w-[108px] items-center justify-center rounded-[22px] border-[3px] border-[#8E866B] bg-[#C5BFA5] text-[#152417] shadow-sm transition-all hover:bg-[#B8B194] active:scale-95 cursor-pointer"
          >
            <ArrowLeft size={44} strokeWidth={2.75} />
          </button>

          <h1 className="m-0 text-[48px] font-black tracking-normal text-[#152417]">
            الإعدادات
          </h1>

          <div className="w-[108px] shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main dir="rtl" className="flex-1 overflow-y-auto px-8 pt-10 pb-16">
        <div className="flex w-full flex-col">
          {/* Section 1: معلومات الحساب */}
          <section className="w-full">
            <h2 className="mb-6 pr-2 text-right text-[42px] font-black text-[#152417]">
              معلومات الحساب
            </h2>

            <div className="w-full overflow-hidden rounded-[38px] border-[3.5px] border-[#CEAA55] bg-[#FCF9F0] shadow-[0_8px_24px_rgba(140,108,39,0.14)]">
              {/* Row 1: معرّف اللاعب */}
              <div className="flex items-center justify-between gap-6 px-8 py-8">
                <div className="flex min-w-0 flex-1 items-center gap-6">
                  <div className="flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-[26px] bg-[#143321] text-[#F4D57B] shadow-md">
                    <User size={48} strokeWidth={2.3} />
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <div className="text-[38px] font-black leading-snug text-[#152417]">
                      معرّف اللاعب
                    </div>
                    <div
                      dir="ltr"
                      className="mt-2 break-all text-right font-mono text-[33px] font-bold leading-snug tabular-nums text-[#1A2B1D] select-text"
                      title={resolvedPlayerId}
                    >
                      {resolvedPlayerId || '—'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPlayerId}
                  aria-label="نسخ معرّف اللاعب"
                  title="نسخ معرّف اللاعب"
                  className="flex h-[94px] w-[94px] shrink-0 items-center justify-center rounded-[26px] border-[3px] border-[#CCA446] bg-[#F6E9C9] text-[#8A6315] shadow-sm transition-all hover:bg-[#EDE0B8] active:scale-95 cursor-pointer"
                >
                  {copiedId ? (
                    <Check size={46} strokeWidth={2.8} className="text-[#15803D]" />
                  ) : (
                    <Copy size={42} strokeWidth={2.3} />
                  )}
                </button>
              </div>

              <div className="h-[3px] w-full bg-[#E3D1A6]" />

              {/* Row 2: البريد الإلكتروني */}
              <div className="flex items-center gap-6 px-8 py-8">
                <div className="flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-[26px] bg-[#143321] text-[#F4D57B] shadow-md">
                  <Mail size={46} strokeWidth={2.3} />
                </div>
                <div className="min-w-0 flex-1 text-right">
                  <div className="text-[38px] font-black leading-snug text-[#152417]">
                    البريد الإلكتروني
                  </div>
                  <div
                    dir="ltr"
                    className="mt-2 break-all text-right text-[34px] font-bold leading-snug text-[#1A2B1D] select-text"
                    title={resolvedEmail}
                  >
                    {resolvedEmail || 'غير مرتبط ببريد إلكتروني'}
                  </div>
                </div>
              </div>
            </div>

            {copiedId && (
              <p className="mt-4 pr-2 text-right text-[32px] font-extrabold text-[#15803D]">
                تم نسخ معرّف اللاعب إلى الحافظة.
              </p>
            )}
          </section>

          {/* Section 2: الحساب */}
          <section className="mt-12 w-full">
            <h2 className="mb-6 pr-2 text-right text-[42px] font-black text-[#152417]">
              الحساب
            </h2>

            <div className="flex w-full flex-col gap-7">
              {/* Button 1: تغيير كلمة المرور */}
              <button
                type="button"
                onClick={openPasswordModal}
                className="flex h-[132px] w-full items-center justify-center gap-5 rounded-[34px] border-[3.5px] border-[#C49936] bg-gradient-to-b from-[#F5EBD0] to-[#E4CE98] px-8 text-[42px] font-black text-[#14281B] shadow-[0_6px_18px_rgba(140,108,39,0.18),inset_0_2px_0_rgba(255,255,255,0.7)] transition-all hover:brightness-[1.03] active:scale-[0.99] cursor-pointer"
              >
                <Lock size={44} strokeWidth={2.5} className="shrink-0 text-[#143321]" />
                <span>تغيير كلمة المرور</span>
              </button>

              {/* Button 2: تسجيل خروج */}
              <button
                type="button"
                onClick={() => setActiveModal('logout')}
                className="flex h-[132px] w-full items-center justify-center gap-5 rounded-[34px] border-[3.5px] border-[#C49936] bg-gradient-to-b from-[#F5EBD0] to-[#E4CE98] px-8 text-[42px] font-black text-[#14281B] shadow-[0_6px_18px_rgba(140,108,39,0.18),inset_0_2px_0_rgba(255,255,255,0.7)] transition-all hover:brightness-[1.03] active:scale-[0.99] cursor-pointer"
              >
                <LogOut size={44} strokeWidth={2.5} className="shrink-0 text-[#143321]" />
                <span>تسجيل خروج</span>
              </button>

              {/* Button 3: حذف الحساب */}
              <button
                type="button"
                onClick={() => setActiveModal('delete')}
                className="flex h-[132px] w-full items-center justify-center gap-5 rounded-[34px] border-[3.5px] border-[#C62828] bg-white px-8 text-[42px] font-black text-[#B91C1C] shadow-[0_6px_18px_rgba(185,28,28,0.12)] transition-all hover:bg-[#FEF2F2] active:scale-[0.99] cursor-pointer"
              >
                <Trash2 size={44} strokeWidth={2.5} className="shrink-0 text-[#B91C1C]" />
                <span>حذف الحساب</span>
              </button>
            </div>

            <p className="mt-7 px-6 text-center text-[32px] font-bold leading-relaxed text-[#55442E]">
              حذف الحساب نهائي: تُحذف سفنك وأسماكك وعملاتك وكل بياناتك ولا يمكن استرجاعها.
            </p>
          </section>

          {/* Bottom Back Button */}
          <div className="mt-14 w-full">
            <button
              type="button"
              onClick={onClose}
              className="flex h-[132px] w-full items-center justify-center gap-4 rounded-[34px] border-[3.5px] border-[#C49936] bg-gradient-to-b from-[#F5EBD0] to-[#E4CE98] px-8 text-[42px] font-black text-[#14281B] shadow-[0_6px_18px_rgba(140,108,39,0.18),inset_0_2px_0_rgba(255,255,255,0.7)] transition-all hover:brightness-[1.03] active:scale-[0.99] cursor-pointer"
            >
              <ArrowLeft size={44} strokeWidth={2.7} className="shrink-0 text-[#143321]" />
              <span>عودة</span>
            </button>
          </div>
        </div>
      </main>

      {/* Change Password Modal */}
      {activeModal === 'password' && (
        <div
          dir="rtl"
          onClick={() => !passwordLoading && !resetLinkLoading && setActiveModal(null)}
          className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/60 p-8 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[860px] rounded-[38px] border-[4px] border-[#C29735] bg-[#FCF9F0] p-10 text-[#152417] shadow-2xl"
          >
            <div className="mb-8 flex items-center gap-5">
              <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[24px] bg-[#143321] text-[#F4D57B]">
                <Lock size={44} strokeWidth={2.4} />
              </div>
              <h3 className="m-0 text-[42px] font-black text-[#152417]">
                تغيير كلمة المرور
              </h3>
            </div>

            <form onSubmit={handleSubmitPasswordChange} className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <label className="text-[32px] font-extrabold text-[#1E3122]">
                  كلمة المرور الحالية
                </label>
                <div className="relative">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور الحالية"
                    className="h-[104px] w-full rounded-[24px] border-[3px] border-[#D4B464] bg-white px-6 pl-20 text-[34px] font-bold text-[#152417] outline-none focus:border-[#143321]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    aria-label={showPasswords ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute top-1/2 left-5 -translate-y-1/2 p-2 text-[#5C4B32] hover:text-[#152417] cursor-pointer"
                  >
                    {showPasswords ? <EyeOff size={40} strokeWidth={2.3} /> : <Eye size={40} strokeWidth={2.3} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <label className="text-[32px] font-extrabold text-[#1E3122]">
                  كلمة المرور الجديدة
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="6 أحرف على الأقل"
                  className="h-[104px] w-full rounded-[24px] border-[3px] border-[#D4B464] bg-white px-6 text-[34px] font-bold text-[#152417] outline-none focus:border-[#143321]"
                />
              </div>

              <div className="flex flex-col gap-3">
                <label className="text-[32px] font-extrabold text-[#1E3122]">
                  تأكيد كلمة المرور الجديدة
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد إدخال كلمة المرور الجديدة"
                  className="h-[104px] w-full rounded-[24px] border-[3px] border-[#D4B464] bg-white px-6 text-[34px] font-bold text-[#152417] outline-none focus:border-[#143321]"
                />
              </div>

              {passwordFeedback && (
                <div
                  className={`rounded-[22px] border-[3px] px-6 py-5 text-[30px] font-extrabold ${
                    passwordFeedback.type === 'success'
                      ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                      : 'border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {passwordFeedback.text}
                </div>
              )}

              <div className="mt-3 flex gap-5">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex h-[110px] flex-1 items-center justify-center rounded-[26px] border-[3px] border-[#143321] bg-[#143321] text-[36px] font-black text-[#F4D57B] transition-all hover:bg-[#10291A] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {passwordLoading ? 'جاري الحفظ...' : 'حفظ كلمة المرور'}
                </button>
                <button
                  type="button"
                  disabled={passwordLoading}
                  onClick={() => setActiveModal(null)}
                  className="flex h-[110px] px-10 items-center justify-center rounded-[26px] border-[3px] border-[#C29735] bg-[#F3E7C8] text-[36px] font-black text-[#152417] transition-all hover:bg-[#E9D7AA] cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>

            {resolvedEmail && (
              <div className="mt-8 border-t-[2px] border-[#E1CE9F] pt-6 text-center">
                <button
                  type="button"
                  disabled={resetLinkLoading}
                  onClick={handleSendResetEmailClick}
                  className="text-[30px] font-extrabold text-[#7A5710] underline underline-offset-8 hover:text-[#143321] disabled:opacity-60 cursor-pointer"
                >
                  {resetLinkLoading
                    ? 'جاري إرسال الرابط...'
                    : 'نسيت كلمة المرور؟ أرسل رابط إعادة التعيين إلى البريد الإلكتروني'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {activeModal === 'logout' && (
        <div
          dir="rtl"
          onClick={() => !logoutLoading && setActiveModal(null)}
          className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/60 p-8 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[820px] rounded-[38px] border-[4px] border-[#C29735] bg-[#FCF9F0] p-10 text-center text-[#152417] shadow-2xl"
          >
            <div className="mx-auto mb-6 flex h-[104px] w-[104px] items-center justify-center rounded-[28px] bg-[#143321] text-[#F4D57B]">
              <LogOut size={52} strokeWidth={2.4} />
            </div>
            <h3 className="m-0 text-[44px] font-black text-[#152417]">
              تسجيل خروج
            </h3>
            <p className="mt-5 mb-10 text-[34px] font-bold leading-relaxed text-[#3F3323]">
              هل تريد تسجيل الخروج من حسابك؟ سيتم حفظ تقدمك ويمكنك تسجيل الدخول مرة أخرى في أي وقت.
            </p>
            <div className="flex gap-5">
              <button
                type="button"
                disabled={logoutLoading}
                onClick={handleConfirmLogout}
                className="flex h-[110px] flex-1 items-center justify-center rounded-[26px] border-[3px] border-[#143321] bg-[#143321] text-[36px] font-black text-[#F4D57B] transition-all hover:bg-[#10291A] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {logoutLoading ? 'جاري الخروج...' : 'تأكيد الخروج'}
              </button>
              <button
                type="button"
                disabled={logoutLoading}
                onClick={() => setActiveModal(null)}
                className="flex h-[110px] flex-1 items-center justify-center rounded-[26px] border-[3px] border-[#C29735] bg-[#F3E7C8] text-[36px] font-black text-[#152417] transition-all hover:bg-[#E9D7AA] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Account Modal */}
      {activeModal === 'delete' && (
        <div
          dir="rtl"
          onClick={() => !deleteLoading && setActiveModal(null)}
          className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/65 p-8 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[840px] rounded-[38px] border-[4px] border-[#C62828] bg-[#FCF9F0] p-10 text-center text-[#152417] shadow-2xl"
          >
            <div className="mx-auto mb-6 flex h-[104px] w-[104px] items-center justify-center rounded-[28px] bg-[#FEE2E2] text-[#B91C1C]">
              <Trash2 size={52} strokeWidth={2.4} />
            </div>
            <h3 className="m-0 text-[44px] font-black text-[#B91C1C]">
              حذف الحساب نهائياً
            </h3>
            <p className="mt-5 mb-10 text-[34px] font-bold leading-relaxed text-[#3F3323]">
              حذف الحساب نهائي: تُحذف سفنك وأسماكك وعملاتك وكل بياناتك ولا يمكن استرجاعها. هل أنت متأكد من المتابعة؟
            </p>
            <div className="flex gap-5">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleConfirmDelete}
                className="flex h-[110px] flex-1 items-center justify-center rounded-[26px] border-[3px] border-[#B91C1C] bg-[#C62828] text-[36px] font-black text-white transition-all hover:bg-[#B91C1C] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {deleteLoading ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setActiveModal(null)}
                className="flex h-[110px] flex-1 items-center justify-center rounded-[26px] border-[3px] border-[#C29735] bg-[#F3E7C8] text-[36px] font-black text-[#152417] transition-all hover:bg-[#E9D7AA] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
