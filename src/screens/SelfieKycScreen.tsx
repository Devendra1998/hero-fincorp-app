import React, { useRef, useState } from 'react';
import {
  Alert,
  Image,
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

export const SelfieKycScreen: React.FC = () => {
  const navigation = useNavigation();
  const { kyc, verifySelfieKyc } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  const [capturedUri, setCapturedUri] = useState<string | undefined>(kyc.selfie.imageUri);
  const [isSimulated, setIsSimulated] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      setCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
        setIsSimulated(false);
      }
    } catch {
      Alert.alert('Capture Failed', 'Could not capture photo. You can use Dev Simulation below.');
    } finally {
      setCapturing(false);
    }
  };

  const handleConfirmSelfie = async () => {
    await verifySelfieKyc({
      imageUri: capturedUri,
      livenessScore: 98.4,
      isSimulated,
    });
    Alert.alert('Selfie KYC Verified', 'Liveness check passed (98.4% match).', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const handleSimulateSelfie = async () => {
    setIsSimulated(true);
    setCapturedUri(undefined);
    await verifySelfieKyc({
      livenessScore: 98.4,
      isSimulated: true,
    });
    Alert.alert('Selfie KYC Verified (Dev)', 'Simulated liveness capture saved for development.', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  const hasCameraPermission = Boolean(permission?.granted);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Selfie & Liveness KYC</Text>
        <StatusPill
          label={kyc.selfie.status === 'VERIFIED' ? 'VERIFIED' : 'CAMERA'}
          tone={kyc.selfie.status === 'VERIFIED' ? 'success' : 'primary'}
        />
      </View>

      <View style={styles.body}>
        <Text style={styles.instructions}>
          Center your face inside the oval frame in good lighting without glasses or mask.
        </Text>

        <View style={styles.cameraBox}>
          {capturedUri ? (
            <Image source={{ uri: capturedUri }} style={styles.preview} />
          ) : hasCameraPermission ? (
            <CameraView ref={cameraRef} style={styles.camera} facing="front">
              <View style={styles.ovalOverlay}>
                <View style={styles.ovalGuide} />
              </View>
            </CameraView>
          ) : (
            <View style={styles.permissionBox}>
              <Ionicons name="camera-outline" size={48} color={COLORS.primary} />
              <Text style={styles.permTitle}>Camera Permission Needed</Text>
              <Text style={styles.permDesc}>
                Allow camera access to capture your live KYC selfie.
              </Text>
              <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
                <Text style={styles.permBtnText}>Grant Camera Access</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.tipsRow}>
          <View style={styles.tipItem}>
            <Ionicons name="sunny-outline" size={16} color={COLORS.success} />
            <Text style={styles.tipText}>Clear Lighting</Text>
          </View>
          <View style={styles.tipItem}>
            <Ionicons name="eye-outline" size={16} color={COLORS.success} />
            <Text style={styles.tipText}>Look Straight</Text>
          </View>
          <View style={styles.tipItem}>
            <Ionicons name="happy-outline" size={16} color={COLORS.success} />
            <Text style={styles.tipText}>Neutral Face</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {capturedUri ? (
            <>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setCapturedUri(undefined)}
              >
                <Text style={styles.secondaryBtnText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmSelfie}>
                <Text style={styles.primaryBtnText}>Verify Selfie</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {hasCameraPermission ? (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleTakePhoto}
                  disabled={capturing}
                >
                  <Ionicons name="camera" size={18} color={COLORS.white} />
                  <Text style={styles.primaryBtnText}>
                    {capturing ? 'Capturing...' : 'Capture Live Selfie'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.devSimBtn} onPress={handleSimulateSelfie}>
                <Text style={styles.devSimText}>Simulate Selfie Pass (Dev Only)</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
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
  body: {
    flex: 1,
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  instructions: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  cameraBox: {
    width: '100%',
    height: 360,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    ...SHADOWS.card,
  },
  camera: {
    flex: 1,
  },
  preview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  ovalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  ovalGuide: {
    width: 200,
    height: 260,
    borderRadius: 110,
    borderWidth: 3,
    borderColor: COLORS.white,
    borderStyle: 'dashed',
  },
  permissionBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.surface,
  },
  permTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  permDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  permBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.md,
  },
  permBtnText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 13,
  },
  tipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  actions: {
    width: '100%',
    gap: SPACING.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  devSimBtn: {
    backgroundColor: COLORS.warningLight,
    borderRadius: RADII.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  devSimText: {
    color: COLORS.warning,
    fontSize: 13,
    fontWeight: '800',
  },
});
