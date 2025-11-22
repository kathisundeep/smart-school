import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { authService } from '@/services/authService';

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore(state => state.login);
  const { error, clearError, isLoading } = useAuthStore();
  const { getLabel, isDarkMode } = useConfigStore();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [showBiometric, setShowBiometric] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await login(email, password, schoolCode);
      
      // Check if biometrics can be setup
      const canUseBiometrics = await authService.isBiometricsEnabled(email);
      if (!canUseBiometrics) {
        setShowBiometric(true);
      }
      
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/');
    } catch (error: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Login Failed', error.message);
    }
  };

  const handleBiometricLogin = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter email first');
      return;
    }

    try {
      await authService.loginWithBiometrics(email);
      // await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/');
    } catch (error: any) {
      // await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Biometric Login Failed', error.message);
    }
  };

  const setupBiometrics = async () => {
    try {
      await authService.setupBiometrics(email, password);
      // await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Biometric authentication setup successfully!');
      setShowBiometric(false);
    } catch (error: any) {
      Alert.alert('Setup Failed', error.message);
    }
  };

  const theme = {
    background: isDarkMode ? '#111827' : '#f8fafc',
    card: isDarkMode ? '#1f2937' : '#ffffff',
    text: isDarkMode ? '#f9fafb' : '#1f2937',
    textSecondary: isDarkMode ? '#9ca3af' : '#6b7280',
    primary: '#2563eb',
    border: isDarkMode ? '#374151' : '#e5e7eb',
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        {/* School Logo */}
        <View style={styles.logoContainer}>
          <View style={[styles.logoPlaceholder, { backgroundColor: theme.primary }]}>
            <Text style={styles.logoText}>📚</Text>
          </View>
          <Text style={[styles.title, { color: theme.text }]}>Smart School</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Welcome back! Please sign in to continue.
          </Text>
        </View>

        {/* Login Form */}
        <View style={[styles.formContainer, { backgroundColor: theme.card }]}>
          <View style={styles.form}>
            <TextInput
              style={[styles.input, { 
                backgroundColor: theme.background,
                borderColor: theme.border,
                color: theme.text
              }]}
              placeholder="Email"
              placeholderTextColor={theme.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <TextInput
              style={[styles.input, { 
                backgroundColor: theme.background,
                borderColor: theme.border,
                color: theme.text
              }]}
              placeholder="Password"
              placeholderTextColor={theme.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TextInput
              style={[styles.input, { 
                backgroundColor: theme.background,
                borderColor: theme.border,
                color: theme.text
              }]}
              placeholder="School Code (Optional)"
              placeholderTextColor={theme.textSecondary}
              value={schoolCode}
              onChangeText={setSchoolCode}
              autoCapitalize="none"
            />

            {error && (
              <Text style={styles.errorText}>{error}</Text>
            )}

            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: theme.primary }]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <Text style={styles.loginButtonText}>
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.biometricButton, { borderColor: theme.primary }]}
              onPress={handleBiometricLogin}
            >
              <Text style={[styles.biometricButtonText, { color: theme.primary }]}>
                🔐 Use Biometric Login
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.forgotButton}
              onPress={() => router.push('/forgot-password')}
            >
              <Text style={[styles.forgotButtonText, { color: theme.primary }]}>
                Forgot Password?
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Biometric Setup Modal */}
        {showBiometric && (
          <BlurView intensity={50} style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Setup Biometric Login
              </Text>
              <Text style={[styles.modalText, { color: theme.textSecondary }]}>
                Would you like to enable biometric authentication for faster login?
              </Text>
              
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: theme.primary }]}
                  onPress={setupBiometrics}
                >
                  <Text style={styles.modalButtonText}>Enable</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.modalButtonSecondary, { borderColor: theme.border }]}
                  onPress={() => setShowBiometric(false)}
                >
                  <Text style={[styles.modalButtonTextSecondary, { color: theme.text }]}>
                    Maybe Later
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </BlurView>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  formContainer: {
    borderRadius: 24,
    padding: 24,
    overflow: 'hidden',
  },
  form: {
    gap: 16,
  },
  input: {
    height: 56,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  loginButton: {
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  biometricButton: {
    height: 56,
    borderWidth: 1.5,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  biometricButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  forgotButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  forgotButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  errorText: {
    color: '#ef4444',
    textAlign: 'center',
    fontSize: 14,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    margin: 20,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  modalButtonSecondary: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalButtonTextSecondary: {
    fontWeight: '500',
  },
});