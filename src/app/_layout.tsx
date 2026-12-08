import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AppControllerProvider, useAppController } from '@/controllers/AppControllerContext';
import AuthScreen from '@/views/screens/AuthScreen';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { ready, currentUser } = useAppController();

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.primaryDark} />
        <Text style={styles.loadingText}>Starting SkyBook...</Text>
      </View>
    );
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primaryDark,
        headerTitleStyle: { fontWeight: '800', color: colors.text },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="flight/[id]" options={{ title: 'Flight Details' }} />
      <Stack.Screen name="booking/passenger-seat" options={{ title: 'Passenger & Seats' }} />
      <Stack.Screen name="booking/payment" options={{ title: 'Payment' }} />
      <Stack.Screen name="scanner" options={{ title: 'Boarding Pass Scanner' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppControllerProvider>
      <RootNavigator />
    </AppControllerProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 10,
  },
  loadingText: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
});
