import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppController } from '@/controllers/AppControllerContext';
import { FlightStatus, SeatClass } from '@/models/types';
import { AppButton } from '@/views/components/AppButton';
import { AppInput } from '@/views/components/AppInput';
import { ErrorBanner } from '@/views/components/ErrorBanner';
import { FlightCard } from '@/views/components/FlightCard';
import { colors, radius, spacing } from '@/theme/tokens';

const CLASS_FILTERS: (SeatClass | 'All')[] = ['All', 'Economy', 'Business', 'First'];
const FLIGHT_STATUSES: FlightStatus[] = ['On Time', 'Delayed', 'Boarding', 'Cancelled'];

export default function FlightSearchScreen() {
  const {
    currentUser,
    flights,
    searchParams,
    nearestAirport,
    searchFlights,
    detectNearestAirport,
    adminUpdateFlight,
    logout,
    loading,
    error,
    clearError,
  } = useAppController();

  const [from, setFrom] = useState(searchParams.from);
  const [to, setTo] = useState(searchParams.to);
  const [date, setDate] = useState(searchParams.date);
  const [passengers, setPassengers] = useState(searchParams.passengers || 1);
  const [seatClass, setSeatClass] = useState<SeatClass | 'All'>(searchParams.seatClass ?? 'All');

  // Profile action-based popup state
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Admin settings toggle & panel state (restricted to admin account)
  const isAdmin = currentUser?.email.toLowerCase() === 'abdulahi@bue.edu.eg';
  const [adminMode, setAdminMode] = useState(false);
  const [selectedFlightId, setSelectedFlightId] = useState<number>(flights[0]?.flight_id ?? 1);
  const [seatsInput, setSeatsInput] = useState(String(flights[0]?.available_seats ?? 20));
  const [flightStatus, setFlightStatus] = useState<FlightStatus>(
    flights[0]?.status ?? 'On Time',
  );
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  async function handleSearch() {
    await searchFlights({ from, to, date, passengers, seatClass });
  }

  async function handleUseLocation() {
    const detected = await detectNearestAirport();
    if (detected) {
      setFrom(detected.code);
      await searchFlights({ from: detected.code, to, date, passengers, seatClass });
    }
  }

  async function handleReset() {
    setFrom('');
    setTo('');
    setDate('');
    setPassengers(1);
    setSeatClass('All');
    await searchFlights({ from: '', to: '', date: '', passengers: 1, seatClass: 'All' });
  }

  async function handleAdminFlightSave() {
    setAdminFeedback(null);
    const ok = await adminUpdateFlight(selectedFlightId, Number(seatsInput), flightStatus);
    if (ok) setAdminFeedback('Flight capacity & status updated in SQLite.');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Modal
        visible={profileMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileMenuOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setProfileMenuOpen(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Ionicons name="person-circle" size={40} color={colors.primaryDark} />
              <View style={{ flex: 1 }}>
                <Text style={styles.modalName}>{currentUser?.full_name ?? 'Guest'}</Text>
                <Text style={styles.modalEmail}>{currentUser?.email}</Text>
              </View>
              <View style={styles.verifiedPill}>
                <Text style={styles.verifiedText}>2FA</Text>
              </View>
            </View>

            <AppButton
              title="Sign Out"
              variant="danger"
              onPress={async () => {
                setProfileMenuOpen(false);
                await logout();
              }}
            />
            <AppButton
              title="Cancel"
              variant="outline"
              onPress={() => setProfileMenuOpen(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <FlatList
        data={flights}
        keyExtractor={(item) => String(item.flight_id)}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.heroBar}>
              <View style={{ flex: 1 }}>
                <Text style={styles.greeting}>
                  Hello, {currentUser?.full_name.split(' ')[0] ?? 'Traveler'}
                </Text>
                <Text style={styles.heroTitle}>Where are you flying next?</Text>
              </View>
              <View style={styles.headerActions}>
                <Pressable
                  onPress={() => router.push('/scanner')}
                  style={styles.qrChip}
                  accessibilityLabel="Scan boarding pass QR"
                >
                  <Ionicons name="qr-code-outline" size={18} color={colors.white} />
                  <Text style={styles.qrChipText}>Scan</Text>
                </Pressable>
                <Pressable
                  onPress={() => setProfileMenuOpen(true)}
                  style={styles.profileIconBtn}
                  accessibilityLabel="Account actions"
                >
                  <Ionicons name="person-circle-outline" size={28} color={colors.primaryDark} />
                </Pressable>
              </View>
            </View>

            <ErrorBanner message={error} onDismiss={clearError} />
            {adminFeedback ? (
              <View style={styles.successBanner}>
                <Text style={styles.successText}>{adminFeedback}</Text>
              </View>
            ) : null}

            <View style={styles.searchCard}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label="From (City or Code)"
                    value={from}
                    onChangeText={setFrom}
                    placeholder="e.g. CAI or Cairo"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label="To (City or Code)"
                    value={to}
                    onChangeText={setTo}
                    placeholder="e.g. LHR or Dubai"
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label="Date (Optional)"
                    value={date}
                    onChangeText={setDate}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.stepperLabel}>Passengers</Text>
                  <View style={styles.stepperBox}>
                    <Pressable
                      onPress={() => setPassengers((p) => Math.max(1, p - 1))}
                      style={styles.stepBtn}
                    >
                      <Text style={styles.stepText}>−</Text>
                    </Pressable>
                    <Text style={styles.stepValue}>{passengers}</Text>
                    <Pressable
                      onPress={() => setPassengers((p) => Math.min(6, p + 1))}
                      style={styles.stepBtn}
                    >
                      <Text style={styles.stepText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              <View style={styles.chipRow}>
                {CLASS_FILTERS.map((cls) => {
                  const active = seatClass === cls;
                  return (
                    <Pressable
                      key={cls}
                      onPress={() => setSeatClass(cls)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text style={[styles.filterText, active && styles.filterTextActive]}>
                        {cls}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.actionRow}>
                <View style={{ flex: 1 }}>
                  <AppButton
                    title="Search Flights"
                    variant="accent"
                    loading={loading}
                    onPress={handleSearch}
                  />
                </View>
                <Pressable onPress={handleUseLocation} style={styles.locBtn}>
                  <Ionicons name="locate" size={20} color={colors.primaryDark} />
                </Pressable>
                <Pressable onPress={handleReset} style={styles.locBtn}>
                  <Ionicons name="refresh" size={20} color={colors.muted} />
                </Pressable>
              </View>

              {nearestAirport ? (
                <Text style={styles.nearestNote}>
                  Nearest airport via GPS: {nearestAirport.name} ({nearestAirport.code}) •{' '}
                  {nearestAirport.distanceKm} km away
                </Text>
              ) : null}
            </View>

            {isAdmin ? (
              <View style={styles.adminCard}>
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.adminTitle}>Admin Settings</Text>
                    <Text style={styles.adminSub}>Update flight seat capacity & status</Text>
                  </View>
                  <Switch
                    value={adminMode}
                    onValueChange={setAdminMode}
                    trackColor={{ false: colors.border, true: colors.accent }}
                  />
                </View>

                {adminMode ? (
                  <View style={styles.adminPanel}>
                    <Text style={styles.adminLabel}>Select Flight</Text>
                    <View style={styles.chipRow}>
                      {flights.slice(0, 5).map((f) => {
                        const active = selectedFlightId === f.flight_id;
                        return (
                          <Pressable
                            key={f.flight_id}
                            onPress={() => {
                              setSelectedFlightId(f.flight_id);
                              setSeatsInput(String(f.available_seats));
                              setFlightStatus(f.status);
                            }}
                            style={[styles.filterChip, active && styles.filterChipActive]}
                          >
                            <Text style={[styles.filterText, active && styles.filterTextActive]}>
                              {f.flight_number}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <AppInput
                      label="Available Seats"
                      value={seatsInput}
                      onChangeText={setSeatsInput}
                      keyboardType="number-pad"
                    />

                    <Text style={styles.adminLabel}>Flight Status</Text>
                    <View style={styles.chipRow}>
                      {FLIGHT_STATUSES.map((st) => {
                        const active = flightStatus === st;
                        return (
                          <Pressable
                            key={st}
                            onPress={() => setFlightStatus(st)}
                            style={[styles.filterChip, active && styles.chipAccent]}
                          >
                            <Text style={[styles.filterText, active && styles.filterTextActive]}>
                              {st}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <AppButton
                      title="Save Flight Update"
                      variant="primary"
                      loading={loading}
                      onPress={handleAdminFlightSave}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.resultsHeader}>
              <Text style={styles.sectionTitle}>Available Flights ({flights.length})</Text>
              {loading ? <ActivityIndicator size="small" color={colors.primaryDark} /> : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <FlightCard
            flight={item}
            onPress={() =>
              router.push({
                pathname: '/flight/[id]',
                params: { id: String(item.flight_id), passengers: String(passengers) },
              })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="airplane-outline" size={38} color={colors.primaryDark} />
            <Text style={styles.emptyTitle}>No flights match your search</Text>
            <Text style={styles.emptySub}>Try clearing filters or tapping refresh.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerWrap: {
    gap: spacing.sm + 4,
    marginBottom: spacing.sm,
  },
  heroBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.text,
  },
  qrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  qrChipText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  profileIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 35, 64, 0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  modalName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  modalEmail: {
    fontSize: 12,
    color: colors.muted,
  },
  verifiedPill: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  verifiedText: {
    color: colors.accentDark,
    fontSize: 11,
    fontWeight: '800',
  },
  successBanner: {
    backgroundColor: colors.successLight,
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
  },
  successText: {
    color: colors.success,
    fontWeight: '700',
    fontSize: 13,
  },
  searchCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stepperLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    height: 45,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  stepValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  chipAccent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  filterTextActive: {
    color: colors.white,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  locBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nearestNote: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  adminCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  adminTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  adminSub: {
    fontSize: 12,
    color: colors.muted,
  },
  adminPanel: {
    borderTopWidth: 1,
    borderTopColor: colors.primaryLight,
    paddingTop: spacing.sm + 2,
    gap: spacing.sm + 2,
  },
  adminLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  emptyBox: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  emptySub: {
    fontSize: 13,
    color: colors.muted,
  },
});
