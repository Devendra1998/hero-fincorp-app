import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { BrandHeader } from '../components/BrandHeader';
import { StatusPill } from '../components/StatusPill';
import { DevPaymentModal, DevPaymentSuccessPayload } from '../components/DevPaymentModal';
import { formatINR, formatReadableDate } from '../utils/finance';
import { EmiInstallment, RootTabParamList } from '../types/app';

type EmiRoute = RouteProp<RootTabParamList, 'EmiTracker'>;
type FilterType = 'ALL' | 'PENDING' | 'PAID';

export const EmiTrackerScreen: React.FC = () => {
  const route = useRoute<EmiRoute>();
  const { loans, payEmi, lockApp } = useApp();

  const [selectedLoanId, setSelectedLoanId] = useState<string>(loans[0]?.id ?? '');
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [payingInstallment, setPayingInstallment] = useState<EmiInstallment | null>(null);

  useEffect(() => {
    if (route.params?.loanId) {
      setSelectedLoanId(route.params.loanId);
    }
  }, [route.params?.loanId]);

  const activeLoan = useMemo(
    () => loans.find((l) => l.id === selectedLoanId) ?? loans[0],
    [loans, selectedLoanId]
  );

  const filteredSchedule = useMemo(() => {
    if (!activeLoan) return [];
    if (filter === 'PAID') return activeLoan.schedule.filter((i) => i.status === 'PAID');
    if (filter === 'PENDING') return activeLoan.schedule.filter((i) => i.status !== 'PAID');
    return activeLoan.schedule;
  }, [activeLoan, filter]);

  const paidCount = activeLoan?.schedule.filter((i) => i.status === 'PAID').length ?? 0;
  const totalCount = activeLoan?.schedule.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0;

  const handlePaymentSuccess = async (payload: DevPaymentSuccessPayload) => {
    if (!activeLoan || !payingInstallment) return;
    const tx = await payEmi({
      loanId: activeLoan.id,
      installmentId: payingInstallment.id,
      method: payload.method,
      gatewayRef: payload.gatewayRef,
      orderId: payload.orderId,
      upiApp: payload.upiApp,
    });
    setPayingInstallment(null);
    if (tx) {
      Alert.alert(
        'EMI Receipt Generated (DEV)',
        `Loan: ${tx.loanAccountNumber}\nEMI #${tx.installmentNumber} Paid: ${formatINR(tx.amount)}\nRef: ${tx.gatewayRef}`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <BrandHeader
        title="EMI Tracker"
        subtitle="Track repayments & pay upcoming EMIs"
        onLockPress={lockApp}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Loan Switcher */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.loanChips}
        >
          {loans.map((loan) => {
            const selected = loan.id === activeLoan?.id;
            return (
              <TouchableOpacity
                key={loan.id}
                style={[styles.loanChip, selected && styles.loanChipActive]}
                onPress={() => setSelectedLoanId(loan.id)}
              >
                <Text style={[styles.loanChipTitle, selected && styles.loanChipTitleActive]}>
                  {loan.productType}
                </Text>
                <Text style={[styles.loanChipSub, selected && styles.loanChipSubActive]}>
                  {loan.accountNumber}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {activeLoan ? (
          <>
            {/* Loan Overview Card */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryTop}>
                <View>
                  <Text style={styles.summaryTitle}>{activeLoan.productType}</Text>
                  <Text style={styles.summaryAcc}>{activeLoan.accountNumber}</Text>
                </View>
                <StatusPill
                  label={`${paidCount}/${totalCount} EMIs Paid`}
                  tone={paidCount === totalCount ? 'success' : 'info'}
                />
              </View>

              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Sanctioned</Text>
                  <Text style={styles.statValue}>{formatINR(activeLoan.sanctionedAmount)}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Outstanding</Text>
                  <Text style={styles.statValue}>{formatINR(activeLoan.outstandingPrincipal)}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>EMI Amount</Text>
                  <Text style={styles.statValue}>{formatINR(activeLoan.emiAmount)}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>ROI / Tenure</Text>
                  <Text style={styles.statValue}>
                    {activeLoan.interestRate}% • {activeLoan.tenureMonths}m
                  </Text>
                </View>
              </View>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
              </View>
              <Text style={styles.progressNote}>
                Repayment progress: {progressPct}% completed
              </Text>
            </View>

            {/* Filter Pills */}
            <View style={styles.filterRow}>
              {[
                { id: 'ALL' as const, label: `All (${totalCount})` },
                { id: 'PENDING' as const, label: `Due / Upcoming (${totalCount - paidCount})` },
                { id: 'PAID' as const, label: `Paid (${paidCount})` },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    style={[styles.filterBtn, active && styles.filterBtnActive]}
                    onPress={() => setFilter(tab.id)}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* EMI Schedule List */}
            <View style={styles.list}>
              {filteredSchedule.map((item) => {
                const isPaid = item.status === 'PAID';
                const isDue = item.status === 'DUE' || item.status === 'OVERDUE';
                return (
                  <View
                    key={item.id}
                    style={[styles.emiRow, isDue && styles.emiRowDue]}
                  >
                    <View style={styles.emiLeft}>
                      <View
                        style={[
                          styles.emiBadge,
                          isPaid
                            ? { backgroundColor: COLORS.successLight }
                            : isDue
                            ? { backgroundColor: COLORS.primaryLight }
                            : { backgroundColor: COLORS.surfaceMuted },
                        ]}
                      >
                        <Text
                          style={[
                            styles.emiNum,
                            isPaid
                              ? { color: COLORS.success }
                              : isDue
                              ? { color: COLORS.primary }
                              : { color: COLORS.textSecondary },
                          ]}
                        >
                          #{item.installmentNumber}
                        </Text>
                      </View>

                      <View style={{ flex: 1 }}>
                        <View style={styles.emiTopLine}>
                          <Text style={styles.emiAmount}>{formatINR(item.amount)}</Text>
                          <StatusPill
                            label={item.status}
                            tone={isPaid ? 'success' : isDue ? 'primary' : 'neutral'}
                          />
                        </View>
                        <Text style={styles.emiDate}>
                          {isPaid
                            ? `Paid on ${formatReadableDate(item.paidDate || item.dueDate)}`
                            : `Due on ${formatReadableDate(item.dueDate)}`}
                        </Text>
                        <Text style={styles.emiSplit}>
                          Principal {formatINR(item.principalComponent)} + Interest{' '}
                          {formatINR(item.interestComponent)}
                        </Text>
                        {item.transactionId ? (
                          <Text style={styles.emiTx}>
                            Ref: {item.transactionId} ({item.paymentMethod})
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    {!isPaid ? (
                      <TouchableOpacity
                        style={[styles.payBtn, !isDue && styles.payBtnSecondary]}
                        onPress={() => setPayingInstallment(item)}
                      >
                        <Ionicons
                          name="flash-outline"
                          size={14}
                          color={isDue ? COLORS.white : COLORS.primary}
                        />
                        <Text
                          style={[
                            styles.payBtnText,
                            !isDue && { color: COLORS.primary },
                          ]}
                        >
                          Pay
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </>
        ) : null}
      </ScrollView>

      {activeLoan && payingInstallment ? (
        <DevPaymentModal
          visible={Boolean(payingInstallment)}
          amount={payingInstallment.amount}
          loanAccountNumber={activeLoan.accountNumber}
          installmentNumber={payingInstallment.installmentNumber}
          onClose={() => setPayingInstallment(null)}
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
  loanChips: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  loanChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  loanChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  loanChipTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  loanChipTitleActive: {
    color: COLORS.white,
  },
  loanChipSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  loanChipSubActive: {
    color: 'rgba(255,255,255,0.85)',
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  summaryAcc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  statBox: {
    width: '48%',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    padding: SPACING.sm,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.success,
    borderRadius: RADII.pill,
  },
  progressNote: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 6,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  filterBtnActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  list: {
    gap: SPACING.sm,
  },
  emiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emiRowDue: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF9FA',
  },
  emiLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    flex: 1,
  },
  emiBadge: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emiNum: {
    fontSize: 12,
    fontWeight: '900',
  },
  emiTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emiAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  emiDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  emiSplit: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  emiTx: {
    fontSize: 10,
    color: COLORS.success,
    fontFamily: 'monospace',
    marginTop: 3,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.md,
    marginLeft: SPACING.sm,
  },
  payBtnSecondary: {
    backgroundColor: COLORS.primaryLight,
  },
  payBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
});
