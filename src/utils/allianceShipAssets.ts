import barqShipTransparentImg from '../assets/images/ship_barq_transparent.webp';
import eisarShipTransparentImg from '../assets/images/ship_eisar_transparent.webp';
import borkanShipTransparentImg from '../assets/images/ship_borkan_transparent.webp';
import sardineFishTransparentImg from '../assets/images/fish_sardine_transparent.webp';
import mackerelFishTransparentImg from '../assets/images/fish_mackerel_transparent.webp';
import sunfishFishTransparentImg from '../assets/images/fish_sunfish_transparent.webp';
import tunaFishTransparentImg from '../assets/images/fish_tuna_transparent.webp';
import allianceStoneBarqImg from '../assets/images/alliance_stone_barq_nobg.webp';
import allianceStoneAamaqImg from '../assets/images/alliance_stone_aamaq_nobg.webp';
import allianceStoneBorkanImg from '../assets/images/alliance_stone_borkan_nobg.webp';

export type AllianceStoneId = 'barq_stone' | 'aamaq_stone' | 'borkan_stone';

export interface AllianceStoneSpec {
  id: AllianceStoneId;
  shipId: 'barq_al_aamaq' | 'eisar_al_aamaq' | 'borkan_al_aamaq';
  name: string;
  shipName: string;
  image: string;
  borderColor: string;
  glowColor: string;
  badgeBg: string;
  textColor: string;
}

export const ALLIANCE_STONE_SPECS: AllianceStoneSpec[] = [
  {
    id: 'barq_stone',
    shipId: 'barq_al_aamaq',
    name: 'احجار البرق',
    shipName: 'برق الأعماق',
    image: allianceStoneBarqImg,
    borderColor: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.36)',
    badgeBg: 'rgba(88, 28, 135, 0.85)',
    textColor: '#e9d5ff',
  },
  {
    id: 'aamaq_stone',
    shipId: 'eisar_al_aamaq',
    name: 'احجار الأعماق',
    shipName: 'اعصار الأعماق',
    image: allianceStoneAamaqImg,
    borderColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.36)',
    badgeBg: 'rgba(12, 74, 110, 0.85)',
    textColor: '#bae6fd',
  },
  {
    id: 'borkan_stone',
    shipId: 'borkan_al_aamaq',
    name: 'احجار البركان',
    shipName: 'بركان الأعماق',
    image: allianceStoneBorkanImg,
    borderColor: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.36)',
    badgeBg: 'rgba(127, 29, 29, 0.85)',
    textColor: '#fecaca',
  },
];

export const ALLIANCE_STONE_MIN_DROP = 15;
export const ALLIANCE_STONE_MAX_DROP = 18;
export const ALLIANCE_FISH_TRIPS_BEFORE_STONES = 3;

export const getAllianceStoneSpecByShipId = (allianceShipId?: string): AllianceStoneSpec | undefined => {
  if (!allianceShipId) return undefined;
  return ALLIANCE_STONE_SPECS.find((spec) => spec.shipId === allianceShipId);
};

export const getAllianceStoneSpecById = (stoneId?: string): AllianceStoneSpec | undefined => {
  if (!stoneId) return undefined;
  return ALLIANCE_STONE_SPECS.find((spec) => spec.id === stoneId);
};

export const rollAllianceStoneDrop = (): number =>
  ALLIANCE_STONE_MIN_DROP + Math.floor(Math.random() * (ALLIANCE_STONE_MAX_DROP - ALLIANCE_STONE_MIN_DROP + 1));

export const getAllianceShipImageUrl = (allianceShipId?: string): string | undefined => {
  if (!allianceShipId) return undefined;
  if (allianceShipId === 'eisar_al_aamaq') return eisarShipTransparentImg;
  if (allianceShipId === 'borkan_al_aamaq') return borkanShipTransparentImg;
  if (allianceShipId === 'barq_al_aamaq') return barqShipTransparentImg;
  return undefined;
};

export const getAllianceFishImageUrl = (fishName: string): string => {
  const clean = (fishName || '').trim();
  if (clean === 'ماكريل' || clean === 'المكاريل' || clean === 'مكاريل') return mackerelFishTransparentImg;
  if (clean === 'سمك شمس المحيط' || clean === 'شمس المحيط') return sunfishFishTransparentImg;
  if (clean === 'التونه الوثابه' || clean === 'التونة الوثابة') return tunaFishTransparentImg;
  return sardineFishTransparentImg;
};

export const MAX_ALLIANCE_UPGRADE_TIER = 5;

export interface AllianceShipUpgradeSpec {
  tier: number;
  label: string;
  shortLabel: string;
  colorName: string;
  baseCargo: number;
  luckCargo: number;
  fishingMinutesNormal: number;
  fishingMinutesSailor: number;
  durationStr: string;
  requiredTribeLevel: number;
  requiredDonations: number;
  requiredGems: number;
  color: string;
  borderColor: string;
  glowColor: string;
  badgeBg: string;
  textColor: string;
  auraFilter?: string;
}

export const ALLIANCE_SHIP_UPGRADE_SPECS: AllianceShipUpgradeSpec[] = [
  {
    tier: 0,
    label: 'المستوى الأساسي',
    shortLabel: 'أساسي',
    colorName: 'أساسي',
    baseCargo: 50_000,
    luckCargo: 100_000,
    fishingMinutesNormal: 46,
    fishingMinutesSailor: 23,
    durationStr: '46د',
    requiredTribeLevel: 0,
    requiredDonations: 0,
    requiredGems: 0,
    color: '#94a3b8',
    borderColor: '#64748b',
    glowColor: 'rgba(148, 163, 184, 0.28)',
    badgeBg: 'rgba(30, 41, 59, 0.88)',
    textColor: '#e2e8f0',
    auraFilter: undefined,
  },
  {
    tier: 1,
    label: 'الترقية الأولى',
    shortLabel: 'ترقية 1',
    colorName: 'أصفر',
    baseCargo: 80_000,
    luckCargo: 160_000,
    fishingMinutesNormal: 46,
    fishingMinutesSailor: 23,
    durationStr: '46د',
    requiredTribeLevel: 1,
    requiredDonations: 10_000,
    requiredGems: 500,
    color: '#facc15',
    borderColor: '#eab308',
    glowColor: 'rgba(250, 204, 21, 0.72)',
    badgeBg: 'rgba(113, 63, 18, 0.9)',
    textColor: '#fef08a',
    auraFilter: 'drop-shadow(0 0 4px #facc15) drop-shadow(0 0 11px rgba(250,204,21,0.78)) saturate(1.1)',
  },
  {
    tier: 2,
    label: 'الترقية الثانية',
    shortLabel: 'ترقية 2',
    colorName: 'أخضر',
    baseCargo: 120_000,
    luckCargo: 240_000,
    fishingMinutesNormal: 58,
    fishingMinutesSailor: 29,
    durationStr: '58د',
    requiredTribeLevel: 2,
    requiredDonations: 30_000,
    requiredGems: 1_000,
    color: '#22c55e',
    borderColor: '#16a34a',
    glowColor: 'rgba(34, 197, 94, 0.72)',
    badgeBg: 'rgba(20, 83, 45, 0.9)',
    textColor: '#bbf7d0',
    auraFilter: 'drop-shadow(0 0 4px #22c55e) drop-shadow(0 0 11px rgba(34,197,94,0.8)) saturate(1.12)',
  },
  {
    tier: 3,
    label: 'الترقية الثالثة',
    shortLabel: 'ترقية 3',
    colorName: 'بنفسجي',
    baseCargo: 150_000,
    luckCargo: 300_000,
    fishingMinutesNormal: 65,
    fishingMinutesSailor: 32.5,
    durationStr: '65د',
    requiredTribeLevel: 3,
    requiredDonations: 45_000,
    requiredGems: 1_500,
    color: '#a855f7',
    borderColor: '#9333ea',
    glowColor: 'rgba(168, 85, 247, 0.76)',
    badgeBg: 'rgba(88, 28, 135, 0.9)',
    textColor: '#e9d5ff',
    auraFilter: 'drop-shadow(0 0 4px #c084fc) drop-shadow(0 0 12px rgba(168,85,247,0.82)) saturate(1.14)',
  },
  {
    tier: 4,
    label: 'الترقية الرابعة',
    shortLabel: 'ترقية 4',
    colorName: 'أزرق',
    baseCargo: 180_000,
    luckCargo: 360_000,
    fishingMinutesNormal: 70,
    fishingMinutesSailor: 35,
    durationStr: '70د',
    requiredTribeLevel: 4,
    requiredDonations: 60_000,
    requiredGems: 2_000,
    color: '#38bdf8',
    borderColor: '#0284c7',
    glowColor: 'rgba(56, 189, 248, 0.78)',
    badgeBg: 'rgba(12, 74, 110, 0.92)',
    textColor: '#bae6fd',
    auraFilter: 'drop-shadow(0 0 4px #38bdf8) drop-shadow(0 0 12px rgba(14,165,233,0.85)) saturate(1.15)',
  },
  {
    tier: 5,
    label: 'الترقية الخامسة (ماكس)',
    shortLabel: 'ماكس 5',
    colorName: 'أحمر',
    baseCargo: 200_000,
    luckCargo: 400_000,
    fishingMinutesNormal: 75,
    fishingMinutesSailor: 37.5,
    durationStr: '75د',
    requiredTribeLevel: 5,
    requiredDonations: 100_000,
    requiredGems: 2_500,
    color: '#ef4444',
    borderColor: '#dc2626',
    glowColor: 'rgba(239, 68, 68, 0.85)',
    badgeBg: 'rgba(127, 29, 29, 0.94)',
    textColor: '#fecaca',
    auraFilter: 'drop-shadow(0 0 5px #ef4444) drop-shadow(0 0 14px rgba(239,68,68,0.88)) saturate(1.18)',
  },
];

export const normalizeAllianceUpgradeTier = (raw?: number | string | null): number => {
  const num = Math.floor(Number(raw) || 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(MAX_ALLIANCE_UPGRADE_TIER, num);
};

export const getAllianceShipUpgradeSpec = (tier?: number | string | null): AllianceShipUpgradeSpec => {
  const safeTier = normalizeAllianceUpgradeTier(tier);
  return ALLIANCE_SHIP_UPGRADE_SPECS[safeTier] || ALLIANCE_SHIP_UPGRADE_SPECS[0];
};

export const getNextAllianceShipUpgradeSpec = (
  currentTier?: number | string | null
): AllianceShipUpgradeSpec | null => {
  const safeTier = normalizeAllianceUpgradeTier(currentTier);
  if (safeTier >= MAX_ALLIANCE_UPGRADE_TIER) return null;
  return ALLIANCE_SHIP_UPGRADE_SPECS[safeTier + 1] || null;
};
