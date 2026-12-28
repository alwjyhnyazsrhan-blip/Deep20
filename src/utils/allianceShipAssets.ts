import barqShipTransparentImg from '../assets/images/ship_barq_transparent.webp';
import eisarShipTransparentImg from '../assets/images/ship_eisar_transparent.webp';
import borkanShipTransparentImg from '../assets/images/ship_borkan_transparent.webp';
import sardineFishTransparentImg from '../assets/images/fish_sardine_transparent.webp';
import mackerelFishTransparentImg from '../assets/images/fish_mackerel_transparent.webp';
import sunfishFishTransparentImg from '../assets/images/fish_sunfish_transparent.webp';
import tunaFishTransparentImg from '../assets/images/fish_tuna_transparent.webp';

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
