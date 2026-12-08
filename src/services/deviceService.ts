import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { Flight } from '@/models/types';
import { calculateDistanceKm } from '@/models/pricing';

/**
 * Haptic feedback helpers (adapted directly from Lab 07 feedback.ts).
 */
export async function successFeedback(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Device without vibration motor or web: fail silently
  }
}

export async function errorFeedback(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Device without vibration motor or web: fail silently
  }
}

export async function tapFeedback(): Promise<void> {
  try {
    await Haptics.selectionAsync();
  } catch {
    // Device without vibration motor or web: fail silently
  }
}

export interface NearestAirportResult {
  code: string;
  name: string;
  distanceKm: number;
  coords: { latitude: number; longitude: number };
}

/**
 * Device GPS Location feature: detects current location and picks the closest
 * departure airport from available flights.
 */
export async function findNearestDepartureAirport(
  flights: Flight[],
): Promise<NearestAirportResult> {
  if (flights.length === 0) {
    throw new Error('No flight routes loaded yet to match your nearest airport.');
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Location permission denied. Enable location access to detect your nearest airport.');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = position.coords;

  const uniqueAirports = new Map<
    string,
    { code: string; name: string; lat: number; lng: number }
  >();
  for (const f of flights) {
    if (!uniqueAirports.has(f.departure_code)) {
      uniqueAirports.set(f.departure_code, {
        code: f.departure_code,
        name: f.departure_airport,
        lat: f.dep_lat,
        lng: f.dep_lng,
      });
    }
  }

  let best: NearestAirportResult | null = null;
  for (const airport of uniqueAirports.values()) {
    const distanceKm = calculateDistanceKm(latitude, longitude, airport.lat, airport.lng);
    if (!best || distanceKm < best.distanceKm) {
      best = {
        code: airport.code,
        name: airport.name,
        distanceKm,
        coords: { latitude, longitude },
      };
    }
  }

  if (!best) {
    throw new Error('Could not determine nearest airport.');
  }
  return best;
}
