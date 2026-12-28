export interface TribeLevelRule {
  level: number;
  numberAr: string;
  title: string;
  pointsRequired: number;
  maxMembers: number;
  icon: string;
  accentColor: string;
  bonusDesc: string;
}

export const MAX_TRIBE_LEVEL = 5;

export const TRIBE_LEVEL_RULES: TribeLevelRule[] = [
  {
    level: 1,
    numberAr: '١',
    title: 'مستوى القبيلة الأول',
    pointsRequired: 100_000,
    maxMembers: 8,
    icon: '⚓',
    accentColor: '#ca8a04',
    bonusDesc: 'سعة التحالف ٨ أعضاء • الهدف المطلوب للترقية: 100,000 نقطة قوة.',
  },
  {
    level: 2,
    numberAr: '٢',
    title: 'مستوى القبيلة الثاني',
    pointsRequired: 200_000,
    maxMembers: 9,
    icon: '🌊',
    accentColor: '#38bdf8',
    bonusDesc: 'سعة التحالف ٩ أعضاء • الهدف المطلوب للترقية: 200,000 نقطة قوة.',
  },
  {
    level: 3,
    numberAr: '٣',
    title: 'مستوى القبيلة الثالث',
    pointsRequired: 300_000,
    maxMembers: 10,
    icon: '🛡️',
    accentColor: '#a855f7',
    bonusDesc: 'سعة التحالف ١٠ أعضاء • الهدف المطلوب للترقية: 300,000 نقطة قوة.',
  },
  {
    level: 4,
    numberAr: '٤',
    title: 'مستوى القبيلة الرابع',
    pointsRequired: 400_000,
    maxMembers: 11,
    icon: '⚔️',
    accentColor: '#06b6d4',
    bonusDesc: 'سعة التحالف ١١ عضواً • الهدف المطلوب للترقية: 400,000 نقطة قوة.',
  },
  {
    level: 5,
    numberAr: '٥',
    title: 'مستوى القبيلة الخامس',
    pointsRequired: 500_000,
    maxMembers: 12,
    icon: '👑',
    accentColor: '#eab308',
    bonusDesc: 'أقصى مستوى للقبيلة: سعة ١٢ عضواً • القوة المستهدفة 500,000 نقطة.',
  },
];

export const TRIBE_PVP_POINTS = {
  blackDeathNuke: 210,
  detonationMessage: 135,
  largeRocket: 10,
  mediumRocket: 5,
  smallRocket: 1,
} as const;

export type MonsterAttackWeaponKey =
  | 'smallRocket'
  | 'mediumRocket'
  | 'largeRocket'
  | 'adBomb'
  | 'atomicBomb'
  | 'fleet';

export const MONSTER_WEAPON_CONTRIBUTION_POINTS: Record<MonsterAttackWeaponKey, number> = {
  atomicBomb: TRIBE_PVP_POINTS.blackDeathNuke,     // 210 - الذرية / الموت الأسود
  adBomb: TRIBE_PVP_POINTS.detonationMessage,      // 135 - رسالة التفجير
  largeRocket: TRIBE_PVP_POINTS.largeRocket,       // 10  - صاروخ كبير
  mediumRocket: TRIBE_PVP_POINTS.mediumRocket,     // 5   - صاروخ متوسط
  smallRocket: TRIBE_PVP_POINTS.smallRocket,       // 1   - صاروخ صغير
  fleet: 1,                                        // 1   - هجوم الأسطول
};

export const MONSTER_WEAPON_ARABIC_LABELS: Record<MonsterAttackWeaponKey, string> = {
  atomicBomb: 'قنبلة الموت الأسود (الذرية) ☢️',
  adBomb: 'رسالة التفجير 📡',
  largeRocket: 'صاروخ كبير 💥',
  mediumRocket: 'صاروخ متوسط 🚀',
  smallRocket: 'صاروخ صغير 🚀',
  fleet: 'هجوم الأسطول ⚓',
};

export const TRIBE_MONSTER_DEFEAT_TRIBE_BONUS = 8_000;
export const TRIBE_MONSTER_SOLO_PLAYER_POINTS = 1_300;

export const TRIBE_POINT_SOURCES: Array<{
  id: string;
  order: string;
  title: string;
  subtitle: string;
  icon: string;
}> = [
  {
    id: 'monster',
    order: '1-',
    title: 'القضاء على وحش القبيلة (لقوة القبيلة فقط)',
    subtitle:
      'منفرداً: تُضاف +8,000 نقطة لقوة القبيلة وتحصل على +1,300 نقطة. بمشاركة الأعضاء: تُوزع النقاط لكل عضو حسب سلاحه وتُضاف +8,000 نقطة لقوة القبيلة لرفع مستوى القبيلة وزيادة سعتها.',
    icon: '🐙',
  },
  {
    id: 'pvp',
    order: '2-',
    title: 'مهاجمة موانئ اللاعبين الآخرين (لقوة القبيلة فقط)',
    subtitle:
      'تُضاف هذه النقاط مباشرة إلى قوة القبيلة لرفع مستواها: قنبلة الموت الأسود (+210)، رسالة التفجير (+135)، صاروخ كبير (+10)، صاروخ متوسط (+5)، صاروخ صغير (+1).',
    icon: '⚔️',
  },
  {
    id: 'donate',
    order: '3-',
    title: 'التبرع بالذهب للقبيلة (لتبرعات القبيلة فقط)',
    subtitle:
      'كل ١ ذهب تتبرع به (50 ذهب كل 24 ساعة) يضاف إلى تبرعات القبيلة وتبرعاتك فقط ولا ينضاف إلى قوة القبيلة.',
    icon: '🪙',
  },
];

export const getTribeMaxMembers = (level: number = 1): number => {
  const safeLvl = Math.min(MAX_TRIBE_LEVEL, Math.max(1, Number(level) || 1));
  return 7 + safeLvl; // L1=8, L2=9, L3=10, L4=11, L5=12
};

export const getTribeLevelTarget = (level: number = 1): number => {
  const safeLvl = Math.min(MAX_TRIBE_LEVEL, Math.max(1, Number(level) || 1));
  return safeLvl * 100_000; // L1=100k, L2=200k, L3=300k, L4=400k, L5=500k
};

export const getTribeLevelFromPower = (power: number = 0): number => {
  const safePower = Math.max(0, Number(power) || 0);
  if (safePower >= 400_000) return 5;
  if (safePower >= 300_000) return 4;
  if (safePower >= 200_000) return 3;
  if (safePower >= 100_000) return 2;
  return 1;
};

export interface TribeMonsterWeaponCounts {
  smallRocket: number;
  mediumRocket: number;
  largeRocket: number;
  adBomb: number;
  atomicBomb: number;
  fleet: number;
}

export interface TribeMonsterMemberContribution {
  memberId: string;
  memberName: string;
  memberAvatar?: string;
  points: number;
  totalDamage: number;
  attacksCount: number;
  weapons: TribeMonsterWeaponCounts;
  lastWeaponKey: MonsterAttackWeaponKey;
  lastWeaponLabel: string;
  lastAttackAt: string;
}

export interface TribeMonsterAttackLog {
  id: string;
  attackerId: string;
  attackerName: string;
  damage: number;
  pointsEarned: number;
  weaponKey?: MonsterAttackWeaponKey;
  weaponLabel: string;
  isKill?: boolean;
  time: string;
}

export interface TribeMonsterState {
  level: number;
  name: string;
  icon: string;
  hp: number;
  maxHp: number;
  defeatsCount: number;
  lastAttackAt?: string;
  lastAttackerName?: string;
  lastDamage?: number;
  attackLog?: TribeMonsterAttackLog[];
  contributions?: Record<string, TribeMonsterMemberContribution>;
  currentRoundAttackerIds?: string[];
  currentRoundWeaponPoints?: Record<string, number>;
  currentRoundMemberShips?: Record<string, string>;
  lastDefeatMode?: 'solo' | 'coop';
  lastDefeatParticipants?: string[];
  lastDefeatMemberPoints?: Record<string, number>;
}

const MONSTER_ROSTER: Array<{ name: string; icon: string }> = [
  { name: 'وحش القبيلة', icon: '🔱' },
];

const emptyWeaponCounts = (): TribeMonsterWeaponCounts => ({
  smallRocket: 0,
  mediumRocket: 0,
  largeRocket: 0,
  adBomb: 0,
  atomicBomb: 0,
  fleet: 0,
});

const normalizeContributionsMap = (
  raw: any
): Record<string, TribeMonsterMemberContribution> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, TribeMonsterMemberContribution> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!val || typeof val !== 'object') continue;
    const v = val as Record<string, any>;
    const w = (v.weapons && typeof v.weapons === 'object' ? v.weapons : {}) as Record<string, any>;
    const memberId = String(v.memberId || key).trim();
    if (!memberId) continue;
    result[memberId] = {
      memberId,
      memberName: String(v.memberName || 'قبطان'),
      memberAvatar: typeof v.memberAvatar === 'string' ? v.memberAvatar : undefined,
      points: Math.max(0, Number(v.points) || 0),
      totalDamage: Math.max(0, Number(v.totalDamage) || 0),
      attacksCount: Math.max(0, Number(v.attacksCount) || 0),
      weapons: {
        smallRocket: Math.max(0, Number(w.smallRocket) || 0),
        mediumRocket: Math.max(0, Number(w.mediumRocket) || 0),
        largeRocket: Math.max(0, Number(w.largeRocket) || 0),
        adBomb: Math.max(0, Number(w.adBomb) || 0),
        atomicBomb: Math.max(0, Number(w.atomicBomb) || 0),
        fleet: Math.max(0, Number(w.fleet) || 0),
      },
      lastWeaponKey: (v.lastWeaponKey as MonsterAttackWeaponKey) || 'smallRocket',
      lastWeaponLabel: String(v.lastWeaponLabel || ''),
      lastAttackAt: String(v.lastAttackAt || ''),
    };
  }
  return result;
};

const normalizeAttackerIdList = (raw: any): string[] => {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(raw.map((id) => String(id || '').trim()).filter(Boolean))
  );
};

const normalizeMemberShipsMap = (raw: any): Record<string, string> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw)) {
    const memberId = String(key || '').trim();
    const shipId = String(val || '').trim();
    if (memberId && shipId) {
      result[memberId] = shipId;
    }
  }
  return result;
};

const normalizeRoundWeaponPointsMap = (raw: any): Record<string, number> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw)) {
    const memberId = String(key || '').trim();
    const pts = Math.max(0, Number(val) || 0);
    if (memberId && pts > 0) {
      result[memberId] = pts;
    }
  }
  return result;
};

export const TRIBE_MONSTER_FIXED_MAX_HP = 1_100_000;

export const createTribeMonster = (
  monsterLevel: number = 1,
  defeatsCount: number = 0,
  preservedContributions?: Record<string, TribeMonsterMemberContribution>,
  preservedLogs?: TribeMonsterAttackLog[]
): TribeMonsterState => {
  const safeLvl = Math.max(1, Number(monsterLevel) || 1);
  const template = MONSTER_ROSTER[(safeLvl - 1) % MONSTER_ROSTER.length];
  const maxHp = TRIBE_MONSTER_FIXED_MAX_HP;
  return {
    level: safeLvl,
    name: template.name,
    icon: template.icon,
    hp: maxHp,
    maxHp,
    defeatsCount,
    attackLog: Array.isArray(preservedLogs) ? preservedLogs.slice(0, 20) : [],
    contributions: preservedContributions ? { ...preservedContributions } : {},
    currentRoundAttackerIds: [],
    currentRoundWeaponPoints: {},
    currentRoundMemberShips: {},
  };
};

export const normalizeTribeMonster = (rawMonster: any): TribeMonsterState => {
  if (!rawMonster || typeof rawMonster !== 'object') {
    return createTribeMonster(1, 0);
  }
  const lvl = Math.max(1, Number(rawMonster.level) || 1);
  const template = MONSTER_ROSTER[(lvl - 1) % MONSTER_ROSTER.length];
  const maxHp = TRIBE_MONSTER_FIXED_MAX_HP;
  const rawHp =
    typeof rawMonster.hp === 'number' && Number.isFinite(rawMonster.hp)
      ? rawMonster.hp
      : maxHp;
  const hp = Math.max(0, Math.min(maxHp, rawHp));
  return {
    level: lvl,
    name: template.name,
    icon: template.icon,
    hp,
    maxHp,
    defeatsCount: Math.max(0, Number(rawMonster.defeatsCount) || 0),
    lastAttackAt: rawMonster.lastAttackAt,
    lastAttackerName: rawMonster.lastAttackerName,
    lastDamage: rawMonster.lastDamage,
    attackLog: Array.isArray(rawMonster.attackLog) ? rawMonster.attackLog.slice(0, 20) : [],
    contributions: normalizeContributionsMap(rawMonster.contributions),
    currentRoundAttackerIds: normalizeAttackerIdList(rawMonster.currentRoundAttackerIds),
    currentRoundWeaponPoints: normalizeRoundWeaponPointsMap(rawMonster.currentRoundWeaponPoints),
    currentRoundMemberShips: normalizeMemberShipsMap(rawMonster.currentRoundMemberShips),
    ...(rawMonster.lastDefeatMode === 'solo' || rawMonster.lastDefeatMode === 'coop'
      ? { lastDefeatMode: rawMonster.lastDefeatMode }
      : {}),
    ...(Array.isArray(rawMonster.lastDefeatParticipants)
      ? { lastDefeatParticipants: normalizeAttackerIdList(rawMonster.lastDefeatParticipants) }
      : {}),
    ...(rawMonster.lastDefeatMemberPoints && typeof rawMonster.lastDefeatMemberPoints === 'object'
      ? { lastDefeatMemberPoints: normalizeRoundWeaponPointsMap(rawMonster.lastDefeatMemberPoints) }
      : {}),
  };
};

export const mergeTribeMonsterStates = (baseRaw: any, otherRaw: any): TribeMonsterState => {
  if (!otherRaw) return normalizeTribeMonster(baseRaw);
  if (!baseRaw) return normalizeTribeMonster(otherRaw);

  const a = normalizeTribeMonster(baseRaw);
  const b = normalizeTribeMonster(otherRaw);

  const mergedContributions: Record<string, TribeMonsterMemberContribution> = {};
  const allMemberIds = new Set<string>([
    ...Object.keys(a.contributions || {}),
    ...Object.keys(b.contributions || {}),
  ]);
  for (const mid of allMemberIds) {
    const ca = a.contributions?.[mid];
    const cb = b.contributions?.[mid];
    if (ca && cb) {
      const aTime = Date.parse(ca.lastAttackAt || '') || 0;
      const bTime = Date.parse(cb.lastAttackAt || '') || 0;
      const latest = bTime > aTime ? cb : ca;
      mergedContributions[mid] = {
        memberId: mid,
        memberName: latest.memberName || ca.memberName || cb.memberName || 'قبطان',
        memberAvatar: latest.memberAvatar || ca.memberAvatar || cb.memberAvatar,
        points: Math.max(ca.points || 0, cb.points || 0),
        totalDamage: Math.max(ca.totalDamage || 0, cb.totalDamage || 0),
        attacksCount: Math.max(ca.attacksCount || 0, cb.attacksCount || 0),
        weapons: {
          smallRocket: Math.max(ca.weapons?.smallRocket || 0, cb.weapons?.smallRocket || 0),
          mediumRocket: Math.max(ca.weapons?.mediumRocket || 0, cb.weapons?.mediumRocket || 0),
          largeRocket: Math.max(ca.weapons?.largeRocket || 0, cb.weapons?.largeRocket || 0),
          adBomb: Math.max(ca.weapons?.adBomb || 0, cb.weapons?.adBomb || 0),
          atomicBomb: Math.max(ca.weapons?.atomicBomb || 0, cb.weapons?.atomicBomb || 0),
          fleet: Math.max(ca.weapons?.fleet || 0, cb.weapons?.fleet || 0),
        },
        lastWeaponKey: latest.lastWeaponKey,
        lastWeaponLabel: latest.lastWeaponLabel,
        lastAttackAt: latest.lastAttackAt,
      };
    } else if (ca) {
      mergedContributions[mid] = ca;
    } else if (cb) {
      mergedContributions[mid] = cb;
    }
  }

  const seenLogs = new Set<string>();
  const mergedLogs: TribeMonsterAttackLog[] = [];
  for (const entry of [...(a.attackLog || []), ...(b.attackLog || [])]) {
    if (!entry?.id || seenLogs.has(entry.id)) continue;
    seenLogs.add(entry.id);
    mergedLogs.push(entry);
    if (mergedLogs.length >= 20) break;
  }

  if (a.level !== b.level) {
    const winner = a.level > b.level ? a : b;
    return {
      ...winner,
      maxHp: TRIBE_MONSTER_FIXED_MAX_HP,
      hp: Math.min(TRIBE_MONSTER_FIXED_MAX_HP, winner.hp),
      defeatsCount: Math.max(a.defeatsCount, b.defeatsCount),
      contributions: normalizeContributionsMap(winner.contributions),
      attackLog: mergedLogs,
    };
  }

  const mergedRoundAttackers = Array.from(
    new Set([...(a.currentRoundAttackerIds || []), ...(b.currentRoundAttackerIds || [])])
  );
  const mergedRoundWeaponPoints: Record<string, number> = {};
  for (const mid of new Set([
    ...Object.keys(a.currentRoundWeaponPoints || {}),
    ...Object.keys(b.currentRoundWeaponPoints || {}),
  ])) {
    const val = Math.max(
      a.currentRoundWeaponPoints?.[mid] || 0,
      b.currentRoundWeaponPoints?.[mid] || 0
    );
    if (val > 0) mergedRoundWeaponPoints[mid] = val;
  }

  const aLastMs = Date.parse(a.lastAttackAt || '') || 0;
  const bLastMs = Date.parse(b.lastAttackAt || '') || 0;
  const newest = bLastMs > aLastMs ? b : a;

  return {
    ...newest,
    maxHp: TRIBE_MONSTER_FIXED_MAX_HP,
    hp: Math.min(TRIBE_MONSTER_FIXED_MAX_HP, Math.min(a.hp, b.hp)),
    defeatsCount: Math.max(a.defeatsCount, b.defeatsCount),
    attackLog: mergedLogs,
    contributions: mergedContributions,
    currentRoundAttackerIds: mergedRoundAttackers,
    currentRoundWeaponPoints: mergedRoundWeaponPoints,
    currentRoundMemberShips: {
      ...(b.currentRoundMemberShips || {}),
      ...(a.currentRoundMemberShips || {}),
    },
    ...(a.lastDefeatMode || b.lastDefeatMode
      ? { lastDefeatMode: a.lastDefeatMode || b.lastDefeatMode }
      : {}),
    ...(a.lastDefeatParticipants || b.lastDefeatParticipants
      ? { lastDefeatParticipants: a.lastDefeatParticipants || b.lastDefeatParticipants }
      : {}),
    ...(a.lastDefeatMemberPoints || b.lastDefeatMemberPoints
      ? { lastDefeatMemberPoints: a.lastDefeatMemberPoints || b.lastDefeatMemberPoints }
      : {}),
  };
};

export interface RecordMonsterContributionParams {
  rawMonster: any;
  attackerId: string;
  attackerName: string;
  attackerAvatar?: string;
  weaponKey: MonsterAttackWeaponKey;
  weaponLabel: string;
  damage: number;
  pointsEarned: number;
  applyHpDamage?: boolean;
  isKillOverride?: boolean;
  expectedMonsterLevel?: number;
  hitId?: string;
}

/**
 * Records a player's weapon strike in the current monster round and settles points upon defeat:
 * - Solo kill (1 attacker): +8,000 tribe donations, +1,300 points for the solo killer.
 * - Co-op kill (2+ attackers): each participating member receives their weapon points sum, plus +8,000 tribe donations.
 */
export const applyMonsterAttackToState = ({
  rawMonster,
  attackerId,
  attackerName,
  attackerAvatar,
  weaponKey,
  weaponLabel,
  damage,
  pointsEarned,
  applyHpDamage = false,
  isKillOverride = false,
  expectedMonsterLevel,
  hitId,
}: RecordMonsterContributionParams): {
  nextMonster: TribeMonsterState;
  actualDamage: number;
  isKill: boolean;
  roundAttackerIds: string[];
  isCoopKill: boolean;
  tribeDonationsDelta: number;
  defeatMemberPoints: Record<string, number>;
  killerPointsEarned: number;
} => {
  const monster = normalizeTribeMonster(rawMonster);
  const nowIso = new Date().toISOString();
  const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

  const alreadyLeveledUp =
    typeof expectedMonsterLevel === 'number' && monster.level > expectedMonsterLevel;
  const isAlreadyDead = monster.hp <= 0;
  const shouldApplyDamage = applyHpDamage && !alreadyLeveledUp && !isAlreadyDead;
  const actualDamage = shouldApplyDamage ? Math.min(monster.hp, Math.max(0, damage)) : 0;
  const remainingHp = shouldApplyDamage ? Math.max(0, monster.hp - actualDamage) : monster.hp;
  const isKill = !alreadyLeveledUp && !isAlreadyDead && (isKillOverride || (shouldApplyDamage && remainingHp <= 0));

  const safeAttackerId = String(attackerId || 'captain').trim() || 'captain';
  const prevRoundAttackers = normalizeAttackerIdList(monster.currentRoundAttackerIds);
  const roundAttackerIds =
    !alreadyLeveledUp && shouldApplyDamage
      ? Array.from(new Set([...prevRoundAttackers, safeAttackerId]))
      : prevRoundAttackers;
  const isCoopKill = isKill && roundAttackerIds.length >= 2;

  const hitWeaponPoints = Math.max(0, pointsEarned);
  const awardedHitPoints = !alreadyLeveledUp && shouldApplyDamage ? hitWeaponPoints : 0;
  const prevRoundWeaponPoints = normalizeRoundWeaponPointsMap(monster.currentRoundWeaponPoints);
  const roundWeaponPoints: Record<string, number> = { ...prevRoundWeaponPoints };
  if (awardedHitPoints > 0) {
    roundWeaponPoints[safeAttackerId] = (roundWeaponPoints[safeAttackerId] || 0) + awardedHitPoints;
  }

  const prevContributions = normalizeContributionsMap(monster.contributions);
  const existingMember = prevContributions[safeAttackerId] || {
    memberId: safeAttackerId,
    memberName: attackerName || 'قبطان',
    memberAvatar: attackerAvatar,
    points: 0,
    totalDamage: 0,
    attacksCount: 0,
    weapons: emptyWeaponCounts(),
    lastWeaponKey: weaponKey,
    lastWeaponLabel: weaponLabel,
    lastAttackAt: nowIso,
  };

  const nextWeapons: TribeMonsterWeaponCounts = {
    ...existingMember.weapons,
    [weaponKey]: (existingMember.weapons[weaponKey] || 0) + 1,
  };

  const updatedContributions: Record<string, TribeMonsterMemberContribution> = {
    ...prevContributions,
    [safeAttackerId]: {
      ...existingMember,
      memberName: attackerName || existingMember.memberName,
      memberAvatar: attackerAvatar || existingMember.memberAvatar,
      points: existingMember.points,
      totalDamage: existingMember.totalDamage + actualDamage,
      attacksCount: existingMember.attacksCount + (!alreadyLeveledUp && shouldApplyDamage ? 1 : 0),
      weapons: !alreadyLeveledUp && shouldApplyDamage ? nextWeapons : existingMember.weapons,
      lastWeaponKey: weaponKey,
      lastWeaponLabel: weaponLabel,
      lastAttackAt: nowIso,
    },
  };

  let tribeDonationsDelta = 0;
  const defeatMemberPoints: Record<string, number> = {};
  let killerPointsEarned = 0;

  if (isKill) {
    tribeDonationsDelta = TRIBE_MONSTER_DEFEAT_TRIBE_BONUS;
    if (isCoopKill) {
      for (const participantId of roundAttackerIds) {
        const participantRoundPts = Math.max(0, roundWeaponPoints[participantId] || 0);
        defeatMemberPoints[participantId] = participantRoundPts;
        if (updatedContributions[participantId]) {
          updatedContributions[participantId] = {
            ...updatedContributions[participantId],
            points: (updatedContributions[participantId].points || 0) + participantRoundPts,
          };
        }
      }
      killerPointsEarned = Math.max(0, roundWeaponPoints[safeAttackerId] || 0);
    } else {
      killerPointsEarned = TRIBE_MONSTER_SOLO_PLAYER_POINTS;
      updatedContributions[safeAttackerId] = {
        ...updatedContributions[safeAttackerId],
        points: (existingMember.points || 0) + TRIBE_MONSTER_SOLO_PLAYER_POINTS,
      };
      defeatMemberPoints[safeAttackerId] = TRIBE_MONSTER_SOLO_PLAYER_POINTS;
    }
  }

  const resolvedLogId =
    (typeof hitId === 'string' && hitId.trim()) ||
    `mhit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const logEntry: TribeMonsterAttackLog = {
    id: resolvedLogId,
    attackerId: safeAttackerId,
    attackerName: attackerName || 'قبطان',
    damage: actualDamage,
    pointsEarned: awardedHitPoints,
    weaponKey,
    weaponLabel,
    isKill,
    time: nowTime,
  };

  const existingLogs = Array.isArray(monster.attackLog) ? monster.attackLog : [];
  const updatedLogs = existingLogs.some((entry) => entry?.id === resolvedLogId)
    ? existingLogs.slice(0, 20)
    : [logEntry, ...existingLogs].slice(0, 20);

  const nextMonster: TribeMonsterState =
    shouldApplyDamage && (remainingHp <= 0 || isKillOverride)
      ? {
          ...createTribeMonster(
            monster.level + 1,
            monster.defeatsCount + 1,
            updatedContributions,
            updatedLogs
          ),
          lastAttackAt: nowIso,
          lastAttackerName: attackerName,
          lastDamage: actualDamage,
          lastDefeatMode: isCoopKill ? 'coop' : 'solo',
          lastDefeatParticipants: roundAttackerIds,
          lastDefeatMemberPoints: defeatMemberPoints,
        }
      : {
          ...monster,
          hp: remainingHp,
          defeatsCount: !alreadyLeveledUp && isKillOverride ? monster.defeatsCount + 1 : monster.defeatsCount,
          lastAttackAt: nowIso,
          lastAttackerName: attackerName,
          lastDamage: actualDamage,
          attackLog: updatedLogs,
          contributions: updatedContributions,
          currentRoundAttackerIds: roundAttackerIds,
          currentRoundWeaponPoints: roundWeaponPoints,
        };

  return {
    nextMonster,
    actualDamage,
    isKill,
    roundAttackerIds,
    isCoopKill,
    tribeDonationsDelta,
    defeatMemberPoints,
    killerPointsEarned,
  };
};

export const sumTribeMonsterMemberPoints = (
  contributions?: Record<string, TribeMonsterMemberContribution>
): number => {
  if (!contributions || typeof contributions !== 'object') return 0;
  return Object.values(contributions).reduce(
    (sum, item) => sum + Math.max(0, Number(item?.points) || 0),
    0
  );
};

export const MAX_ALLIANCE_SHIP_LEVEL = 10;
export const ALLIANCE_SHIP_NAME = 'برق الأعماق';
export const ALLIANCE_SHIP_IMAGE_PATH = '/assets/aistudio/IMG-20261228-WA0020_78f5e264.jpg';
export const ALLIANCE_SHIP_FISH_IMAGE_PATH = '/assets/aistudio/IMG-20261228-WA0024_4d16123f.jpg';
export const ALLIANCE_SHIP_FISH_TYPES = ['ساردين', 'ماكريل'] as const;

export type AllianceShipId = 'barq_al_aamaq' | 'eisar_al_aamaq' | 'borkan_al_aamaq';

export const ALLIANCE_SHIP_FISHING_MINUTES = {
  normal: 46,
  sailor: 23,
} as const;

export const ALLIANCE_SHIP_DURATION_STR = '46د';

export interface AllianceShipFishSpec {
  name: string;
  marketKey: string;
  minPrice: number;
  maxPrice: number;
  icon: string;
  tag: string;
  desc: string;
  accentBorder: string;
  accentColor: string;
}

export interface AllianceShipRosterItem {
  id: AllianceShipId;
  name: string;
  badgeIcon: string;
  imagePath: string;
  fishImagePath: string;
  fishImageAlt: string;
  goldPrice: number;
  goldPriceLabel: string;
  gemsPrice: number;
  gemsPriceLabel: string;
  fishingMinutesNormal: number;
  fishingMinutesSailor: number;
  durationStr: string;
  fishTypes: AllianceShipFishSpec[];
  accentGlow: string;
  accentBorder: string;
}

export const ALLIANCE_SHIP_ROSTER: AllianceShipRosterItem[] = [
  {
    id: 'barq_al_aamaq',
    name: 'برق الأعماق',
    badgeIcon: '⚡',
    imagePath: '/assets/aistudio/IMG-20261228-WA0020_78f5e264.jpg',
    fishImagePath: '/assets/aistudio/IMG-20261228-WA0024_4d16123f.jpg',
    fishImageAlt: 'أنواع الأسماك التي تصيدها سفينة برق الأعماق: ساردين وماكريل',
    goldPrice: 200_000_000,
    goldPriceLabel: '200 مليون ذهب',
    gemsPrice: 15_000,
    gemsPriceLabel: '15,000 جوهرة',
    fishingMinutesNormal: ALLIANCE_SHIP_FISHING_MINUTES.normal,
    fishingMinutesSailor: ALLIANCE_SHIP_FISHING_MINUTES.sailor,
    durationStr: ALLIANCE_SHIP_DURATION_STR,
    accentGlow: 'rgba(168, 85, 247, 0.28)',
    accentBorder: '#a855f7',
    fishTypes: [
      {
        name: 'ساردين',
        marketKey: 'السردين',
        minPrice: 0.8,
        maxPrice: 1,
        icon: '🐟',
        tag: 'النوع الأول',
        desc: 'صيد وفير ومستمر لتموين مخزون التحالف',
        accentBorder: 'rgba(56, 189, 248, 0.55)',
        accentColor: '#86efac',
      },
      {
        name: 'ماكريل',
        marketKey: 'المكاريل',
        minPrice: 12,
        maxPrice: 17,
        icon: '🐋',
        tag: 'النوع الثاني',
        desc: 'صيد ثقيل وعالي القيمة من أعماق المحيط',
        accentBorder: 'rgba(250, 204, 21, 0.6)',
        accentColor: '#fde047',
      },
    ],
  },
  {
    id: 'eisar_al_aamaq',
    name: 'اعصار الأعماق',
    badgeIcon: '🌀',
    imagePath: '/assets/aistudio/IMG-20261228-WA0017_2679a2e2.jpg',
    fishImagePath: '/assets/aistudio/IMG-20261228-WA0021_f767f409.jpg',
    fishImageAlt: 'أنواع الأسماك التي تصيدها سفينة اعصار الأعماق: ساردين وسمك شمس المحيط',
    goldPrice: 200_000_000,
    goldPriceLabel: '200 مليون ذهب',
    gemsPrice: 15_000,
    gemsPriceLabel: '15,000 جوهرة',
    fishingMinutesNormal: ALLIANCE_SHIP_FISHING_MINUTES.normal,
    fishingMinutesSailor: ALLIANCE_SHIP_FISHING_MINUTES.sailor,
    durationStr: ALLIANCE_SHIP_DURATION_STR,
    accentGlow: 'rgba(37, 99, 235, 0.34)',
    accentBorder: '#38bdf8',
    fishTypes: [
      {
        name: 'ساردين',
        marketKey: 'السردين',
        minPrice: 0.8,
        maxPrice: 1,
        icon: '🐟',
        tag: 'النوع الأول',
        desc: 'صيد وفير ومستمر لتموين مخزون التحالف',
        accentBorder: 'rgba(56, 189, 248, 0.55)',
        accentColor: '#86efac',
      },
      {
        name: 'سمك شمس المحيط',
        marketKey: 'سمك شمس المحيط',
        minPrice: 12,
        maxPrice: 16,
        icon: '🐡',
        tag: 'النوع الثاني',
        desc: 'صيد محيطي نادر وضخم لسفينة اعصار الأعماق',
        accentBorder: 'rgba(96, 165, 250, 0.7)',
        accentColor: '#7dd3fc',
      },
    ],
  },
  {
    id: 'borkan_al_aamaq',
    name: 'بركان الأعماق',
    badgeIcon: '🌋',
    imagePath: '/assets/aistudio/IMG-20261228-WA0025_9ed3d69c.jpg',
    fishImagePath: '/assets/aistudio/IMG-20261228-WA0026_cf47e47a.jpg',
    fishImageAlt: 'أنواع الأسماك التي تصيدها سفينة بركان الأعماق: ساردين والتونه الوثابه',
    goldPrice: 200_000_000,
    goldPriceLabel: '200 مليون ذهب',
    gemsPrice: 15_000,
    gemsPriceLabel: '15,000 جوهرة',
    fishingMinutesNormal: ALLIANCE_SHIP_FISHING_MINUTES.normal,
    fishingMinutesSailor: ALLIANCE_SHIP_FISHING_MINUTES.sailor,
    durationStr: ALLIANCE_SHIP_DURATION_STR,
    accentGlow: 'rgba(249, 115, 22, 0.34)',
    accentBorder: '#f97316',
    fishTypes: [
      {
        name: 'ساردين',
        marketKey: 'السردين',
        minPrice: 0.8,
        maxPrice: 1,
        icon: '🐟',
        tag: 'النوع الأول',
        desc: 'صيد وفير ومستمر لتموين مخزون التحالف',
        accentBorder: 'rgba(56, 189, 248, 0.55)',
        accentColor: '#86efac',
      },
      {
        name: 'التونه الوثابه',
        marketKey: 'التونه الوثابه',
        minPrice: 11,
        maxPrice: 16,
        icon: '🐟',
        tag: 'النوع الثاني',
        desc: 'صيد سريع وعالي القيمة في المياه العميقة',
        accentBorder: 'rgba(249, 115, 22, 0.65)',
        accentColor: '#fdba74',
      },
    ],
  },
];

export const getAllianceShipRosterItem = (id?: string): AllianceShipRosterItem | undefined => {
  if (!id) return undefined;
  return ALLIANCE_SHIP_ROSTER.find((item) => item.id === id);
};

export interface AllianceShipUnitProgress {
  level: number;
  xp: number;
  totalGoldContributed: number;
}

export interface AllianceShipContributor {
  memberId: string;
  memberName: string;
  memberAvatar?: string;
  goldContributed: number;
  actionsCount: number;
  lastContributedAt?: string;
}

export interface AllianceShipPurchaseRecord {
  buyerId: string;
  buyerName: string;
  currency: 'gold' | 'gems';
  amountPaid: number;
  purchasedAt: string;
}

export interface AllianceShipState {
  selectedShipId: AllianceShipId;
  ships: Record<AllianceShipId, AllianceShipUnitProgress>;
  purchasedShips: Record<AllianceShipId, boolean>;
  purchasedMeta?: Partial<Record<AllianceShipId, AllianceShipPurchaseRecord>>;
  level: number;
  xp: number;
  totalGoldContributed: number;
  contributors: Record<string, AllianceShipContributor>;
  lastUpdatedAt?: string;
  lastContributorName?: string;
}

export interface AllianceShipTierSpec {
  level: number;
  nameAr: string;
  visualShipLevel: number;
  power: number;
  armor: number;
  cargo: number;
  speedBonusPct: number;
}

const ALLIANCE_SHIP_TIERS: AllianceShipTierSpec[] = [
  { level: 1, nameAr: 'الطراز الأول', visualShipLevel: 10, power: 1_200, armor: 800, cargo: 2_500, speedBonusPct: 5 },
  { level: 2, nameAr: 'الطراز الثاني', visualShipLevel: 12, power: 2_600, armor: 1_750, cargo: 5_000, speedBonusPct: 10 },
  { level: 3, nameAr: 'الطراز الثالث', visualShipLevel: 15, power: 4_800, armor: 3_200, cargo: 8_500, speedBonusPct: 15 },
  { level: 4, nameAr: 'الطراز الرابع', visualShipLevel: 18, power: 7_500, armor: 5_200, cargo: 13_000, speedBonusPct: 20 },
  { level: 5, nameAr: 'الطراز الخامس', visualShipLevel: 21, power: 11_000, armor: 7_800, cargo: 19_000, speedBonusPct: 25 },
  { level: 6, nameAr: 'الطراز السادس', visualShipLevel: 24, power: 15_500, armor: 11_200, cargo: 26_000, speedBonusPct: 30 },
  { level: 7, nameAr: 'الطراز السابع', visualShipLevel: 26, power: 21_000, armor: 15_500, cargo: 35_000, speedBonusPct: 36 },
  { level: 8, nameAr: 'الطراز الثامن', visualShipLevel: 28, power: 28_000, armor: 21_000, cargo: 46_000, speedBonusPct: 42 },
  { level: 9, nameAr: 'الطراز التاسع', visualShipLevel: 29, power: 37_000, armor: 28_000, cargo: 60_000, speedBonusPct: 48 },
  { level: 10, nameAr: 'الطراز الأسطوري', visualShipLevel: 30, power: 50_000, armor: 38_000, cargo: 80_000, speedBonusPct: 55 },
];

export const getAllianceShipUpgradeTarget = (level: number = 1): number => {
  const safeLvl = Math.min(MAX_ALLIANCE_SHIP_LEVEL, Math.max(1, Math.floor(Number(level) || 1)));
  return safeLvl * 50_000;
};

export const getAllianceShipStats = (level: number = 1): AllianceShipTierSpec => {
  const safeLvl = Math.min(MAX_ALLIANCE_SHIP_LEVEL, Math.max(1, Math.floor(Number(level) || 1)));
  return ALLIANCE_SHIP_TIERS[safeLvl - 1] || ALLIANCE_SHIP_TIERS[0];
};

const normalizeUnitProgress = (raw: any): AllianceShipUnitProgress => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { level: 1, xp: 0, totalGoldContributed: 0 };
  }
  const level = Math.min(MAX_ALLIANCE_SHIP_LEVEL, Math.max(1, Math.floor(Number(raw.level) || 1)));
  const xp = level >= MAX_ALLIANCE_SHIP_LEVEL ? 0 : Math.max(0, Number(raw.xp) || 0);
  const totalGoldContributed = Math.max(0, Number(raw.totalGoldContributed) || 0);
  return { level, xp, totalGoldContributed };
};

const normalizeAllianceShipContributors = (
  raw: any
): Record<string, AllianceShipContributor> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const normalized: Record<string, AllianceShipContributor> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!val || typeof val !== 'object') continue;
    const item = val as Record<string, any>;
    const memberId = String(item.memberId || key).trim();
    if (!memberId) continue;
    normalized[memberId] = {
      memberId,
      memberName: String(item.memberName || 'قبطان').trim() || 'قبطان',
      memberAvatar: typeof item.memberAvatar === 'string' ? item.memberAvatar : undefined,
      goldContributed: Math.max(0, Number(item.goldContributed) || 0),
      actionsCount: Math.max(0, Math.floor(Number(item.actionsCount) || 0)),
      lastContributedAt: typeof item.lastContributedAt === 'string' ? item.lastContributedAt : undefined,
    };
  }
  return normalized;
};

export const normalizeAllianceShip = (raw: any): AllianceShipState => {
  const defaultShips: Record<AllianceShipId, AllianceShipUnitProgress> = {
    barq_al_aamaq: { level: 1, xp: 0, totalGoldContributed: 0 },
    eisar_al_aamaq: { level: 1, xp: 0, totalGoldContributed: 0 },
    borkan_al_aamaq: { level: 1, xp: 0, totalGoldContributed: 0 },
  };
  const defaultPurchasedShips: Record<AllianceShipId, boolean> = {
    barq_al_aamaq: false,
    eisar_al_aamaq: false,
    borkan_al_aamaq: false,
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      selectedShipId: 'barq_al_aamaq',
      ships: defaultShips,
      purchasedShips: defaultPurchasedShips,
      level: 1,
      xp: 0,
      totalGoldContributed: 0,
      contributors: {},
    };
  }
  const selectedShipId: AllianceShipId =
    raw.selectedShipId === 'eisar_al_aamaq'
      ? 'eisar_al_aamaq'
      : raw.selectedShipId === 'borkan_al_aamaq'
      ? 'borkan_al_aamaq'
      : 'barq_al_aamaq';
  const rawShips = raw.ships && typeof raw.ships === 'object' ? (raw.ships as Record<string, any>) : null;
  const legacyBarq = normalizeUnitProgress({
    level: raw.level,
    xp: raw.xp,
    totalGoldContributed: raw.totalGoldContributed,
  });
  const barqProgress = rawShips?.barq_al_aamaq ? normalizeUnitProgress(rawShips.barq_al_aamaq) : legacyBarq;
  const eisarProgress = rawShips?.eisar_al_aamaq
    ? normalizeUnitProgress(rawShips.eisar_al_aamaq)
    : { level: 1, xp: 0, totalGoldContributed: 0 };
  const borkanProgress = rawShips?.borkan_al_aamaq
    ? normalizeUnitProgress(rawShips.borkan_al_aamaq)
    : { level: 1, xp: 0, totalGoldContributed: 0 };

  const rawPurchased =
    raw.purchasedShips && typeof raw.purchasedShips === 'object'
      ? (raw.purchasedShips as Record<string, any>)
      : {};
  const purchasedShips: Record<AllianceShipId, boolean> = {
    barq_al_aamaq: Boolean(rawPurchased.barq_al_aamaq),
    eisar_al_aamaq: Boolean(rawPurchased.eisar_al_aamaq),
    borkan_al_aamaq: Boolean(rawPurchased.borkan_al_aamaq),
  };

  const rawPurchasedMeta =
    raw.purchasedMeta && typeof raw.purchasedMeta === 'object'
      ? (raw.purchasedMeta as Record<string, any>)
      : null;
  const purchasedMeta: Partial<Record<AllianceShipId, AllianceShipPurchaseRecord>> = {};
  if (rawPurchasedMeta) {
    (['barq_al_aamaq', 'eisar_al_aamaq', 'borkan_al_aamaq'] as AllianceShipId[]).forEach((id) => {
      const m = rawPurchasedMeta[id];
      if (m && typeof m === 'object') {
        purchasedMeta[id] = {
          buyerId: String(m.buyerId || '').trim(),
          buyerName: String(m.buyerName || 'قبطان').trim() || 'قبطان',
          currency: m.currency === 'gems' ? 'gems' : 'gold',
          amountPaid: Math.max(0, Number(m.amountPaid) || 0),
          purchasedAt: typeof m.purchasedAt === 'string' ? m.purchasedAt : '',
        };
      }
    });
  }

  const activeUnit =
    selectedShipId === 'eisar_al_aamaq'
      ? eisarProgress
      : selectedShipId === 'borkan_al_aamaq'
      ? borkanProgress
      : barqProgress;
  const contributors = normalizeAllianceShipContributors(raw.contributors);
  const combinedTotal = Math.max(
    Math.max(0, Number(raw.totalGoldContributed) || 0),
    barqProgress.totalGoldContributed + eisarProgress.totalGoldContributed + borkanProgress.totalGoldContributed
  );

  return {
    selectedShipId,
    ships: {
      barq_al_aamaq: barqProgress,
      eisar_al_aamaq: eisarProgress,
      borkan_al_aamaq: borkanProgress,
    },
    purchasedShips,
    ...(Object.keys(purchasedMeta).length > 0 ? { purchasedMeta } : {}),
    level: activeUnit.level,
    xp: activeUnit.xp,
    totalGoldContributed: combinedTotal,
    contributors,
    ...(typeof raw.lastUpdatedAt === 'string' && raw.lastUpdatedAt ? { lastUpdatedAt: raw.lastUpdatedAt } : {}),
    ...(typeof raw.lastContributorName === 'string' && raw.lastContributorName
      ? { lastContributorName: raw.lastContributorName }
      : {}),
  };
};

export const applyAllianceShipContribution = (
  currentRaw: any,
  payload: {
    shipId?: AllianceShipId;
    memberId: string;
    memberName: string;
    memberAvatar?: string;
    goldAmount: number;
    nowIso?: string;
  }
): {
  nextState: AllianceShipState;
  levelsGained: number;
  spentGold: number;
} => {
  const current = normalizeAllianceShip(currentRaw);
  const targetShipId: AllianceShipId =
    payload.shipId === 'eisar_al_aamaq'
      ? 'eisar_al_aamaq'
      : payload.shipId === 'borkan_al_aamaq'
      ? 'borkan_al_aamaq'
      : 'barq_al_aamaq';
  const unit = current.ships[targetShipId];
  const cleanMemberId = String(payload.memberId || '').trim();
  const requestedGold = Math.max(0, Math.floor(Number(payload.goldAmount) || 0));
  if (!cleanMemberId || requestedGold <= 0 || unit.level >= MAX_ALLIANCE_SHIP_LEVEL) {
    return { nextState: current, levelsGained: 0, spentGold: 0 };
  }

  let remainingToCap = getAllianceShipUpgradeTarget(unit.level) - unit.xp;
  for (let lvl = unit.level + 1; lvl < MAX_ALLIANCE_SHIP_LEVEL; lvl++) {
    remainingToCap += getAllianceShipUpgradeTarget(lvl);
  }
  const spentGold = Math.min(requestedGold, Math.max(0, remainingToCap));
  if (spentGold <= 0) {
    return { nextState: current, levelsGained: 0, spentGold: 0 };
  }

  let nextLevel = unit.level;
  let nextXp = unit.xp + spentGold;
  let levelsGained = 0;

  while (nextLevel < MAX_ALLIANCE_SHIP_LEVEL) {
    const target = getAllianceShipUpgradeTarget(nextLevel);
    if (nextXp >= target) {
      nextXp -= target;
      nextLevel += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }

  if (nextLevel >= MAX_ALLIANCE_SHIP_LEVEL) {
    nextLevel = MAX_ALLIANCE_SHIP_LEVEL;
    nextXp = 0;
  }

  const nextUnit: AllianceShipUnitProgress = {
    level: nextLevel,
    xp: nextXp,
    totalGoldContributed: unit.totalGoldContributed + spentGold,
  };

  const nextShips: Record<AllianceShipId, AllianceShipUnitProgress> = {
    ...current.ships,
    [targetShipId]: nextUnit,
  };

  const nowIso = payload.nowIso || new Date().toISOString();
  const prevContrib = current.contributors[cleanMemberId];
  const nextContributors: Record<string, AllianceShipContributor> = {
    ...current.contributors,
    [cleanMemberId]: {
      memberId: cleanMemberId,
      memberName: payload.memberName || prevContrib?.memberName || 'قبطان',
      memberAvatar: payload.memberAvatar || prevContrib?.memberAvatar,
      goldContributed: (prevContrib?.goldContributed || 0) + spentGold,
      actionsCount: (prevContrib?.actionsCount || 0) + 1,
      lastContributedAt: nowIso,
    },
  };

  return {
    nextState: {
      selectedShipId: targetShipId,
      ships: nextShips,
      purchasedShips: current.purchasedShips,
      ...(current.purchasedMeta ? { purchasedMeta: current.purchasedMeta } : {}),
      level: nextUnit.level,
      xp: nextUnit.xp,
      totalGoldContributed: current.totalGoldContributed + spentGold,
      contributors: nextContributors,
      lastUpdatedAt: nowIso,
      lastContributorName: payload.memberName || prevContrib?.memberName || 'قبطان',
    },
    levelsGained,
    spentGold,
  };
};


