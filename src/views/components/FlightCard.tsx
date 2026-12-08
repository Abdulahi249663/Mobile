import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Flight } from '@/models/types';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  flight: Flight;
  onPress: () => void;
}

export function FlightCard({ flight, onPress }: Props) {
  const statusColor =
    flight.status === 'On Time'
      ? colors.success
      : flight.status === 'Delayed'
        ? colors.warning
        : flight.status === 'Cancelled'
          ? colors.danger
          : colors.primaryDark;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.airlineBadge}>
          <Ionicons name="airplane" size={14} color={colors.primaryDark} />
          <Text style={styles.airlineText}>
            {flight.airline} • {flight.flight_number}
          </Text>
        </View>
        <View style={[styles.statusPill, { borderColor: statusColor }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{flight.status}</Text>
        </View>
      </View>

      <View style={styles.routeRow}>
        <View style={styles.airportCol}>
          <Text style={styles.code}>{flight.departure_code}</Text>
          <Text style={styles.time}>{flight.departure_time}</Text>
          <Text style={styles.city} numberOfLines={1}>
            {flight.departure_airport}
          </Text>
        </View>

        <View style={styles.midCol}>
          <Text style={styles.duration}>{flight.duration}</Text>
          <View style={styles.lineRow}>
            <View style={styles.dot} />
            <View style={styles.line} />
            <Ionicons name="airplane" size={16} color={colors.accent} />
            <View style={styles.line} />
            <View style={styles.dot} />
          </View>
          <Text style={styles.date}>{flight.departure_date}</Text>
        </View>

        <View style={[styles.airportCol, styles.rightCol]}>
          <Text style={styles.code}>{flight.destination_code}</Text>
          <Text style={styles.time}>{flight.arrival_time}</Text>
          <Text style={styles.city} numberOfLines={1}>
            {flight.destination_airport}
          </Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.metaRow}>
          <Text style={styles.classBadge}>{flight.seat_class}</Text>
          <Text style={styles.seats}>{flight.available_seats} seats left</Text>
        </View>
        <Text style={styles.price}>${flight.ticket_price.toFixed(0)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm + 4,
    gap: spacing.sm + 2,
  },
  pressed: {
    opacity: 0.9,
    borderColor: colors.primaryDark,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  airlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  airlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  airportCol: {
    flex: 1,
  },
  rightCol: {
    alignItems: 'flex-end',
  },
  code: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  time: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  city: {
    fontSize: 12,
    color: colors.muted,
  },
  midCol: {
    flex: 1.3,
    alignItems: 'center',
    gap: 4,
  },
  duration: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primaryDark,
  },
  line: {
    flex: 1,
    height: 1.5,
    backgroundColor: colors.border,
  },
  date: {
    fontSize: 11,
    color: colors.muted,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.primaryLight,
    paddingTop: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  classBadge: {
    backgroundColor: colors.accentLight,
    color: colors.accentDark,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  seats: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  price: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.accent,
  },
});
