import { createElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flight } from '@/models/types';
import { buildMapLibreHtml, RouteMapInfo } from '@/services/mapLibreService';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  flight: Flight;
  routeInfo: RouteMapInfo;
}

/**
 * Interactive MapLibre GL JS flight route map for Web using an embedded iframe.
 */
export function AirportRouteMap({ flight, routeInfo }: Props) {
  const html = buildMapLibreHtml(flight, routeInfo.styleUrl);

  return (
    <View style={styles.container}>
      <View style={styles.mapWrap}>
        {createElement('iframe', {
          title: `MapLibre Route ${flight.departure_code} to ${flight.destination_code}`,
          srcDoc: html,
          style: { width: '100%', height: '220px', border: 'none' },
        })}
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          MapLibre Route • {routeInfo.distanceKm.toLocaleString()} km ({flight.departure_code} →{' '}
          {flight.destination_code})
        </Text>
        {routeInfo.apiNotice ? <Text style={styles.notice}>{routeInfo.apiNotice}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  mapWrap: {
    width: '100%',
    height: 220,
    backgroundColor: colors.primaryLight,
  },
  footer: {
    padding: spacing.sm + 4,
    backgroundColor: colors.primaryLight,
    gap: 2,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  notice: {
    fontSize: 11,
    color: colors.muted,
  },
});
