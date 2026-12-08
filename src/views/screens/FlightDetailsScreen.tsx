import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppController } from '@/controllers/AppControllerContext';
import { Flight } from '@/models/types';
import {
  fetchFlightRouteMapInfo,
  openAirportInMap,
  RouteMapInfo,
} from '@/services/mapLibreService';
import { AirportRouteMap } from '@/views/components/AirportRouteMap';
import { AppButton } from '@/views/components/AppButton';
import { ErrorBanner } from '@/views/components/ErrorBanner';
import { colors, radius, spacing } from '@/theme/tokens';

export default function FlightDetailsScreen() {
  const { id, passengers } = useLocalSearchParams<{ id: string; passengers?: string }>();
  const { getFlightDetails } = useAppController();

  const [flight, setFlight] = useState<Flight | null>(null);
  const [routeInfo, setRouteInfo] = useState<RouteMapInfo | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  const paxCount = Math.max(1, Number(passengers ?? '1') || 1);

  useEffect(() => {
    let active = true;
    (async () => {
      const found = await getFlightDetails(Number(id));
      if (!active || !found) return;
      setFlight(found);
      const mapData = await fetchFlightRouteMapInfo(found);
      if (active) setRouteInfo(mapData);
    })();
    return () => {
      active = false;
    };
  }, [id, getFlightDetails]);

  if (!flight) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primaryDark} />
        <Text style={styles.loadingText}>Loading flight details...</Text>
      </View>
    );
  }

  async function handleOpenMap() {
    if (!flight) return;
    setMapError(null);
    try {
      await openAirportInMap(flight.airport_name, flight.dep_lat, flight.dep_lng);
    } catch (e) {
      setMapError(e instanceof Error ? e.message : 'Unable to launch map.');
    }
  }

  const canBook = flight.status !== 'Cancelled' && flight.available_seats >= paxCount;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `${flight.flight_number} • ${flight.departure_code} → ${flight.destination_code}` }} />

      <ErrorBanner message={mapError} onDismiss={() => setMapError(null)} />

      <View style={styles.summaryCard}>
        <View style={styles.badgeRow}>
          <Text style={styles.airlinePill}>
            {flight.airline} • {flight.flight_number}
          </Text>
          <Text style={styles.statusPill}>{flight.status}</Text>
        </View>

        <View style={styles.routeRow}>
          <View>
            <Text style={styles.code}>{flight.departure_code}</Text>
            <Text style={styles.airport}>{flight.departure_airport}</Text>
            <Text style={styles.time}>
              {flight.departure_date} • {flight.departure_time}
            </Text>
          </View>
          <Ionicons name="airplane" size={26} color={colors.accent} />
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.code}>{flight.destination_code}</Text>
            <Text style={styles.airport}>{flight.destination_airport}</Text>
            <Text style={styles.time}>
              {flight.arrival_date} • {flight.arrival_time}
            </Text>
          </View>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Duration</Text>
            <Text style={styles.infoValue}>{flight.duration}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Base Fare</Text>
            <Text style={[styles.infoValue, { color: colors.accent }]}>
              ${flight.ticket_price.toFixed(0)} / pax
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Seats Left</Text>
            <Text style={styles.infoValue}>{flight.available_seats}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionHeader}>Airport & Flight Route (MapLibre)</Text>
      {routeInfo ? (
        <AirportRouteMap flight={flight} routeInfo={routeInfo} />
      ) : (
        <ActivityIndicator color={colors.primaryDark} />
      )}

      <AppButton
        title={`Open ${flight.departure_code} in OpenStreetMap`}
        variant="outline"
        onPress={handleOpenMap}
      />

      <View style={styles.policyBox}>
        <Text style={styles.policyTitle}>Airline Services & Policy</Text>
        <Text style={styles.policyLine}>• 20 kg checked bag included (upgrades up to 40 kg)</Text>
        <Text style={styles.policyLine}>• Cabin choices: Economy, Business (1.85×), First (2.75×)</Text>
        <Text style={styles.policyLine}>• Cancellations incur 15% policy fee (min $25)</Text>
      </View>

      <AppButton
        title={
          canBook
            ? `Select Seats & Passenger Info (${paxCount} pax)`
            : 'Insufficient Seats or Flight Cancelled'
        }
        variant="accent"
        disabled={!canBook}
        onPress={() =>
          router.push({
            pathname: '/booking/passenger-seat',
            params: { flightId: String(flight.flight_id), passengers: String(paxCount) },
          })
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 10,
  },
  loadingText: { color: colors.muted, fontWeight: '600' },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  airlinePill: {
    backgroundColor: colors.primaryLight,
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  statusPill: {
    backgroundColor: colors.accentLight,
    color: colors.accentDark,
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  routeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  code: { fontSize: 26, fontWeight: '900', color: colors.text },
  airport: { fontSize: 13, fontWeight: '600', color: colors.primaryDark },
  time: { fontSize: 12, color: colors.muted },
  infoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.primaryLight,
    paddingTop: spacing.sm + 2,
  },
  infoItem: { alignItems: 'center', flex: 1 },
  infoLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  infoValue: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 2 },
  sectionHeader: { fontSize: 16, fontWeight: '800', color: colors.text },
  policyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  policyTitle: { fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 4 },
  policyLine: { fontSize: 13, color: colors.muted },
});
