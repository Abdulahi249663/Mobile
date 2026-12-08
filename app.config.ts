import type { ConfigContext, ExpoConfig } from 'expo/config';

const variant = process.env.APP_VARIANT ?? 'development';
const isProd = variant === 'production';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: isProd ? 'SkyBook Flights' : 'SkyBook Flights (Dev)',
  slug: 'skybook-flights',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'skybook',
  userInterfaceStyle: 'light',
  ios: {
    ...config.ios,
    supportsTablet: true,
    bundleIdentifier: isProd ? 'com.abdulahi.skybook' : `com.abdulahi.skybook.${variant}`,
  },
  android: {
    ...config.android,
    package: isProd ? 'com.abdulahi.skybook' : `com.abdulahi.skybook.${variant}`,
    permissions: [
      'android.permission.CAMERA',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
    ],
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-secure-store',
    [
      'expo-camera',
      {
        cameraPermission: 'Allow SkyBook Flights to scan boarding pass QR codes.',
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Allow SkyBook Flights to detect your nearest departure airport.',
      },
    ],
  ],
});
