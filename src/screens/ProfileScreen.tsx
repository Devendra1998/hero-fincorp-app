import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { BrandHeader } from '../components/BrandHeader';
import { StatusPill } from '../components/StatusPill';
import { useApp } from '../context/AppContext';
import { formatINR, formatReadableDate } from '../utils/finance';

export const ProfileScreen: React.FC = () => {
  const {
    profile,
    biometricsEnabled,
    transactions,
    applications,
    kycCompletedCount,
    toggleBiometrics,
    updateMpin,
    lockApp,
    resetDemoState,
  } = useApp();

  const [newMpinInput, setNewMpinInput] = useState('');

  const handleSaveMpin = async () => {
    if (!/^\d{4}$/.test(newMpinInput)) {
      Alert.alert('Invalid MPIN', 'Enter exactly 4 numeric digits.');
      return;
    }
    await updateMpin(newMpinInput);
    setNewMpinInput('');
    Alert.alert('MPIN Updated', 'Your 4-digit MPIN has been updated.');
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Demo State?',
      'This will restore initial sample loans, clear KYC verifications, and reset MPIN to 1234.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetDemoState();
            Alert.alert('Reset Complete', 'Demo data restored.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <BrandHeader
        title="Account & Security"
        subtitle="MPIN • Biometrics • Receipts"
        onLockPress={lockApp}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile.name
                .split(' ')
                .map((p) => p[0])
                .join('')}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{profile.name}</Text>
            <Text style={styles.meta}>
              {profile.phone} • {profile.customerId}
            </Text>
            <View style={{ marginTop: 6 }}>
              <StatusPill
                label={`KYC ${kycCompletedCount}/4 Verified`}
                tone={kycCompletedCount === 4 ? 'success' : 'warning'}
              />
            </View>
          </View>
        </View>

        {/* Security Controls */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Security & Login</Text>

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>Biometric Login (Fingerprint / Face ID)</Text>
              <Text style={styles.settingSub}>
                Prompt biometrics automatically on app unlock
              </Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={toggleBiometrics}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>

          <View style={styles.divider} />

          <Text style={styles.settingLabel}>Quick Change 4-Digit MPIN</Text>
          <View style={styles.mpinRow}>
            <TextInput
              style={styles.mpinInput}
              value={newMpinInput}
              onChangeText={(t) => setNewMpinInput(t.replace(/\D/g, ''))}
              keyboardType="numeric"
              secureTextEntry
              maxLength={4}
              placeholder="New 4-digit MPIN"
            />
            <TouchableOpacity style={styles.mpinBtn} onPress={handleSaveMpin}>
              <Text style={styles.mpinBtnText}>Save MPIN</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.lockNowBtn} onPress={lockApp}>
            <Ionicons name="lock-closed-outline" size={18} color={COLORS.primary} />
            <Text style={styles.lockNowText}>Lock App & Test MPIN / Biometrics</Text>
          </TouchableOpacity>
        </View>

        {/* Dev Payment Receipts */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.sectionTitle}>Payment Receipts ({transactions.length})</Text>
            <StatusPill label="DEV ONLY" tone="warning" />
          </View>

          {transactions.length === 0 ? (
            <Text style={styles.emptyText}>
              No EMI payments yet. Pay an upcoming EMI via Razorpay (Dev) or UPI Intent (Dev) to see receipts here.
            </Text>
          ) : (
            transactions.map((tx) => (
              <View key={tx.id} style={styles.listItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>
                    {tx.loanAccountNumber} • EMI #{tx.installmentNumber}
                  </Text>
                  <Text style={styles.itemSub}>
                    {tx.method === 'RAZORPAY_DEV'
                      ? `Razorpay Dev (${tx.orderId || ''})`
                      : `UPI Intent Dev (${tx.upiApp || 'UPI'})`}
                  </Text>
                  <Text style={styles.itemMono}>Ref: {tx.gatewayRef}</Text>
                </View>
                <Text style={styles.itemAmount}>{formatINR(tx.amount)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Loan Applications */}
        {applications.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Submitted Loan Applications ({applications.length})
            </Text>
            {applications.map((app) => (
              <View key={app.id} style={styles.listItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>
                    {app.productType} ({app.id})
                  </Text>
                  <Text style={styles.itemSub}>
                    {formatINR(app.amount)} @ {app.interestRate}% for {app.tenureMonths}m •{' '}
                    {formatReadableDate(app.submittedAt)}
                  </Text>
                </View>
                <StatusPill label="APPROVED" tone="success" />
              </View>
            ))}
          </View>
        ) : null}

        <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
          <Ionicons name="refresh-outline" size={18} color={COLORS.danger} />
          <Text style={styles.resetText}>Reset Demo Data & MPIN</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    marginTop: 4,
  },
  settingLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  settingSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  mpinRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: 4,
  },
  mpinInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: COLORS.surfaceMuted,
    color: COLORS.text,
  },
  mpinBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  mpinBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  lockNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    paddingVertical: 12,
  },
  lockNowText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  itemSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  itemMono: {
    fontSize: 11,
    color: COLORS.success,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  itemAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.success,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADII.md,
    paddingVertical: 14,
  },
  resetText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '800',
  },
});
