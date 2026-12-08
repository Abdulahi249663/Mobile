import { SeatClass } from './types';

export const SEAT_CLASS_MULTIPLIER: Record<SeatClass, number> = {
  Economy: 1.0,
  Business: 1.85,
  First: 2.75,
};

export const BAGGAGE_OPTIONS = [
  { kg: 20, label: '20 kg (Included)', fee: 0 },
  { kg: 30, label: '30 kg (+$35)', fee: 35 },
  { kg: 40, label: '40 kg (+$65)', fee: 65 },
] as const;

export function calculateBookingTotal(params: {
  baseTicketPrice: number;
  seatClass: SeatClass;
  passengers: number;
  baggageKg: number;
}): { fareSubtotal: number; baggageFee: number; taxes: number; total: number } {
  const multiplier = SEAT_CLASS_MULTIPLIER[params.seatClass] ?? 1;
  const fareSubtotal = Math.round(params.baseTicketPrice * multiplier * params.passengers * 100) / 100;
  const baggage = BAGGAGE_OPTIONS.find((b) => b.kg === params.baggageKg);
  const baggageFee = baggage ? baggage.fee * params.passengers : 0;
  const taxes = Math.round(fareSubtotal * 0.12 * 100) / 100;
  const total = Math.round((fareSubtotal + baggageFee + taxes) * 100) / 100;
  return { fareSubtotal, baggageFee, taxes, total };
}

/**
 * Airline policy: 15% of total booking price with a $25 minimum fee.
 */
export function calculateCancellationFee(totalPrice: number): {
  fee: number;
  refundAmount: number;
} {
  if (totalPrice <= 0) return { fee: 0, refundAmount: 0 };
  const rawFee = Math.max(25, Math.round(totalPrice * 0.15 * 100) / 100);
  const fee = Math.min(rawFee, totalPrice);
  const refundAmount = Math.round((totalPrice - fee) * 100) / 100;
  return { fee, refundAmount };
}

/**
 * Haversine distance in kilometers between two GPS coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Boarding pass QR format & parser (adapted directly from Lab 07 parseScan pattern).
 * Format: SKYBOOK|REF:<bookingRef>|FLT:<flightNumber>|ROUTE:<DEP>-<DEST>|SEAT:<seat>|PAX:<name>
 */
export type BoardingPassScanResult =
  | {
      ok: true;
      bookingRef: string;
      flightNumber: string;
      route: string;
      seat: string;
      passenger: string;
      raw: string;
    }
  | { ok: false; error: string };

export function buildBoardingPassPayload(params: {
  bookingRef: string;
  flightNumber: string;
  departureCode: string;
  destinationCode: string;
  seats: string[];
  passengerName: string;
}): string {
  return [
    'SKYBOOK',
    `REF:${params.bookingRef}`,
    `FLT:${params.flightNumber}`,
    `ROUTE:${params.departureCode}-${params.destinationCode}`,
    `SEAT:${params.seats.join(',')}`,
    `PAX:${params.passengerName}`,
  ].join('|');
}

export function parseBoardingPassQR(data: string | null | undefined): BoardingPassScanResult {
  const value = (data ?? '').trim();
  if (!value) {
    return { ok: false, error: 'This QR code is empty.' };
  }
  if (value.length > 500) {
    return { ok: false, error: 'This QR code is too long to verify.' };
  }
  if (!value.startsWith('SKYBOOK|')) {
    return { ok: false, error: 'Not a valid SkyBook boarding pass QR code.' };
  }

  const parts = value.split('|').slice(1);
  const map: Record<string, string> = {};
  for (const part of parts) {
    const idx = part.indexOf(':');
    if (idx > 0) {
      map[part.slice(0, idx)] = part.slice(idx + 1);
    }
  }

  if (!map.REF || !map.FLT || !map.ROUTE || !map.SEAT) {
    return { ok: false, error: 'Boarding pass QR is missing required flight fields.' };
  }

  return {
    ok: true,
    bookingRef: map.REF,
    flightNumber: map.FLT,
    route: map.ROUTE,
    seat: map.SEAT,
    passenger: map.PAX || 'Passenger',
    raw: value,
  };
}
