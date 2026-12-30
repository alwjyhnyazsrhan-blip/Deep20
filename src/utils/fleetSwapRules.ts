import { ShipState } from '../types';

export const MAX_RESERVED_SHIPS = 3;
export const SHIP_SWAP_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
export const MIN_RESERVE_SWAP_SHIP_LEVEL = 10;

export function isSpecialFleetShip(
  ship: Pick<ShipState, 'isAllianceShip' | 'isCargoShip'> | null | undefined
): boolean {
  if (!ship) return false;
  return Boolean(ship.isAllianceShip || ship.isCargoShip);
}

export function isRegularFleetWarehouseShip(
  ship: Pick<ShipState, 'isAllianceShip' | 'isCargoShip'> | null | undefined
): boolean {
  if (!ship) return false;
  return !isSpecialFleetShip(ship);
}

export function hasCargoShipInFleet(
  activeShips: Array<Pick<ShipState, 'isCargoShip' | 'exists'> | null | undefined> | null | undefined,
  reservedShips?: Array<Pick<ShipState, 'isCargoShip'> | null | undefined> | null | undefined
): boolean {
  const hasActiveCargo = Array.isArray(activeShips)
    && activeShips.some((s) => Boolean(s && s.exists !== false && s.isCargoShip));
  if (hasActiveCargo) return true;
  return Array.isArray(reservedShips)
    && reservedShips.some((s) => Boolean(s && s.isCargoShip));
}

export function stripRegularFleetShipsFromReserve<T extends Pick<ShipState, 'isAllianceShip' | 'isCargoShip'>>(
  reservedShips: T[] | null | undefined
): T[] {
  if (!Array.isArray(reservedShips)) return [];
  return reservedShips.filter((s) => isSpecialFleetShip(s));
}

export function isShipEligibleForReserveSwap(
  ship: Pick<ShipState, 'isAllianceShip' | 'isCargoShip' | 'level'> | null | undefined
): boolean {
  if (!ship) return false;
  if (ship.isAllianceShip || ship.isCargoShip) return true;
  const lvl = typeof ship.level === 'number' && !isNaN(ship.level) ? ship.level : 0;
  return lvl >= MIN_RESERVE_SWAP_SHIP_LEVEL;
}

export function getShipSwapCooldownRemainingMs(
  ship: Pick<ShipState, 'swapCooldownUntil'> | null | undefined,
  nowMs: number = Date.now()
): number {
  const until = Number(ship?.swapCooldownUntil) || 0;
  if (!Number.isFinite(until) || until <= nowMs) return 0;
  return until - nowMs;
}

export function formatSwapCooldownRemaining(remainingMs: number): string {
  const totalMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0 && mins > 0) {
    return `${hours} ساعة و ${mins} دقيقة`;
  }
  if (hours > 0) {
    return `${hours} ساعة`;
  }
  return `${mins} دقيقة`;
}
