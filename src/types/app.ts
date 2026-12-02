export type KycStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'VERIFIED';

export interface PanKycData {
  status: KycStatus;
  panNumber: string;
  fullName: string;
  dob: string;
  verifiedAt?: string;
}

export interface AadhaarKycData {
  status: KycStatus;
  maskedNumber: string;
  last4: string;
  address: string;
  verifiedAt?: string;
}

export interface SelfieKycData {
  status: KycStatus;
  imageUri?: string;
  livenessScore?: number;
  isSimulated?: boolean;
  verifiedAt?: string;
}

export interface VideoKycData {
  status: KycStatus;
  sessionId?: string;
  officerName?: string;
  verificationCode?: string;
  durationSeconds?: number;
  verifiedAt?: string;
}

export interface KycState {
  pan: PanKycData;
  aadhaar: AadhaarKycData;
  selfie: SelfieKycData;
  video: VideoKycData;
}

export type EmiStatus = 'PAID' | 'DUE' | 'UPCOMING' | 'OVERDUE';

export interface EmiInstallment {
  id: string;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  principalComponent: number;
  interestComponent: number;
  status: EmiStatus;
  paidDate?: string;
  paymentMethod?: 'RAZORPAY_DEV' | 'UPI_INTENT_DEV' | 'AUTOPAY';
  transactionId?: string;
}

export type LoanProductType =
  | 'Personal Loan'
  | 'Two-Wheeler Loan'
  | 'Business Loan'
  | 'Loan Against Property';

export interface Loan {
  id: string;
  accountNumber: string;
  productType: LoanProductType;
  sanctionedAmount: number;
  outstandingPrincipal: number;
  interestRate: number; // % p.a.
  tenureMonths: number;
  emiAmount: number;
  startDate: string;
  nextDueDate: string;
  status: 'ACTIVE' | 'CLOSED';
  schedule: EmiInstallment[];
}

export interface PaymentTransaction {
  id: string;
  loanId: string;
  loanAccountNumber: string;
  installmentId: string;
  installmentNumber: number;
  amount: number;
  method: 'RAZORPAY_DEV' | 'UPI_INTENT_DEV';
  gatewayRef: string;
  orderId?: string;
  upiApp?: string;
  status: 'SUCCESS' | 'FAILED';
  timestamp: string;
  devNote: string;
}

export interface LoanApplication {
  id: string;
  productType: LoanProductType;
  amount: number;
  interestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  applicantName: string;
  address: string;
  pincode: string;
  employmentType: 'Salaried' | 'Self-Employed';
  monthlyIncome: number;
  submittedAt: string;
  status: 'APPROVED_DEMO' | 'UNDER_REVIEW';
}

export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  customerId: string;
  creditScore: number;
  preApprovedLimit: number;
}

export type RootTabParamList = {
  Dashboard: undefined;
  EmiTracker: { loanId?: string } | undefined;
  NewLoan: undefined;
  KycHub: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  PanAadhaarKyc: { initialTab?: 'PAN' | 'AADHAAR' } | undefined;
  SelfieKyc: undefined;
  VideoKyc: undefined;
};
