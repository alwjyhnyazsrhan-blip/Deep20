export interface FishPriceBounds {
  id: string;
  name: string;
  minPrice: number;
  maxPrice: number;
  shipLevelHint?: number;
  isDynamicMarket: boolean;
}

export interface MarketWindowSlot {
  windowKey: string;
  slotHour: 8 | 22;
  dateStr: string;
  slotLabel: string;
  shortLabel: string;
  startAtMs: number;
  endAtMs: number;
}

export interface MarketWindowInfo extends MarketWindowSlot {
  prevWindowKey: string;
  nextUpdateAtMs: number;
  remainingMs: number;
  nextSlotHour: 8 | 22;
  nextSlotLabel: string;
  recentSlots: MarketWindowSlot[];
}

export interface FishMarketHistoryPoint {
  windowKey: string;
  label: string;
  shortLabel: string;
  price: number;
  isCurrent: boolean;
}

export interface FishMarketQuote {
  id: string;
  name: string;
  minPrice: number;
  maxPrice: number;
  currentPrice: number;
  previousPrice: number;
  delta: number;
  trend: 'peak' | 'up' | 'down' | 'flat';
  isPeak: boolean;
  isBottom: boolean;
  isDynamicMarket: boolean;
  surgePercent: number;
  history: FishMarketHistoryPoint[];
}

const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const FISH_MARKET_SCHEDULE_HOURS: readonly [8, 22] = [8, 22];

interface CatalogSpec {
  id: string;
  name: string;
  aliases: string[];
  minPrice: number;
  maxPrice: number;
  shipLevelHint?: number;
  tier?: 'low' | 'high';
}

export const FISH_MARKET_SPECS: CatalogSpec[] = [
  { id: 'sardine_0', name: 'السردين', aliases: ['ساردين', 'سردين', 'السردين', 'سمك السردين'], minPrice: 0.8, maxPrice: 1, shipLevelHint: 0 },
  { id: 'hamour_1', name: 'هامور', aliases: ['هامور', 'الهامور', 'سمك الهامور'], minPrice: 1, maxPrice: 2, shipLevelHint: 1 },
  { id: 'shaeri_2', name: 'شعري (مستوى 2)', aliases: ['شعري', 'الشعري'], minPrice: 1, maxPrice: 3, shipLevelHint: 2, tier: 'low' },
  { id: 'najal_3', name: 'ناجل (مستوى 3)', aliases: ['ناجل', 'الناجل'], minPrice: 1, maxPrice: 3, shipLevelHint: 3, tier: 'low' },
  { id: 'safi_3', name: 'صافي (مستوى 3)', aliases: ['صافي', 'الصافي'], minPrice: 1.5, maxPrice: 4, shipLevelHint: 3, tier: 'low' },
  { id: 'kanaad_4', name: 'كنعد', aliases: ['كنعد', 'الكنعد'], minPrice: 1.5, maxPrice: 4, shipLevelHint: 4 },
  { id: 'bayad_4', name: 'بياض', aliases: ['بياض', 'البياض'], minPrice: 2, maxPrice: 5, shipLevelHint: 4 },
  { id: 'badah_5', name: 'بدح', aliases: ['بدح', 'البدح'], minPrice: 2, maxPrice: 5, shipLevelHint: 5 },
  { id: 'hareed_5', name: 'حريد', aliases: ['حريد', 'الحريد'], minPrice: 2, maxPrice: 6, shipLevelHint: 5 },
  { id: 'tuna_6', name: 'تونة', aliases: ['تونة', 'التونة'], minPrice: 2, maxPrice: 6, shipLevelHint: 6 },
  { id: 'barracuda_6', name: 'باراكودا', aliases: ['باراكودا', 'الباراكودا', 'براكودا', 'البراكودا'], minPrice: 2.5, maxPrice: 7, shipLevelHint: 6 },
  { id: 'sultan_ibrahim_7', name: 'سلطان إبراهيم', aliases: ['سلطان إبراهيم', 'سلطان ابراهيم', 'السلطان إبراهيم', 'سلطان الراهيم'], minPrice: 2.5, maxPrice: 7, shipLevelHint: 7 },
  { id: 'subaity_7', name: 'سبيطي', aliases: ['سبيطي', 'السبيطي', 'سيبيطي', 'السيبيطي'], minPrice: 2, maxPrice: 8, shipLevelHint: 7 },
  { id: 'swordfish_8', name: 'أبو سيف', aliases: ['أبو سيف', 'ابو سيف', 'سمك أبو سيف', 'سمك ابو سيف'], minPrice: 2, maxPrice: 8, shipLevelHint: 8 },
  { id: 'laqaz_8', name: 'لقز', aliases: ['لقز', 'اللقز'], minPrice: 3, maxPrice: 9, shipLevelHint: 8 },
  { id: 'mackerel_9', name: 'ماكريل', aliases: ['ماكريل', 'الماكريل'], minPrice: 3, maxPrice: 9, shipLevelHint: 9 },
  { id: 'dolphin_9', name: 'دولفين (مستوى 9)', aliases: ['دولفين', 'الدولفين'], minPrice: 3, maxPrice: 10, shipLevelHint: 9, tier: 'low' },
  { id: 'shrimp_10', name: 'روبيان', aliases: ['روبيان', 'الروبيان'], minPrice: 4, maxPrice: 10, shipLevelHint: 10 },
  { id: 'crab_10', name: 'سلطعون', aliases: ['سلطعون', 'السلطعون'], minPrice: 4, maxPrice: 11, shipLevelHint: 10 },
  { id: 'najal_11', name: 'ناجل (مستوى 11)', aliases: ['ناجل', 'الناجل'], minPrice: 4, maxPrice: 11, shipLevelHint: 11, tier: 'high' },
  { id: 'safi_11', name: 'صافي (مستوى 11)', aliases: ['صافي', 'الصافي'], minPrice: 3.5, maxPrice: 12, shipLevelHint: 11, tier: 'high' },
  { id: 'sawfish_11', name: 'أبو منشار', aliases: ['أبو منشار', 'ابو منشار'], minPrice: 3.5, maxPrice: 12, shipLevelHint: 11 },
  { id: 'shaeri_12', name: 'شعري (مستوى 12)', aliases: ['شعري', 'الشعري'], minPrice: 3.5, maxPrice: 12, shipLevelHint: 12, tier: 'high' },
  { id: 'sea_salmon_12', name: 'سلمون بحري', aliases: ['سلمون بحري', 'السلمون البحري'], minPrice: 4, maxPrice: 13, shipLevelHint: 12 },
  { id: 'deep_subaity_13', name: 'سبيطي عميق', aliases: ['سبيطي عميق', 'سييطي عميق'], minPrice: 4, maxPrice: 13, shipLevelHint: 13 },
  { id: 'angler_13', name: 'أبو الشص', aliases: ['أبو الشص', 'ابو الشص'], minPrice: 3, maxPrice: 14, shipLevelHint: 13 },
  { id: 'octopus_14', name: 'أخطبوط', aliases: ['أخطبوط', 'الأخطبوط', 'اخطبوط', 'الاخطبوط'], minPrice: 3, maxPrice: 14, shipLevelHint: 14 },
  { id: 'shark_14', name: 'قرش', aliases: ['قرش', 'القرش'], minPrice: 2, maxPrice: 15, shipLevelHint: 14 },
  { id: 'moses_fish_15', name: 'سمك موسى', aliases: ['سمك موسى', 'سمك موسي'], minPrice: 2, maxPrice: 15, shipLevelHint: 15 },
  { id: 'sea_snake_15', name: 'الأفعى السمكية', aliases: ['الأفعى السمكية', 'أفعى سمكية', 'الافعى السمكية', 'افعى سمكية'], minPrice: 5, maxPrice: 16, shipLevelHint: 15 },
  { id: 'sardine_16', name: 'سمك سردين', aliases: ['سمك سردين'], minPrice: 5, maxPrice: 16, shipLevelHint: 16 },
  { id: 'trigger_turs_16', name: 'سمك الترس', aliases: ['سمك الترس'], minPrice: 7, maxPrice: 17, shipLevelHint: 16 },
  { id: 'dolphin_17', name: 'دولفين (مستوى 17)', aliases: ['دولفين', 'الدولفين', 'يحدد لاحقا'], minPrice: 7, maxPrice: 17, shipLevelHint: 17, tier: 'high' },
  { id: 'sea_urchin_17', name: 'قنفذ البحر', aliases: ['قنفذ البحر'], minPrice: 6, maxPrice: 18, shipLevelHint: 17 },
  { id: 'qad_18', name: 'قد', aliases: ['قد', 'القد'], minPrice: 6, maxPrice: 18, shipLevelHint: 18 },
  { id: 'seahorse_18', name: 'فرس البحر', aliases: ['فرس البحر'], minPrice: 8, maxPrice: 19, shipLevelHint: 18 },
  { id: 'royal_butterfly_19', name: 'الفراشة الملكية', aliases: ['الفراشة الملكية', 'فراشة ملكية'], minPrice: 8, maxPrice: 19, shipLevelHint: 19 },
  { id: 'deep_squid_19', name: 'حبار الأعماق', aliases: ['حبار الأعماق', 'حبار الاعماق'], minPrice: 7, maxPrice: 20, shipLevelHint: 19 },
  { id: 'dragon_fish_20', name: 'سمكة التنين', aliases: ['سمكة التنين'], minPrice: 7, maxPrice: 20, shipLevelHint: 20 },
  { id: 'black_devil_20', name: 'سمكة الشيطان الأسود', aliases: ['سمكة الشيطان الأسود', 'سمكة الشيطان الاسود'], minPrice: 6, maxPrice: 21, shipLevelHint: 20 },
  { id: 'golden_wave_21', name: 'سمكة الموج الذهبي', aliases: ['سمكة الموج الذهبي'], minPrice: 6, maxPrice: 21, shipLevelHint: 21 },
  { id: 'blue_shield_21', name: 'سمكة الدرع الأزرق', aliases: ['سمكة الدرع الأزرق', 'سمكة الدرع الازرق'], minPrice: 8, maxPrice: 22, shipLevelHint: 21 },
  { id: 'golden_sand_22', name: 'سمكة الرمل الذهبي', aliases: ['سمكة الرمل الذهبي'], minPrice: 8, maxPrice: 22, shipLevelHint: 22 },
  { id: 'coral_fish_22', name: 'سمكة المرجان', aliases: ['سمكة المرجان'], minPrice: 9, maxPrice: 23, shipLevelHint: 22 },
  { id: 'royal_manta_23', name: 'سمكة المانتا الملكية', aliases: ['سمكة المانتا الملكية'], minPrice: 9, maxPrice: 23, shipLevelHint: 23 },
  { id: 'blue_zarkaa_23', name: 'سمكة الزرقاء', aliases: ['سمكة الزرقاء'], minPrice: 8, maxPrice: 24, shipLevelHint: 23 },
  { id: 'purple_moon_24', name: 'سمكة القمر البنفسجي', aliases: ['سمكة القمر البنفسجي'], minPrice: 8, maxPrice: 24, shipLevelHint: 24 },
  { id: 'blue_emerald_24', name: 'سمكة الزمرد الأزرق', aliases: ['سمكة الزمرد الأزرق', 'سمكة الزمرد الازرق'], minPrice: 10, maxPrice: 25, shipLevelHint: 24 },
  { id: 'lionfish_25', name: 'سمكة الأسد البحرية', aliases: ['سمكة الأسد البحرية', 'سمكة الاسد البحرية'], minPrice: 10, maxPrice: 25, shipLevelHint: 25 },
  { id: 'coelacanth_25', name: 'سمكة السييلاكانت', aliases: ['سمكة السييلاكانت', 'سمكة السيلا كانت'], minPrice: 12, maxPrice: 26, shipLevelHint: 25 },
  { id: 'dugong_26', name: 'الأطوم', aliases: ['الأطوم', 'أطوم', 'الاطوم', 'اطوم'], minPrice: 12, maxPrice: 26, shipLevelHint: 26 },
  { id: 'flowerhorn_26', name: 'سمكة زهرة القرن', aliases: ['سمكة زهرة القرن'], minPrice: 13, maxPrice: 27, shipLevelHint: 26 },
  { id: 'red_flame_27', name: 'سمكة اللهيب الأحمر', aliases: ['سمكة اللهيب الأحمر', 'سمكة اللهيب الاحمر'], minPrice: 13, maxPrice: 27, shipLevelHint: 27 },
  { id: 'iron_fin_27', name: 'سمكة الزعنفة الحديدية', aliases: ['سمكة الزعنفة الحديدية'], minPrice: 15, maxPrice: 28, shipLevelHint: 27 },
  { id: 'red_diamond_28', name: 'سمك الدايموند الأحمر', aliases: ['سمك الدايموند الأحمر', 'سمكة الدايموند الأحمر', 'سمك الدايموند الاحمر', 'سمكة الدايموند الاحمر'], minPrice: 15, maxPrice: 28, shipLevelHint: 28 },
  { id: 'royal_crown_28', name: 'سمك التاج الملكي', aliases: ['سمك التاج الملكي', 'سمكة التاج الملكي'], minPrice: 16, maxPrice: 29, shipLevelHint: 28 },
  { id: 'royal_crystal_29', name: 'سمكة البلور الملكية', aliases: ['سمكة البلور الملكية'], minPrice: 16, maxPrice: 29, shipLevelHint: 29 },
  { id: 'ice_sail_29', name: 'سمكة الشراع الجليدية', aliases: ['سمكة الشراع الجليدية'], minPrice: 18, maxPrice: 30, shipLevelHint: 29 },
  { id: 'sea_crocodile_30', name: 'تمساح البحر', aliases: ['تمساح البحر'], minPrice: 18, maxPrice: 30, shipLevelHint: 30 },
  { id: 'sea_dragon_30', name: 'تنين البحر', aliases: ['تنين الأرض', 'تنين الارض', 'تنين البحر'], minPrice: 21, maxPrice: 31, shipLevelHint: 30 },
];

const normalizeArabicText = (value: string): string =>
  value
    .trim()
    .replace(/\([^)]*\)/g, '')
    .replace(/⭐+/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();

const formatRiyadhDate = (riyadhPseudoDate: Date): string => {
  const y = riyadhPseudoDate.getUTCFullYear();
  const m = String(riyadhPseudoDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(riyadhPseudoDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const riyadhWallToEpochMs = (year: number, monthIndex0: number, day: number, hour: number): number => {
  return Date.UTC(year, monthIndex0, day, hour, 0, 0, 0) - RIYADH_OFFSET_MS;
};

const createSlotForRiyadhDayHour = (
  year: number,
  monthIndex0: number,
  day: number,
  slotHour: 8 | 22
): MarketWindowSlot => {
  const startAtMs = riyadhWallToEpochMs(year, monthIndex0, day, slotHour);
  const endAtMs =
    slotHour === 8
      ? riyadhWallToEpochMs(year, monthIndex0, day, 22)
      : riyadhWallToEpochMs(year, monthIndex0, day + 1, 8);
  const startRiyadh = new Date(startAtMs + RIYADH_OFFSET_MS);
  const dateStr = formatRiyadhDate(startRiyadh);
  const slotTag = slotHour === 8 ? '08' : '22';
  return {
    windowKey: `${dateStr}_${slotTag}`,
    slotHour,
    dateStr,
    slotLabel: slotHour === 8 ? 'تحديث 8:00 صباحاً' : 'تحديث 10:00 مساءً',
    shortLabel: slotHour === 8 ? '8 ص' : '10 م',
    startAtMs,
    endAtMs,
  };
};

const getPreviousSlot = (slot: MarketWindowSlot): MarketWindowSlot => {
  if (slot.slotHour === 22) {
    const r = new Date(slot.startAtMs + RIYADH_OFFSET_MS);
    return createSlotForRiyadhDayHour(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), 8);
  }
  const r = new Date(slot.startAtMs + RIYADH_OFFSET_MS - DAY_MS);
  return createSlotForRiyadhDayHour(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), 22);
};

export const getMarketWindowInfo = (nowMs: number = Date.now(), historyCount = 6): MarketWindowInfo => {
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const riyadhNow = new Date(safeNow + RIYADH_OFFSET_MS);
  const year = riyadhNow.getUTCFullYear();
  const month = riyadhNow.getUTCMonth();
  const day = riyadhNow.getUTCDate();
  const hour = riyadhNow.getUTCHours();

  let currentSlot: MarketWindowSlot;
  if (hour >= 22) {
    currentSlot = createSlotForRiyadhDayHour(year, month, day, 22);
  } else if (hour >= 8) {
    currentSlot = createSlotForRiyadhDayHour(year, month, day, 8);
  } else {
    // Between 00:00 and 07:59 Riyadh time -> active slot started yesterday at 22:00
    const yesterdayRiyadh = new Date(safeNow + RIYADH_OFFSET_MS - DAY_MS);
    currentSlot = createSlotForRiyadhDayHour(
      yesterdayRiyadh.getUTCFullYear(),
      yesterdayRiyadh.getUTCMonth(),
      yesterdayRiyadh.getUTCDate(),
      22
    );
  }

  const prevSlot = getPreviousSlot(currentSlot);
  const recentSlots: MarketWindowSlot[] = [currentSlot];
  let cursor = currentSlot;
  for (let i = 1; i < Math.max(2, historyCount); i++) {
    cursor = getPreviousSlot(cursor);
    recentSlots.unshift(cursor);
  }

  const nextSlotHour: 8 | 22 = currentSlot.slotHour === 8 ? 22 : 8;

  return {
    ...currentSlot,
    prevWindowKey: prevSlot.windowKey,
    nextUpdateAtMs: currentSlot.endAtMs,
    remainingMs: Math.max(0, currentSlot.endAtMs - safeNow),
    nextSlotHour,
    nextSlotLabel: nextSlotHour === 8 ? '8:00 صباحاً' : '10:00 مساءً',
    recentSlots,
  };
};

// Fast FNV-1a + Murmur-style 32-bit hash for deterministic cross-device prices
const hashSeed = (input: string): number => {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
};

const getDiscreteSteps = (minPrice: number, maxPrice: number): number[] => {
  if (maxPrice <= minPrice) return [Number(minPrice.toFixed(2))];
  // Sardine (0.8 -> 1): clean 0.1 steps -> 0.8, 0.9, 1
  if (minPrice === 0.8 && maxPrice === 1) {
    return [0.8, 0.9, 1];
  }
  const steps: number[] = [];
  const startHalf = Math.round(minPrice * 2);
  const endHalf = Math.round(maxPrice * 2);
  for (let v = startHalf; v <= endHalf; v++) {
    steps.push(v / 2);
  }
  return steps.length > 0 ? steps : [minPrice, maxPrice];
};

const rollWindowPriceRaw = (windowKey: string, bounds: FishPriceBounds): number => {
  if (!bounds.isDynamicMarket || bounds.maxPrice <= bounds.minPrice) {
    return bounds.minPrice;
  }
  const steps = getDiscreteSteps(bounds.minPrice, bounds.maxPrice);
  if (steps.length === 1) return steps[0];

  const h1 = hashSeed(`mo_fish_market_v1|${windowKey}|${bounds.id}`);
  const h2 = hashSeed(`mo_fish_market_bias_v1|${windowKey}|${bounds.id}`);
  const roll = (h1 % 10000) / 10000;

  // Bias gently toward exciting higher/surge tiers at the 8AM & 10PM updates while still spanning [min, max]
  const u = (h2 % 1000) / 1000;
  let index: number;
  if (roll < 0.22) {
    // Surge near peak or at exact maxPrice
    const topStart = Math.max(0, Math.floor(steps.length * 0.72));
    index = topStart + Math.floor(u * (steps.length - topStart));
  } else if (roll < 0.72) {
    // Upper-middle to mid band
    const midStart = Math.max(0, Math.floor(steps.length * 0.3));
    index = midStart + Math.floor(u * (steps.length - midStart));
  } else {
    // Lower / dip band down to minPrice
    const lowEnd = Math.max(1, Math.ceil(steps.length * 0.45));
    index = Math.floor(u * lowEnd);
  }

  const clampedIdx = Math.max(0, Math.min(steps.length - 1, index));
  return steps[clampedIdx];
};

// Avoid consecutive identical values when >= 2 steps exist so every 8AM / 10PM update visibly refreshes prices
const rollWindowPrice = (slot: MarketWindowSlot, bounds: FishPriceBounds): number => {
  const steps = getDiscreteSteps(bounds.minPrice, bounds.maxPrice);
  const candidate = rollWindowPriceRaw(slot.windowKey, bounds);
  if (!bounds.isDynamicMarket || steps.length < 2) {
    return candidate;
  }
  const prevSlot = getPreviousSlot(slot);
  const prevRaw = rollWindowPriceRaw(prevSlot.windowKey, bounds);
  if (candidate !== prevRaw) {
    return candidate;
  }
  const curIdx = steps.indexOf(candidate);
  if (curIdx === -1) return candidate;
  const shiftDir = (hashSeed(`shift|${slot.windowKey}|${bounds.id}`) % 2 === 0) ? 1 : -1;
  const nextIdx = (curIdx + shiftDir + steps.length) % steps.length;
  return steps[nextIdx];
};

export const getFishPriceBounds = (fishName: string, shipLevel?: number): FishPriceBounds => {
  const raw = (fishName || '').trim();
  if (!raw) {
    return { id: 'hamour_1', name: 'هامور', minPrice: 1, maxPrice: 2, shipLevelHint: 1, isDynamicMarket: true };
  }

  if (raw.includes('الوحش العملاق')) {
    return { id: 'giant_monster_fish', name: 'سمكة الوحش العملاق', minPrice: 14, maxPrice: 14, isDynamicMarket: false };
  }

  const inlinePriceMatch = raw.match(/\((\d+(?:\.\d+)?)\s*🪙?\)/);
  const inlinePrice = inlinePriceMatch ? Number(inlinePriceMatch[1]) : undefined;

  // Submarine fixed upgrade tier fish (levels 32..37)
  if (
    (typeof shipLevel === 'number' && shipLevel >= 32) ||
    raw.includes('الشيطان البحري') ||
    raw.includes('سمكة الأعماق') ||
    raw.includes('الحوت الصيني')
  ) {
    let subPrice = 32;
    let subName = 'سمكة الشيطان البحري';
    if (inlinePrice && inlinePrice >= 32 && inlinePrice <= 36) {
      subPrice = inlinePrice;
    } else if (typeof shipLevel === 'number' && shipLevel >= 32) {
      if (shipLevel === 32) subPrice = 32;
      else if (shipLevel === 33) subPrice = 33;
      else if (shipLevel === 34) subPrice = 34;
      else if (shipLevel === 35 || shipLevel === 36) subPrice = 35;
      else subPrice = 36;
    } else if (raw.includes('سمكة الأعماق')) {
      subPrice = 35;
      subName = 'سمكة الأعماق';
    } else if (raw.includes('الحوت الصيني')) {
      subPrice = 36;
      subName = 'الحوت الصيني';
    }
    return {
      id: `sub_${subName}_${subPrice}`,
      name: subName,
      minPrice: subPrice,
      maxPrice: subPrice,
      shipLevelHint: shipLevel,
      isDynamicMarket: false,
    };
  }

  const normalized = normalizeArabicText(raw);
  const noAl = normalized.replace(/^ال/, '').trim();

  // Distinguish low-level (<=10) vs high-level (>=11) for shared names: شعري, ناجل, صافي, دولفين
  const isExplicitLowTier =
    (typeof shipLevel === 'number' && shipLevel >= 1 && shipLevel <= 10) ||
    (inlinePrice !== undefined &&
      ((noAl === 'شعري' && (inlinePrice === 2 || inlinePrice === 3 || inlinePrice <= 3)) ||
        (noAl === 'ناجل' && inlinePrice <= 3) ||
        (noAl === 'صافي' && inlinePrice <= 4) ||
        (noAl === 'دولفين' && inlinePrice <= 10)));

  const isExplicitHighTier =
    typeof shipLevel === 'number' && shipLevel >= 11 && shipLevel <= 31;

  if (noAl === 'شعري' || noAl === 'ناجل' || noAl === 'صافي' || noAl === 'دولفين') {
    const wantedTier: 'low' | 'high' = isExplicitLowTier
      ? 'low'
      : isExplicitHighTier
      ? 'high'
      : 'high';
    const matchTier = FISH_MARKET_SPECS.find(
      (s) =>
        s.tier === wantedTier &&
        s.aliases.some((alias) => {
          const na = normalizeArabicText(alias);
          return na === normalized || na.replace(/^ال/, '').trim() === noAl;
        })
    );
    if (matchTier) {
      return {
        id: matchTier.id,
        name: matchTier.name,
        minPrice: matchTier.minPrice,
        maxPrice: matchTier.maxPrice,
        shipLevelHint: matchTier.shipLevelHint,
        isDynamicMarket: true,
      };
    }
  }

  const directMatch = FISH_MARKET_SPECS.find((s) =>
    s.aliases.some((alias) => {
      const na = normalizeArabicText(alias);
      return na === normalized || na.replace(/^ال/, '').trim() === noAl;
    })
  );

  if (directMatch) {
    return {
      id: directMatch.id,
      name: directMatch.name,
      minPrice: directMatch.minPrice,
      maxPrice: directMatch.maxPrice,
      shipLevelHint: directMatch.shipLevelHint,
      isDynamicMarket: true,
    };
  }

  // Fallback for legacy/unknown fish names
  const fallbackVal = inlinePrice && inlinePrice > 0 ? inlinePrice : 1;
  return {
    id: `legacy_${noAl || 'fish'}`,
    name: normalized || raw,
    minPrice: fallbackVal,
    maxPrice: fallbackVal,
    isDynamicMarket: false,
  };
};

export const getLiveFishMarketQuote = (
  fishName: string,
  shipLevel?: number,
  nowMs: number = Date.now()
): FishMarketQuote => {
  const bounds = getFishPriceBounds(fishName, shipLevel);
  const windowInfo = getMarketWindowInfo(nowMs, 6);

  const history: FishMarketHistoryPoint[] = windowInfo.recentSlots.map((slot, idx) => ({
    windowKey: slot.windowKey,
    label: slot.slotLabel,
    shortLabel: slot.shortLabel,
    price: rollWindowPrice(slot, bounds),
    isCurrent: idx === windowInfo.recentSlots.length - 1,
  }));

  const currentPrice = history[history.length - 1]?.price ?? bounds.maxPrice;
  const previousPrice = history[history.length - 2]?.price ?? currentPrice;
  const delta = Number((currentPrice - previousPrice).toFixed(2));
  const isPeak = bounds.isDynamicMarket && currentPrice >= bounds.maxPrice;
  const isBottom = bounds.isDynamicMarket && currentPrice <= bounds.minPrice;

  let trend: FishMarketQuote['trend'] = 'flat';
  if (isPeak) {
    trend = 'peak';
  } else if (delta > 0) {
    trend = 'up';
  } else if (delta < 0) {
    trend = 'down';
  }

  const span = bounds.maxPrice - bounds.minPrice;
  const surgePercent =
    span > 0
      ? Math.max(0, Math.min(100, Math.round(((currentPrice - bounds.minPrice) / span) * 100)))
      : 100;

  return {
    id: bounds.id,
    name: bounds.name,
    minPrice: bounds.minPrice,
    maxPrice: bounds.maxPrice,
    currentPrice,
    previousPrice,
    delta,
    trend,
    isPeak,
    isBottom,
    isDynamicMarket: bounds.isDynamicMarket,
    surgePercent,
    history,
  };
};

export const getAllMarketFishQuotes = (nowMs: number = Date.now()): FishMarketQuote[] => {
  return FISH_MARKET_SPECS.map((spec) =>
    getLiveFishMarketQuote(spec.aliases[0], spec.shipLevelHint, nowMs)
  );
};

export const formatMarketPrice = (price: number): string => {
  if (!Number.isFinite(price)) return '1';
  if (Number.isInteger(price)) return price.toLocaleString('en-US');
  return Number(price.toFixed(2)).toString();
};
