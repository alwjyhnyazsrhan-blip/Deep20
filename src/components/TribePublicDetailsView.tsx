import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { getTribeDoc } from '../services/supabaseDb';
import { extractEmailUsername, resolveRealUsername } from '../utils/playerIdentity';
import { getTribeLevelFromPower, getTribeMaxMembers, MAX_TRIBE_LEVEL } from '../utils/tribeProgression';

interface TribePublicDetailsViewProps {
  tribe: any;
  tribes?: any[];
  setTribes?: React.Dispatch<React.SetStateAction<any[]>>;
  realPlayers: any[];
  currentUser: any;
  currentTribeId?: string;
  outgoingTribeJoinRequests?: Array<{ id: string; tribeId: string; status?: string; tribeName?: string }>;
  onJoinTribe?: (tribe: any) => Promise<boolean> | boolean;
  onCancelTribeJoin?: (req: any) => Promise<void> | void;
  onOpenMyTribe?: () => void;
  onVisitPlayerHarbor: (player: any) => void;
  onClose: () => void;
  zIndex?: number;
}

const CrestSquareIcon: React.FC<{ emblem?: string; size?: number }> = ({ emblem, size = 136 }) => {
  const gradId = React.useId();
  const sym = (emblem || '⚔️').trim();
  if (sym === '⚔️' || !sym) {
    return (
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>
        <path d="M13 11L20 13L48 44L44 48L15 17L13 11Z" fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M40 50L52 38" stroke="#d4a84f" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M46 46L53 53" stroke="#855814" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M51 11L44 13L16 44L20 48L49 17L51 11Z" fill={`url(#${gradId})`} stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M24 50L12 38" stroke="#d4a84f" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M18 46L11 53" stroke="#855814" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (sym === '⚓') {
    return (
      <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="18" r="5" stroke="#e2c072" strokeWidth="3.2" />
        <path d="M32 23V48M22 29H42M16 38C16 47 23 51 32 51C41 51 48 47 48 38" stroke="#e2c072" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <span style={{ fontSize: `${Math.round(size * 0.6)}px`, lineHeight: 1, userSelect: 'none' }}>
      {sym}
    </span>
  );
};

const GoldMedalBadge: React.FC = () => (
  <svg width="48" height="48" viewBox="0 0 44 44" fill="none" aria-hidden="true" style={{ flexShrink: 0, filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.85))' }}>
    <path d="M15 4H29L26 14H18L15 4Z" fill="#b91c1c" stroke="#f59e0b" strokeWidth="1.2" />
    <path d="M19.5 4H24.5V14H19.5V4Z" fill="#ef4444" />
    <circle cx="22" cy="25" r="13" fill="#b45309" stroke="#fde047" strokeWidth="2.2" />
    <circle cx="22" cy="25" r="9.5" fill="#eab308" stroke="#fef08a" strokeWidth="1.2" />
    <path d="M22 18.5L23.9 22.4L28.2 23L25.1 26L25.8 30.3L22 28.2L18.2 30.3L18.9 26L15.8 23L20.1 22.4L22 18.5Z" fill="#fef08a" stroke="#92400e" strokeWidth="0.8" />
  </svg>
);

const GoldLeaderCrown: React.FC = () => (
  <svg width="34" height="28" viewBox="0 0 32 26" fill="none" aria-hidden="true" style={{ flexShrink: 0, filter: 'drop-shadow(0 2px 6px rgba(250,204,21,0.6))' }}>
    <path d="M3 20L5.5 7L11.5 13L16 4L20.5 13L26.5 7L29 20H3Z" fill="#facc15" stroke="#78350f" strokeWidth="1.5" strokeLinejoin="round" />
    <rect x="4" y="21" width="24" height="3.2" rx="1.4" fill="#eab308" stroke="#78350f" strokeWidth="1.1" />
  </svg>
);

function renderMemberAvatar(avatar?: string) {
  const val = String(avatar || '').trim();
  if (val && (val.startsWith('/') || val.startsWith('http://') || val.startsWith('https://') || val.startsWith('data:image'))) {
    return (
      <img
        src={val}
        alt="صورة العضو"
        referrerPolicy="no-referrer"
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    );
  }
  return <span style={{ fontSize: '40px', lineHeight: 1, userSelect: 'none' }}>{val || '⚓'}</span>;
}

export const TribePublicDetailsView: React.FC<TribePublicDetailsViewProps> = ({
  tribe,
  tribes = [],
  setTribes,
  realPlayers,
  currentUser,
  currentTribeId = '',
  outgoingTribeJoinRequests = [],
  onJoinTribe,
  onCancelTribeJoin,
  onOpenMyTribe,
  onVisitPlayerHarbor,
  onClose,
  zIndex = 10020,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'info' | 'members'>('info');
  const [freshTribeData, setFreshTribeData] = useState<any | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const cleanTribeId = String(tribe?.id || '').trim();

  useEffect(() => {
    setActiveSubTab('info');
    setFreshTribeData(null);
  }, [cleanTribeId]);

  useEffect(() => {
    if (!cleanTribeId) return;
    let cancelled = false;
    getTribeDoc(cleanTribeId)
      .then((doc) => {
        if (cancelled || !doc) return;
        setFreshTribeData(doc);
        if (setTribes) {
          setTribes((prev) => {
            const exists = prev.some((t) => String(t.id) === String(doc.id));
            if (!exists) return [doc, ...prev];
            return prev.map((t) => (String(t.id) === String(doc.id) ? { ...t, ...doc } : t));
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cleanTribeId, setTribes]);

  const resolvedTribe = useMemo(() => {
    const fromList = tribes.find((t) => String(t.id) === cleanTribeId);
    const merged = { ...(tribe || {}), ...(fromList || {}), ...(freshTribeData || {}) };
    const points = Math.max(0, Number(merged.power ?? merged.points ?? merged.donations ?? 0) || 0);
    const donations = Math.max(0, Number(merged.donations ?? 0) || 0);
    const level = Math.max(1, Number(merged.level) || getTribeLevelFromPower(points));
    const maxMembers = Math.max(1, Number(merged.maxMembers) || getTribeMaxMembers(level));
    const membersCount = Math.max(
      0,
      Number(merged.membersCount ?? (Array.isArray(merged.members) ? merged.members.length : 0)) || 0
    );
    return {
      ...merged,
      id: cleanTribeId || String(merged.id || ''),
      name: String(merged.name || 'قبيلة').trim(),
      emblem: String(merged.emblem || '⚔️').trim() || '⚔️',
      leaderId: String(merged.leaderId || '').trim(),
      leaderName: resolveRealUsername(merged.leaderName) || String(merged.leaderName || '').trim(),
      statement: String(merged.statement || '').trim(),
      description: String(merged.description || '').trim(),
      points,
      donations,
      level,
      maxMembers,
      membersCount,
    };
  }, [tribe, tribes, freshTribeData, cleanTribeId]);

  const myUid = String(currentUser?.uid || '').trim();
  const isMember = Boolean(
    (currentTribeId && String(currentTribeId) === String(resolvedTribe.id)) ||
      (myUid && Array.isArray(resolvedTribe.members) && resolvedTribe.members.includes(myUid))
  );
  const pendingReq = !isMember
    ? outgoingTribeJoinRequests.find(
        (r) => String(r.tribeId) === String(resolvedTribe.id) && r.status === 'PENDING'
      )
    : undefined;
  const isFull = !isMember && resolvedTribe.membersCount >= resolvedTribe.maxMembers;

  const tribeMembers = useMemo(() => {
    const tid = String(resolvedTribe.id || '').trim();
    const memberIds = Array.isArray(resolvedTribe.members)
      ? resolvedTribe.members.map((m: any) => String(m || '').trim()).filter(Boolean)
      : [];
    const leaderUid = String(resolvedTribe.leaderId || '').trim();

    const matched = realPlayers.filter((p) => {
      const pId = String(p.userId || p.id || '').trim();
      return (pId && memberIds.includes(pId)) || (tid && String(p.tribeId || '').trim() === tid);
    });

    const mapped = matched.map((p) => {
      const pId = String(p.userId || p.id || '').trim();
      const displayName =
        resolveRealUsername(p.username, p.displayName, extractEmailUsername(p.email)) || 'قبطان';
      const isLeader = Boolean(
        (leaderUid && pId === leaderUid) ||
          (resolvedTribe.leaderName && displayName === resolvedTribe.leaderName)
      );
      const isSelf = Boolean(myUid && pId === myUid);
      const monsterPts = Number(resolvedTribe.monster?.contributions?.[pId]?.points || 0) || 0;
      const memberDonations = Math.max(
        Number(p.tribeDonations ?? p.donations ?? 0) || 0,
        monsterPts
      );
      return {
        id: pId,
        name: displayName,
        avatar: p.avatar || '⚓',
        donations: memberDonations,
        isLeader,
        isSelf,
        player: p,
      };
    });

    const hasLeader = mapped.some((m) => m.isLeader);
    if (!hasLeader && (leaderUid || resolvedTribe.leaderName)) {
      mapped.unshift({
        id: leaderUid || `leader_${tid}`,
        name: resolvedTribe.leaderName || 'شيخ القبيلة',
        avatar: '👑',
        donations: 0,
        isLeader: true,
        isSelf: Boolean(myUid && leaderUid === myUid),
        player: leaderUid
          ? {
              id: leaderUid,
              userId: leaderUid,
              username: resolvedTribe.leaderName || 'شيخ القبيلة',
              tribeId: tid,
              tribeName: resolvedTribe.name,
            }
          : null,
      });
    }

    mapped.sort((a, b) => {
      if (a.isLeader !== b.isLeader) return a.isLeader ? -1 : 1;
      return b.donations - a.donations;
    });

    return mapped;
  }, [resolvedTribe, realPlayers, myUid]);

  const leaderMember = tribeMembers.find((m) => m.isLeader) || null;
  const statementText = resolvedTribe.statement || resolvedTribe.description;

  const handleJoinAction = async () => {
    if (isBusy) return;
    if (isMember) {
      onClose();
      onOpenMyTribe?.();
      return;
    }
    if (pendingReq && onCancelTribeJoin) {
      setIsBusy(true);
      try {
        await onCancelTribeJoin(pendingReq);
      } finally {
        setIsBusy(false);
      }
      return;
    }
    if (isFull || !onJoinTribe) return;
    setIsBusy(true);
    try {
      const joined = await onJoinTribe(resolvedTribe);
      if (joined) {
        onClose();
        onOpenMyTribe?.();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenMemberOrLeaderHarbor = (playerObj: any | null) => {
    if (!playerObj) return;
    onClose();
    onVisitPlayerHarbor(playerObj);
  };

  return (
    <div
      dir="rtl"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex,
        background: 'linear-gradient(180deg, #0b0e14 0%, #14110c 55%, #090b10 100%)',
        color: '#ffffff',
        fontFamily: "'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif",
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Top Header with Tribe Name */}
      <div
        style={{
          width: '100%',
          minHeight: '78px',
          padding: '14px 24px',
          background: 'linear-gradient(180deg, #1f232c 0%, #101218 100%)',
          borderBottom: '3.5px solid #e7b952',
          boxShadow: '0 8px 24px rgba(0,0,0,0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(28px, 5vw, 40px)',
            fontWeight: '900',
            color: '#f8d367',
            textShadow: '0 3px 10px rgba(0,0,0,0.95)',
            textAlign: 'center',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {resolvedTribe.name}
        </h1>
      </div>

      {/* Main Centered Full-Screen Container */}
      <div
        style={{
          width: '100%',
          maxWidth: '920px',
          margin: '0 auto',
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {/* Two Large Beveled Tabs: بيانات القبيلة | الأعضاء */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            padding: '16px 20px 14px 20px',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setActiveSubTab('info')}
            style={{
              height: '62px',
              borderRadius: '10px',
              border: activeSubTab === 'info' ? '2.5px solid #fde047' : '2.5px solid #60a5fa',
              background:
                activeSubTab === 'info'
                  ? 'linear-gradient(180deg, #eab308 0%, #b47812 58%, #784b08 100%)'
                  : 'linear-gradient(180deg, #2563eb 0%, #1d4ed8 58%, #1e3a8a 100%)',
              color: activeSubTab === 'info' ? '#1c1102' : '#ffffff',
              fontFamily: 'inherit',
              fontSize: 'clamp(22px, 3.6vw, 28px)',
              fontWeight: '900',
              cursor: 'pointer',
              boxShadow:
                activeSubTab === 'info'
                  ? '0 0 18px rgba(250, 204, 21, 0.45), inset 0 2px 0 rgba(254, 240, 138, 0.65)'
                  : '0 4px 12px rgba(0,0,0,0.5), inset 0 2px 0 rgba(191, 219, 254, 0.35)',
            }}
          >
            بيانات القبيلة
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('members')}
            style={{
              height: '62px',
              borderRadius: '10px',
              border: activeSubTab === 'members' ? '2.5px solid #fde047' : '2.5px solid #60a5fa',
              background:
                activeSubTab === 'members'
                  ? 'linear-gradient(180deg, #eab308 0%, #b47812 58%, #784b08 100%)'
                  : 'linear-gradient(180deg, #2563eb 0%, #1d4ed8 58%, #1e3a8a 100%)',
              color: activeSubTab === 'members' ? '#1c1102' : '#ffffff',
              fontFamily: 'inherit',
              fontSize: 'clamp(22px, 3.6vw, 28px)',
              fontWeight: '900',
              cursor: 'pointer',
              boxShadow:
                activeSubTab === 'members'
                  ? '0 0 18px rgba(250, 204, 21, 0.45), inset 0 2px 0 rgba(254, 240, 138, 0.65)'
                  : '0 4px 12px rgba(0,0,0,0.5), inset 0 2px 0 rgba(191, 219, 254, 0.35)',
            }}
          >
            الأعضاء ({tribeMembers.length || resolvedTribe.membersCount})
          </button>
        </div>

        {/* Ornate Gold Divider Line Below Tabs */}
        <div
          style={{
            width: '100%',
            height: '3px',
            background: 'linear-gradient(90deg, transparent 0%, #d4a84f 18%, #fde047 50%, #d4a84f 82%, transparent 100%)',
            flexShrink: 0,
          }}
        />

        {/* TAB 1: بيانات القبيلة */}
        {activeSubTab === 'info' ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: '22px 22px 28px 22px',
              gap: '20px',
            }}
          >
            {/* Row 1: Tribe Name + Join/Status Button */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '14px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: 'clamp(25px, 4vw, 33px)', fontWeight: '900', color: '#ffffff', textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}>
                <span style={{ color: '#e6cfa0' }}>الإسم: </span>
                <span>{resolvedTribe.name}</span>
              </div>

              {isMember ? (
                <button
                  type="button"
                  onClick={handleJoinAction}
                  style={{
                    minWidth: '154px',
                    height: '54px',
                    padding: '0 22px',
                    borderRadius: '10px',
                    border: '2.5px solid #86efac',
                    background: 'linear-gradient(180deg, #22c55e 0%, #15803d 100%)',
                    color: '#ffffff',
                    fontFamily: 'inherit',
                    fontSize: '22px',
                    fontWeight: '900',
                    cursor: 'pointer',
                    boxShadow: '0 6px 16px rgba(22, 163, 74, 0.4)',
                  }}
                >
                  دخول قبيلتك
                </button>
              ) : pendingReq ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleJoinAction}
                  style={{
                    minWidth: '175px',
                    height: '54px',
                    padding: '0 20px',
                    borderRadius: '10px',
                    border: '2.5px solid #7dd3fc',
                    background: 'linear-gradient(180deg, #0284c7 0%, #0c4a6e 100%)',
                    color: '#ffffff',
                    fontFamily: 'inherit',
                    fontSize: '20px',
                    fontWeight: '900',
                    cursor: isBusy ? 'wait' : 'pointer',
                  }}
                >
                  {isBusy ? 'جاري...' : '⏳ بانتظار الشيخ'}
                </button>
              ) : isFull ? (
                <span
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: '2px solid #64748b',
                    background: '#1e293b',
                    color: '#cbd5e1',
                    fontSize: '20px',
                    fontWeight: '900',
                  }}
                >
                  مكتملة ({resolvedTribe.membersCount}/{resolvedTribe.maxMembers})
                </span>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleJoinAction}
                  style={{
                    minWidth: '145px',
                    height: '54px',
                    padding: '0 28px',
                    borderRadius: '10px',
                    border: '2.5px solid #93c5fd',
                    background: 'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 55%, #1e3a8a 100%)',
                    color: '#ffffff',
                    fontFamily: 'inherit',
                    fontSize: '24px',
                    fontWeight: '900',
                    cursor: isBusy ? 'wait' : 'pointer',
                    boxShadow: '0 6px 18px rgba(37, 99, 235, 0.5)',
                  }}
                >
                  {isBusy ? 'جاري...' : 'انضمام'}
                </button>
              )}
            </div>

            {/* Row 2: Emblem */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <span style={{ fontSize: 'clamp(24px, 3.8vw, 30px)', fontWeight: '900', color: '#e6cfa0' }}>الرمز:</span>
              <div
                style={{
                  width: '136px',
                  height: '136px',
                  borderRadius: '16px',
                  border: '3px solid #e7b952',
                  background: 'radial-gradient(circle, #1a2332 0%, #090d14 100%)',
                  boxShadow: '0 10px 26px rgba(0,0,0,0.8), inset 0 0 18px rgba(231, 185, 82, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <CrestSquareIcon emblem={resolvedTribe.emblem} size={136} />
              </div>
            </div>

            {/* Row 3: Level & Members */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', fontSize: 'clamp(23px, 3.8vw, 29px)', fontWeight: '900' }}>
              <div>
                <span style={{ color: '#e6cfa0' }}>المستوى: </span>
                <span style={{ color: '#ffffff' }}>
                  {resolvedTribe.level} / {MAX_TRIBE_LEVEL}
                </span>
              </div>
              <span style={{ color: 'rgba(231,185,82,0.55)' }}>|</span>
              <div>
                <span style={{ color: '#e6cfa0' }}>الأعضاء: </span>
                <span style={{ color: '#bae6fd', fontVariantNumeric: 'tabular-nums' }}>
                  {resolvedTribe.membersCount} / {resolvedTribe.maxMembers}
                </span>
              </div>
            </div>

            {/* Row 4: Points & Total Donations */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: 'clamp(23px, 3.8vw, 29px)', fontWeight: '900' }}>
              <div>
                <span style={{ color: '#e6cfa0' }}>نقاط القبيلة: </span>
                <span style={{ color: '#fde047', fontVariantNumeric: 'tabular-nums' }}>
                  {resolvedTribe.points.toLocaleString('en-US')}
                </span>
              </div>
              <div>
                <span style={{ color: '#e6cfa0' }}>إجمالي التبرعات: </span>
                <span style={{ color: '#86efac', fontVariantNumeric: 'tabular-nums' }}>
                  {resolvedTribe.donations.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            {/* Row 5: Tribe Leader (Clickable Link to Leader Harbor) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: 'clamp(23px, 3.8vw, 29px)', fontWeight: '900', flexWrap: 'wrap' }}>
              <span style={{ color: '#e6cfa0' }}>شيخ القبيلة:</span>
              {leaderMember?.player ? (
                <button
                  type="button"
                  onClick={() => handleOpenMemberOrLeaderHarbor(leaderMember.player)}
                  style={{
                    background: 'rgba(56, 189, 248, 0.14)',
                    border: '1.5px solid rgba(96, 165, 250, 0.55)',
                    borderRadius: '10px',
                    padding: '4px 14px',
                    fontFamily: 'inherit',
                    fontSize: 'clamp(23px, 3.8vw, 29px)',
                    fontWeight: '900',
                    color: '#7dd3fc',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  👑 {resolvedTribe.leaderName || leaderMember.name}
                </button>
              ) : (
                <span style={{ color: '#7dd3fc' }}>{resolvedTribe.leaderName || 'غير محدد'}</span>
              )}
            </div>

            {/* Row 6: Tribe Statement */}
            <div style={{ fontSize: 'clamp(23px, 3.8vw, 29px)', fontWeight: '900', color: '#e6cfa0' }}>
              تصريح القبيلة:
            </div>

            <div
              style={{
                width: '100%',
                height: '2.5px',
                background: 'linear-gradient(90deg, transparent 0%, #9b742c 22%, #e7b952 50%, #9b742c 78%, transparent 100%)',
              }}
            />

            <div
              style={{
                padding: '18px 20px',
                borderRadius: '14px',
                background: 'rgba(34, 26, 16, 0.85)',
                border: '2px solid rgba(231, 185, 82, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: 'inset 0 2px 12px rgba(0,0,0,0.5)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: 'clamp(21px, 3.4vw, 25px)', fontWeight: '900', color: '#fde047' }}>
                <span>{resolvedTribe.emblem}</span>
                <span>{resolvedTribe.name}</span>
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 'clamp(20px, 3.4vw, 24px)',
                  fontWeight: '800',
                  color: '#fffbeb',
                  lineHeight: 1.7,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {statementText || 'كن قائداً، اجمع أصدقاءك، لتغزو العالم!'}
              </p>
            </div>
          </div>
        ) : (
          /* TAB 2: الأعضاء */
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {tribeMembers.length > 0 ? (
              tribeMembers.map((member) => {
                const clickable = Boolean(member.player);
                return (
                  <button
                    key={member.id}
                    type="button"
                    disabled={!clickable}
                    onClick={() => {
                      if (clickable && member.player) {
                        handleOpenMemberOrLeaderHarbor(member.player);
                      }
                    }}
                    style={{
                      width: '100%',
                      minHeight: '106px',
                      padding: '16px 22px',
                      background:
                        'linear-gradient(90deg, rgba(16, 18, 24, 0.97) 0%, rgba(26, 22, 18, 0.98) 50%, rgba(16, 18, 24, 0.97) 100%)',
                      border: 'none',
                      borderBottom: '2.5px solid rgba(231, 185, 82, 0.55)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      cursor: clickable ? 'pointer' : 'default',
                      textAlign: 'right',
                      fontFamily: 'inherit',
                      color: '#ffffff',
                    }}
                  >
                    {/* Right Side (in RTL): Avatar + Leader Crown + Name & Score */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: '74px',
                          height: '74px',
                          borderRadius: '12px',
                          border: '2.5px solid #c9a14a',
                          background: '#090d14',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          flexShrink: 0,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.7)',
                        }}
                      >
                        {renderMemberAvatar(member.avatar)}
                      </div>

                      {member.isLeader && <GoldLeaderCrown />}

                      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <div
                          style={{
                            fontSize: 'clamp(23px, 4vw, 29px)',
                            fontWeight: '900',
                            color: '#fef3c7',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            textShadow: '0 2px 6px rgba(0,0,0,0.9)',
                          }}
                        >
                          {member.name}
                        </div>
                        <div
                          style={{
                            fontSize: 'clamp(20px, 3.4vw, 24px)',
                            fontWeight: '900',
                            color: '#7dd3fc',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {member.donations.toLocaleString('en-US')}
                        </div>
                      </div>
                    </div>

                    {/* Left Side (in RTL): Gold Medal + Chevron */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <GoldMedalBadge />
                      {clickable && <ChevronLeft size={28} color="#fde047" />}
                    </div>
                  </button>
                );
              })
            ) : (
              <div style={{ padding: '48px 24px', textAlign: 'center', fontSize: '24px', fontWeight: '800', color: '#cbd5e1' }}>
                لا توجد بيانات للأعضاء حالياً.
              </div>
            )}
          </div>
        )}

        {/* Bottom Carved Dark-Wood Back Button: عودة ← */}
        <div style={{ padding: '18px 20px 28px 20px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%',
              height: '72px',
              borderRadius: '12px',
              border: '3px solid #c9a14a',
              background: 'linear-gradient(180deg, #4b311b 0%, #301d0e 58%, #1e1107 100%)',
              boxShadow: '0 10px 24px rgba(0,0,0,0.85), inset 0 2px 0 rgba(254, 240, 138, 0.35)',
              color: '#fef3c7',
              fontFamily: 'inherit',
              fontSize: 'clamp(25px, 4vw, 30px)',
              fontWeight: '900',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            <span>عودة</span>
            <span style={{ fontSize: '30px', lineHeight: 1 }}>←</span>
          </button>
        </div>
      </div>
    </div>
  );
};
