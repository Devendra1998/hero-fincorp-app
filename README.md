# Hero FinCorp-Style React Native App (Expo TypeScript)

A fintech React Native (Expo SDK 58 + TypeScript) mobile application modeled after Hero FinCorp.

## Features Implemented
- **MPIN & Biometric Authentication** ([AuthScreen.tsx](src/screens/AuthScreen.tsx), [authService.ts](src/services/authService.ts)):
  - 4-digit MPIN keypad stored via `expo-secure-store` (demo default MPIN: `1234`), with Reset/Change MPIN and shake/haptic feedback.
  - Biometrics unlock via `expo-local-authentication` (Fingerprint / Face ID) + dev simulation fallback when hardware isn't enrolled.
- **Dashboard & EMI Tracker** ([DashboardScreen.tsx](src/screens/DashboardScreen.tsx), [EmiTrackerScreen.tsx](src/screens/EmiTrackerScreen.tsx)):
  - Loan portfolio overview, CIBIL badge, pre-approved limit, Next EMI Due card, active loan progress bars, and full amortization/EMI schedule with Paid/Due/Upcoming filters.
- **New Loan & EMI Calculator with Sliders** ([NewLoanScreen.tsx](src/screens/NewLoanScreen.tsx)):
  - Loan product selector, Loan Amount slider + numeric input, Interest Rate (% p.a.) numeric input + slider, Time Period (Tenure in months) slider + input, live Principal vs Interest breakdown, and loan application form with address/pincode/income.
- **Payments (Development Only)** ([DevPaymentModal.tsx](src/components/DevPaymentModal.tsx), [paymentService.ts](src/services/paymentService.ts)):
  - **Razorpay (Development Only)**: Test mode (`rzp_test_HeroFinDev01`) order creation, test UPI/Card/Netbanking selection, and success/failure simulation.
  - **UPI Intent (Development Only)**: Builds NPCI `upi://pay?...` deep links for Google Pay, PhonePe, Paytm, BHIM, or System UPI app via `Linking.openURL`, plus a dev callback simulator.
- **Full Digital KYC Suite**:
  - **PAN KYC & Aadhaar e-KYC** ([PanAadhaarKycScreen.tsx](src/screens/PanAadhaarKycScreen.tsx)): PAN format/DOB verification and 12-digit Aadhaar masked e-KYC with demo OTP `123456`.
  - **Selfie KYC** ([SelfieKycScreen.tsx](src/screens/SelfieKycScreen.tsx)): Front camera (`expo-camera`) with oval face guide + dev simulation fallback.
  - **Video KYC (V-KYC)** ([VideoKycScreen.tsx](src/screens/VideoKycScreen.tsx)): Live front camera officer session UI, timer, and interactive verification checklist (face visibility, original PAN card, spoken code `4829`).

## Run Locally
```bash
cd hero-fincorp-app
npm start
```
Then press `a` for Android emulator, `i` for iOS simulator, or scan the QR code with Expo Go.

## Demo Credentials
- **Default MPIN**: `1234`
- **Aadhaar Dev OTP**: `123456`
- **Video KYC Spoken Code**: `4829`
