import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppController } from '@/controllers/AppControllerContext';
import { buildBoardingPassPayload, calculateCancellationFee } from '@/models/pricing';
import { BookingDetails, SeatClass } from '@/models/types';
import { AppButton } from '@/views/components/AppButton';
import { ErrorBanner } from '@/views/components/ErrorBanner';
import { colors, radius, spacing } from '@/theme/tokens';

const CLASSES: SeatClass[] = ['Economy', 'Business', 'First'];

export default function BookingsScreen() {
  const { bookings, changeBookingClass, cancelBooking, loading, error, clearError } =
    useAppController();
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const visible = bookings.filter((b) =>
    filter === 'upcoming'
      ? b.booking.status !== 'CANCELLED'
      : b.booking.status === 'CANCELLED',
  );

  function confirmCancellation(item: BookingDetails) {
    const { fee, refundAmount } = calculateCancellationFee(item.booking.total_price);
    Alert.alert(
      'Confirm Cancellation',
      `Airline cancellation fee: $${fee.toFixed(2)}\nEstimated refund: $${refundAmount.toFixed(2)}\n\nProceed with cancelling ${item.booking.booking_ref}?`,
      [
        { text: 'Keep Flight', style: 'cancel' },
        {
          text: 'Cancel Flight',
          style: 'destructive',
          onPress: () => cancelBooking(item.booking.booking_id),
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        <Pressable onPress={() => router.push('/scanner')} style={styles.scanBtn}>
          <Ionicons name="qr-code-outline" size={16} color={colors.white} />
          <Text style={styles.scanText}>Verify Pass</Text>
        </Pressable>
      </View>

      <View style={styles.tabRow}>
        <Pressable
          onPress={() => setFilter('upcoming')}
          style={[styles.tabBtn, filter === 'upcoming' && styles.tabActive]}
        >
          <Text style={[styles.tabText, filter === 'upcoming' && styles.tabTextActive]}>
            Active & Upcoming
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setFilter('past')}
          style={[styles.tabBtn, filter === 'past' && styles.tabActive]}
        >
          <Text style={[styles.tabText, filter === 'past' && styles.tabTextActive]}>
            Cancelled / History
          </Text>
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: spacing.md }}>
        <ErrorBanner message={error} onDismiss={clearError} />
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => String(item.booking.booking_id)}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const seats = item.passengers.map((p) => p.seat_number);
          const paxName = item.passengers[0]?.full_name ?? 'Passenger';
          const isExpanded = expandedId === item.booking.booking_id;
          const qrPayload = buildBoardingPassPayload({
            bookingRef: item.booking.booking_ref,
            flightNumber: item.flight.flight_number,
            departureCode: item.flight.departure_code,
            destinationCode: item.flight.destination_code,
            seats,
            passengerName: paxName,
          });
          const feePreview = calculateCancellationFee(item.booking.total_price);

          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.ref}>{item.booking.booking_ref}</Text>
                <Text
                  style={[
                    styles.statusBadge,
                    item.booking.status === 'CANCELLED' && styles.cancelledBadge,
                  ]}
                >
                  {item.booking.status}
                </Text>
              </View>

              <Text style={styles.route}>
                {item.flight.flight_number} • {item.flight.departure_code} →{' '}
                {item.flight.destination_code}
              </Text>
              <Text style={styles.meta}>
                {item.flight.departure_date} at {item.flight.departure_time} • Seats:{' '}
                {seats.join(', ')} ({item.booking.seat_class})
              </Text>
              <Text style={styles.price}>
                Paid: ${item.booking.total_price.toFixed(2)} • Baggage: {item.booking.baggage_kg} kg
              </Text>

              {item.booking.status === 'CANCELLED' ? (
                <Text style={styles.cancelNote}>
                  Cancellation fee charged: ${item.booking.cancellation_fee.toFixed(2)}
                </Text>
              ) : (
                <>
                  <Pressable
                    onPress={() =>
                      setExpandedId(isExpanded ? null : item.booking.booking_id)
                    }
                  >
                    <Text style={styles.expandLink}>
                      {isExpanded ? 'Hide Boarding Pass & Options ▲' : 'Manage / Boarding Pass ▼'}
                    </Text>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.manageBox}>
                      <View style={styles.passBox}>
                        <Text style={styles.passTitle}>Digital Boarding Pass Payload</Text>
                        <Text style={styles.passCode} selectable>
                          {qrPayload}
                        </Text>
                        <AppButton
                          title="Open Camera Boarding Pass Scanner"
                          variant="primary"
                          onPress={() => router.push('/scanner')}
                        />
                      </View>

                      <Text style={styles.subTitle}>Change Cabin Class</Text>
                      <View style={styles.classRow}>
                        {CLASSES.map((cls) => (
                          <Pressable
                            key={cls}
                            disabled={loading || cls === item.booking.seat_class}
                            onPress={() => changeBookingClass(item.booking.booking_id, cls)}
                            style={[
                              styles.classChip,
                              cls === item.booking.seat_class && styles.classChipCurrent,
                            ]}
                          >
                            <Text
                              style={[
                                styles.classChipText,
                                cls === item.booking.seat_class && { color: colors.white },
                              ]}
                            >
                              {cls}
                            </Text>
                          </Pressable>
                        ))}
                      </View>

                      <Text style={styles.feeHint}>
                        Policy cancellation fee: ${feePreview.fee.toFixed(2)} (Refund: $
                        {feePreview.refundAmount.toFixed(2)})
                      </Text>
                      <AppButton
                        title="Cancel Booking"
                        variant="danger"
                        loading={loading}
                        onPress={() => confirmCancellation(item)}
                      />
                    </View>
                  )}
                </>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="ticket-outline" size={38} color={colors.primaryDark} />
            <Text style={styles.emptyTitle}>
              {filter === 'upcoming' ? 'No active bookings yet' : 'No cancelled bookings'}
            </Text>
            <Text style={styles.emptySub}>
              Search flights on the Search tab to reserve your next trip.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  scanText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  tabRow: {
    flexDirection: 'row',
    margin: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radius.sm },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  tabTextActive: { color: colors.primaryDark },
  listContent: { padding: spacing.md, paddingTop: 0, gap: spacing.sm + 4, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: 14, fontWeight: '800', color: colors.primaryDark },
  statusBadge: {
    backgroundColor: colors.successLight,
    color: colors.success,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  cancelledBadge: { backgroundColor: colors.dangerLight, color: colors.danger },
  route: { fontSize: 17, fontWeight: '800', color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  price: { fontSize: 14, fontWeight: '700', color: colors.accent },
  cancelNote: { fontSize: 12, color: colors.danger, fontWeight: '600' },
  expandLink: { fontSize: 13, fontWeight: '700', color: colors.primaryDark, marginTop: 4 },
  manageBox: {
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.primaryLight,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  passBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.sm,
  },
  passTitle: { fontSize: 12, fontWeight: '800', color: colors.primaryDark },
  passCode: { fontSize: 11, color: colors.text, fontFamily: 'monospace' },
  subTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  classRow: { flexDirection: 'row', gap: spacing.xs + 2 },
  classChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  classChipCurrent: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  classChipText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  feeHint: { fontSize: 12, color: colors.muted },
  emptyBox: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 13, color: colors.muted, textAlign: 'center' },
});
