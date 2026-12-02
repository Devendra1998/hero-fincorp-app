import { Linking, Platform } from 'react-native';

/**
 * DEVELOPMENT-ONLY Razorpay & UPI Intent Integration Service.
 * No live production charges or real backend keys are used here.
 */
export const DEV_RAZORPAY_CONFIG = {
  keyId: 'rzp_test_HeroFinDev01',
  merchantName: 'Hero FinCorp Ltd (DEV)',
  currency: 'INR',
  themeColor: '#E31837',
  environment: 'DEVELOPMENT_ONLY',
} as const;

export const DEV_UPI_CONFIG = {
  payeeVpa: 'herofincorp.dev@icici',
  payeeName: 'Hero FinCorp Dev',
  merchantCode: '6012',
  currency: 'INR',
  environment: 'DEVELOPMENT_ONLY',
} as const;

export interface RazorpayOrderMock {
  orderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId: string;
  createdAt: string;
}

export function createDevRazorpayOrder(amountInr: number, receiptRef: string): RazorpayOrderMock {
  const randomSuffix = Math.random().toString(36).substring(2, 10).toUpperCase();
  return {
    orderId: `order_dev_${randomSuffix}`,
    amountPaise: Math.round(amountInr * 100),
    currency: 'INR',
    keyId: DEV_RAZORPAY_CONFIG.keyId,
    createdAt: new Date().toISOString(),
  };
}

export function generateDevRazorpayPaymentId(): {
  paymentId: string;
  signature: string;
} {
  const idPart = Math.random().toString(36).substring(2, 12).toUpperCase();
  const sigPart = Math.random().toString(36).substring(2, 18);
  return {
    paymentId: `pay_dev_${idPart}`,
    signature: `sig_dev_${sigPart}`,
  };
}

export type UpiAppId = 'ANY' | 'GPAY' | 'PHONEPE' | 'PAYTM' | 'BHIM';

export interface UpiAppOption {
  id: UpiAppId;
  name: string;
  schemePrefix: string;
  accent: string;
}

export const UPI_APPS: UpiAppOption[] = [
  { id: 'GPAY', name: 'Google Pay', schemePrefix: Platform.OS === 'ios' ? 'tez://upi/pay' : 'tez://upi/pay', accent: '#1A73E8' },
  { id: 'PHONEPE', name: 'PhonePe', schemePrefix: 'phonepe://pay', accent: '#5F259F' },
  { id: 'PAYTM', name: 'Paytm', schemePrefix: 'paytmmp://pay', accent: '#00BAF2' },
  { id: 'BHIM', name: 'BHIM UPI', schemePrefix: 'bhim://upi/pay', accent: '#FF6F00' },
  { id: 'ANY', name: 'System UPI App', schemePrefix: 'upi://pay', accent: '#0F9D58' },
];

export function buildDevUpiIntentUrl(params: {
  amountInr: number;
  transactionRef: string;
  note: string;
  appId?: UpiAppId;
}): string {
  const app = UPI_APPS.find((a) => a.id === (params.appId ?? 'ANY')) ?? UPI_APPS[4];
  const query = [
    `pa=${encodeURIComponent(DEV_UPI_CONFIG.payeeVpa)}`,
    `pn=${encodeURIComponent(DEV_UPI_CONFIG.payeeName)}`,
    `mc=${encodeURIComponent(DEV_UPI_CONFIG.merchantCode)}`,
    `tr=${encodeURIComponent(params.transactionRef)}`,
    `tn=${encodeURIComponent(`[DEV] ${params.note}`)}`,
    `am=${encodeURIComponent(params.amountInr.toFixed(2))}`,
    `cu=${DEV_UPI_CONFIG.currency}`,
  ].join('&');

  return `${app.schemePrefix}?${query}`;
}

export async function launchDevUpiIntent(params: {
  amountInr: number;
  transactionRef: string;
  note: string;
  appId?: UpiAppId;
}): Promise<{
  launched: boolean;
  upiUrl: string;
  reason?: string;
}> {
  const upiUrl = buildDevUpiIntentUrl(params);
  try {
    const canOpen = await Linking.canOpenURL(upiUrl);
    if (canOpen) {
      await Linking.openURL(upiUrl);
      return { launched: true, upiUrl };
    }
    return {
      launched: false,
      upiUrl,
      reason: 'No UPI app installed on this device/emulator. Use Dev Callback Simulator below.',
    };
  } catch (err) {
    return {
      launched: false,
      upiUrl,
      reason:
        err instanceof Error
          ? err.message
          : 'Unable to invoke external UPI app. Use Dev Callback Simulator.',
    };
  }
}
