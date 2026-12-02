import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { StatusPill } from '../components/StatusPill';
import { isValidAadhaar, isValidPan, maskAadhaar } from '../utils/finance';
import { RootStackParamList } from '../types/app';

type PanAadhaarRoute = RouteProp<RootStackParamList, 'PanAadhaarKyc'>;

export const PanAadhaarKycScreen: React.FC = () => {
  const route = useRoute<PanAadhaarRoute>();
  const navigation = useNavigation();
  const { kyc, profile, verifyPanKyc, verifyAadhaarKyc } = useApp();

  const [tab, setTab] = useState<'PAN' | 'AADHAAR'>(route.params?.initialTab ?? 'PAN');

  // PAN state
  const [panNumber, setPanNumber] = useState(kyc.pan.panNumber || 'ABCDE1234F');
  const [fullName, setFullName] = useState(kyc.pan.fullName || profile.name);
  const [dob, setDob] = useState(kyc.pan.dob || '15/08/1995');

  // Aadhaar state
  const [aadhaarDigits, setAadhaarDigits] = useState('543210987654');
  const [address, setAddress] = useState(
    kyc.aadhaar.address || '42, Sector 18, Gurugram, Haryana - 122015'
  );
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const handleVerifyPan = async () => {
    const formatted = panNumber.trim().toUpperCase();
    if (!isValidPan(formatted)) {
      Alert.alert(
        'Invalid PAN Format',
        'Please enter a valid 10-character PAN (e.g., ABCDE1234F).'
      );
      return;
    }
    if (!fullName.trim() || !/^\d{2}\/\d{2}\/\d{4}$/.test(dob.trim())) {
      Alert.alert('Invalid Details', 'Enter full name and DOB in DD/MM/YYYY format.');
      return;
    }

    await verifyPanKyc({
      panNumber: formatted,
      fullName: fullName.trim(),
      dob: dob.trim(),
    });
    Alert.alert('PAN Verified (Dev)', `PAN ${formatted} verified via NSDL sandbox check.`);
  };

  const handleSendAadhaarOtp = () => {
    const clean = aadhaarDigits.replace(/\D/g, '');
    if (!isValidAadhaar(clean)) {
      Alert.alert(
        'Invalid Aadhaar',
        'Please enter a valid 12-digit Aadhaar number (cannot start with 0 or 1).'
      );
      return;
    }
    setOtpSent(true);
    Alert.alert('OTP Sent (Dev Mode)', 'Use test OTP 123456 to verify Aadhaar e-KYC.');
  };

  const handleVerifyAadhaar = async () => {
    const clean = aadhaarDigits.replace(/\D/g, '');
    if (!isValidAadhaar(clean)) {
      Alert.alert('Invalid Aadhaar', 'Enter a valid 12-digit Aadhaar number.');
      return;
    }
    if (otpCode.trim() !== '123456') {
      Alert.alert('Invalid OTP', 'Enter demo OTP 123456 to complete Aadhaar e-KYC.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Address Required', 'Please confirm your Aadhaar address.');
      return;
    }

    await verifyAadhaarKyc({
      maskedNumber: maskAadhaar(clean),
      last4: clean.slice(-4),
      address: address.trim(),
    });
    Alert.alert('Aadhaar Verified (Dev)', `Aadhaar ${maskAadhaar(clean)} verified successfully.`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>PAN & Aadhaar KYC</Text>
        <StatusPill label="DEV SANDBOX" tone="warning" />
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'PAN' && styles.tabBtnActive]}
          onPress={() => setTab('PAN')}
        >
          <Text style={[styles.tabText, tab === 'PAN' && styles.tabTextActive]}>
            PAN KYC {kyc.pan.status === 'VERIFIED' ? '✓' : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'AADHAAR' && styles.tabBtnActive]}
          onPress={() => setTab('AADHAAR')}
        >
          <Text style={[styles.tabText, tab === 'AADHAAR' && styles.tabTextActive]}>
            Aadhaar e-KYC {kyc.aadhaar.status === 'VERIFIED' ? '✓' : ''}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'PAN' ? (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>PAN Card Verification</Text>
              <StatusPill
                label={kyc.pan.status}
                tone={kyc.pan.status === 'VERIFIED' ? 'success' : 'neutral'}
              />
            </View>

            <Text style={styles.label}>PAN Number (10 Characters)</Text>
            <TextInput
              style={styles.input}
              value={panNumber}
              onChangeText={(t) => setPanNumber(t.toUpperCase())}
              autoCapitalize="characters"
              maxLength={10}
              placeholder="ABCDE1234F"
            />

            <Text style={styles.label}>Full Name (as per PAN)</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Rahul Verma"
            />

            <Text style={styles.label}>Date of Birth (DD/MM/YYYY)</Text>
            <TextInput
              style={styles.input}
              value={dob}
              onChangeText={setDob}
              placeholder="15/08/1995"
              maxLength={10}
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyPan}>
              <Text style={styles.primaryBtnText}>
                {kyc.pan.status === 'VERIFIED' ? 'Re-verify PAN (Dev)' : 'Verify PAN Now'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Aadhaar OTP e-KYC</Text>
              <StatusPill
                label={kyc.aadhaar.status}
                tone={kyc.aadhaar.status === 'VERIFIED' ? 'success' : 'neutral'}
              />
            </View>

            <Text style={styles.label}>12-Digit Aadhaar Number</Text>
            <TextInput
              style={styles.input}
              value={aadhaarDigits}
              onChangeText={(t) => setAadhaarDigits(t.replace(/\D/g, ''))}
              keyboardType="numeric"
              maxLength={12}
              placeholder="543210987654"
            />
            <Text style={styles.helperText}>
              Masked Preview: {maskAadhaar(aadhaarDigits)}
            </Text>

            <Text style={styles.label}>Aadhaar Linked Address</Text>
            <TextInput
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              multiline
              placeholder="Full residential address"
            />

            {!otpSent ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={handleSendAadhaarOtp}>
                <Text style={styles.primaryBtnText}>Send UIDAI OTP (Dev)</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.otpSection}>
                <Text style={styles.label}>Enter 6-Digit OTP (Demo OTP: 123456)</Text>
                <TextInput
                  style={styles.input}
                  value={otpCode}
                  onChangeText={(t) => setOtpCode(t.replace(/\D/g, ''))}
                  keyboardType="numeric"
                  maxLength={6}
                  placeholder="123456"
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyAadhaar}>
                  <Text style={styles.primaryBtnText}>Verify Aadhaar e-KYC</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  tabRow: {
    flexDirection: 'row',
    margin: SPACING.lg,
    marginBottom: 0,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    padding: 4,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  content: {
    padding: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceMuted,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 5,
  },
  otpSection: {
    marginTop: SPACING.sm,
  },
  primaryBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
