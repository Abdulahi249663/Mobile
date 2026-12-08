import {
  buildBoardingPassPayload,
  calculateBookingTotal,
  calculateCancellationFee,
  calculateDistanceKm,
  parseBoardingPassQR,
} from '../src/models/pricing';

describe('Unit Test 2: Pricing, Cancellation Policy & Boarding Pass QR Model', () => {
  test('calculates fare subtotal, baggage fee, 12% taxes, and grand total', () => {
    const result = calculateBookingTotal({
      baseTicketPrice: 400,
      seatClass: 'Business',
      passengers: 2,
      baggageKg: 30,
    });
    // 400 * 1.85 * 2 = 1480; baggage = 35 * 2 = 70; taxes = 1480 * 0.12 = 177.6; total = 1727.6
    expect(result).toEqual({
      fareSubtotal: 1480,
      baggageFee: 70,
      taxes: 177.6,
      total: 1727.6,
    });
  });

  test('applies 15% cancellation fee with a $25 minimum', () => {
    expect(calculateCancellationFee(100)).toEqual({ fee: 25, refundAmount: 75 });
    expect(calculateCancellationFee(500)).toEqual({ fee: 75, refundAmount: 425 });
  });

  test('computes route distance and parses valid/invalid boarding pass QR codes', () => {
    const km = calculateDistanceKm(30.1219, 31.4056, 51.47, -0.4543); // CAI -> LHR
    expect(km).toBeGreaterThan(3400);
    expect(km).toBeLessThan(3700);

    const payload = buildBoardingPassPayload({
      bookingRef: 'SB777101',
      flightNumber: 'MS777',
      departureCode: 'CAI',
      destinationCode: 'LHR',
      seats: ['3A'],
      passengerName: 'Abdulahi Jama',
    });

    expect(parseBoardingPassQR(payload)).toMatchObject({
      ok: true,
      bookingRef: 'SB777101',
      flightNumber: 'MS777',
      route: 'CAI-LHR',
      seat: '3A',
      passenger: 'Abdulahi Jama',
    });

    expect(parseBoardingPassQR('')).toEqual({ ok: false, error: 'This QR code is empty.' });
    expect(parseBoardingPassQR('https://example.com').ok).toBe(false);
  });
});
