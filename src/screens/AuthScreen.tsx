import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import {
  authenticateWithBiometrics,
  BiometricCapability,
  DEFAULT_DEMO_MPIN,
  getBiometricCapability,
  verifyMpin,
} from '../services/authService';
import { useApp } from '../context/AppContext';

type AuthMode = 'LOGIN' | 'SET_NEW' | 'CONFIRM_NEW';

export const AuthScreen: React.FC = () => {
  const { profile, biometricsEnabled, unlockApp, updateMpin } = useApp();
  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [digits, setDigits] = useState<string>('');
  const [pendingMpin, setPendingMpin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [bioCap, setBioCap] = useState<BiometricCapability>({
    hasHardware: false,
    isEnrolled: false,
    label: 'Biometrics',
  });

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerShake = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handleBiometricLogin = useCallback(async () => {
    setErrorMsg(null);
    if (!bioCap.hasHardware || !bioCap.isEnrolled) {
      Alert.alert(
        'Biometrics Unavailable (Dev Option)',
        `Hardware/Enrolled ${bioCap.label} was not detected on this device/emulator. Simulate biometric unlock in Dev Mode?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Simulate Unlock',
            onPress: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              unlockApp();
            },
          },
        ]
      );
      return;
    }

    const res = await authenticateWithBiometrics(`Unlock Hero FinCorp using ${bioCap.label}`);
    if (res.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      unlockApp();
    } else {
      setErrorMsg(res.error || `${bioCap.label} did not match. Enter your 4-digit MPIN.`);
    }
  }, [bioCap, unlockApp]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const cap = await getBiometricCapability();
      if (!mounted) return;
      setBioCap(cap);
      if (biometricsEnabled && cap.hasHardware && cap.isEnrolled && Platform.OS !== 'web') {
        const res = await authenticateWithBiometrics(`Unlock Hero FinCorp with ${cap.label}`);
        if (mounted && res.success) {
          unlockApp();
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [biometricsEnabled, unlockApp]);

  const handleCompletePin = useCallback(
    async (entered: string) => {
      if (mode === 'LOGIN') {
        const ok = await verifyMpin(entered);
        if (ok) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setDigits('');
          setErrorMsg(null);
          unlockApp();
        } else {
          const nextAttempts = attempts + 1;
          setAttempts(nextAttempts);
          setDigits('');
          setErrorMsg(`Incorrect MPIN (Attempt ${nextAttempts}). Demo default: ${DEFAULT_DEMO_MPIN}`);
          triggerShake();
        }
        return;
      }

      if (mode === 'SET_NEW') {
        setPendingMpin(entered);
        setDigits('');
        setErrorMsg(null);
        setMode('CONFIRM_NEW');
        return;
      }

      if (mode === 'CONFIRM_NEW') {
        if (entered === pendingMpin) {
          await updateMpin(entered);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          setDigits('');
          setPendingMpin('');
          setErrorMsg(null);
          setMode('LOGIN');
          Alert.alert('MPIN Updated', 'Your new 4-digit MPIN is saved securely.');
        } else {
          setDigits('');
          setPendingMpin('');
          setMode('SET_NEW');
          setErrorMsg('MPINs did not match. Please enter your new 4-digit MPIN again.');
          triggerShake();
        }
      }
    },
    [attempts, mode, pendingMpin, triggerShake, unlockApp, updateMpin]
  );

  const handleDigitPress = (digit: string) => {
    if (digits.length >= 4) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const next = digits + digit;
    setDigits(next);
    setErrorMsg(null);
    if (next.length === 4) {
      handleCompletePin(next);
    }
  };

  const handleBackspace = () => {
    if (digits.length === 0) return;
    Haptics.selectionAsync().catch(() => {});
    setDigits((prev) => prev.slice(0, -1));
  };

  const heading =
    mode === 'LOGIN'
      ? `Welcome back, ${profile.name.split(' ')[0]}`
      : mode === 'SET_NEW'
      ? 'Create New 4-Digit MPIN'
      : 'Confirm Your New MPIN';

  const subHeading =
    mode === 'LOGIN'
      ? `Enter your 4-digit MPIN or use ${bioCap.label}`
      : mode === 'SET_NEW'
      ? 'Stored safely in device SecureStore'
      : 'Re-enter the same 4 digits to confirm';

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryDark]}
        style={styles.heroHeader}
      >
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoLetter}>H</Text>
          </View>
          <View>
            <Text style={styles.brandName}>Hero FinCorp</Text>
            <Text style={styles.brandTag}>Secured Loan & EMI Portal</Text>
          </View>
        </View>
        <View style={styles.securityBadge}>
          <Ionicons name="shield-checkmark" size={14} color={COLORS.white} />
          <Text style={styles.securityText}>256-Bit Secured</Text>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        <Text style={styles.heading}>{heading}</Text>
        <Text style={styles.subHeading}>{subHeading}</Text>

        <Animated.View
          style={[styles.pinRow, { transform: [{ translateX: shakeAnim }] }]}
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <View
                key={idx}
                style={[styles.pinDot, filled && styles.pinDotFilled]}
              >
                {filled ? <View style={styles.pinInner} /> : null}
              </View>
            );
          })}
        </Animated.View>

        {errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : (
          <Text style={styles.demoHint}>
            Demo MPIN: {DEFAULT_DEMO_MPIN} • Customer ID: {profile.customerId}
          </Text>
        )}

        <View style={styles.keypad}>
          {[
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
          ].map((row, rIdx) => (
            <View key={rIdx} style={styles.keyRow}>
              {row.map((num) => (
                <TouchableOpacity
                  key={num}
                  style={styles.keyBtn}
                  onPress={() => handleDigitPress(num)}
                  activeOpacity={0.65}
                >
                  <Text style={styles.keyText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}

          <View style={styles.keyRow}>
            <TouchableOpacity
              style={[styles.keyBtn, styles.keyBioBtn]}
              onPress={handleBiometricLogin}
              disabled={mode !== 'LOGIN' || !biometricsEnabled}
            >
              <Ionicons
                name={bioCap.label.includes('Face') ? 'scan-outline' : 'finger-print'}
                size={26}
                color={
                  mode === 'LOGIN' && biometricsEnabled ? COLORS.primary : COLORS.textMuted
                }
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.keyBtn}
              onPress={() => handleDigitPress('0')}
              activeOpacity={0.65}
            >
              <Text style={styles.keyText}>0</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.keyBtn, styles.keyBioBtn]}
              onPress={handleBackspace}
            >
              <Ionicons name="backspace-outline" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footerLinks}>
          {mode === 'LOGIN' ? (
            <>
              <TouchableOpacity
                onPress={() => {
                  setDigits('');
                  setErrorMsg(null);
                  setMode('SET_NEW');
                }}
              >
                <Text style={styles.linkText}>Reset / Change MPIN</Text>
              </TouchableOpacity>

              {biometricsEnabled ? (
                <TouchableOpacity onPress={handleBiometricLogin} style={styles.bioPill}>
                  <Ionicons name="finger-print" size={16} color={COLORS.primary} />
                  <Text style={styles.bioPillText}>Login with {bioCap.label}</Text>
                </TouchableOpacity>
              ) : null}
            </>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setDigits('');
                setPendingMpin('');
                setErrorMsg(null);
                setMode('LOGIN');
              }}
            >
              <Text style={styles.linkText}>Back to MPIN Login</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  heroHeader: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: RADII.xl,
    borderBottomRightRadius: RADII.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '900',
  },
  brandName: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
  },
  brandTag: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
    marginTop: 2,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  securityText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  subHeading: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  pinRow: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginTop: SPACING.xxl,
    marginBottom: SPACING.md,
  },
  pinDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDotFilled: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  pinInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  demoHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: '600',
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  keypad: {
    width: '100%',
    maxWidth: 320,
    gap: SPACING.md,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  keyBtn: {
    flex: 1,
    height: 62,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  keyBioBtn: {
    backgroundColor: COLORS.surfaceMuted,
  },
  keyText: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
  },
  footerLinks: {
    marginTop: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.md,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
  },
  bioPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
