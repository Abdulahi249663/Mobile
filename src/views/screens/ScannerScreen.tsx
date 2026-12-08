import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { BoardingPassScanResult, parseBoardingPassQR } from '@/models/pricing';
import { errorFeedback, successFeedback, tapFeedback } from '@/services/deviceService';
import { AppButton } from '@/views/components/AppButton';
import { ScanFrame } from '@/views/components/ScanFrame';
import { colors, radius, spacing } from '@/theme/tokens';

export const SAMPLE_BOARDING_PASS =
  'SKYBOOK|REF:SB777101|FLT:MS777|ROUTE:CAI-LHR|SEAT:3A|PAX:Abdulahi Jama';

interface Props {
  onBack?: () => void;
}

/**
 * Boarding Pass QR Scanner (adapted directly from Lab 07 ScannerScreen.tsx).
 */
export default function ScannerScreen({ onBack }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [result, setResult] = useState<BoardingPassScanResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const locked = useRef(false);

  useEffect(() => {
    if (!result) return;
    if (result.ok) {
      successFeedback();
    } else {
      errorFeedback();
    }
  }, [result]);

  function handleScan(data: string) {
    if (locked.current) return;
    locked.current = true;
    setResult(parseBoardingPassQR(data));
  }

  function scanAgain() {
    locked.current = false;
    setResult(null);
  }

  function flipCamera() {
    tapFeedback();
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }

  function goBack() {
    if (onBack) onBack();
    else router.back();
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Boarding Pass Scanner' }} />
        <Text style={styles.text}>Checking camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Boarding Pass Scanner' }} />
        <Text style={styles.title}>Camera permission needed</Text>
        <Text style={styles.text}>
          SkyBook uses the camera only to verify boarding pass QR codes.
        </Text>
        {permission.canAskAgain ? (
          <AppButton title="Allow camera" testID="allow-camera" onPress={requestPermission} />
        ) : (
          <AppButton
            title="Open settings"
            testID="open-settings"
            onPress={() => Linking.openSettings()}
          />
        )}
        <AppButton title="Back" variant="outline" onPress={goBack} />
      </View>
    );
  }

  if (result) {
    return (
      <View style={styles.resultScreen}>
        <Stack.Screen options={{ title: 'Boarding Pass Result' }} />
        <View style={styles.resultCard}>
          <View style={[styles.badge, result.ok ? styles.good : styles.bad]}>
            <Text style={styles.badgeText}>{result.ok ? '✓' : '!'}</Text>
          </View>
          <Text style={styles.resultTitle}>
            {result.ok ? 'Verified Boarding Pass' : 'Invalid QR Code'}
          </Text>
          {result.ok ? (
            <View style={styles.detailsBox}>
              <Text style={styles.detailRow}>Booking Ref: {result.bookingRef}</Text>
              <Text style={styles.detailRow}>Flight: {result.flightNumber}</Text>
              <Text style={styles.detailRow}>Route: {result.route}</Text>
              <Text style={styles.detailRow}>Seat: {result.seat}</Text>
              <Text style={styles.detailRow}>Passenger: {result.passenger}</Text>
            </View>
          ) : (
            <Text style={styles.errorText}>{result.error}</Text>
          )}
          <View style={{ width: '100%', gap: spacing.sm }}>
            <AppButton
              title="Scan again"
              testID="scan-again"
              variant="accent"
              onPress={scanAgain}
            />
            <AppButton title="Done" variant="outline" onPress={goBack} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: 'Boarding Pass Scanner' }} />
      <CameraView
        style={styles.camera}
        facing={facing}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={(scan) => handleScan(scan.data)}
        onMountError={(error) => setCameraError(error.message)}
      />
      <ScanFrame />
      <Text style={styles.hint}>Point the camera at a SkyBook boarding pass QR</Text>
      {cameraError ? <Text style={styles.mountError}>Camera error: {cameraError}</Text> : null}
      <View style={styles.controls}>
        <AppButton title="Back" variant="outline" onPress={goBack} />
        <AppButton
          title="Flip camera"
          variant="primary"
          testID="flip-camera"
          onPress={flipCamera}
        />
        {__DEV__ ? (
          <AppButton
            title="Sample Pass"
            variant="accent"
            testID="sample-scan"
            onPress={() => handleScan(SAMPLE_BOARDING_PASS)}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  text: { fontSize: 15, color: colors.muted, textAlign: 'center' },
  hint: {
    position: 'absolute',
    top: 40,
    alignSelf: 'center',
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    backgroundColor: 'rgba(12, 35, 64, 0.72)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  mountError: {
    position: 'absolute',
    top: 90,
    left: 20,
    right: 20,
    color: '#FCA5A5',
    textAlign: 'center',
  },
  controls: {
    position: 'absolute',
    bottom: 36,
    left: 16,
    right: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  resultScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  resultCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  good: { backgroundColor: colors.success },
  bad: { backgroundColor: colors.danger },
  badgeText: { color: colors.white, fontSize: 30, fontWeight: '900' },
  resultTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  detailsBox: {
    width: '100%',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  detailRow: { fontSize: 14, fontWeight: '700', color: colors.text },
  errorText: { fontSize: 15, color: colors.danger, textAlign: 'center' },
});
