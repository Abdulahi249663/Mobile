import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppController } from '@/controllers/AppControllerContext';
import { AppButton } from '@/views/components/AppButton';
import { AppInput } from '@/views/components/AppInput';
import { ErrorBanner } from '@/views/components/ErrorBanner';
import { colors, radius, spacing } from '@/theme/tokens';

export default function AuthScreen() {
  const {
    login,
    register,
    verifyTwoFactor,
    cancelTwoFactor,
    pendingTwoFactor,
    loading,
    error,
    clearError,
  } = useAppController();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('abdulahi@bue.edu.eg');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('Demo1234');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');

  if (pendingTwoFactor) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.brandBox}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark" size={32} color={colors.white} />
            </View>
            <Text style={styles.brandTitle}>2FA Verification</Text>
            <Text style={styles.brandSub}>
              Enter the 6-digit authentication code to verify {pendingTwoFactor.user.email}
            </Text>
          </View>

          <View style={styles.otpBanner}>
            <Text style={styles.otpLabel}>Simulated 2FA Code (Local Demo):</Text>
            <Text style={styles.otpValue}>{pendingTwoFactor.expectedCode}</Text>
          </View>

          <ErrorBanner message={error} onDismiss={clearError} />

          <View style={styles.card}>
            <AppInput
              label="6-Digit Verification Code"
              value={otpCode}
              onChangeText={setOtpCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="e.g. 123456"
            />
            <AppButton
              title="Verify & Sign In"
              variant="accent"
              loading={loading}
              onPress={() => verifyTwoFactor(otpCode)}
            />
            <AppButton
              title="Back to Sign In"
              variant="outline"
              onPress={() => {
                setOtpCode('');
                cancelTwoFactor();
              }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.brandBox}>
            <View style={styles.iconCircle}>
              <Ionicons name="airplane" size={34} color={colors.white} />
            </View>
            <Text style={styles.brandTitle}>SkyBook</Text>
            <Text style={styles.brandSub}>Smart Airport Flight Booking & Travel Manager</Text>
          </View>

          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => {
                clearError();
                setMode('login');
              }}
              style={[styles.toggleBtn, mode === 'login' && styles.toggleActive]}
            >
              <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                clearError();
                setMode('register');
              }}
              style={[styles.toggleBtn, mode === 'register' && styles.toggleActive]}
            >
              <Text style={[styles.toggleText, mode === 'register' && styles.toggleTextActive]}>
                Create Account
              </Text>
            </Pressable>
          </View>

          <ErrorBanner message={error} onDismiss={clearError} />

          <View style={styles.card}>
            {mode === 'register' && (
              <AppInput
                label="Full Name"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Abdulahi Jama"
              />
            )}
            <AppInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="you@example.com"
            />
            {mode === 'register' && (
              <AppInput
                label="Phone Number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+20 100 123 4567"
              />
            )}
            <AppInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Minimum 6 characters"
            />
            {mode === 'register' && (
              <AppInput
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                placeholder="Re-enter password"
              />
            )}

            {mode === 'login' ? (
              <>
                <AppButton
                  title="Sign In"
                  variant="primary"
                  loading={loading}
                  onPress={() => login(email, password)}
                />
                <Text style={styles.demoHint}>
                  Demo account pre-filled: abdulahi@bue.edu.eg / Demo1234
                </Text>
              </>
            ) : (
              <AppButton
                title="Register & Set Up 2FA"
                variant="accent"
                loading={loading}
                onPress={() =>
                  register({ fullName, email, phone, password, confirmPassword })
                }
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  brandBox: {
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.accent,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
  },
  brandSub: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: radius.sm + 2,
  },
  toggleActive: {
    backgroundColor: colors.surface,
  },
  toggleText: {
    fontWeight: '700',
    color: colors.muted,
  },
  toggleTextActive: {
    color: colors.primaryDark,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  demoHint: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
  otpBanner: {
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  otpLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentDark,
  },
  otpValue: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 6,
    color: colors.accent,
  },
});
