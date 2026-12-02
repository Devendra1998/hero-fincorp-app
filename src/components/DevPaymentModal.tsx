import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { formatINR } from '../utils/finance';
import {
  createDevRazorpayOrder,
  DEV_RAZORPAY_CONFIG,
  DEV_UPI_CONFIG,
  generateDevRazorpayPaymentId,
  launchDevUpiIntent,
  RazorpayOrderMock,
  UPI_APPS,
  UpiAppId,
} from '../services/paymentService';
import { StatusPill } from './StatusPill';

export interface DevPaymentSuccessPayload {
  method: 'RAZORPAY_DEV' | 'UPI_INTENT_DEV';
  gatewayRef: string;
  orderId?: string;
  upiApp?: string;
}

interface DevPaymentModalProps {
  visible: boolean;
  amount: number;
  loanAccountNumber: string;
  installmentNumber: number;
  onClose: () => void;
  onSuccess: (payload: DevPaymentSuccessPayload) => Promise<void> | void;
}

type GatewayTab = 'RAZORPAY' | 'UPI_INTENT';
type RazorpayMethod = 'TEST_UPI' | 'TEST_CARD' | 'TEST_NETBANKING';

export const DevPaymentModal: React.FC<DevPaymentModalProps> = ({
  visible,
  amount,
  loanAccountNumber,
  installmentNumber,
  onClose,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<GatewayTab>('RAZORPAY');
  const [rzpMethod, setRzpMethod] = useState<RazorpayMethod>('TEST_UPI');
  const [order, setOrder] = useState<RazorpayOrderMock | null>(null);
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId>('GPAY');
  const [upiPreviewUrl, setUpiPreviewUrl] = useState<string>('');
  const [upiLaunchMessage, setUpiLaunchMessage] = useState<string>('');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setErrorMsg(null);
      setUpiLaunchMessage('');
      setUpiPreviewUrl('');
      setProcessing(false);
      setOrder(createDevRazorpayOrder(amount, `${loanAccountNumber}-EMI${installmentNumber}`));
    }
  }, [visible, amount, loanAccountNumber, installmentNumber]);

  const handleRazorpaySuccess = async () => {
    setProcessing(true);
    setErrorMsg(null);
    await new Promise((r) => setTimeout(r, 850));
    const { paymentId } = generateDevRazorpayPaymentId();
    setProcessing(false);
    await onSuccess({
      method: 'RAZORPAY_DEV',
      gatewayRef: paymentId,
      orderId: order?.orderId,
    });
  };

  const handleRazorpayFailure = async () => {
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 500));
    setProcessing(false);
    setErrorMsg('Razorpay Test Error (BAD_REQUEST_ERROR): Simulated card/UPI decline in Dev Mode.');
  };

  const handleLaunchUpiIntent = async () => {
    setProcessing(true);
    setErrorMsg(null);
    const txRef = `HFDEV${Date.now().toString().slice(-8)}`;
    const result = await launchDevUpiIntent({
      amountInr: amount,
      transactionRef: txRef,
      note: `EMI #${installmentNumber} - ${loanAccountNumber}`,
      appId: selectedUpiApp,
    });
    setProcessing(false);
    setUpiPreviewUrl(result.upiUrl);
    if (result.launched) {
      setUpiLaunchMessage(
        'UPI app opened via deep link. Confirm the dev callback status below after returning.'
      );
    } else {
      setUpiLaunchMessage(
        result.reason || 'External UPI app not found. Use Dev Callback Simulator below.'
      );
    }
  };

  const handleUpiDevCallback = async (outcome: 'SUCCESS' | 'FAILED') => {
    if (outcome === 'FAILED') {
      setErrorMsg('UPI Intent Status: TXN_FAILED (User cancelled or bank declined in Dev Mode).');
      return;
    }
    setProcessing(true);
    setErrorMsg(null);
    await new Promise((r) => setTimeout(r, 650));
    const appLabel = UPI_APPS.find((a) => a.id === selectedUpiApp)?.name ?? 'UPI App';
    const utr = `UTRDEV${Math.floor(100000000000 + Math.random() * 899999999999)}`;
    setProcessing(false);
    await onSuccess({
      method: 'UPI_INTENT_DEV',
      gatewayRef: utr,
      upiApp: appLabel,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <View style={styles.titleRow}>
                <Text style={styles.title}>Pay EMI</Text>
                <StatusPill label="DEVELOPMENT ONLY" tone="warning" />
              </View>
              <Text style={styles.subtitle}>
                {loanAccountNumber} • EMI #{installmentNumber}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.amountBanner}>
            <Text style={styles.amountLabel}>Payable Amount</Text>
            <Text style={styles.amountValue}>{formatINR(amount)}</Text>
          </View>

          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'RAZORPAY' && styles.tabBtnActive]}
              onPress={() => {
                setActiveTab('RAZORPAY');
                setErrorMsg(null);
              }}
            >
              <Ionicons
                name="card-outline"
                size={16}
                color={activeTab === 'RAZORPAY' ? COLORS.white : COLORS.textSecondary}
              />
              <Text style={[styles.tabText, activeTab === 'RAZORPAY' && styles.tabTextActive]}>
                Razorpay (Dev)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'UPI_INTENT' && styles.tabBtnActive]}
              onPress={() => {
                setActiveTab('UPI_INTENT');
                setErrorMsg(null);
              }}
            >
              <Ionicons
                name="flash-outline"
                size={16}
                color={activeTab === 'UPI_INTENT' ? COLORS.white : COLORS.textSecondary}
              />
              <Text style={[styles.tabText, activeTab === 'UPI_INTENT' && styles.tabTextActive]}>
                UPI Intent (Dev)
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {activeTab === 'RAZORPAY' ? (
              <View style={styles.section}>
                <View style={styles.devMetaCard}>
                  <Text style={styles.metaTitle}>Razorpay Test Environment</Text>
                  <Text style={styles.metaLine}>Key ID: {DEV_RAZORPAY_CONFIG.keyId}</Text>
                  <Text style={styles.metaLine}>Order ID: {order?.orderId}</Text>
                  <Text style={styles.metaLine}>
                    Amount: {order?.amountPaise} paise ({DEV_RAZORPAY_CONFIG.currency})
                  </Text>
                </View>

                <Text style={styles.sectionHeading}>Select Test Payment Instrument</Text>

                {[
                  {
                    id: 'TEST_UPI' as const,
                    title: 'Razorpay Test UPI',
                    desc: 'VPA: success@razorpay (Instant Dev Approval)',
                    icon: 'qr-code-outline' as const,
                  },
                  {
                    id: 'TEST_CARD' as const,
                    title: 'Test Visa Card •••• 1111',
                    desc: 'Exp 12/29 • CVV 123 (No real charge)',
                    icon: 'card-outline' as const,
                  },
                  {
                    id: 'TEST_NETBANKING' as const,
                    title: 'Test Netbanking (ICICI / HDFC)',
                    desc: 'Sandbox Bank Demo Page',
                    icon: 'business-outline' as const,
                  },
                ].map((opt) => {
                  const selected = rzpMethod === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.optionCard, selected && styles.optionCardActive]}
                      onPress={() => setRzpMethod(opt.id)}
                    >
                      <View style={styles.optionLeft}>
                        <Ionicons
                          name={opt.icon}
                          size={20}
                          color={selected ? COLORS.primary : COLORS.textSecondary}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.optionTitle}>{opt.title}</Text>
                          <Text style={styles.optionDesc}>{opt.desc}</Text>
                        </View>
                      </View>
                      <Ionicons
                        name={selected ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={selected ? COLORS.primary : COLORS.textMuted}
                      />
                    </TouchableOpacity>
                  );
                })}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.primaryBtn, processing && styles.disabledBtn]}
                    onPress={handleRazorpaySuccess}
                    disabled={processing}
                  >
                    {processing ? (
                      <ActivityIndicator color={COLORS.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>
                        Simulate Success ({formatINR(amount)})
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.secondaryDangerBtn}
                    onPress={handleRazorpayFailure}
                    disabled={processing}
                  >
                    <Text style={styles.secondaryDangerText}>Simulate Failure</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.section}>
                <View style={styles.devMetaCard}>
                  <Text style={styles.metaTitle}>UPI Intent Sandbox Config</Text>
                  <Text style={styles.metaLine}>Payee VPA: {DEV_UPI_CONFIG.payeeVpa}</Text>
                  <Text style={styles.metaLine}>Merchant Code: {DEV_UPI_CONFIG.merchantCode}</Text>
                  <Text style={styles.metaLine}>Mode: Deep Link + Dev Callback Tester</Text>
                </View>

                <Text style={styles.sectionHeading}>Choose UPI App Intent</Text>
                <View style={styles.upiGrid}>
                  {UPI_APPS.map((app) => {
                    const selected = selectedUpiApp === app.id;
                    return (
                      <TouchableOpacity
                        key={app.id}
                        style={[
                          styles.upiChip,
                          selected && { borderColor: app.accent, backgroundColor: '#F8FAFF' },
                        ]}
                        onPress={() => setSelectedUpiApp(app.id)}
                      >
                        <View style={[styles.upiDot, { backgroundColor: app.accent }]} />
                        <Text
                          style={[
                            styles.upiChipText,
                            selected && { color: COLORS.text, fontWeight: '700' },
                          ]}
                        >
                          {app.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, processing && styles.disabledBtn]}
                  onPress={handleLaunchUpiIntent}
                  disabled={processing}
                >
                  {processing ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Launch UPI Intent Deep Link</Text>
                  )}
                </TouchableOpacity>

                {upiLaunchMessage ? (
                  <View style={styles.upiInfoBox}>
                    <Text style={styles.upiInfoText}>{upiLaunchMessage}</Text>
                    {upiPreviewUrl ? (
                      <Text style={styles.upiUrlPreview} numberOfLines={3}>
                        {upiPreviewUrl}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                <Text style={[styles.sectionHeading, { marginTop: SPACING.lg }]}>
                  Development Callback Simulator
                </Text>
                <View style={styles.simRow}>
                  <TouchableOpacity
                    style={[styles.simBtn, { backgroundColor: COLORS.success }]}
                    onPress={() => handleUpiDevCallback('SUCCESS')}
                    disabled={processing}
                  >
                    <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.white} />
                    <Text style={styles.simBtnText}>Mark UPI Paid</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.simBtn, { backgroundColor: COLORS.danger }]}
                    onPress={() => handleUpiDevCallback('FAILED')}
                    disabled={processing}
                  >
                    <Ionicons name="close-circle-outline" size={16} color={COLORS.white} />
                    <Text style={styles.simBtnText}>Mark UPI Failed</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    maxHeight: '88%',
    paddingBottom: SPACING.xl,
    ...SHADOWS.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountBanner: {
    backgroundColor: COLORS.navy,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    borderRadius: RADII.md,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountLabel: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  amountValue: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
  },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    padding: 4,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADII.sm,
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
  body: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.md,
  },
  section: {
    paddingBottom: SPACING.lg,
  },
  devMetaCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  metaTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.warning,
    marginBottom: 4,
  },
  metaLine: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: 'monospace',
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  optionCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF7F8',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  optionDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  actionRow: {
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryDangerBtn: {
    borderWidth: 1,
    borderColor: COLORS.dangerLight,
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADII.md,
    paddingVertical: 11,
    alignItems: 'center',
  },
  secondaryDangerText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  upiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  upiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
  },
  upiDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  upiChipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  upiInfoBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.infoLight,
  },
  upiInfoText: {
    fontSize: 12,
    color: COLORS.info,
    fontWeight: '600',
  },
  upiUrlPreview: {
    marginTop: 6,
    fontSize: 11,
    color: COLORS.textSecondary,
    fontFamily: 'monospace',
  },
  simRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  simBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADII.md,
  },
  simBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    padding: SPACING.md,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: '600',
  },
});
