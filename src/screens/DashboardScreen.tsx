import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusPill } from '../components/StatusPill';
import { DevPaymentModal, DevPaymentSuccessPayload } from '../components/DevPaymentModal';
import { formatCompactINR, formatINR, formatReadableDate } from '../utils/finance';
import { RootTabParamList } from '../types/app';

type DashboardNav = BottomTabNavigationProp<RootTabParamList, 'Dashboard'>;

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<DashboardNav>();
  const {
    profile,
    loans,
    transactions,
    kycCompletedCount,
    lockApp,
    payEmi,
  } = useApp();

  const [paymentTarget, setPaymentTarget] = useState<{
    loanId: string;
    loanAccountNumber: string;
    installmentId: string;
    installmentNumber: number;
    amount: number;
  } | null>(null);

  const totalOutstanding = useMemo(
    () => loans.reduce((sum, l) => sum + l.outstandingPrincipal, 0),
    [loans]
  );

  const activeLoans = useMemo(
    () => loans.filter((l) => l.status === 'ACTIVE'),
    [loans]
  );

  const nextDueSummary = useMemo(() => {
    for (const loan of activeLoans) {
      const due = loan.schedule.find((i) => i.status === 'DUE' || i.status === 'OVERDUE');
      if (due) {
        return { loan, installment: due };
      }
    }
    return null;
  }, [activeLoans]);

  const handlePaymentSuccess = async (payload: DevPaymentSuccessPayload) => {
    if (!paymentTarget) return;
    const tx = await payEmi({
      loanId: paymentTarget.loanId,
      installmentId: paymentTarget.installmentId,
      method: payload.method,
      gatewayRef: payload.gatewayRef,
      orderId: payload.orderId,
      upiApp: payload.upiApp,
    });
    setPaymentTarget(null);
    if (tx) {
      Alert.alert(
        'EMI Payment Successful (DEV)',
        `Paid ${formatINR(tx.amount)} for ${tx.loanAccountNumber} (EMI #${tx.installmentNumber}).\nRef: ${tx.gatewayRef}`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <BrandHeader
        title="Hero FinCorp"
        subtitle={`Hi ${profile.name} • ID ${profile.customerId}`}
        onLockPress={lockApp}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Portfolio Hero Card */}
        <LinearGradient
          colors={[COLORS.navy, '#283668']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.portfolioCard}
        >
          <View style={styles.portfolioTop}>
            <View>
              <Text style={styles.portfolioLabel}>Total Outstanding Balance</Text>
              <Text style={styles.portfolioValue}>{formatINR(totalOutstanding)}</Text>
            </View>
            <View style={styles.scoreChip}>
              <Ionicons name="speedometer-outline" size={14} color={COLORS.success} />
              <Text style={styles.scoreText}>CIBIL {profile.creditScore}</Text>
            </View>
          </View>

          <View style={styles.portfolioDivider} />

          <View style={styles.portfolioBottom}>
            <View>
              <Text style={styles.miniLabel}>Active Loans</Text>
              <Text style={styles.miniValue}>{activeLoans.length}</Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Pre-Approved Offer</Text>
              <Text style={styles.miniValue}>{formatCompactINR(profile.preApprovedLimit)}</Text>
            </View>
            <TouchableOpacity
              style={styles.applyChip}
              onPress={() => navigation.navigate('NewLoan')}
            >
              <Text style={styles.applyChipText}>Apply Now</Text>
              <Ionicons name="arrow-forward" size={13} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Next EMI Due Card */}
        {nextDueSummary ? (
          <View style={styles.dueCard}>
            <View style={styles.dueHeader}>
              <View style={styles.dueTitleRow}>
                <View style={styles.dueIconBox}>
                  <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.dueTitle}>Next EMI Due</Text>
                  <Text style={styles.dueSubtitle}>
                    {nextDueSummary.loan.productType} • {nextDueSummary.loan.accountNumber}
                  </Text>
                </View>
              </View>
              <StatusPill label="DUE SOON" tone="primary" />
            </View>

            <View style={styles.dueBody}>
              <View>
                <Text style={styles.dueAmount}>{formatINR(nextDueSummary.installment.amount)}</Text>
                <Text style={styles.dueDateText}>
                  EMI #{nextDueSummary.installment.installmentNumber} • Due{' '}
                  {formatReadableDate(nextDueSummary.installment.dueDate)}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.payNowBtn}
                onPress={() =>
                  setPaymentTarget({
                    loanId: nextDueSummary.loan.id,
                    loanAccountNumber: nextDueSummary.loan.accountNumber,
                    installmentId: nextDueSummary.installment.id,
                    installmentNumber: nextDueSummary.installment.installmentNumber,
                    amount: nextDueSummary.installment.amount,
                  })
                }
              >
                <Text style={styles.payNowText}>Pay Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Quick Actions Grid */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          {[
            {
              label: 'New Loan',
              sub: 'Sliders & Apply',
              icon: 'calculator-outline' as const,
              color: COLORS.primary,
              bg: COLORS.primaryLight,
              onPress: () => navigation.navigate('NewLoan'),
            },
            {
              label: 'Track EMIs',
              sub: 'Full Schedule',
              icon: 'stats-chart-outline' as const,
              color: COLORS.info,
              bg: COLORS.infoLight,
              onPress: () => navigation.navigate('EmiTracker'),
            },
            {
              label: 'Pay EMI',
              sub: 'Razorpay / UPI',
              icon: 'wallet-outline' as const,
              color: COLORS.success,
              bg: COLORS.successLight,
              onPress: () => {
                if (nextDueSummary) {
                  setPaymentTarget({
                    loanId: nextDueSummary.loan.id,
                    loanAccountNumber: nextDueSummary.loan.accountNumber,
                    installmentId: nextDueSummary.installment.id,
                    installmentNumber: nextDueSummary.installment.installmentNumber,
                    amount: nextDueSummary.installment.amount,
                  });
                } else {
                  navigation.navigate('EmiTracker');
                }
              },
            },
            {
              label: 'KYC Center',
              sub: `${kycCompletedCount}/4 Verified`,
              icon: 'shield-checkmark-outline' as const,
              color: COLORS.warning,
              bg: COLORS.warningLight,
              onPress: () => navigation.navigate('KycHub'),
            },
          ].map((item) => (
            <TouchableOpacity key={item.label} style={styles.quickCard} onPress={item.onPress}>
              <View style={[styles.quickIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={styles.quickLabel}>{item.label}</Text>
              <Text style={styles.quickSub}>{item.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* KYC Completion Banner */}
        <TouchableOpacity
          style={styles.kycBanner}
          onPress={() => navigation.navigate('KycHub')}
        >
          <View style={styles.kycLeft}>
            <Ionicons
              name={kycCompletedCount === 4 ? 'checkmark-circle' : 'id-card-outline'}
              size={24}
              color={kycCompletedCount === 4 ? COLORS.success : COLORS.primary}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.kycTitle}>
                {kycCompletedCount === 4
                  ? 'Full Digital KYC Completed'
                  : `Complete Digital KYC (${kycCompletedCount}/4 Done)`}
              </Text>
              <Text style={styles.kycDesc}>
                PAN, Aadhaar, Selfie & Video KYC for instant loan disbursal
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        {/* Active Loans */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Loans ({loans.length})</Text>
          <TouchableOpacity onPress={() => navigation.navigate('EmiTracker')}>
            <Text style={styles.viewAll}>View All EMIs</Text>
          </TouchableOpacity>
        </View>

        {loans.map((loan) => {
          const paidCount = loan.schedule.filter((i) => i.status === 'PAID').length;
          const totalCount = loan.schedule.length;
          const pct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;
          return (
            <TouchableOpacity
              key={loan.id}
              style={styles.loanCard}
              onPress={() => navigation.navigate('EmiTracker', { loanId: loan.id })}
            >
              <View style={styles.loanTop}>
                <View>
                  <Text style={styles.loanType}>{loan.productType}</Text>
                  <Text style={styles.loanAcc}>A/C: {loan.accountNumber}</Text>
                </View>
                <StatusPill
                  label={loan.status}
                  tone={loan.status === 'ACTIVE' ? 'success' : 'neutral'}
                />
              </View>

              <View style={styles.loanMetrics}>
                <View>
                  <Text style={styles.metricLabel}>Monthly EMI</Text>
                  <Text style={styles.metricValue}>{formatINR(loan.emiAmount)}</Text>
                </View>
                <View>
                  <Text style={styles.metricLabel}>Outstanding</Text>
                  <Text style={styles.metricValue}>{formatINR(loan.outstandingPrincipal)}</Text>
                </View>
                <View>
                  <Text style={styles.metricLabel}>Interest</Text>
                  <Text style={styles.metricValue}>{loan.interestRate}% p.a.</Text>
                </View>
              </View>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%` }]} />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressText}>
                  {paidCount} of {totalCount} EMIs paid ({pct}%)
                </Text>
                <Text style={styles.progressText}>
                  Next: {formatReadableDate(loan.nextDueDate)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Recent Payments */}
        {transactions.length > 0 ? (
          <View style={styles.txSection}>
            <Text style={styles.sectionTitle}>Recent Dev Payments</Text>
            {transactions.slice(0, 3).map((tx) => (
              <View key={tx.id} style={styles.txCard}>
                <View style={styles.txLeft}>
                  <Ionicons name="checkmark-done-circle" size={22} color={COLORS.success} />
                  <View>
                    <Text style={styles.txTitle}>
                      {tx.loanAccountNumber} • EMI #{tx.installmentNumber}
                    </Text>
                    <Text style={styles.txMeta}>
                      {tx.method === 'RAZORPAY_DEV' ? 'Razorpay (Dev)' : `UPI Intent (${tx.upiApp || 'UPI'})`} • {tx.gatewayRef}
                    </Text>
                  </View>
                </View>
                <Text style={styles.txAmount}>{formatINR(tx.amount)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {paymentTarget ? (
        <DevPaymentModal
          visible={Boolean(paymentTarget)}
          amount={paymentTarget.amount}
          loanAccountNumber={paymentTarget.loanAccountNumber}
          installmentNumber={paymentTarget.installmentNumber}
          onClose={() => setPaymentTarget(null)}
          onSuccess={handlePaymentSuccess}
        />
      ) : null}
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
    paddingBottom: SPACING.xxxl,
    gap: SPACING.md,
  },
  portfolioCard: {
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    ...SHADOWS.card,
  },
  portfolioTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  portfolioLabel: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  portfolioValue: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '900',
    marginTop: 4,
  },
  scoreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  scoreText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  portfolioDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    marginVertical: SPACING.md,
  },
  portfolioBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniLabel: {
    color: '#94A3B8',
    fontSize: 11,
  },
  miniValue: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  applyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
  },
  applyChipText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  dueCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    ...SHADOWS.card,
  },
  dueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dueIconBox: {
    width: 34,
    height: 34,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  dueSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  dueBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  dueAmount: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.text,
  },
  dueDateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  payNowBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.md,
  },
  payNowText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  viewAll: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  quickCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    ...SHADOWS.card,
  },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  quickLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  quickSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  kycBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kycLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  kycTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  kycDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  loanCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  loanTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  loanType: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  loanAcc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  loanMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  metricLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  progressTrack: {
    height: 7,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADII.pill,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  txSection: {
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  txTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  txMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.success,
  },
});
