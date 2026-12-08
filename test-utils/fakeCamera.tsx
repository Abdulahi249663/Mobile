import { Pressable, Text, View } from 'react-native';

/**
 * Fake expo-camera for Jest tests (adapted directly from Lab 07 test-utils/fakeCamera).
 */
export const useCameraPermissions = jest.fn();

type Props = {
  onBarcodeScanned?: (scan: { type: string; data: string }) => void;
};

export function CameraView({ onBarcodeScanned }: Props) {
  return (
    <View>
      <Pressable
        testID="fake-scan-boarding-pass"
        onPress={() =>
          onBarcodeScanned?.({
            type: 'qr',
            data: 'SKYBOOK|REF:SB777101|FLT:MS777|ROUTE:CAI-LHR|SEAT:3A|PAX:Abdulahi Jama',
          })
        }
      >
        <Text>Fake scan: boarding pass</Text>
      </Pressable>
      <Pressable
        testID="fake-scan-invalid"
        onPress={() => onBarcodeScanned?.({ type: 'qr', data: '   ' })}
      >
        <Text>Fake scan: empty code</Text>
      </Pressable>
    </View>
  );
}
