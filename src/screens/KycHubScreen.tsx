import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { BrandHeader } from '../components/BrandHeader';
import { StatusPill } from '../components/StatusPill';
import { useApp } from '../context/AppContext';
import { RootStackParamList } from '../types/app';

type KycNav = NativeStackNavigationProp<RootStackParamList>;

export const KycHubScreen: React.FC = () => {
  const navigation = useNavigation<KycNav>();
  const { kyc, kycCompletedCount, lockApp } = useApp();

  const kycPct = Math.round((kycCompletedCount / 4) * 100);

  const items = [
    {
      key: 'pan',
      title: 'PAN Card KYC',
      subtitle:
        kyc.pan.status === 'VERIFIED'
          ? `Verified: ${kyc.pan.panNumber}`
          : 'Instant NSDL PAN & DOB check',
      status: kyc.pan.status,
      icon: 'card-outline' as const,
      onPress: () => navigation.navigate('PanAadhaarKyc', { initialTab: 'PAN' }),
    },
    {
      key: 'aadhaar',
      title: 'Aadhaar e-KYC',
      subtitle:
        kyc.aadhaar.status === 'VERIFIED'
          ? `Verified: ${kyc.aadhaar.maskedNumber}`
          : '12-digit Aadhaar + OTP verification',
      status: kyc.aadhaar.status,
      icon: 'finger-print-outline' as const,
      onPress: () => navigation.navigate('PanAadhaarKyc', { initialTab: 'AADHAAR' }),
    },
    {
      key: 'selfie',
      title: 'Selfie & Liveness KYC',
      subtitle:
        kyc.selfie.status === 'VERIFIED'
          ? `Liveness Score: ${kyc.selfie.livenessScore ?? 98}%`
          : 'Live front-camera photo capture',
      status: kyc.selfie.status,
      icon: 'camera-outline' as const,
      onPress: () => navigation.navigate('SelfieKyc'),
    },
    {
      key: 'video',
      title: 'Video KYC (V-KYC)',
      subtitle:
        kyc.video.status === 'VERIFIED'
          ? `Session ${kyc.video.sessionId} Approved`
          : 'Live agent video call + PAN display',
      status: kyc.video.status,
      icon: 'videocam-outline' as const,
      onPress: () => navigation.navigate('VideoKyc'),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <BrandHeader
        title="Digital KYC Center"
        subtitle="PAN • Aadhaar • Selfie • Video KYC"
        onLockPress={lockApp}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <View>
              <Text style={styles.progressTitle}>KYC Completion</Text>
              <Text style={styles.progressSub}>
                {kycCompletedCount} of 4 modules verified
              </Text>
            </View>
            <StatusPill
              label={kycCompletedCount === 4 ? 'FULL KYC READY' : `${kycPct}% DONE`}
              tone={kycCompletedCount === 4 ? 'success' : 'warning'}
            />
          </View>

          <View style={styles.track}>
            <View style={[styles.fill, { width: `${kycPct}%` }]} />
          </View>

          <Text style={styles.infoNote}>
            Complete all 4 verification steps to unlock instant zero-paperwork loan disbursal.
          </Text>
        </View>

        {items.map((item) => {
          const verified = item.status === 'VERIFIED';
          return (
            <TouchableOpacity key={item.key} style={styles.card} onPress={item.onPress}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: verified ? COLORS.successLight : COLORS.primaryLight },
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={22}
                    color={verified ? COLORS.success : COLORS.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSub}>{item.subtitle}</Text>
                </View>
              </View>

              <View style={styles.cardRight}>
                <StatusPill
                  label={verified ? 'VERIFIED' : 'START'}
                  tone={verified ? 'success' : 'primary'}
                />
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </View>
            </TouchableOpacity>
          );
        })}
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
  progressCard: {
    backgroundColor: COLORS.navy,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    ...SHADOWS.card,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  progressSub: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
  },
  track: {
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
    marginTop: SPACING.lg,
  },
  fill: {
    height: '100%',
    backgroundColor: COLORS.success,
    borderRadius: RADII.pill,
  },
  infoNote: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: SPACING.md,
    lineHeight: 17,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flex: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  cardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
