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
