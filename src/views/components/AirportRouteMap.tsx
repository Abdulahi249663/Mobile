import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Flight } from '@/models/types';
import { buildMapLibreHtml, RouteMapInfo } from '@/services/mapLibreService';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  flight: Flight;
  routeInfo: RouteMapInfo;
}

/**
 * Interactive MapLibre GL JS flight route map rendered via WebView (works in Expo Go with zero API key).
 */
export function AirportRouteMap({ flight, routeInfo }: Props) {
  const html = buildMapLibreHtml(flight, routeInfo.styleUrl);

  return (
    <View style={styles.container}>
      <WebView
        source={{ html }}
        style={styles.map}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
      />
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
  map: {
    width: '100%',
    height: 220,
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
