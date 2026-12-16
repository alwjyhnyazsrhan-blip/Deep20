import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';

export type TransferOrderStatus = 'pending' | 'approved' | 'rejected';

export interface ManualTransferConfigDTO {
  bankName: string;
  accountHolder: string;
  iban: string;
  accountNumber: string;
  stcPay: string;
  instructions: string;
  updatedAt?: string;
}

export interface ManualTransferOrderDTO {
  id: string;
  userId: string;
  playerName: string;
  playerEmail: string;
  packageId: string;
  packageTitle: string;
  amountSar: number;
  givesGems: number;
  hasCargoShips: boolean;
  referenceNumber: string;
  senderName: string;
  proofNote: string;
  status: TransferOrderStatus;
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: string | null;
  creditedAt: string | null;
  createdAt: string;
}

interface AdminTransferOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  adminIdentity: string | null;
  adminToken: string | null;
  onAdminRevoked: () => void;
  transferConfig: ManualTransferConfigDTO | null;
  onTransferConfigUpdated: (config: ManualTransferConfigDTO) => void;
  onOrderProcessed?: () => void;
}

const STATUS_META: Record<
  TransferOrderStatus,
  { label: string; bg: string; border: string; text: string }
> = {
  pending: {
    label: '⏳ قيد المراجعة',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(251, 191, 36, 0.7)',
    text: '#fde68a',
  },
  approved: {
    label: '✅ معتمد ومضاف',
    bg: 'rgba(16, 185, 129, 0.2)',
    border: 'rgba(52, 211, 153, 0.75)',
    text: '#6ee7b7',
  },
  rejected: {
    label: '✕ مرفوض',
    bg: 'rgba(239, 68, 68, 0.2)',
    border: 'rgba(248, 113, 113, 0.75)',
    text: '#fca5a5',
  },
};

function formatArabicDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

async function readJsonSafe(resp: Response): Promise<{ ok: boolean; data: any; nonJsonError?: string }> {
  const raw = await resp.text();
  if (!raw || !raw.trim()) {
    return {
      ok: false,
      data: null,
      nonJsonError: `استجابة فارغة من الخادم (HTTP ${resp.status}).`,
    };
  }
  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    const looksLikeHtml = raw.trimStart().startsWith('<');
    return {
      ok: false,
      data: null,
      nonJsonError: looksLikeHtml
        ? `مسار /api أعاد صفحة HTML بدلاً من JSON (HTTP ${resp.status}). تحقق من إعدادات Vercel Routes.`
        : `استجابة غير صالحة من الخادم (HTTP ${resp.status}).`,
    };
  }
}

export default function AdminTransferOrdersModal({
  isOpen,
  onClose,
  isAdmin,
  adminIdentity,
  adminToken,
  onAdminRevoked,
  transferConfig,
  onTransferConfigUpdated,
  onOrderProcessed,
}: AdminTransferOrdersModalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'config'>('orders');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [orders, setOrders] = useState<ManualTransferOrderDTO[]>([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Editable transfer config form
  const [cfgForm, setCfgForm] = useState<ManualTransferConfigDTO>({
    bankName: '',
    accountHolder: '',
    iban: '',
    accountNumber: '',
    stcPay: '',
    instructions: '',
  });
  const [savingConfig, setSavingConfig] = useState(false);

  useEffect(() => {
    if (transferConfig) {
      setCfgForm({
        bankName: transferConfig.bankName || '',
        accountHolder: transferConfig.accountHolder || '',
        iban: transferConfig.iban || '',
        accountNumber: transferConfig.accountNumber || '',
        stcPay: transferConfig.stcPay || '',
        instructions: transferConfig.instructions || '',
      });
    }
  }, [transferConfig]);

  const buildAdminHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (adminToken) {
      headers['x-admin-token'] = adminToken;
    }
    try {
      const { data: supaSessionData } = await supabase.auth.getSession();
      const supaToken = supaSessionData?.session?.access_token;
      if (supaToken) {
        headers.Authorization = `Bearer ${supaToken}`;
      }
    } catch {
      // Ignore Supabase session lookup error; x-admin-token remains sufficient
    }
    return headers;
  }, [adminToken]);

  const loadOrders = useCallback(
    async (filter: 'pending' | 'approved' | 'rejected' | 'all' = statusFilter) => {
      if (!isAdmin) return;
      setLoadingOrders(true);
      setFeedback(null);
      try {
        const headers = await buildAdminHeaders();
        const resp = await fetch(`/api/admin/transfer-orders?status=${encodeURIComponent(filter)}`, {
          headers,
        });
        const parsed = await readJsonSafe(resp);
        if (!parsed.ok) {
          setFeedback({
            type: 'error',
            message: parsed.nonJsonError || `تعذر تحميل قائمة طلبات التحويل (HTTP ${resp.status}).`,
          });
          return;
        }
        const data = parsed.data;
        if (!resp.ok || !data?.success) {
          if (resp.status === 401 || resp.status === 403) {
            onAdminRevoked();
            return;
          }
          setFeedback({
            type: 'error',
            message: data?.error || `تعذر تحميل قائمة طلبات التحويل (HTTP ${resp.status}).`,
          });
          return;
        }
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        if (data.counts) {
          setCounts({
            all: Number(data.counts.all || 0),
            pending: Number(data.counts.pending || 0),
            approved: Number(data.counts.approved || 0),
            rejected: Number(data.counts.rejected || 0),
          });
        }
      } catch {
        setFeedback({
          type: 'error',
          message: 'تعذر الاتصال بالخادم لجلب الطلبات.',
        });
      } finally {
        setLoadingOrders(false);
      }
    },
    [buildAdminHeaders, isAdmin, onAdminRevoked, statusFilter]
  );

  useEffect(() => {
    if (isOpen && isAdmin && activeTab === 'orders') {
      void loadOrders(statusFilter);
    }
  }, [isOpen, isAdmin, activeTab, statusFilter, loadOrders]);

  const handleDecision = async (orderId: string, action: 'approve' | 'reject') => {
    if (processingId) return;
    setProcessingId(orderId);
    setFeedback(null);
    try {
      const headers = await buildAdminHeaders();
      const reviewNote = (reviewNotes[orderId] || '').trim();
      const resp = await fetch(
        `/api/admin/transfer-orders/${encodeURIComponent(orderId)}/${action}`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ reviewNote }),
        }
      );
      const parsed = await readJsonSafe(resp);
      if (!parsed.ok) {
        setFeedback({
          type: 'error',
          message: parsed.nonJsonError || `تعذر معالجة الطلب (HTTP ${resp.status}).`,
        });
        return;
      }
      const data = parsed.data;
      if (!resp.ok || !data?.success) {
        if (resp.status === 401 || resp.status === 403) {
          onAdminRevoked();
          return;
        }
        setFeedback({
          type: 'error',
          message: data?.error || (action === 'approve' ? 'تعذر اعتماد الطلب.' : 'تعذر رفض الطلب.'),
        });
        await loadOrders(statusFilter);
        return;
      }

      setFeedback({
        type: 'success',
        message:
          data.message ||
          (action === 'approve'
            ? 'تم اعتماد الطلب وإضافة محتويات الباقة لحساب اللاعب.'
            : 'تم رفض الطلب دون إضافة أي عناصر.'),
      });
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      await loadOrders(statusFilter);
      if (onOrderProcessed) onOrderProcessed();
    } catch {
      setFeedback({
        type: 'error',
        message: 'حدث خطأ في الاتصال أثناء معالجة الطلب.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setFeedback(null);
    try {
      const headers = await buildAdminHeaders();
      const resp = await fetch('/api/admin/transfer-config', {
        method: 'PUT',
        headers,
        body: JSON.stringify(cfgForm),
      });
      const parsed = await readJsonSafe(resp);
      if (!parsed.ok) {
        setFeedback({
          type: 'error',
          message: parsed.nonJsonError || `تعذر حفظ بيانات التحويل (HTTP ${resp.status}).`,
        });
        return;
      }
      const data = parsed.data;
      if (!resp.ok || !data?.success || !data?.config) {
        if (resp.status === 401 || resp.status === 403) {
          onAdminRevoked();
          return;
        }
        setFeedback({
          type: 'error',
          message: data?.error || `تعذر حفظ بيانات التحويل (HTTP ${resp.status}).`,
        });
        return;
      }
      onTransferConfigUpdated(data.config);
      setFeedback({
        type: 'success',
        message: data.message || 'تم تحديث بيانات التحويل المباشر بنجاح.',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'تعذر الاتصال بالخادم لحفظ الإعدادات.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  if (!isOpen || !isAdmin) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 350,
        background: 'rgba(2, 6, 18, 0.9)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        direction: 'rtl',
        fontFamily: 'Cairo, sans-serif',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(180deg, #0f172a 0%, #070d1a 100%)',
          border: '2px solid #eab308',
          borderRadius: '20px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.92)',
          overflow: 'hidden',
          color: '#f8fafc',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '14px 18px',
            background: 'rgba(15, 23, 42, 0.95)',
            borderBottom: '1.5px solid rgba(234, 179, 8, 0.35)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <span style={{ fontSize: '24px' }}>🛡️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '900', color: '#fde047' }}>
                إدارة طلبات التحويل المباشر
              </h2>
              <div style={{ fontSize: '12.5px', color: '#94a3b8' }}>
                صلاحية إدارية مفعّلة ({adminIdentity || 'مدير'})
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1.5px solid rgba(250, 204, 21, 0.5)',
              color: '#fde047',
              fontSize: '18px',
              fontWeight: '900',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Admin Inner Tabs */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('orders');
                    setFeedback(null);
                  }}
                  style={{
                    flex: '1 1 180px',
                    padding: '11px 16px',
                    borderRadius: '12px',
                    border: activeTab === 'orders' ? '2px solid #fde047' : '1.5px solid rgba(148, 163, 184, 0.35)',
                    background:
                      activeTab === 'orders'
                        ? 'linear-gradient(180deg, rgba(234, 179, 8, 0.25) 0%, rgba(161, 98, 7, 0.3) 100%)'
                        : 'rgba(15, 23, 42, 0.85)',
                    color: activeTab === 'orders' ? '#fef08a' : '#cbd5e1',
                    fontSize: '15px',
                    fontWeight: '900',
                    cursor: 'pointer',
                    fontFamily: 'Cairo, sans-serif',
                  }}
                >
                  📋 طلبات التحويل ({counts.pending} معلّق)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('config');
                    setFeedback(null);
                  }}
                  style={{
                    flex: '1 1 180px',
                    padding: '11px 16px',
                    borderRadius: '12px',
                    border: activeTab === 'config' ? '2px solid #38bdf8' : '1.5px solid rgba(148, 163, 184, 0.35)',
                    background:
                      activeTab === 'config'
                        ? 'linear-gradient(180deg, rgba(14, 165, 233, 0.25) 0%, rgba(3, 105, 161, 0.3) 100%)'
                        : 'rgba(15, 23, 42, 0.85)',
                    color: activeTab === 'config' ? '#bae6fd' : '#cbd5e1',
                    fontSize: '15px',
                    fontWeight: '900',
                    cursor: 'pointer',
                    fontFamily: 'Cairo, sans-serif',
                  }}
                >
                  🏦 إعدادات حساب التحويل
                </button>
              </div>

              {feedback && (
                <div
                  style={{
                    background:
                      feedback.type === 'success'
                        ? 'rgba(6, 78, 59, 0.5)'
                        : 'rgba(127, 29, 29, 0.5)',
                    border: `1.5px solid ${feedback.type === 'success' ? '#34d399' : '#f87171'}`,
                    borderRadius: '12px',
                    padding: '12px 14px',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <span>{feedback.message}</span>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      cursor: 'pointer',
                      fontSize: '16px',
                    }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {activeTab === 'orders' ? (
                <>
                  {/* Status Filter Bar */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {(
                        [
                          { id: 'pending', label: `⏳ معلّقة (${counts.pending})` },
                          { id: 'approved', label: `✅ معتمدة (${counts.approved})` },
                          { id: 'rejected', label: `✕ مرفوضة (${counts.rejected})` },
                          { id: 'all', label: `الكل (${counts.all})` },
                        ] as const
                      ).map((item) => {
                        const active = statusFilter === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setStatusFilter(item.id)}
                            style={{
                              padding: '7px 13px',
                              borderRadius: '10px',
                              border: active
                                ? '1.5px solid #38bdf8'
                                : '1px solid rgba(148, 163, 184, 0.35)',
                              background: active
                                ? 'rgba(14, 165, 233, 0.24)'
                                : 'rgba(15, 23, 42, 0.8)',
                              color: active ? '#e0f2fe' : '#94a3b8',
                              fontSize: '13.5px',
                              fontWeight: '800',
                              cursor: 'pointer',
                              fontFamily: 'Cairo, sans-serif',
                            }}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={loadingOrders}
                      onClick={() => void loadOrders(statusFilter)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '10px',
                        border: '1px solid rgba(250, 204, 21, 0.5)',
                        background: 'rgba(30, 41, 59, 0.9)',
                        color: '#fde047',
                        fontSize: '13.5px',
                        fontWeight: '800',
                        cursor: loadingOrders ? 'wait' : 'pointer',
                        fontFamily: 'Cairo, sans-serif',
                      }}
                    >
                      {loadingOrders ? '⏳ تحديث...' : '🔄 تحديث'}
                    </button>
                  </div>

                  {/* Orders List */}
                  {loadingOrders && orders.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px', color: '#94a3b8', fontSize: '15px' }}>
                      ⏳ جاري تحميل الطلبات...
                    </div>
                  ) : orders.length === 0 ? (
                    <div
                      style={{
                        textAlign: 'center',
                        padding: '32px 16px',
                        background: 'rgba(15, 23, 42, 0.65)',
                        border: '1px dashed rgba(148, 163, 184, 0.35)',
                        borderRadius: '14px',
                        color: '#94a3b8',
                        fontSize: '15px',
                      }}
                    >
                      لا توجد طلبات في هذا التصنيف حالياً.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {orders.map((order) => {
                        const meta = STATUS_META[order.status] || STATUS_META.pending;
                        const isBusy = processingId === order.id;
                        return (
                          <div
                            key={order.id}
                            style={{
                              background: 'rgba(15, 23, 42, 0.92)',
                              border: `1.5px solid ${meta.border}`,
                              borderRadius: '14px',
                              padding: '14px 16px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '10px',
                                flexWrap: 'wrap',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    background: meta.bg,
                                    border: `1px solid ${meta.border}`,
                                    color: meta.text,
                                    padding: '3px 10px',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                    fontWeight: '900',
                                  }}
                                >
                                  {meta.label}
                                </span>
                                <strong style={{ fontSize: '16px', color: '#fef08a' }}>
                                  {order.packageTitle}
                                </strong>
                                {order.hasCargoShips && (
                                  <span
                                    style={{
                                      background: 'rgba(168, 85, 247, 0.2)',
                                      border: '1px solid #c084fc',
                                      color: '#f3e8ff',
                                      padding: '2px 8px',
                                      borderRadius: '6px',
                                      fontSize: '12px',
                                      fontWeight: '800',
                                    }}
                                  >
                                    🚢 + 3 سفن شحن وطاقم
                                  </span>
                                )}
                              </div>

                              <div style={{ fontSize: '16px', fontWeight: '900', color: '#34d399' }}>
                                {order.amountSar} ر.س • {order.givesGems.toLocaleString()} 💎
                              </div>
                            </div>

                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                                gap: '8px',
                                fontSize: '13.5px',
                                color: '#cbd5e1',
                                background: 'rgba(2, 6, 23, 0.55)',
                                borderRadius: '10px',
                                padding: '10px 12px',
                              }}
                            >
                              <div>
                                <span style={{ color: '#94a3b8' }}>رقم الطلب: </span>
                                <strong style={{ color: '#e2e8f0', direction: 'ltr', display: 'inline-block' }}>
                                  {order.id}
                                </strong>
                              </div>
                              <div>
                                <span style={{ color: '#94a3b8' }}>رقم المرجع / العملية: </span>
                                <strong style={{ color: '#38bdf8', direction: 'ltr', display: 'inline-block' }}>
                                  {order.referenceNumber}
                                </strong>
                              </div>
                              <div>
                                <span style={{ color: '#94a3b8' }}>اللاعب: </span>
                                <strong style={{ color: '#fff' }}>{order.playerName || 'قبطان'}</strong>
                              </div>
                              <div>
                                <span style={{ color: '#94a3b8' }}>البريد / UID: </span>
                                <span style={{ color: '#cbd5e1', direction: 'ltr', display: 'inline-block' }}>
                                  {order.playerEmail || order.userId}
                                </span>
                              </div>
                              {order.senderName && (
                                <div>
                                  <span style={{ color: '#94a3b8' }}>اسم المحوّل: </span>
                                  <strong style={{ color: '#fde68a' }}>{order.senderName}</strong>
                                </div>
                              )}
                              <div>
                                <span style={{ color: '#94a3b8' }}>التاريخ: </span>
                                <span>{formatArabicDateTime(order.createdAt)}</span>
                              </div>
                            </div>

                            {order.proofNote && (
                              <div
                                style={{
                                  fontSize: '13.5px',
                                  color: '#e0f2fe',
                                  background: 'rgba(14, 165, 233, 0.1)',
                                  border: '1px solid rgba(56, 189, 248, 0.3)',
                                  borderRadius: '8px',
                                  padding: '8px 12px',
                                  lineHeight: 1.5,
                                }}
                              >
                                <strong style={{ color: '#7dd3fc' }}>ملاحظة / إثبات التحويل: </strong>
                                {order.proofNote}
                              </div>
                            )}

                            {order.status === 'pending' ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '8px',
                                  paddingTop: '4px',
                                }}
                              >
                                <input
                                  type="text"
                                  value={reviewNotes[order.id] || ''}
                                  onChange={(e) =>
                                    setReviewNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                                  }
                                  placeholder="ملاحظة المراجعة أو سبب الرفض (اختياري)..."
                                  maxLength={300}
                                  style={{
                                    width: '100%',
                                    padding: '9px 12px',
                                    borderRadius: '9px',
                                    border: '1px solid rgba(148, 163, 184, 0.35)',
                                    background: 'rgba(2, 6, 23, 0.85)',
                                    color: '#fff',
                                    fontSize: '13.5px',
                                    fontFamily: 'Cairo, sans-serif',
                                    boxSizing: 'border-box',
                                  }}
                                />
                                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDecision(order.id, 'approve')}
                                    style={{
                                      flex: '1 1 200px',
                                      padding: '10px 16px',
                                      borderRadius: '10px',
                                      border: '1.5px solid #4ade80',
                                      background: 'linear-gradient(180deg, #10b981 0%, #047857 100%)',
                                      color: '#fff',
                                      fontSize: '14.5px',
                                      fontWeight: '900',
                                      cursor: isBusy ? 'wait' : 'pointer',
                                      opacity: isBusy ? 0.7 : 1,
                                      fontFamily: 'Cairo, sans-serif',
                                    }}
                                  >
                                    {isBusy ? '⏳ جاري المعالجة...' : '✅ اعتماد الطلب وإضافة الباقة'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDecision(order.id, 'reject')}
                                    style={{
                                      flex: '0 1 160px',
                                      padding: '10px 16px',
                                      borderRadius: '10px',
                                      border: '1.5px solid #f87171',
                                      background: 'linear-gradient(180deg, #dc2626 0%, #991b1b 100%)',
                                      color: '#fff',
                                      fontSize: '14.5px',
                                      fontWeight: '900',
                                      cursor: isBusy ? 'wait' : 'pointer',
                                      opacity: isBusy ? 0.7 : 1,
                                      fontFamily: 'Cairo, sans-serif',
                                    }}
                                  >
                                    ✕ رفض الطلب
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div
                                style={{
                                  fontSize: '12.5px',
                                  color: '#94a3b8',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '12px',
                                  borderTop: '1px solid rgba(148, 163, 184, 0.2)',
                                  paddingTop: '8px',
                                }}
                              >
                                {order.reviewedBy && <span>المراجع: {order.reviewedBy}</span>}
                                {order.reviewedAt && <span>وقت القرار: {formatArabicDateTime(order.reviewedAt)}</span>}
                                {order.creditedAt && (
                                  <span style={{ color: '#6ee7b7' }}>
                                    وقت الصرف: {formatArabicDateTime(order.creditedAt)}
                                  </span>
                                )}
                                {order.reviewNote && (
                                  <span style={{ color: '#fde68a' }}>ملاحظة: {order.reviewNote}</span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* Editable Client Transfer Account Details */
                <form
                  onSubmit={handleSaveConfig}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: '1.5px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '14px',
                    padding: '16px',
                  }}
                >
                  <div style={{ fontSize: '14px', color: '#bae6fd', lineHeight: 1.6 }}>
                    هذه البيانات تظهر للاعبين عند اختيار أي باقة جواهر أو سفن شحن لإجراء التحويل المباشر.
                  </div>

                  {[
                    { key: 'bankName', label: 'اسم البنك / المحفظة *', placeholder: 'مثال: مصرف الراجحي' },
                    { key: 'accountHolder', label: 'اسم صاحب الحساب *', placeholder: 'الاسم الكامل لصاحب الحساب' },
                    { key: 'iban', label: 'رقم الآيبان (IBAN)', placeholder: 'SA00 0000 0000 0000 0000 0000', ltr: true },
                    { key: 'accountNumber', label: 'رقم الحساب البنكي', placeholder: 'اختياري', ltr: true },
                    { key: 'stcPay', label: 'STC Pay / رقم المحفظة', placeholder: 'اختياري (مثال: 05XXXXXXXX)', ltr: true },
                  ].map((field) => (
                    <label
                      key={field.key}
                      style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13.5px', fontWeight: '800', color: '#e2e8f0' }}
                    >
                      <span>{field.label}</span>
                      <input
                        type="text"
                        value={(cfgForm as any)[field.key] || ''}
                        onChange={(e) =>
                          setCfgForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid rgba(148, 163, 184, 0.4)',
                          background: 'rgba(2, 6, 23, 0.9)',
                          color: '#fff',
                          fontSize: '14px',
                          direction: field.ltr ? 'ltr' : 'rtl',
                          textAlign: field.ltr ? 'left' : 'right',
                          fontFamily: 'Cairo, sans-serif',
                          boxSizing: 'border-box',
                        }}
                      />
                    </label>
                  ))}

                  <label
                    style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13.5px', fontWeight: '800', color: '#e2e8f0' }}
                  >
                    <span>تعليمات التحويل للاعب</span>
                    <textarea
                      rows={3}
                      value={cfgForm.instructions}
                      onChange={(e) => setCfgForm((prev) => ({ ...prev, instructions: e.target.value }))}
                      placeholder="تعليمات واضحة حول كيفية التحويل وإدخال رقم المرجع..."
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid rgba(148, 163, 184, 0.4)',
                        background: 'rgba(2, 6, 23, 0.9)',
                        color: '#fff',
                        fontSize: '14px',
                        fontFamily: 'Cairo, sans-serif',
                        boxSizing: 'border-box',
                        resize: 'vertical',
                      }}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={savingConfig}
                    style={{
                      marginTop: '4px',
                      padding: '12px 18px',
                      borderRadius: '12px',
                      border: '1.5px solid #38bdf8',
                      background: 'linear-gradient(180deg, #0284c7 0%, #0369a1 100%)',
                      color: '#fff',
                      fontSize: '15px',
                      fontWeight: '900',
                      cursor: savingConfig ? 'wait' : 'pointer',
                      fontFamily: 'Cairo, sans-serif',
                    }}
                  >
                    {savingConfig ? '⏳ جاري الحفظ...' : '💾 حفظ بيانات التحويل'}
                  </button>
                </form>
              )}
            </div>
        </div>
      </div>
    </div>
  );
}
