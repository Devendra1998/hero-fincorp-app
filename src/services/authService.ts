import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MPIN_KEY = 'herofin_user_mpin_v1';
const BIOMETRIC_PREF_KEY = 'herofin_biometric_enabled_v1';
export const DEFAULT_DEMO_MPIN = '1234';

async function safeSetItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

async function safeGetItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return AsyncStorage.getItem(key);
  }
}

export async function getStoredMpin(): Promise<string | null> {
  return safeGetItem(MPIN_KEY);
}

export async function saveMpin(mpin: string): Promise<void> {
  await safeSetItem(MPIN_KEY, mpin);
}

export async function verifyMpin(inputMpin: string): Promise<boolean> {
  const stored = await getStoredMpin();
  if (!stored) {
    return inputMpin === DEFAULT_DEMO_MPIN;
  }
  return inputMpin === stored;
}

export async function getBiometricPreference(): Promise<boolean> {
  const val = await AsyncStorage.getItem(BIOMETRIC_PREF_KEY);
  return val === null ? true : val === 'true';
}

export async function setBiometricPreference(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_PREF_KEY, enabled ? 'true' : 'false');
}

export interface BiometricCapability {
  hasHardware: boolean;
  isEnrolled: boolean;
  label: string;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
    const types = hasHardware
      ? await LocalAuthentication.supportedAuthenticationTypesAsync()
      : [];

    let label = 'Biometrics';
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      label = Platform.OS === 'ios' ? 'Face ID' : 'Face Unlock';
    } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      label = Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint';
    }

    return { hasHardware, isEnrolled, label };
  } catch {
    return { hasHardware: false, isEnrolled: false, label: 'Biometrics' };
  }
}

export async function authenticateWithBiometrics(
  promptMessage = 'Unlock Hero FinCorp with Biometrics'
): Promise<{ success: boolean; error?: string }> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use MPIN',
      fallbackLabel: 'Enter MPIN',
      disableDeviceFallback: false,
    });
    if (result.success) {
      return { success: true };
    }
    return {
      success: false,
      error: result.error || 'Biometric authentication cancelled',
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Biometric authentication unavailable',
    };
  }
}
