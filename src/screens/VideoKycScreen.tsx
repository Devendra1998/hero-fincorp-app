import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { useApp } from '../context/AppContext';
import { StatusPill } from '../components/StatusPill';

const VKYC_CODE = '4829';

export const VideoKycScreen: React.FC = () => {
  const navigation = useNavigation();
  const { kyc, verifyVideoKyc } = useApp();
  const [permission, requestPermission] = useCameraPermissions();

  const [inCall, setInCall] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [checks, setChecks] = useState({
    faceVisible: true,
    panCardShown: false,
    codeRead: false,
  });

  useEffect(() => {
    if (!inCall) return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [inCall]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleStartCall = async () => {
    if (!permission?.granted) {
      await requestPermission();
    }
    setElapsedSeconds(0);
    setInCall(true);
  };

  const allChecksDone = checks.faceVisible && checks.panCardShown && checks.codeRead;

  const handleFinishVideoKyc = async () => {
    const sessionId = `VKYC-${Date.now().toString().slice(-6)}`;
    await verifyVideoKyc({
      sessionId,
      officerName: 'Ananya Sharma (HFC-204)',
      verificationCode: VKYC_CODE,
      durationSeconds: Math.max(5, elapsedSeconds),
    });
    setInCall(false);
    Alert.alert(
      'Video KYC Completed',
      `Session ${sessionId} approved by Hero FinCorp V-KYC Officer.`,
      [{ text: 'Done', onPress: () => navigation.goBack() }]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Video KYC (V-KYC)</Text>
        <StatusPill
          label={kyc.video.status === 'VERIFIED' ? 'VERIFIED' : inCall ? 'LIVE' : 'READY'}
          tone={kyc.video.status === 'VERIFIED' ? 'success' : inCall ? 'danger' : 'info'}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!inCall ? (
          <View style={styles.preCallCard}>
            <View style={styles.iconCircle}>
              <Ionicons name="videocam" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.title}>Live Video KYC with Officer</Text>
            <Text style={styles.desc}>
              Connect on a short 60-second video call to verify your identity & original PAN card.
            </Text>

            <View style={styles.checklistBox}>
              <Text style={styles.checkHeading}>Keep these ready before starting:</Text>
              {[
                'Original PAN Card (not photocopy)',
                'Well-lit quiet room & clear front camera',
                'Read aloud the 4-digit OTP code shown on screen',
              ].map((item) => (
                <View key={item} style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                  <Text style={styles.bulletText}>{item}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.startBtn} onPress={handleStartCall}>
              <Ionicons name="videocam-outline" size={20} color={COLORS.white} />
              <Text style={styles.startBtnText}>Start Video KYC Session</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.callContainer}>
            {/* Video Feed */}
            <View style={styles.videoFrame}>
              {permission?.granted ? (
                <CameraView style={styles.camera} facing="front" />
              ) : (
                <View style={styles.simFeed}>
                  <Ionicons name="person-circle-outline" size={64} color="#94A3B8" />
                  <Text style={styles.simFeedText}>
                    Camera Preview Unavailable (Dev Simulation Active)
                  </Text>
                </View>
              )}

              {/* Agent Picture-in-Picture Badge */}
              <View style={styles.agentPip}>
                <View style={styles.agentAvatar}>
                  <Ionicons name="headset" size={18} color={COLORS.white} />
                </View>
                <View>
                  <Text style={styles.agentName}>Ananya Sharma</Text>
                  <Text style={styles.agentRole}>HFC V-KYC Officer</Text>
                </View>
              </View>

              {/* Recording Timer */}
              <View style={styles.recPill}>
                <View style={styles.recDot} />
                <Text style={styles.recText}>REC {formatTimer(elapsedSeconds)}</Text>
              </View>
            </View>

            {/* Live Verification Steps */}
            <View style={styles.stepsCard}>
              <Text style={styles.stepsTitle}>Complete Live Officer Prompts</Text>
              <Text style={styles.otpPrompt}>
                Speak Verification Code: <Text style={styles.otpCode}>{VKYC_CODE}</Text>
              </Text>

              {[
                {
                  key: 'faceVisible' as const,
                  label: '1. Face clearly visible in camera frame',
                },
                {
                  key: 'panCardShown' as const,
                  label: '2. Show original PAN Card to camera (Tap to confirm)',
                },
                {
                  key: 'codeRead' as const,
                  label: `3. Spoken verification code "${VKYC_CODE}" (Tap to confirm)`,
                },
              ].map((step) => {
                const checked = checks[step.key];
                return (
                  <TouchableOpacity
                    key={step.key}
                    style={[styles.stepItem, checked && styles.stepItemDone]}
                    onPress={() =>
                      setChecks((prev) => ({ ...prev, [step.key]: !prev[step.key] }))
                    }
                  >
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={checked ? COLORS.success : COLORS.textMuted}
                    />
                    <Text style={styles.stepLabel}>{step.label}</Text>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.callActions}>
                <TouchableOpacity
                  style={styles.endCallBtn}
                  onPress={() => setInCall(false)}
                >
                  <Text style={styles.endCallText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.completeBtn, !allChecksDone && styles.disabledBtn]}
                  onPress={handleFinishVideoKyc}
                  disabled={!allChecksDone}
                >
                  <Text style={styles.completeBtnText}>Complete Video KYC</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  preCallCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  checklistBox: {
    width: '100%',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginTop: SPACING.lg,
    gap: 8,
  },
  checkHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bulletText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  startBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    marginTop: SPACING.xl,
  },
  startBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  callContainer: {
    gap: SPACING.md,
  },
  videoFrame: {
    height: 290,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    position: 'relative',
    ...SHADOWS.card,
  },
  camera: {
    flex: 1,
  },
  simFeed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  simFeedText: {
    color: '#CBD5E1',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  agentPip: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.md,
  },
  agentAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentName: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  agentRole: {
    color: '#CBD5E1',
    fontSize: 10,
  },
  recPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  recDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },
  recText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  stepsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  stepsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  otpPrompt: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  otpCode: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepItemDone: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.successLight,
  },
  stepLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  callActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  endCallBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  endCallText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  completeBtn: {
    flex: 1,
    backgroundColor: COLORS.success,
    borderRadius: RADII.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  disabledBtn: {
    opacity: 0.45,
  },
  completeBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
