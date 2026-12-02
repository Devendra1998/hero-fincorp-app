import { EmiInstallment } from '../types/app';

/**
 * Formats a number in Indian Rupee format (e.g., ₹1,50,000)
 */
export function formatINR(amount: number, includeSymbol = true): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const absStr = Math.abs(rounded).toString();
  let formatted = absStr;
  if (absStr.length > 3) {
    const lastThree = absStr.slice(-3);
    const remaining = absStr.slice(0, -3);
    formatted = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }
  const prefix = rounded < 0 ? '-' : '';
  return `${prefix}${includeSymbol ? '₹' : ''}${formatted}`;
}

export function formatCompactINR(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)} K`;
  }
  return formatINR(amount);
}

export interface EmiCalculationResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayable: number;
  principalPercent: number;
  interestPercent: number;
}

/**
 * Standard reducing-balance EMI calculation:
 * EMI = [P * r * (1+r)^n] / [(1+r)^n - 1]
 */
export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number
): EmiCalculationResult {
  const P = Math.max(0, principal);
  const n = Math.max(1, Math.round(tenureMonths));
  const r = Math.max(0, annualRatePercent) / 12 / 100;

  let emi = 0;
  if (r === 0) {
    emi = P / n;
  } else {
    const factor = Math.pow(1 + r, n);
    emi = (P * r * factor) / (factor - 1);
  }

  const monthlyEmi = Math.round(emi);
  const totalPayable = monthlyEmi * n;
  const totalInterest = Math.max(0, totalPayable - P);
  const denom = totalPayable > 0 ? totalPayable : 1;

  return {
    monthlyEmi,
    totalInterest,
    totalPayable,
    principalPercent: Math.round((P / denom) * 100),
    interestPercent: Math.round((totalInterest / denom) * 100),
  };
}

export function generateAmortizationSchedule(
  loanId: string,
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
  startIsoDate: string,
  paidCount = 0
): EmiInstallment[] {
  const { monthlyEmi } = calculateEmi(principal, annualRatePercent, tenureMonths);
  const r = Math.max(0, annualRatePercent) / 12 / 100;
  let balance = principal;
  const startDate = new Date(startIsoDate);
  const schedule: EmiInstallment[] = [];

  for (let i = 1; i <= tenureMonths; i++) {
    const dueDate = new Date(startDate);
    dueDate.setMonth(startDate.getMonth() + i);

    const interest = Math.round(balance * r);
    const principalPart =
      i === tenureMonths ? Math.round(balance) : Math.max(0, monthlyEmi - interest);
    balance = Math.max(0, balance - principalPart);

    const isPaid = i <= paidCount;
    const isNextDue = i === paidCount + 1;

    schedule.push({
      id: `${loanId}-emi-${i}`,
      installmentNumber: i,
      dueDate: dueDate.toISOString().split('T')[0],
      amount: i === tenureMonths ? principalPart + interest : monthlyEmi,
      principalComponent: principalPart,
      interestComponent: interest,
      status: isPaid ? 'PAID' : isNextDue ? 'DUE' : 'UPCOMING',
      paidDate: isPaid ? dueDate.toISOString().split('T')[0] : undefined,
      paymentMethod: isPaid ? 'AUTOPAY' : undefined,
      transactionId: isPaid ? `HF-AUTO-${loanId.slice(-3)}-${100 + i}` : undefined,
    });
  }

  return schedule;
}

export function isValidPan(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.trim().toUpperCase());
}

export function isValidAadhaar(aadhaarDigits: string): boolean {
  const clean = aadhaarDigits.replace(/\s+/g, '');
  return /^[2-9]{1}[0-9]{11}$/.test(clean);
}

export function maskAadhaar(aadhaarDigits: string): string {
  const clean = aadhaarDigits.replace(/\D/g, '');
  const last4 = clean.slice(-4).padStart(4, 'X');
  return `XXXX XXXX ${last4}`;
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
