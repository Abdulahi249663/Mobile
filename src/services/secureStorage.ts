import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const AUTH_KEY = 'skybook.auth.userId';
const PREFS_KEY = 'skybook.search.prefs';

export interface SearchPrefs {
  lastFrom: string;
  lastTo: string;
}

/**
 * Secure token persistence (adapted from Lab 06 expo-secure-store pattern).
 */
export async function saveAuthSession(userId: number): Promise<void> {
  const value = String(userId);
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(AUTH_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(AUTH_KEY, value);
}

export async function getAuthSession(): Promise<number | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(AUTH_KEY)
        : await SecureStore.getItemAsync(AUTH_KEY);
    if (!raw) return null;
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(AUTH_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(AUTH_KEY);
}

/**
 * Key-value preference storage (adapted from Lab 06 AsyncStorage pattern).
 */
export async function saveSearchPrefs(prefs: SearchPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Non-fatal preference cache failure
  }
}

export async function loadSearchPrefs(): Promise<SearchPrefs | null> {
  try {
    const text = await AsyncStorage.getItem(PREFS_KEY);
    return text ? (JSON.parse(text) as SearchPrefs) : null;
  } catch {
    return null;
  }
}
