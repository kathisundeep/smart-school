import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';

// ============ CONSTANTS ============

const APP_VERSION = '1.0.0';
const BUILD_NUMBER = '2026.04.01';

// ============ COMPONENT ============

export default function Profile() {
  const router = useRouter();
  const { user, updateProfile } = useAuthStore();
  const { getLabel, toggleTheme, currentLanguage, setLanguage } = useConfigStore();
  const { theme, isDark } = useTheme();

  // Edit Profile modal state
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  // Change Password modal state
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Notification preferences
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // About modal state
  const [aboutModalVisible, setAboutModalVisible] = useState(false);

  if (!user) return null;

  const isStudentOrParent = user.role === 'student' || user.role === 'parent';

  // ---- Handlers ----

  const handleToggleTheme = () => {
    toggleTheme();
  };

  const handleLanguageChange = () => {
    const languages = ['en', 'hi', 'te'];
    const currentIndex = languages.indexOf(currentLanguage);
    const nextIndex = (currentIndex + 1) % languages.length;
    setLanguage(languages[nextIndex]);
  };

  const openEditModal = () => {
    setEditName(user.name || '');
    setEditPhone((user as any).phone || '');
    setEditModalVisible(true);
  };

  const handleSaveProfile = () => {
    if (!editName.trim()) {
      Alert.alert('Validation Error', 'Name cannot be empty.');
      return;
    }
    updateProfile({
      name: editName.trim(),
      ...(editPhone.trim() ? { phone: editPhone.trim() } as any : {}),
    });
    setEditModalVisible(false);
    Alert.alert('Success', 'Profile updated successfully.');
  };

  const openPasswordModal = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordModalVisible(true);
  };

  const handleChangePassword = () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Validation Error', 'All fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Validation Error', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation Error', 'New password and confirm password do not match.');
      return;
    }
    // In a real app this would call an API
    setPasswordModalVisible(false);
    Alert.alert('Success', 'Password changed successfully.');
  };

  const handlePrivacyPolicy = () => {
    Linking.openURL('https://smartschool.app/privacy');
  };

  const handleTermsOfService = () => {
    Linking.openURL('https://smartschool.app/terms');
  };

  const handleHelpSupport = () => {
    router.push('/(tabs)/support');
  };

  // ---- Section renderers ----

  const renderSectionHeader = (title: string) => (
    <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{title}</Text>
  );

  const renderInfoRow = (label: string, value: string | undefined | null) => {
    if (!value) return null;
    return (
      <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
        <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
      </View>
    );
  };

  const renderSettingRow = (
    label: string,
    rightElement: React.ReactNode,
    onPress?: () => void,
  ) => (
    <TouchableOpacity
      style={[styles.settingItem, { backgroundColor: theme.card }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
      {rightElement}
    </TouchableOpacity>
  );

  const renderLinkRow = (label: string, onPress: () => void) => (
    <TouchableOpacity
      style={[styles.settingItem, { backgroundColor: theme.card }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.chevron, { color: theme.textSecondary }]}>{'>'}</Text>
    </TouchableOpacity>
  );

  // ---- Modals ----

  const renderEditProfileModal = () => (
    <Modal
      visible={editModalVisible}
      animationType="slide"
      transparent
      onRequestClose={() => setEditModalVisible(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.card }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Profile</Text>

          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Name</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
            value={editName}
            onChangeText={setEditName}
            placeholder="Enter your name"
            placeholderTextColor={theme.textSecondary}
          />

          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Phone Number</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
            value={editPhone}
            onChangeText={setEditPhone}
            placeholder="Enter phone number"
            placeholderTextColor={theme.textSecondary}
            keyboardType="phone-pad"
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.border }]}
              onPress={() => setEditModalVisible(false)}
            >
              <Text style={[styles.modalButtonText, { color: theme.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.primary }]}
              onPress={handleSaveProfile}
            >
              <Text style={[styles.modalButtonText, { color: '#ffffff' }]}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderChangePasswordModal = () => (
    <Modal
      visible={passwordModalVisible}
      animationType="slide"
      transparent
      onRequestClose={() => setPasswordModalVisible(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.card }]}>
          <Text style={[styles.modalTitle, { color: theme.text }]}>Change Password</Text>

          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Current Password</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
            value={oldPassword}
            onChangeText={setOldPassword}
            placeholder="Enter current password"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
          />

          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>New Password</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Enter new password"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
          />

          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Confirm New Password</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Confirm new password"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.border }]}
              onPress={() => setPasswordModalVisible(false)}
            >
              <Text style={[styles.modalButtonText, { color: theme.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.primary }]}
              onPress={handleChangePassword}
            >
              <Text style={[styles.modalButtonText, { color: '#ffffff' }]}>Update</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderAboutModal = () => (
    <Modal
      visible={aboutModalVisible}
      animationType="fade"
      transparent
      onRequestClose={() => setAboutModalVisible(false)}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setAboutModalVisible(false)}
      >
        <View style={[styles.aboutContainer, { backgroundColor: theme.card }]}>
          <View style={[styles.aboutIcon, { backgroundColor: theme.primary }]}>
            <Text style={styles.aboutIconText}>SS</Text>
          </View>
          <Text style={[styles.aboutAppName, { color: theme.text }]}>Smart School</Text>
          <Text style={[styles.aboutVersion, { color: theme.textSecondary }]}>
            Version {APP_VERSION} (Build {BUILD_NUMBER})
          </Text>
          <View style={[styles.aboutDivider, { backgroundColor: theme.border }]} />
          <Text style={[styles.aboutCopyright, { color: theme.textSecondary }]}>
            &copy; 2026 Smart School. All rights reserved.
          </Text>
          <TouchableOpacity
            style={[styles.aboutCloseButton, { backgroundColor: theme.primary }]}
            onPress={() => setAboutModalVisible(false)}
          >
            <Text style={styles.aboutCloseText}>Close</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  // ---- Main Render ----

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={[styles.profileHeader, { backgroundColor: theme.card }]}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <Text style={styles.avatarText}>
              {user.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.userName, { color: theme.text }]}>
            {user.name}
          </Text>
          <Text style={[styles.userEmail, { color: theme.textSecondary }]}>
            {user.email}
          </Text>
          <View style={[styles.roleBadge, { backgroundColor: `${theme.primary}20` }]}>
            <Text style={[styles.userRole, { color: theme.primary }]}>
              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.editProfileButton, { borderColor: theme.primary }]}
            onPress={openEditModal}
          >
            <Text style={[styles.editProfileButtonText, { color: theme.primary }]}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Personal Information */}
        {renderSectionHeader('Personal Information')}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          {renderInfoRow('Email', user.email)}
          {renderInfoRow('Phone', (user as any).phone || 'Not set')}
          {renderInfoRow('School', user.schoolCode || 'DEMO2024')}
          {isStudentOrParent && renderInfoRow('Class / Section',
            user.grade && user.section
              ? `${user.grade} - ${user.section}`
              : user.grade || 'N/A'
          )}
        </View>

        {/* Academic Information (students & parents) */}
        {isStudentOrParent && (
          <>
            {renderSectionHeader('Academic Information')}
            <View style={[styles.card, { backgroundColor: theme.card }]}>
              {renderInfoRow('Roll Number', '—')}
              {renderInfoRow('Admission Number', `ADM-${user.id}`)}
              {renderInfoRow('Class Teacher', '—')}
              {renderInfoRow('Academic Year', '2025-2026')}
            </View>
          </>
        )}

        {/* Settings */}
        {renderSectionHeader('Settings')}
        <View style={styles.settingsSection}>
          {renderSettingRow(
            'Dark Mode',
            <Switch
              value={isDark}
              onValueChange={handleToggleTheme}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#ffffff"
            />,
          )}

          {renderSettingRow(
            'Language',
            <Text style={[styles.settingValue, { color: theme.textSecondary }]}>
              {currentLanguage === 'en' ? 'English' : currentLanguage === 'hi' ? 'Hindi' : 'Telugu'}
            </Text>,
            handleLanguageChange,
          )}

          {renderSettingRow(
            'Notifications',
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#ffffff"
            />,
          )}

          {renderSettingRow(
            'About / App Version',
            <Text style={[styles.settingValue, { color: theme.textSecondary }]}>v{APP_VERSION}</Text>,
            () => setAboutModalVisible(true),
          )}
        </View>

        {/* Quick Links */}
        {renderSectionHeader('Quick Links')}
        <View style={styles.settingsSection}>
          {renderLinkRow('Change Password', openPasswordModal)}
          {renderLinkRow('Help & Support', handleHelpSupport)}
          {renderLinkRow('Privacy Policy', handlePrivacyPolicy)}
          {renderLinkRow('Terms of Service', handleTermsOfService)}
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: '#FF3B30' }]}
          onPress={() => {
            Alert.alert(
              'Logout',
              'Are you sure you want to logout?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Logout',
                  style: 'destructive',
                  onPress: async () => {
                    const { logout } = useAuthStore.getState();
                    await logout();
                    router.replace('/');
                  },
                },
              ],
            );
          }}
          activeOpacity={0.7}
        >
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Modals */}
      {renderEditProfileModal()}
      {renderChangePasswordModal()}
      {renderAboutModal()}
    </SafeAreaView>
  );
}

// ============ STYLES ============

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // Profile Header
  profileHeader: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    marginBottom: 8,
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 16,
  },
  userRole: {
    fontSize: 14,
    fontWeight: '600',
  },
  editProfileButton: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  editProfileButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },

  // Section titles
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 4,
  },

  // Info card
  card: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoLabel: {
    fontSize: 14,
    flex: 1,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },

  // Settings
  settingsSection: {
    gap: 10,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingValue: {
    fontSize: 14,
  },
  chevron: {
    fontSize: 18,
    fontWeight: '600',
  },

  // Modal shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '88%',
    borderRadius: 18,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },

  // About modal
  aboutContainer: {
    width: '80%',
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
  },
  aboutIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  aboutIconText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  aboutAppName: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  aboutVersion: {
    fontSize: 14,
    marginBottom: 16,
  },
  aboutDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
    marginBottom: 12,
  },
  aboutCopyright: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },
  aboutCloseButton: {
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderRadius: 10,
  },
  aboutCloseText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },

  // Logout button
  logoutButton: {
    marginTop: 24,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Bottom spacer
  bottomSpacer: {
    height: 20,
  },
});
