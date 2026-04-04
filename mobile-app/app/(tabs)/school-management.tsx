import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MOCK_SCHOOLS, SchoolSubscription } from '@/services/mockAuthService';

const PLAN_COLORS: Record<string, { bg: string; text: string }> = {
  basic: { bg: '#9CA3AF', text: '#FFFFFF' },
  standard: { bg: '#3B82F6', text: '#FFFFFF' },
  premium: { bg: '#8B5CF6', text: '#FFFFFF' },
  enterprise: { bg: '#F59E0B', text: '#FFFFFF' },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  active: { bg: '#10B981', text: '#FFFFFF' },
  inactive: { bg: '#EF4444', text: '#FFFFFF' },
  expired: { bg: '#F97316', text: '#FFFFFF' },
  trial: { bg: '#3B82F6', text: '#FFFFFF' },
};

const PLAN_OPTIONS: SchoolSubscription['plan'][] = ['basic', 'standard', 'premium', 'enterprise'];

const PLAN_FEES: Record<string, number> = {
  basic: 8000,
  standard: 15000,
  premium: 25000,
  enterprise: 50000,
};

interface NewSchoolForm {
  schoolName: string;
  schoolCode: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  plan: SchoolSubscription['plan'];
}

const EMPTY_FORM: NewSchoolForm = {
  schoolName: '',
  schoolCode: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
  plan: 'basic',
};

export default function SchoolManagement() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [schools, setSchools] = useState<SchoolSubscription[]>([...MOCK_SCHOOLS]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPlansModal, setShowPlansModal] = useState(false);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [form, setForm] = useState<NewSchoolForm>({ ...EMPTY_FORM });
  const params = useLocalSearchParams<{ filter?: string; action?: string }>();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Plans modal state
  const [planFees, setPlanFees] = useState<Record<string, number>>({ ...PLAN_FEES });
  const [editingPlan, setEditingPlan] = useState<string | null>(null);
  const [editFeeValue, setEditFeeValue] = useState('');

  // Notify modal state
  const NOTIFICATION_TYPES = ['Terms Update', 'Subscription Renewal', 'Activation', 'Deactivation', 'General'] as const;
  const [notifyType, setNotifyType] = useState<string>('General');
  const [notifySelectedSchools, setNotifySelectedSchools] = useState<number[]>([]);
  const [notifySubject, setNotifySubject] = useState('');
  const [notifyMessage, setNotifyMessage] = useState('');

  // Apply filter from navigation params
  useEffect(() => {
    if (params.filter && ['all', 'active', 'inactive', 'expired', 'trial'].includes(params.filter)) {
      setStatusFilter(params.filter);
    }
  }, [params.filter]);

  // Handle action param from navigation
  useEffect(() => {
    if (params.action === 'add') {
      setShowAddModal(true);
    } else if (params.action === 'plans') {
      setShowPlansModal(true);
    } else if (params.action === 'notify') {
      setShowNotifyModal(true);
    }
  }, [params.action]);

  // Access check
  if (user?.role !== 'super_admin') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
        <View style={styles.restrictedContainer}>
          <Text style={[styles.restrictedIcon]}>🔒</Text>
          <Text style={[styles.restrictedTitle, { color: theme.text }]}>Access Restricted</Text>
          <Text style={[styles.restrictedMessage, { color: theme.textSecondary }]}>
            This screen is only available to Super Admins.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Computed stats
  const stats = useMemo(() => {
    const totalSchools = schools.length;
    const totalStudents = schools.reduce((sum, s) => sum + s.studentsCount, 0);
    const activeSubscriptions = schools.filter((s) => s.status === 'active').length;
    const monthlyRevenue = schools
      .filter((s) => s.status === 'active')
      .reduce((sum, s) => sum + s.monthlyFee, 0);
    return { totalSchools, totalStudents, activeSubscriptions, monthlyRevenue };
  }, [schools]);

  // Filtered schools
  const filteredSchools = useMemo(() => {
    let result = schools;
    if (statusFilter !== 'all') {
      result = result.filter((s) => s.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((s) => s.schoolName.toLowerCase().includes(q));
    }
    return result;
  }, [schools, searchQuery, statusFilter]);

  const filterCounts = useMemo(() => ({
    all: schools.length,
    active: schools.filter(s => s.status === 'active').length,
    inactive: schools.filter(s => s.status === 'inactive').length,
    expired: schools.filter(s => s.status === 'expired').length,
    trial: schools.filter(s => s.status === 'trial').length,
  }), [schools]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setSchools([...MOCK_SCHOOLS]);
      setRefreshing(false);
    }, 600);
  };

  const handleToggleStatus = (school: SchoolSubscription) => {
    const isActive = school.status === 'active';
    const action = isActive ? 'Deactivate' : 'Activate';
    Alert.alert(
      `${action} School`,
      `Are you sure you want to ${action.toLowerCase()} "${school.schoolName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action,
          style: isActive ? 'destructive' : 'default',
          onPress: () => {
            setSchools((prev) =>
              prev.map((s) =>
                s.id === school.id
                  ? { ...s, status: isActive ? 'inactive' : 'active' }
                  : s
              )
            );
          },
        },
      ]
    );
  };

  const handleAddSchool = () => {
    if (!form.schoolName.trim()) {
      Alert.alert('Validation', 'School Name is required.');
      return;
    }
    if (!form.schoolCode.trim()) {
      Alert.alert('Validation', 'School Code is required.');
      return;
    }
    if (!form.contactEmail.trim()) {
      Alert.alert('Validation', 'Contact Email is required.');
      return;
    }

    const dbName = 'db_' + form.schoolName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_+$/, '');
    const maxId = schools.reduce((max, s) => Math.max(max, s.id), 0);
    const maxTenant = schools.reduce((max, s) => Math.max(max, s.tenantId), 0);
    const today = new Date().toISOString().split('T')[0];
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);

    const newSchool: SchoolSubscription = {
      id: maxId + 1,
      schoolName: form.schoolName.trim(),
      schoolCode: form.schoolCode.trim().toUpperCase(),
      tenantId: maxTenant + 1,
      plan: form.plan,
      status: 'active',
      studentsCount: 0,
      teachersCount: 0,
      startDate: today,
      expiryDate: expiryDate.toISOString().split('T')[0],
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      address: form.address.trim(),
      monthlyFee: PLAN_FEES[form.plan] || 8000,
      dbName,
    };

    setSchools((prev) => [newSchool, ...prev]);
    setForm({ ...EMPTY_FORM });
    setShowAddModal(false);
    Alert.alert('School Created!', `Database '${dbName}' has been provisioned.`);
  };

  // Plans modal helpers
  const PLAN_FEATURES: Record<string, string[]> = {
    basic: ['Up to 500 students', 'Email support', 'Basic reports'],
    standard: ['Up to 1500 students', 'Priority support', 'Advanced reports', 'SMS notifications'],
    premium: ['Up to 5000 students', '24/7 support', 'Custom reports', 'SMS + Push notifications', 'API access'],
    enterprise: ['Unlimited students', 'Dedicated support', 'White-label', 'All features'],
  };

  const handleEditPlanFee = (plan: string) => {
    setEditingPlan(plan);
    setEditFeeValue(String(planFees[plan]));
  };

  const handleSavePlanFee = (plan: string) => {
    const newFee = parseInt(editFeeValue, 10);
    if (isNaN(newFee) || newFee <= 0) {
      Alert.alert('Invalid', 'Please enter a valid fee amount.');
      return;
    }
    setPlanFees((prev) => ({ ...prev, [plan]: newFee }));
    setEditingPlan(null);
  };

  // Notify modal helpers
  const handleToggleSchoolSelection = (schoolId: number) => {
    setNotifySelectedSchools((prev) =>
      prev.includes(schoolId) ? prev.filter((id) => id !== schoolId) : [...prev, schoolId]
    );
  };

  const handleSelectAllSchools = () => {
    if (notifySelectedSchools.length === schools.length) {
      setNotifySelectedSchools([]);
    } else {
      setNotifySelectedSchools(schools.map((s) => s.id));
    }
  };

  const handleSendNotification = () => {
    if (notifySelectedSchools.length === 0) {
      Alert.alert('Validation', 'Please select at least one school.');
      return;
    }
    if (!notifySubject.trim()) {
      Alert.alert('Validation', 'Subject is required.');
      return;
    }
    if (!notifyMessage.trim()) {
      Alert.alert('Validation', 'Message is required.');
      return;
    }
    Alert.alert('Success', `Notification sent to ${notifySelectedSchools.length} schools`);
    setShowNotifyModal(false);
    setNotifyType('General');
    setNotifySelectedSchools([]);
    setNotifySubject('');
    setNotifyMessage('');
  };

  const formatCurrency = (amount: number) => {
    return '\u20B9' + amount.toLocaleString('en-IN');
  };

  const renderStatCard = (label: string, value: string, icon: string, color: string) => (
    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]} key={label}>
      <Text style={[styles.statIcon]}>{icon}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );

  const renderBadge = (text: string, colorMap: Record<string, { bg: string; text: string }>, key: string) => {
    const colors = colorMap[key] || { bg: '#6B7280', text: '#FFFFFF' };
    return (
      <View style={[styles.badge, { backgroundColor: colors.bg }]}>
        <Text style={[styles.badgeText, { color: colors.text }]}>{text}</Text>
      </View>
    );
  };

  const renderSchoolCard = (school: SchoolSubscription) => {
    const isActive = school.status === 'active';

    return (
      <View
        key={school.id}
        style={[styles.schoolCard, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        {/* Header */}
        <View style={styles.schoolCardHeader}>
          <View style={styles.schoolCardTitleRow}>
            <Text style={[styles.schoolName, { color: theme.text }]} numberOfLines={1}>
              {school.schoolName}
            </Text>
          </View>
          <View style={styles.badgeRow}>
            {renderBadge(school.plan.toUpperCase(), PLAN_COLORS, school.plan)}
            <View style={{ width: 6 }} />
            {renderBadge(school.status.toUpperCase(), STATUS_COLORS, school.status)}
          </View>
        </View>

        {/* Details */}
        <View style={styles.schoolDetails}>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Code:</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>{school.schoolCode}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Address:</Text>
            <Text style={[styles.detailValue, { color: theme.text }]} numberOfLines={1}>
              {school.address}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Students:</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>
              {school.studentsCount.toLocaleString()}
            </Text>
            <View style={{ width: 16 }} />
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Teachers:</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>{school.teachersCount}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Subscription:</Text>
            <Text style={[styles.detailValue, { color: theme.text }]}>
              {school.startDate} → {school.expiryDate}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Monthly Fee:</Text>
            <Text style={[styles.detailValueBold, { color: theme.primary }]}>
              {formatCurrency(school.monthlyFee)}
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.schoolCardFooter}>
          <Text style={[styles.dbNameText, { color: theme.textSecondary }]}>
            DB: {school.dbName}
          </Text>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              { backgroundColor: isActive ? '#FEE2E2' : '#D1FAE5' },
            ]}
            onPress={() => handleToggleStatus(school)}
          >
            <Text
              style={[
                styles.toggleButtonText,
                { color: isActive ? '#DC2626' : '#059669' },
              ]}
            >
              {isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={['top', 'left', 'right']}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: theme.text }]}>School Management</Text>
          <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
            Super Admin Console
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowAddModal(true)}
        >
          <Text style={styles.addButtonText}>+ Add School</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Stats */}
        <View style={styles.statsGrid}>
          {renderStatCard('Total Schools', String(stats.totalSchools), '🏫', theme.primary)}
          {renderStatCard('Total Students', stats.totalStudents.toLocaleString(), '🎓', '#8B5CF6')}
          {renderStatCard('Active Subs', String(stats.activeSubscriptions), '✅', '#10B981')}
          {renderStatCard('Monthly Revenue', formatCurrency(stats.monthlyRevenue), '💰', '#F59E0B')}
        </View>

        {/* Search */}
        <View style={[styles.searchContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search schools by name..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={[styles.clearSearch, { color: theme.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {(['all', 'active', 'inactive', 'expired', 'trial'] as const).map((f) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterChip,
                { borderColor: theme.border },
                statusFilter === f && { backgroundColor: theme.primary, borderColor: theme.primary },
              ]}
              onPress={() => setStatusFilter(f)}
            >
              <Text style={[
                styles.filterChipText,
                { color: statusFilter === f ? '#fff' : theme.text },
              ]}>
                {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)} ({filterCounts[f]})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* School List */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {statusFilter === 'all' ? 'All Schools' : `${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Schools`} ({filteredSchools.length})
        </Text>

        {filteredSchools.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.emptyIcon]}>🏫</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {searchQuery ? 'No schools match your search.' : 'No schools found.'}
            </Text>
          </View>
        ) : (
          filteredSchools.map(renderSchoolCard)
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Subscription Plans Modal */}
      <Modal visible={showPlansModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
          <View style={[styles.modalSheetHeader, { borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => { setShowPlansModal(false); setEditingPlan(null); }} style={styles.backButton}>
              <Text style={[styles.backArrow, { color: theme.primary }]}>{'<'} Back</Text>
            </TouchableOpacity>
            <Text style={[styles.modalSheetTitle, { color: theme.text }]}>Subscription Plans</Text>
            <View style={{ width: 60 }} />
          </View>
          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {PLAN_OPTIONS.map((plan) => {
              const colors = PLAN_COLORS[plan];
              const features = PLAN_FEATURES[plan];
              const isEditing = editingPlan === plan;
              return (
                <View key={plan} style={[styles.planCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <View style={styles.planCardHeader}>
                    <View style={[styles.planBadgeLarge, { backgroundColor: colors.bg }]}>
                      <Text style={[styles.planBadgeLargeText, { color: colors.text }]}>
                        {plan.charAt(0).toUpperCase() + plan.slice(1)}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => isEditing ? handleSavePlanFee(plan) : handleEditPlanFee(plan)}>
                      <Text style={[styles.editButtonText, { color: theme.primary }]}>
                        {isEditing ? 'Save' : 'Edit'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {isEditing ? (
                    <View style={styles.editFeeRow}>
                      <Text style={[styles.feeLabel, { color: theme.textSecondary }]}>{'\u20B9'}</Text>
                      <TextInput
                        style={[styles.feeInput, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                        value={editFeeValue}
                        onChangeText={setEditFeeValue}
                        keyboardType="numeric"
                        autoFocus
                      />
                      <Text style={[styles.feeLabel, { color: theme.textSecondary }]}>/mo</Text>
                    </View>
                  ) : (
                    <Text style={[styles.planFee, { color: theme.primary }]}>
                      {formatCurrency(planFees[plan])}/mo
                    </Text>
                  )}
                  <View style={styles.featuresList}>
                    {features.map((feature, idx) => (
                      <Text key={idx} style={[styles.featureItem, { color: theme.text }]}>
                        {'\u2022'} {feature}
                      </Text>
                    ))}
                  </View>
                </View>
              );
            })}
            <TouchableOpacity
              style={[styles.addPlanButton, { borderColor: theme.border }]}
              onPress={() => Alert.alert('Coming soon', 'Custom plan creation will be available in a future update.')}
            >
              <Text style={[styles.addPlanButtonText, { color: theme.primary }]}>+ Add Plan</Text>
            </TouchableOpacity>
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Send Notification Modal */}
      <Modal visible={showNotifyModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top', 'left', 'right']}>
          <View style={[styles.modalSheetHeader, { borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={() => { setShowNotifyModal(false); setNotifyType('General'); setNotifySelectedSchools([]); setNotifySubject(''); setNotifyMessage(''); }} style={styles.backButton}>
              <Text style={[styles.backArrow, { color: theme.primary }]}>{'<'} Back</Text>
            </TouchableOpacity>
            <Text style={[styles.modalSheetTitle, { color: theme.text }]}>Send Notification</Text>
            <View style={{ width: 60 }} />
          </View>
          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Notification Type */}
            <Text style={[styles.formLabel, { color: theme.text }]}>Notification Type</Text>
            <View style={styles.notifyChipsRow}>
              {NOTIFICATION_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.notifyChip,
                    { borderColor: theme.border },
                    notifyType === type && { backgroundColor: theme.primary, borderColor: theme.primary },
                  ]}
                  onPress={() => setNotifyType(type)}
                >
                  <Text style={[styles.notifyChipText, { color: notifyType === type ? '#fff' : theme.text }]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* School Selector */}
            <Text style={[styles.formLabel, { color: theme.text, marginTop: 16 }]}>Select Schools</Text>
            <TouchableOpacity
              style={[styles.selectAllRow, { borderColor: theme.border, backgroundColor: theme.card }]}
              onPress={handleSelectAllSchools}
            >
              <View style={[styles.checkbox, notifySelectedSchools.length === schools.length && { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                {notifySelectedSchools.length === schools.length && <Text style={styles.checkmark}>{'\u2713'}</Text>}
              </View>
              <Text style={[styles.selectAllText, { color: theme.text }]}>Select All ({schools.length})</Text>
            </TouchableOpacity>
            <View style={[styles.schoolSelectList, { borderColor: theme.border, backgroundColor: theme.card }]}>
              {schools.map((school) => {
                const isSelected = notifySelectedSchools.includes(school.id);
                return (
                  <TouchableOpacity
                    key={school.id}
                    style={[styles.schoolSelectItem, { borderBottomColor: theme.border }]}
                    onPress={() => handleToggleSchoolSelection(school.id)}
                  >
                    <View style={[styles.checkbox, isSelected && { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                      {isSelected && <Text style={styles.checkmark}>{'\u2713'}</Text>}
                    </View>
                    <Text style={[styles.schoolSelectName, { color: theme.text }]} numberOfLines={1}>
                      {school.schoolName}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: STATUS_COLORS[school.status]?.bg || '#6B7280' }]}>
                      <Text style={[styles.badgeText, { color: '#FFFFFF' }]}>{school.status.toUpperCase()}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Subject */}
            <Text style={[styles.formLabel, { color: theme.text, marginTop: 16 }]}>Subject</Text>
            <TextInput
              style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              placeholder="Notification subject"
              placeholderTextColor={theme.textSecondary}
              value={notifySubject}
              onChangeText={setNotifySubject}
            />

            {/* Message */}
            <Text style={[styles.formLabel, { color: theme.text, marginTop: 12 }]}>Message</Text>
            <TextInput
              style={[styles.formInput, styles.messageInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
              placeholder="Type your notification message..."
              placeholderTextColor={theme.textSecondary}
              value={notifyMessage}
              onChangeText={setNotifyMessage}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />

            {/* Send Button */}
            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: theme.primary }]}
              onPress={handleSendNotification}
            >
              <Text style={styles.sendButtonText}>Send Notification</Text>
            </TouchableOpacity>
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add School Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>Add New School</Text>
                <TouchableOpacity onPress={() => { setShowAddModal(false); setForm({ ...EMPTY_FORM }); }}>
                  <Text style={[styles.modalClose, { color: theme.textSecondary }]}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Form Fields */}
              <Text style={[styles.formLabel, { color: theme.text }]}>School Name *</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder="e.g. Springfield High School"
                placeholderTextColor={theme.textSecondary}
                value={form.schoolName}
                onChangeText={(v) => setForm((p) => ({ ...p, schoolName: v }))}
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>School Code *</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder="e.g. SHS001"
                placeholderTextColor={theme.textSecondary}
                value={form.schoolCode}
                onChangeText={(v) => setForm((p) => ({ ...p, schoolCode: v }))}
                autoCapitalize="characters"
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>Contact Email *</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder="admin@school.com"
                placeholderTextColor={theme.textSecondary}
                value={form.contactEmail}
                onChangeText={(v) => setForm((p) => ({ ...p, contactEmail: v }))}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>Contact Phone</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder="+91 9876543210"
                placeholderTextColor={theme.textSecondary}
                value={form.contactPhone}
                onChangeText={(v) => setForm((p) => ({ ...p, contactPhone: v }))}
                keyboardType="phone-pad"
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>Address</Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
                placeholder="City, State"
                placeholderTextColor={theme.textSecondary}
                value={form.address}
                onChangeText={(v) => setForm((p) => ({ ...p, address: v }))}
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>Plan</Text>
              <View style={styles.planChipsRow}>
                {PLAN_OPTIONS.map((plan) => {
                  const selected = form.plan === plan;
                  const colors = PLAN_COLORS[plan];
                  return (
                    <TouchableOpacity
                      key={plan}
                      style={[
                        styles.planChip,
                        {
                          backgroundColor: selected ? colors.bg : theme.card,
                          borderColor: selected ? colors.bg : theme.border,
                        },
                      ]}
                      onPress={() => setForm((p) => ({ ...p, plan }))}
                    >
                      <Text
                        style={[
                          styles.planChipText,
                          { color: selected ? colors.text : theme.text },
                        ]}
                      >
                        {plan.charAt(0).toUpperCase() + plan.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.planFeeHint, { color: theme.textSecondary }]}>
                Monthly Fee: {formatCurrency(PLAN_FEES[form.plan])}
              </Text>

              {/* Action Buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                  onPress={() => { setShowAddModal(false); setForm({ ...EMPTY_FORM }); }}
                >
                  <Text style={[styles.modalCancelText, { color: theme.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSubmitBtn, { backgroundColor: theme.primary }]}
                  onPress={handleAddSchool}
                >
                  <Text style={styles.modalSubmitText}>Create School</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Access Restricted
  restrictedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  restrictedIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  restrictedTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  restrictedMessage: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  addButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // ScrollView
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  // Stats
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 16,
    height: 44,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    height: 44,
  },
  clearSearch: {
    fontSize: 18,
    paddingLeft: 8,
  },
  // Section
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  // Empty
  emptyState: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 15,
    textAlign: 'center',
  },
  // School Card
  schoolCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  schoolCardHeader: {
    marginBottom: 12,
  },
  schoolCardTitleRow: {
    marginBottom: 8,
  },
  schoolName: {
    fontSize: 17,
    fontWeight: '700',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  // Details
  schoolDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '500',
    width: 90,
  },
  detailValue: {
    fontSize: 13,
    flex: 1,
  },
  detailValueBold: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  // Footer
  schoolCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
  },
  dbNameText: {
    fontSize: 11,
    fontFamily: 'monospace',
  },
  toggleButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  toggleButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    padding: 20,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalClose: {
    fontSize: 22,
    padding: 4,
  },
  // Form
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  planChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  planChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  planChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  planFeeHint: {
    fontSize: 13,
    marginTop: 10,
    fontStyle: 'italic',
  },
  // Modal Actions
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Sheet Modal Header
  modalSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalSheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    flex: 1,
  },
  backButton: {
    width: 60,
  },
  backArrow: {
    fontSize: 16,
    fontWeight: '600',
  },
  // Plan Card
  planCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  planBadgeLarge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 8,
  },
  planBadgeLargeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  planFee: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  editFeeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  feeLabel: {
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: 4,
  },
  feeInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 18,
    fontWeight: '700',
    minWidth: 120,
  },
  featuresList: {
    marginTop: 4,
  },
  featureItem: {
    fontSize: 14,
    lineHeight: 24,
  },
  addPlanButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  addPlanButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  // Notify Modal
  notifyChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  notifyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  notifyChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  selectAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  selectAllText: {
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 10,
  },
  schoolSelectList: {
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
    maxHeight: 200,
  },
  schoolSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  schoolSelectName: {
    flex: 1,
    fontSize: 14,
    marginLeft: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  messageInput: {
    minHeight: 100,
    paddingTop: 12,
  },
  sendButton: {
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
