import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppController } from '@/controllers/AppControllerContext';
import { Booking, PaymentMethod } from '@/models/types';
import { AppButton } from '@/views/components/AppButton';
import { AppInput } from '@/views/components/AppInput';
import { ErrorBanner } from '@/views/components/ErrorBanner';
import { colors, radius, spacing } from '@/theme/tokens';

const METHODS: PaymentMethod[] = ['Credit Card', 'Debit Card', 'Mobile Wallet'];

export default function PaymentScreen() {
  const { bookingDraft, completePaymentAndBook, loading, error, clearError } = useAppController();

  const [method, setMethod] = useState<PaymentMethod>('Credit Card');
  const [cardHolder, setCardHolder] = useState(bookingDraft?.passengerName ?? '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  if (confirmed) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.receiptWrap}>
        <Stack.Screen options={{ title: 'Payment Confirmed' }} />
        <View style={styles.receiptCard}>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={40} color={colors.white} />
          </View>
          <Text style={styles.receiptTitle}>E-Ticket & Receipt Ready</Text>
          <Text style={styles.receiptRef}>Booking Reference: {confirmed.booking_ref}</Text>
          <Text style={styles.receiptSub}>
            Amount Paid: ${confirmed.total_price.toFixed(2)} • Status: {confirmed.status}
          </Text>
          <Text style={styles.receiptNote}>
            Note: Card details are validated securely and never written to local storage.
          </Text>
          <View style={{ width: '100%', gap: spacing.sm, marginTop: spacing.sm }}>
            <AppButton
              title="View My Bookings & Boarding Pass"
              variant="accent"
              onPress={() => router.replace('/(tabs)/bookings')}
            />
            <AppButton
              title="Back to Flight Search"
              variant="outline"
              onPress={() => router.replace('/(tabs)')}
            />
          </View>
        </View>
      </ScrollView>
    );
  }

  if (!bookingDraft) {
    return (
      <View style={styles.emptyWrap}>
        <Stack.Screen options={{ title: 'Payment' }} />
        <Text style={styles.emptyTitle}>No pending booking found</Text>
        <AppButton title="Search Flights" onPress={() => router.replace('/(tabs)')} />
      </View>
    );
  }

  async function handlePay() {
    const result = await completePaymentAndBook({
      method,
      cardHolder,
      cardNumber,
      expiry,
      cvv,
    });
    if (result) setConfirmed(result);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Checkout & Payment' }} />
      <ErrorBanner message={error} onDismiss={clearError} />

      <View style={styles.summaryCard}>
        <Text style={styles.cardTitle}>Booking Summary</Text>
        <Text style={styles.routeLine}>
          {bookingDraft.flight.flight_number} • {bookingDraft.flight.departure_code} →{' '}
          {bookingDraft.flight.destination_code}
        </Text>
        <Text style={styles.meta}>
          Passenger: {bookingDraft.passengerName} • Seats: {bookingDraft.selectedSeats.join(', ')} (
          {bookingDraft.seatClass})
        </Text>
        <Text style={styles.billAmount}>Bill Amount: ${bookingDraft.totalPrice.toFixed(2)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Choose Payment Method</Text>
        <View style={styles.methodRow}>
          {METHODS.map((m) => {
            const active = method === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMethod(m)}
                style={[styles.methodChip, active && styles.methodActive]}
              >
                <Text style={[styles.methodText, active && styles.methodTextActive]}>{m}</Text>
              </Pressable>
            );
          })}
        </View>

        <AppInput
          label={method === 'Mobile Wallet' ? 'Wallet Account Name' : 'Cardholder Name'}
          value={cardHolder}
          onChangeText={setCardHolder}
          placeholder="Abdulahi Jama"
        />

        {method !== 'Mobile Wallet' && (
          <>
            <AppInput
              label="Card Number (16 digits)"
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="number-pad"
              maxLength={19}
              placeholder="4111 1111 1111 1111"
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="Expiry (MM/YY)"
                  value={expiry}
                  onChangeText={setExpiry}
                  maxLength={5}
                  placeholder="12/28"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="CVV"
                  value={cvv}
                  onChangeText={setCvv}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={4}
                  placeholder="123"
                />
              </View>
            </View>
          </>
        )}
      </View>

      <AppButton
        title={`Confirm & Pay $${bookingDraft.totalPrice.toFixed(2)}`}
        variant="accent"
        loading={loading}
        onPress={handlePay}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  receiptWrap: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  receiptCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  receiptRef: { fontSize: 16, fontWeight: '800', color: colors.primaryDark },
  receiptSub: { fontSize: 14, color: colors.muted },
  receiptNote: { fontSize: 12, color: colors.muted, textAlign: 'center' },
  emptyWrap: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  summaryCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  routeLine: { fontSize: 16, fontWeight: '800', color: colors.primaryDark },
  meta: { fontSize: 13, color: colors.muted },
  billAmount: { fontSize: 20, fontWeight: '900', color: colors.accent, marginTop: 4 },
  methodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 },
  methodChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  methodActive: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  methodText: { fontSize: 12, fontWeight: '700', color: colors.primaryDark },
  methodTextActive: { color: colors.white },
});
