import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { BrandHeader } from '../components/BrandHeader';
import { StatusPill } from '../components/StatusPill';
import { useApp } from '../context/AppContext';
import { calculateEmi, formatINR } from '../utils/finance';
import { LoanProductType, RootTabParamList } from '../types/app';

type NewLoanNav = BottomTabNavigationProp<RootTabParamList, 'NewLoan'>;

const LOAN_PRODUCTS: { type: LoanProductType; defaultRate: number; maxAmount: number }[] = [
  { type: 'Personal Loan', defaultRate: 13.5, maxAmount: 1500000 },
  { type: 'Two-Wheeler Loan', defaultRate: 11.2, maxAmount: 350000 },
  { type: 'Business Loan', defaultRate: 15.0, maxAmount: 2500000 },
  { type: 'Loan Against Property', defaultRate: 9.75, maxAmount: 2500000 },
];

export const NewLoanScreen: React.FC = () => {
  const navigation = useNavigation<NewLoanNav>();
  const { profile, kycCompletedCount, submitLoanApplication, lockApp } = useApp();

  const [productType, setProductType] = useState<LoanProductType>('Personal Loan');
  const [amount, setAmount] = useState<number>(200000);
  const [amountText, setAmountText] = useState<string>('200000');

  const [interestRate, setInterestRate] = useState<number>(13.5);
  const [interestText, setInterestText] = useState<string>('13.5');

  const [tenureMonths, setTenureMonths] = useState<number>(24);
  const [tenureText, setTenureText] = useState<string>('24');

  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [address, setAddress] = useState('42, Sector 18, Gurugram, Haryana');
  const [pincode, setPincode] = useState('122015');
  const [employmentType, setEmploymentType] = useState<'Salaried' | 'Self-Employed'>('Salaried');
  const [monthlyIncome, setMonthlyIncome] = useState('75000');

  const activeProductMeta = useMemo(
    () => LOAN_PRODUCTS.find((p) => p.type === productType) ?? LOAN_PRODUCTS[0],
    [productType]
  );

  const emiResult = useMemo(
    () => calculateEmi(amount, interestRate, tenureMonths),
    [amount, interestRate, tenureMonths]
  );

  const handleSelectProduct = (item: (typeof LOAN_PRODUCTS)[number]) => {
    setProductType(item.type);
    setInterestRate(item.defaultRate);
    setInterestText(item.defaultRate.toString());
    if (amount > item.maxAmount) {
      setAmount(item.maxAmount);
      setAmountText(item.maxAmount.toString());
    }
  };

  const handleAmountTextChange = (val: string) => {
    const clean = val.replace(/[^0-9]/g, '');
    setAmountText(clean);
    const num = Number(clean);
    if (!Number.isNaN(num) && num >= 10000 && num <= activeProductMeta.maxAmount) {
      setAmount(num);
    }
  };

  const handleAmountBlur = () => {
    const clamped = Math.min(
      activeProductMeta.maxAmount,
      Math.max(10000, Number(amountText) || 10000)
    );
    setAmount(clamped);
    setAmountText(clamped.toString());
  };

  const handleInterestTextChange = (val: string) => {
    const clean = val.replace(/[^0-9.]/g, '');
    setInterestText(clean);
    const num = parseFloat(clean);
    if (!Number.isNaN(num) && num >= 6 && num <= 36) {
      setInterestRate(Math.round(num * 100) / 100);
    }
  };

  const handleInterestBlur = () => {
    const parsed = parseFloat(interestText);
    const clamped = Number.isNaN(parsed)
      ? 13.5
      : Math.min(36, Math.max(6, Math.round(parsed * 100) / 100));
    setInterestRate(clamped);
    setInterestText(clamped.toString());
  };

  const handleTenureTextChange = (val: string) => {
    const clean = val.replace(/[^0-9]/g, '');
    setTenureText(clean);
    const num = parseInt(clean, 10);
    if (!Number.isNaN(num) && num >= 3 && num <= 84) {
      setTenureMonths(num);
    }
  };

  const handleTenureBlur = () => {
    const parsed = parseInt(tenureText, 10);
    const clamped = Number.isNaN(parsed) ? 24 : Math.min(84, Math.max(3, parsed));
    setTenureMonths(clamped);
    setTenureText(clamped.toString());
  };

  const handleSubmitApplication = async () => {
    if (!address.trim() || !/^\d{6}$/.test(pincode.trim())) {
      Alert.alert('Incomplete Details', 'Please enter a valid residential address and 6-digit pincode.');
      return;
    }

    const incomeNum = Number(monthlyIncome.replace(/[^0-9]/g, '')) || 0;
    if (incomeNum < 10000) {
      Alert.alert('Income Check', 'Please enter monthly income of at least ₹10,000.');
      return;
    }

    const { application, createdLoan } = await submitLoanApplication({
      productType,
      amount,
      interestRate,
      tenureMonths,
      monthlyEmi: emiResult.monthlyEmi,
      applicantName: profile.name,
      address: address.trim(),
      pincode: pincode.trim(),
      employmentType,
      monthlyIncome: incomeNum,
    });

    setShowApplicationForm(false);
    Alert.alert(
      'Loan Approved & Added (Demo)',
      `Application ${application.id} approved!\nNew Account: ${createdLoan.accountNumber}\nMonthly EMI: ${formatINR(createdLoan.emiAmount)}`,
      [
        {
          text: 'Track in EMI Tracker',
          onPress: () => navigation.navigate('EmiTracker', { loanId: createdLoan.id }),
        },
        { text: 'OK' },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <BrandHeader
        title="Apply New Loan"
        subtitle="Adjust Amount, Interest Rate & Tenure"
        onLockPress={lockApp}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Loan Product Selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.productRow}
          >
            {LOAN_PRODUCTS.map((item) => {
              const active = item.type === productType;
              return (
                <TouchableOpacity
                  key={item.type}
                  style={[styles.productChip, active && styles.productChipActive]}
                  onPress={() => handleSelectProduct(item)}
                >
                  <Text style={[styles.productText, active && styles.productTextActive]}>
                    {item.type}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* EMI Live Result Card */}
          <View style={styles.emiCard}>
            <View style={styles.emiHeader}>
              <View>
                <Text style={styles.emiLabel}>Estimated Monthly EMI</Text>
                <Text style={styles.emiValue}>{formatINR(emiResult.monthlyEmi)}</Text>
              </View>
              <StatusPill label={`${tenureMonths} Months`} tone="primary" />
            </View>

            {/* Principal vs Interest Visual Bar */}
            <View style={styles.splitBar}>
              <View
                style={[
                  styles.splitPrincipal,
                  { flex: Math.max(1, emiResult.principalPercent) },
                ]}
              />
              <View
                style={[
                  styles.splitInterest,
                  { flex: Math.max(1, emiResult.interestPercent) },
                ]}
              />
            </View>

            <View style={styles.breakdownRow}>
              <View style={styles.breakdownItem}>
                <View style={styles.dotRow}>
                  <View style={[styles.dot, { backgroundColor: COLORS.navy }]} />
                  <Text style={styles.bdLabel}>Principal ({emiResult.principalPercent}%)</Text>
                </View>
                <Text style={styles.bdValue}>{formatINR(amount)}</Text>
              </View>

              <View style={styles.breakdownItem}>
                <View style={styles.dotRow}>
                  <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
                  <Text style={styles.bdLabel}>Interest ({emiResult.interestPercent}%)</Text>
                </View>
                <Text style={styles.bdValue}>{formatINR(emiResult.totalInterest)}</Text>
              </View>

              <View style={styles.breakdownItem}>
                <Text style={styles.bdLabel}>Total Payable</Text>
                <Text style={[styles.bdValue, { color: COLORS.primary }]}>
                  {formatINR(emiResult.totalPayable)}
                </Text>
              </View>
            </View>
          </View>

          {/* Slider 1: Loan Amount */}
          <View style={styles.sliderCard}>
            <View style={styles.sliderTop}>
              <Text style={styles.sliderTitle}>Loan Amount</Text>
              <View style={styles.inputBox}>
                <Text style={styles.inputPrefix}>₹</Text>
                <TextInput
                  style={styles.numericInput}
                  keyboardType="numeric"
                  value={amountText}
                  onChangeText={handleAmountTextChange}
                  onBlur={handleAmountBlur}
                  maxLength={7}
                />
              </View>
            </View>

            <Slider
              minimumValue={10000}
              maximumValue={activeProductMeta.maxAmount}
              step={5000}
              value={amount}
              onValueChange={(val) => {
                const rounded = Math.round(val);
                setAmount(rounded);
                setAmountText(rounded.toString());
              }}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />

            <View style={styles.rangeLabels}>
              <Text style={styles.rangeText}>₹10,000</Text>
              <Text style={styles.rangeText}>{formatINR(activeProductMeta.maxAmount)}</Text>
            </View>

            <View style={styles.presetRow}>
              {[50000, 100000, 250000, 500000].map((preset) => {
                if (preset > activeProductMeta.maxAmount) return null;
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[
                      styles.presetChip,
                      amount === preset && styles.presetChipActive,
                    ]}
                    onPress={() => {
                      setAmount(preset);
                      setAmountText(preset.toString());
                    }}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        amount === preset && styles.presetTextActive,
                      ]}
                    >
                      {formatINR(preset)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Slider 2: Interest Rate (% p.a.) - Input + Slider */}
          <View style={styles.sliderCard}>
            <View style={styles.sliderTop}>
              <View>
                <Text style={styles.sliderTitle}>Interest Rate (% p.a.)</Text>
                <Text style={styles.sliderSub}>Type exact rate or adjust slider</Text>
              </View>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.numericInput}
                  keyboardType="decimal-pad"
                  value={interestText}
                  onChangeText={handleInterestTextChange}
                  onBlur={handleInterestBlur}
                  maxLength={5}
                />
                <Text style={styles.inputSuffix}>%</Text>
              </View>
            </View>

            <Slider
              minimumValue={6}
              maximumValue={30}
              step={0.25}
              value={Math.min(30, Math.max(6, interestRate))}
              onValueChange={(val) => {
                const rounded = Math.round(val * 100) / 100;
                setInterestRate(rounded);
                setInterestText(rounded.toString());
              }}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />

            <View style={styles.rangeLabels}>
              <Text style={styles.rangeText}>6.0% p.a.</Text>
              <Text style={styles.rangeText}>30.0% p.a.</Text>
            </View>
          </View>

          {/* Slider 3: Time Period / Tenure */}
          <View style={styles.sliderCard}>
            <View style={styles.sliderTop}>
              <View>
                <Text style={styles.sliderTitle}>Time Period (Tenure)</Text>
                <Text style={styles.sliderSub}>
                  {(tenureMonths / 12).toFixed(1)} Years ({tenureMonths} Months)
                </Text>
              </View>
              <View style={styles.inputBox}>
                <TextInput
                  style={styles.numericInput}
                  keyboardType="numeric"
                  value={tenureText}
                  onChangeText={handleTenureTextChange}
                  onBlur={handleTenureBlur}
                  maxLength={2}
                />
                <Text style={styles.inputSuffix}>Mo</Text>
              </View>
            </View>

            <Slider
              minimumValue={6}
              maximumValue={60}
              step={1}
              value={Math.min(60, Math.max(6, tenureMonths))}
              onValueChange={(val) => {
                const rounded = Math.round(val);
                setTenureMonths(rounded);
                setTenureText(rounded.toString());
              }}
              minimumTrackTintColor={COLORS.primary}
              maximumTrackTintColor={COLORS.border}
              thumbTintColor={COLORS.primary}
            />

            <View style={styles.rangeLabels}>
              <Text style={styles.rangeText}>6 Months</Text>
              <Text style={styles.rangeText}>60 Months (5 Yrs)</Text>
            </View>

            <View style={styles.presetRow}>
              {[12, 24, 36, 48, 60].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.presetChip,
                    tenureMonths === m && styles.presetChipActive,
                  ]}
                  onPress={() => {
                    setTenureMonths(m);
                    setTenureText(m.toString());
                  }}
                >
                  <Text
                    style={[
                      styles.presetText,
                      tenureMonths === m && styles.presetTextActive,
                    ]}
                  >
                    {m}M
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Apply CTA or Form */}
          {!showApplicationForm ? (
            <TouchableOpacity
              style={styles.applyCta}
              onPress={() => setShowApplicationForm(true)}
            >
              <Text style={styles.applyCtaText}>
                Apply for {formatINR(amount)} @ {formatINR(emiResult.monthlyEmi)}/mo
              </Text>
              <Ionicons name="arrow-forward-circle" size={20} color={COLORS.white} />
            </TouchableOpacity>
          ) : (
            <View style={styles.formCard}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>Loan Application Details</Text>
                <StatusPill
                  label={`KYC ${kycCompletedCount}/4`}
                  tone={kycCompletedCount === 4 ? 'success' : 'warning'}
                />
              </View>

              {kycCompletedCount < 4 ? (
                <TouchableOpacity
                  style={styles.kycWarnBox}
                  onPress={() => navigation.navigate('KycHub')}
                >
                  <Ionicons name="information-circle" size={18} color={COLORS.warning} />
                  <Text style={styles.kycWarnText}>
                    Complete PAN, Aadhaar, Selfie & Video KYC in KYC Center for faster disbursal.
                  </Text>
                </TouchableOpacity>
              ) : null}

              <Text style={styles.fieldLabel}>Current Residential Address</Text>
              <TextInput
                style={styles.textInput}
                value={address}
                onChangeText={setAddress}
                placeholder="House no, Street, City, State"
                multiline
              />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Pincode</Text>
                  <TextInput
                    style={styles.textInput}
                    value={pincode}
                    onChangeText={setPincode}
                    keyboardType="numeric"
                    maxLength={6}
                    placeholder="6-digit PIN"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Monthly Income (₹)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={monthlyIncome}
                    onChangeText={setMonthlyIncome}
                    keyboardType="numeric"
                    placeholder="75000"
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Employment Type</Text>
              <View style={styles.empRow}>
                {(['Salaried', 'Self-Employed'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.empChip,
                      employmentType === type && styles.empChipActive,
                    ]}
                    onPress={() => setEmploymentType(type)}
                  >
                    <Text
                      style={[
                        styles.empText,
                        employmentType === type && styles.empTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={styles.cancelFormBtn}
                  onPress={() => setShowApplicationForm(false)}
                >
                  <Text style={styles.cancelFormText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.submitFormBtn} onPress={handleSubmitApplication}>
                  <Text style={styles.submitFormText}>Submit & Activate Demo Loan</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
  productRow: {
    gap: SPACING.sm,
  },
  productChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  productChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  productText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  productTextActive: {
    color: COLORS.white,
  },
  emiCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  emiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  emiLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  emiValue: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  splitBar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: RADII.pill,
    overflow: 'hidden',
    marginVertical: SPACING.md,
    gap: 2,
  },
  splitPrincipal: {
    backgroundColor: COLORS.navy,
  },
  splitInterest: {
    backgroundColor: COLORS.primary,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  breakdownItem: {
    flex: 1,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  bdLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  bdValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 3,
  },
  sliderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  sliderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sliderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  sliderSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FFF9FA',
    minWidth: 96,
    justifyContent: 'flex-end',
  },
  inputPrefix: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    marginRight: 2,
  },
  inputSuffix: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    marginLeft: 3,
  },
  numericInput: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'right',
    minWidth: 52,
    padding: 0,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  rangeText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
  },
  presetChipActive: {
    backgroundColor: COLORS.navy,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  presetTextActive: {
    color: COLORS.white,
  },
  applyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.lg,
    paddingVertical: 16,
    ...SHADOWS.elevated,
  },
  applyCtaText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  kycWarnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningLight,
    padding: SPACING.md,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
  },
  kycWarnText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.warning,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
    marginTop: SPACING.sm,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceMuted,
  },
  twoCol: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  empRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: 4,
  },
  empChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  empChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  empText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  empTextActive: {
    color: COLORS.white,
  },
  formActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  cancelFormBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
    justifyContent: 'center',
  },
  cancelFormText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  submitFormBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitFormText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
  },
});
