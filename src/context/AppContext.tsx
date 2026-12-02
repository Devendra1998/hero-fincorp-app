import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AadhaarKycData,
  KycState,
  Loan,
  LoanApplication,
  PanKycData,
  PaymentTransaction,
  SelfieKycData,
  UserProfile,
  VideoKycData,
} from '../types/app';
import { calculateEmi, generateAmortizationSchedule } from '../utils/finance';
import {
  DEFAULT_DEMO_MPIN,
  getBiometricPreference,
  getStoredMpin,
  saveMpin,
  setBiometricPreference,
} from '../services/authService';

const STORAGE_KEY = 'herofin_app_state_v1';

function createInitialLoans(): Loan[] {
  const plSchedule = generateAmortizationSchedule(
    'loan-pl-01',
    250000,
    13.5,
    24,
    '2026-06-05',
    5
  );
  const plPaidPrincipal = plSchedule
    .filter((e) => e.status === 'PAID')
    .reduce((sum, e) => sum + e.principalComponent, 0);
  const plNextDue = plSchedule.find((e) => e.status === 'DUE' || e.status === 'OVERDUE');

  const twSchedule = generateAmortizationSchedule(
    'loan-tw-02',
    95000,
    11.2,
    18,
    '2026-08-10',
    3
  );
  const twPaidPrincipal = twSchedule
    .filter((e) => e.status === 'PAID')
    .reduce((sum, e) => sum + e.principalComponent, 0);
  const twNextDue = twSchedule.find((e) => e.status === 'DUE' || e.status === 'OVERDUE');

  return [
    {
      id: 'loan-pl-01',
      accountNumber: 'HFCPL00948217',
      productType: 'Personal Loan',
      sanctionedAmount: 250000,
      outstandingPrincipal: Math.max(0, 250000 - plPaidPrincipal),
      interestRate: 13.5,
      tenureMonths: 24,
      emiAmount: calculateEmi(250000, 13.5, 24).monthlyEmi,
      startDate: '2026-06-05',
      nextDueDate: plNextDue?.dueDate ?? '2026-12-05',
      status: 'ACTIVE',
      schedule: plSchedule,
    },
    {
      id: 'loan-tw-02',
      accountNumber: 'HFCTW00412089',
      productType: 'Two-Wheeler Loan',
      sanctionedAmount: 95000,
      outstandingPrincipal: Math.max(0, 95000 - twPaidPrincipal),
      interestRate: 11.2,
      tenureMonths: 18,
      emiAmount: calculateEmi(95000, 11.2, 18).monthlyEmi,
      startDate: '2026-08-10',
      nextDueDate: twNextDue?.dueDate ?? '2026-12-10',
      status: 'ACTIVE',
      schedule: twSchedule,
    },
  ];
}

const INITIAL_PROFILE: UserProfile = {
  name: 'Rahul Verma',
  phone: '+91 98765 43210',
  email: 'rahul.verma@example.com',
  customerId: 'HFC-IND-884920',
  creditScore: 782,
  preApprovedLimit: 500000,
};

const INITIAL_KYC: KycState = {
  pan: {
    status: 'NOT_STARTED',
    panNumber: '',
    fullName: 'Rahul Verma',
    dob: '',
  },
  aadhaar: {
    status: 'NOT_STARTED',
    maskedNumber: '',
    last4: '',
    address: '',
  },
  selfie: {
    status: 'NOT_STARTED',
  },
  video: {
    status: 'NOT_STARTED',
  },
};

interface PersistedData {
  loans: Loan[];
  transactions: PaymentTransaction[];
  applications: LoanApplication[];
  kyc: KycState;
}

interface AppContextValue {
  isHydrated: boolean;
  isAuthenticated: boolean;
  hasCustomMpin: boolean;
  biometricsEnabled: boolean;
  profile: UserProfile;
  loans: Loan[];
  transactions: PaymentTransaction[];
  applications: LoanApplication[];
  kyc: KycState;
  kycCompletedCount: number;
  unlockApp: () => void;
  lockApp: () => void;
  updateMpin: (newMpin: string) => Promise<void>;
  toggleBiometrics: (enabled: boolean) => Promise<void>;
  payEmi: (params: {
    loanId: string;
    installmentId: string;
    method: 'RAZORPAY_DEV' | 'UPI_INTENT_DEV';
    gatewayRef: string;
    orderId?: string;
    upiApp?: string;
  }) => Promise<PaymentTransaction | null>;
  submitLoanApplication: (
    appInput: Omit<LoanApplication, 'id' | 'submittedAt' | 'status'>
  ) => Promise<{ application: LoanApplication; createdLoan: Loan }>;
  verifyPanKyc: (data: Omit<PanKycData, 'status' | 'verifiedAt'>) => Promise<void>;
  verifyAadhaarKyc: (data: Omit<AadhaarKycData, 'status' | 'verifiedAt'>) => Promise<void>;
  verifySelfieKyc: (data: Omit<SelfieKycData, 'status' | 'verifiedAt'>) => Promise<void>;
  verifyVideoKyc: (data: Omit<VideoKycData, 'status' | 'verifiedAt'>) => Promise<void>;
  resetDemoState: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasCustomMpin, setHasCustomMpin] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(true);

  const [profile] = useState<UserProfile>(INITIAL_PROFILE);
  const [loans, setLoans] = useState<Loan[]>(() => createInitialLoans());
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [kyc, setKyc] = useState<KycState>(INITIAL_KYC);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const storedMpin = await getStoredMpin();
        if (!storedMpin) {
          await saveMpin(DEFAULT_DEMO_MPIN);
        }
        const bioPref = await getBiometricPreference();
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (mounted) {
          setHasCustomMpin(Boolean(storedMpin));
          setBiometricsEnabled(bioPref);
          if (raw) {
            const parsed: PersistedData = JSON.parse(raw);
            if (parsed.loans?.length) setLoans(parsed.loans);
            if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
            if (Array.isArray(parsed.applications)) setApplications(parsed.applications);
            if (parsed.kyc) setKyc(parsed.kyc);
          }
        }
      } catch {
        // Fallback cleanly to initial demo data
      } finally {
        if (mounted) setIsHydrated(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistData = useCallback(
    async (next: PersistedData) => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues in dev
      }
    },
    []
  );

  const unlockApp = useCallback(() => setIsAuthenticated(true), []);
  const lockApp = useCallback(() => setIsAuthenticated(false), []);

  const updateMpin = useCallback(async (newMpin: string) => {
    await saveMpin(newMpin);
    setHasCustomMpin(true);
  }, []);

  const toggleBiometrics = useCallback(async (enabled: boolean) => {
    await setBiometricPreference(enabled);
    setBiometricsEnabled(enabled);
  }, []);

  const payEmi: AppContextValue['payEmi'] = useCallback(
    async ({ loanId, installmentId, method, gatewayRef, orderId, upiApp }) => {
      let createdTx: PaymentTransaction | null = null;
      const nowIso = new Date().toISOString();

      const updatedLoans = loans.map((loan) => {
        if (loan.id !== loanId) return loan;
        let paidPrincipalDelta = 0;
        let targetInstNumber = 0;
        let targetAmount = 0;
        let foundDue = false;

        const updatedSchedule = loan.schedule.map((inst) => {
          if (inst.id === installmentId && inst.status !== 'PAID') {
            paidPrincipalDelta = inst.principalComponent;
            targetInstNumber = inst.installmentNumber;
            targetAmount = inst.amount;
            return {
              ...inst,
              status: 'PAID' as const,
              paidDate: nowIso.split('T')[0],
              paymentMethod: method,
              transactionId: gatewayRef,
            };
          }
          return inst;
        });

        // Promote next UPCOMING installment to DUE
        const promotedSchedule = updatedSchedule.map((inst) => {
          if (!foundDue && inst.status === 'UPCOMING') {
            foundDue = true;
            return { ...inst, status: 'DUE' as const };
          }
          if (inst.status === 'DUE' || inst.status === 'OVERDUE') {
            foundDue = true;
          }
          return inst;
        });

        if (targetInstNumber > 0) {
          createdTx = {
            id: `tx_${Date.now()}`,
            loanId: loan.id,
            loanAccountNumber: loan.accountNumber,
            installmentId,
            installmentNumber: targetInstNumber,
            amount: targetAmount,
            method,
            gatewayRef,
            orderId,
            upiApp,
            status: 'SUCCESS',
            timestamp: nowIso,
            devNote:
              method === 'RAZORPAY_DEV'
                ? 'Processed in Razorpay Test Mode (Development Only)'
                : 'Processed via UPI Intent Dev Flow (Development Only)',
          };
        }

        const nextDueInst = promotedSchedule.find(
          (i) => i.status === 'DUE' || i.status === 'OVERDUE'
        );
        const nextOutstanding = Math.max(0, loan.outstandingPrincipal - paidPrincipalDelta);

        return {
          ...loan,
          outstandingPrincipal: nextOutstanding,
          nextDueDate: nextDueInst?.dueDate ?? loan.nextDueDate,
          status: nextOutstanding === 0 && !nextDueInst ? ('CLOSED' as const) : ('ACTIVE' as const),
          schedule: promotedSchedule,
        };
      });

      const nextTxList = createdTx ? [createdTx, ...transactions] : transactions;
      setLoans(updatedLoans);
      setTransactions(nextTxList);
      await persistData({
        loans: updatedLoans,
        transactions: nextTxList,
        applications,
        kyc,
      });

      return createdTx;
    },
    [applications, kyc, loans, persistData, transactions]
  );

  const submitLoanApplication: AppContextValue['submitLoanApplication'] = useCallback(
    async (appInput) => {
      const nowIso = new Date().toISOString();
      const loanId = `loan-new-${Date.now().toString().slice(-5)}`;
      const accountNumber = `HFCNL${Math.floor(10000000 + Math.random() * 89999999)}`;

      const application: LoanApplication = {
        ...appInput,
        id: `APP-${Date.now().toString().slice(-6)}`,
        submittedAt: nowIso,
        status: 'APPROVED_DEMO',
      };

      const schedule = generateAmortizationSchedule(
        loanId,
        appInput.amount,
        appInput.interestRate,
        appInput.tenureMonths,
        nowIso.split('T')[0],
        0
      );

      const createdLoan: Loan = {
        id: loanId,
        accountNumber,
        productType: appInput.productType,
        sanctionedAmount: appInput.amount,
        outstandingPrincipal: appInput.amount,
        interestRate: appInput.interestRate,
        tenureMonths: appInput.tenureMonths,
        emiAmount: appInput.monthlyEmi,
        startDate: nowIso.split('T')[0],
        nextDueDate: schedule[0]?.dueDate ?? nowIso.split('T')[0],
        status: 'ACTIVE',
        schedule,
      };

      const nextLoans = [createdLoan, ...loans];
      const nextApplications = [application, ...applications];

      setLoans(nextLoans);
      setApplications(nextApplications);
      await persistData({
        loans: nextLoans,
        transactions,
        applications: nextApplications,
        kyc,
      });

      return { application, createdLoan };
    },
    [applications, kyc, loans, persistData, transactions]
  );

  const verifyPanKyc: AppContextValue['verifyPanKyc'] = useCallback(
    async (data) => {
      const nextKyc: KycState = {
        ...kyc,
        pan: {
          ...data,
          status: 'VERIFIED',
          verifiedAt: new Date().toISOString(),
        },
      };
      setKyc(nextKyc);
      await persistData({ loans, transactions, applications, kyc: nextKyc });
    },
    [applications, kyc, loans, persistData, transactions]
  );

  const verifyAadhaarKyc: AppContextValue['verifyAadhaarKyc'] = useCallback(
    async (data) => {
      const nextKyc: KycState = {
        ...kyc,
        aadhaar: {
          ...data,
          status: 'VERIFIED',
          verifiedAt: new Date().toISOString(),
        },
      };
      setKyc(nextKyc);
      await persistData({ loans, transactions, applications, kyc: nextKyc });
    },
    [applications, kyc, loans, persistData, transactions]
  );

  const verifySelfieKyc: AppContextValue['verifySelfieKyc'] = useCallback(
    async (data) => {
      const nextKyc: KycState = {
        ...kyc,
        selfie: {
          ...data,
          status: 'VERIFIED',
          verifiedAt: new Date().toISOString(),
        },
      };
      setKyc(nextKyc);
      await persistData({ loans, transactions, applications, kyc: nextKyc });
    },
    [applications, kyc, loans, persistData, transactions]
  );

  const verifyVideoKyc: AppContextValue['verifyVideoKyc'] = useCallback(
    async (data) => {
      const nextKyc: KycState = {
        ...kyc,
        video: {
          ...data,
          status: 'VERIFIED',
          verifiedAt: new Date().toISOString(),
        },
      };
      setKyc(nextKyc);
      await persistData({ loans, transactions, applications, kyc: nextKyc });
    },
    [applications, kyc, loans, persistData, transactions]
  );

  const resetDemoState = useCallback(async () => {
    const freshLoans = createInitialLoans();
    setLoans(freshLoans);
    setTransactions([]);
    setApplications([]);
    setKyc(INITIAL_KYC);
    await saveMpin(DEFAULT_DEMO_MPIN);
    await setBiometricPreference(true);
    setBiometricsEnabled(true);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  const kycCompletedCount = [
    kyc.pan.status,
    kyc.aadhaar.status,
    kyc.selfie.status,
    kyc.video.status,
  ].filter((s) => s === 'VERIFIED').length;

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        isAuthenticated,
        hasCustomMpin,
        biometricsEnabled,
        profile,
        loans,
        transactions,
        applications,
        kyc,
        kycCompletedCount,
        unlockApp,
        lockApp,
        updateMpin,
        toggleBiometrics,
        payEmi,
        submitLoanApplication,
        verifyPanKyc,
        verifyAadhaarKyc,
        verifySelfieKyc,
        verifyVideoKyc,
        resetDemoState,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
