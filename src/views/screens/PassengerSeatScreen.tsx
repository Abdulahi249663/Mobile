import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useAppController } from '@/controllers/AppControllerContext';
import { BAGGAGE_OPTIONS, calculateBookingTotal } from '@/models/pricing';
import { Flight, SeatClass } from '@/models/types';
import { tapFeedback } from '@/services/deviceService';
import { AppButton } from '@/views/components/AppButton';
import { AppInput } from '@/views/components/AppInput';
import { ErrorBanner } from '@/views/components/ErrorBanner';
import { colors, radius, spacing } from '@/theme/tokens';

const CABIN_CLASSES: SeatClass[] = ['Economy', 'Business', 'First'];
const SEAT_ROWS = ['1', '2', '3', '4', '5', '6'];
const SEAT_COLS = ['A', 'B', 'C', 'D'];

export default function PassengerSeatScreen() {
  const { flightId, passengers } = useLocalSearchParams<{ flightId: string; passengers?: string }>();
  const {
    currentUser,
    getFlightDetails,
    getOccupiedSeats,
    prepareBookingDraft,
    error,
    clearError,
  } = useAppController();

  const paxCount = Math.max(1, Number(passengers ?? '1') || 1);

  const [flight, setFlight] = useState<Flight | null>(null);
  const [occupiedSeats, setOccupiedSeats] = useState<string[]>([]);
  const [passengerName, setPassengerName] = useState(currentUser?.full_name ?? '');
  const [dob, setDob] = useState('2002-05-14');
  const [passportNumber, setPassportNumber] = useState('A1234567');
  const [seatClass, setSeatClass] = useState<SeatClass>('Economy');
  const [baggageKg, setBaggageKg] = useState<number>(20);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const f = await getFlightDetails(Number(flightId));
      const occupied = await getOccupiedSeats(Number(flightId));
      if (active && f) {
        setFlight(f);
        setSeatClass(f.seat_class);
        setOccupiedSeats(occupied);
      }
    })();
    return () => {
      active = false;
    };
  }, [flightId, getFlightDetails, getOccupiedSeats]);

  if (!flight) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primaryDark} />
      </View>
    );
  }

  function toggleSeat(seat: string) {
    if (occupiedSeats.includes(seat)) return;
    tapFeedback();
    setSelectedSeats((prev) => {
      if (prev.includes(seat)) return prev.filter((s) => s !== seat);
      if (prev.length >= paxCount) return [...prev.slice(1), seat];
      return [...prev, seat];
    });
  }

  const pricing = calculateBookingTotal({
    baseTicketPrice: flight.ticket_price,
    seatClass,
    passengers: paxCount,
    baggageKg,
  });

  function handleContinue() {
    if (!flight) return;
    const ok = prepareBookingDraft({
      flight,
      passengers: paxCount,
      passengerName,
      dob,
      passportNumber,
      selectedSeats,
      seatClass,
      baggageKg,
    });
    if (ok) {
      router.push('/booking/payment');
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `Seats & Passenger (${flight.flight_number})` }} />
      <ErrorBanner message={error} onDismiss={clearError} />

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Lead Passenger Information</Text>
        <AppInput
          label="Full Name (as on Passport)"
          value={passengerName}
          onChangeText={setPassengerName}
          placeholder="Abdulahi Jama"
        />
        <AppInput
          label="Date of Birth"
          value={dob}
          onChangeText={setDob}
          placeholder="YYYY-MM-DD"
        />
        <AppInput
          label="Passport Number"
          value={passportNumber}
          onChangeText={setPassportNumber}
          autoCapitalize="characters"
          placeholder="A1234567"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Cabin Class & Checked Baggage</Text>
        <View style={styles.chipRow}>
          {CABIN_CLASSES.map((cls) => {
            const active = seatClass === cls;
            return (
              <Pressable
                key={cls}
                onPress={() => setSeatClass(cls)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cls}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.chipRow}>
          {BAGGAGE_OPTIONS.map((opt) => {
            const active = baggageKg === opt.kg;
            return (
              <Pressable
                key={opt.kg}
                onPress={() => setBaggageKg(opt.kg)}
                style={[styles.chip, active && styles.chipAccent]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Select {paxCount} Seat{paxCount > 1 ? 's' : ''} ({selectedSeats.join(', ') || 'None'})
        </Text>
        <View style={styles.legendRow}>
          <Text style={styles.legend}>Available</Text>
          <Text style={[styles.legend, { color: colors.accent }]}>Selected</Text>
          <Text style={[styles.legend, { color: colors.muted }]}>Occupied</Text>
        </View>

        <View style={styles.seatGrid}>
          {SEAT_ROWS.map((row) => (
            <View key={row} style={styles.seatRow}>
              {SEAT_COLS.map((col, idx) => {
                const code = `${row}${col}`;
                const taken = occupiedSeats.includes(code);
                const chosen = selectedSeats.includes(code);
                return (
                  <Pressable
                    key={code}
                    onPress={() => toggleSeat(code)}
                    disabled={taken}
                    style={[
                      styles.seatBox,
                      idx === 1 && { marginRight: spacing.md },
                      taken && styles.seatTaken,
                      chosen && styles.seatChosen,
                    ]}
                  >
                    <Text
                      style={[
                        styles.seatText,
                        taken && { color: colors.muted },
                        chosen && { color: colors.white },
                      ]}
                    >
                      {code}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.totalCard}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Fare ({paxCount} × {seatClass})</Text>
          <Text style={styles.totalVal}>${pricing.fareSubtotal.toFixed(2)}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Baggage ({baggageKg} kg)</Text>
          <Text style={styles.totalVal}>${pricing.baggageFee.toFixed(2)}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Airport Taxes (12%)</Text>
          <Text style={styles.totalVal}>${pricing.taxes.toFixed(2)}</Text>
        </View>
        <View style={[styles.totalRow, styles.grandRow]}>
          <Text style={styles.grandLabel}>Total Due</Text>
          <Text style={styles.grandVal}>${pricing.total.toFixed(2)}</Text>
        </View>
      </View>

      <AppButton title="Proceed to Payment" variant="accent" onPress={handleContinue} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  chipAccent: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  chipTextActive: { color: colors.white },
  legendRow: { flexDirection: 'row', gap: spacing.md },
  legend: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  seatGrid: { gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.xs },
  seatRow: { flexDirection: 'row', gap: spacing.sm },
  seatBox: {
    width: 48,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatChosen: {
    backgroundColor: colors.accent,
    borderColor: colors.accentDark,
  },
  seatTaken: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
  },
  seatText: { fontSize: 13, fontWeight: '800', color: colors.primaryDark },
  totalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 13, color: colors.muted },
  totalVal: { fontSize: 13, fontWeight: '700', color: colors.text },
  grandRow: {
    borderTopWidth: 1,
    borderTopColor: colors.primaryLight,
    paddingTop: 8,
    marginTop: 4,
  },
  grandLabel: { fontSize: 16, fontWeight: '800', color: colors.text },
  grandVal: { fontSize: 18, fontWeight: '900', color: colors.accent },
});
