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
        className="w-full shrink-0 border-b-2 border-[#C89B2D] bg-gradient-to-b from-[#F0E6CE] to-[#E5D7B7] shadow-[0_2px_10px_rgba(140,108,39,0.12)]"
      >
        <div className="mx-auto flex h-[62px] w-full max-w-[560px] items-center justify-between px-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="العودة"
            className="flex h-10 w-12 items-center justify-center rounded-xl border border-[#A59F85] bg-[#C5BFA5] text-[#203222] shadow-sm transition-all hover:bg-[#B8B194] active:scale-95 cursor-pointer"
          >
            <ArrowLeft size={20} strokeWidth={2.4} />
          </button>

          <h1 className="m-0 text-[21px] font-extrabold tracking-normal text-[#203222]">
            الإعدادات
          </h1>

          <div className="w-12 shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main dir="rtl" className="flex-1 overflow-y-auto px-4 pt-6 pb-10">
        <div className="mx-auto flex w-full max-w-[540px] flex-col">
          {/* Section 1: معلومات الحساب */}
          <section>
            <h2 className="mb-3 pr-1 text-right text-[18px] font-extrabold text-[#203222]">
              معلومات الحساب
            </h2>

            <div className="overflow-hidden rounded-[20px] border-[1.5px] border-[#D1B062] bg-[#FBF7EC] shadow-[0_3px_12px_rgba(140,108,39,0.1)]">
              {/* Row 1: معرّف اللاعب */}
              <div className="flex items-center justify-between gap-3 px-4 py-4">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#193A27] text-[#E9C76C] shadow-sm">
                    <User size={21} strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1 text-right">
                    <div className="text-[15px] font-extrabold leading-snug text-[#1E3122]">
                      معرّف اللاعب
                    </div>
                    <div
                      dir="ltr"
                      className="mt-0.5 truncate text-right font-mono text-[14px] font-semibold tabular-nums text-[#2E3C2F] select-text"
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
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4B464] bg-[#F7EED7] text-[#9A7422] transition-all hover:bg-[#EFE1BE] active:scale-95 cursor-pointer"
                >
                  {copiedId ? (
                    <Check size={19} strokeWidth={2.5} className="text-[#166534]" />
                  ) : (
                    <Copy size={19} strokeWidth={2} />
                  )}
                </button>
              </div>

              <div className="h-px w-full bg-[#E5D5AE]" />

              {/* Row 2: البريد الإلكتروني */}
              <div className="flex items-center gap-3.5 px-4 py-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#193A27] text-[#E9C76C] shadow-sm">
                  <Mail size={20} strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1 text-right">
                  <div className="text-[15px] font-extrabold leading-snug text-[#1E3122]">
                    البريد الإلكتروني
                  </div>
                  <div
                    dir="ltr"
                    className="mt-0.5 truncate text-right text-[14px] font-semibold text-[#2E3C2F] select-text"
                    title={resolvedEmail}
                  >
                    {resolvedEmail || 'غير مرتبط ببريد إلكتروني'}
                  </div>
                </div>
              </div>
            </div>

            {copiedId && (
              <p className="mt-2 pr-1 text-right text-[13px] font-bold text-[#166534]">
                تم نسخ معرّف اللاعب إلى الحافظة.
              </p>
            )}
          </section>

          {/* Section 2: الحساب */}
          <section className="mt-7">
            <h2 className="mb-3 pr-1 text-right text-[18px] font-extrabold text-[#203222]">
              الحساب
            </h2>

            <div className="flex flex-col gap-3.5">
              {/* Button 1: تغيير كلمة المرور */}
              <button
                type="button"
                onClick={openPasswordModal}
                className="flex h-[60px] w-full items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-[#C8A145] bg-gradient-to-b from-[#F5EBD0] to-[#E6D19E] px-5 text-[18px] font-extrabold text-[#1D3324] shadow-[0_3px_8px_rgba(140,108,39,0.14),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all hover:brightness-[1.03] active:scale-[0.99] cursor-pointer"
              >
                <Lock size={20} strokeWidth={2.2} className="text-[#1B3A28]" />
                <span>تغيير كلمة المرور</span>
              </button>

              {/* Button 2: تسجيل خروج */}
              <button
                type="button"
                onClick={() => setActiveModal('logout')}
                className="flex h-[60px] w-full items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-[#C8A145] bg-gradient-to-b from-[#F5EBD0] to-[#E6D19E] px-5 text-[18px] font-extrabold text-[#1D3324] shadow-[0_3px_8px_rgba(140,108,39,0.14),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all hover:brightness-[1.03] active:scale-[0.99] cursor-pointer"
              >
                <LogOut size={20} strokeWidth={2.2} className="text-[#1B3A28]" />
                <span>تسجيل خروج</span>
              </button>

              {/* Button 3: حذف الحساب */}
              <button
                type="button"
                onClick={() => setActiveModal('delete')}
                className="flex h-[60px] w-full items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-[#C62828] bg-white px-5 text-[18px] font-extrabold text-[#B91C1C] shadow-[0_3px_8px_rgba(185,28,28,0.08)] transition-all hover:bg-[#FEF2F2] active:scale-[0.99] cursor-pointer"
              >
                <Trash2 size={20} strokeWidth={2.2} className="text-[#B91C1C]" />
                <span>حذف الحساب</span>
              </button>
            </div>

            <p className="mt-3.5 px-3 text-center text-[13.5px] font-semibold leading-relaxed text-[#6F5C42]">
              حذف الحساب نهائي: تُحذف سفنك وأسماكك وعملاتك وكل بياناتك ولا يمكن استرجاعها.
            </p>
          </section>

          {/* Bottom Back Button */}
          <div className="mt-8">
            <button
              type="button"
              onClick={onClose}
              className="flex h-[60px] w-full items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-[#C8A145] bg-gradient-to-b from-[#F5EBD0] to-[#E6D19E] px-5 text-[18px] font-extrabold text-[#1D3324] shadow-[0_3px_8px_rgba(140,108,39,0.14),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all hover:brightness-[1.03] active:scale-[0.99] cursor-pointer"
            >
              <span className="text-[19px] leading-none" aria-hidden="true">←</span>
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
          className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-[22px] border-2 border-[#C89B2D] bg-[#FBF7EC] p-6 text-[#203222] shadow-2xl"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#193A27] text-[#E9C76C]">
                <Lock size={20} />
              </div>
              <h3 className="m-0 text-[19px] font-extrabold text-[#1E3122]">
                تغيير كلمة المرور
              </h3>
            </div>

            <form onSubmit={handleSubmitPasswordChange} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-bold text-[#3B4A3D]">
                  كلمة المرور الحالية
                </label>
                <div className="relative">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="أدخل كلمة المرور الحالية"
                    className="h-11 w-full rounded-xl border border-[#D4B464] bg-white px-3.5 pl-11 text-[14px] font-semibold text-[#1E3122] outline-none focus:border-[#193A27]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    aria-label={showPasswords ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute top-1/2 left-2.5 -translate-y-1/2 p-1.5 text-[#6F5C42] hover:text-[#1E3122] cursor-pointer"
                  >
                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-bold text-[#3B4A3D]">
                  كلمة المرور الجديدة
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="6 أحرف على الأقل"
                  className="h-11 w-full rounded-xl border border-[#D4B464] bg-white px-3.5 text-[14px] font-semibold text-[#1E3122] outline-none focus:border-[#193A27]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-bold text-[#3B4A3D]">
                  تأكيد كلمة المرور الجديدة
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد إدخال كلمة المرور الجديدة"
                  className="h-11 w-full rounded-xl border border-[#D4B464] bg-white px-3.5 text-[14px] font-semibold text-[#1E3122] outline-none focus:border-[#193A27]"
                />
              </div>

              {passwordFeedback && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-[13px] font-bold ${
                    passwordFeedback.type === 'success'
                      ? 'border-[#16A34A] bg-[#DCFCE7] text-[#166534]'
                      : 'border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]'
                  }`}
                >
                  {passwordFeedback.text}
                </div>
              )}

              <div className="mt-1 flex gap-2.5">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#193A27] bg-[#193A27] text-[15px] font-extrabold text-[#F5EBD0] transition-all hover:bg-[#132E1E] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {passwordLoading ? 'جاري الحفظ...' : 'حفظ كلمة المرور'}
                </button>
                <button
                  type="button"
                  disabled={passwordLoading}
                  onClick={() => setActiveModal(null)}
                  className="flex h-12 px-5 items-center justify-center rounded-xl border border-[#C8A145] bg-[#F3E7C8] text-[15px] font-extrabold text-[#203222] transition-all hover:bg-[#E9D7AA] cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>

            {resolvedEmail && (
              <div className="mt-4 border-t border-[#E5D5AE] pt-3.5 text-center">
                <button
                  type="button"
                  disabled={resetLinkLoading}
                  onClick={handleSendResetEmailClick}
                  className="text-[13px] font-extrabold text-[#8A6418] underline underline-offset-4 hover:text-[#193A27] disabled:opacity-60 cursor-pointer"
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
          className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-[22px] border-2 border-[#C89B2D] bg-[#FBF7EC] p-6 text-center text-[#203222] shadow-2xl"
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#193A27] text-[#E9C76C]">
              <LogOut size={24} />
            </div>
            <h3 className="m-0 text-[19px] font-extrabold text-[#1E3122]">
              تسجيل خروج
            </h3>
            <p className="mt-2 mb-5 text-[14px] font-semibold leading-relaxed text-[#5C4E3A]">
              هل تريد تسجيل الخروج من حسابك؟ سيتم حفظ تقدمك ويمكنك تسجيل الدخول مرة أخرى في أي وقت.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={logoutLoading}
                onClick={handleConfirmLogout}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#193A27] bg-[#193A27] text-[15px] font-extrabold text-[#F5EBD0] transition-all hover:bg-[#132E1E] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {logoutLoading ? 'جاري الخروج...' : 'تأكيد الخروج'}
              </button>
              <button
                type="button"
                disabled={logoutLoading}
                onClick={() => setActiveModal(null)}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#C8A145] bg-[#F3E7C8] text-[15px] font-extrabold text-[#203222] transition-all hover:bg-[#E9D7AA] cursor-pointer"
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
          className="fixed inset-0 z-[100010] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[22px] border-2 border-[#C62828] bg-[#FBF7EC] p-6 text-center text-[#203222] shadow-2xl"
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#B91C1C]">
              <Trash2 size={24} />
            </div>
            <h3 className="m-0 text-[19px] font-extrabold text-[#B91C1C]">
              حذف الحساب نهائياً
            </h3>
            <p className="mt-2 mb-5 text-[14px] font-semibold leading-relaxed text-[#5C4E3A]">
              حذف الحساب نهائي: تُحذف سفنك وأسماكك وعملاتك وكل بياناتك ولا يمكن استرجاعها. هل أنت متأكد من المتابعة؟
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleConfirmDelete}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#B91C1C] bg-[#C62828] text-[15px] font-extrabold text-white transition-all hover:bg-[#B91C1C] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {deleteLoading ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}
              </button>
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setActiveModal(null)}
                className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#C8A145] bg-[#F3E7C8] text-[15px] font-extrabold text-[#203222] transition-all hover:bg-[#E9D7AA] cursor-pointer"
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
