import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface LeaveRequest {
  id: number;
  studentName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  appliedOn: string;
  approvedBy: string | null;
  approvedOn: string | null;
  remarks: string | null;
}

export default function LeaveRequestScreen() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [leaveType, setLeaveType] = useState('medical');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const leaveTypes = [
    { value: 'medical', label: 'Medical', icon: '🏥' },
    { value: 'family', label: 'Family Function', icon: '👨‍👩‍👧‍👦' },
    { value: 'personal', label: 'Personal', icon: '👤' },
    { value: 'emergency', label: 'Emergency', icon: '🚨' },
    { value: 'other', label: 'Other', icon: '📋' },
  ];

  const loadLeaveRequests = async () => {
    try {
      const data = await MockApiService.getLeaveRequests(user?.id || '');
      setLeaveRequests(data);
    } catch (error) {
      console.error('Failed to load leave requests:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLeaveRequests();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadLeaveRequests();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return theme.success;
      case 'rejected': return theme.error || '#ef4444';
      case 'pending': return theme.warning;
      default: return theme.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return '✅';
      case 'rejected': return '❌';
      case 'pending': return '⏳';
      default: return '📋';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  const handleRequestPress = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setShowDetailModal(true);
  };

  const handleSubmitRequest = async () => {
    if (!startDate || !endDate || !reason.trim()) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await MockApiService.submitLeaveRequest({
        leaveType,
        startDate,
        endDate,
        reason,
      });

      Alert.alert('Success', 'Leave request submitted successfully');
      setShowNewRequestModal(false);
      resetForm();
      loadLeaveRequests();
    } catch (error) {
      Alert.alert('Error', 'Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setLeaveType('medical');
    setStartDate('');
    setEndDate('');
    setReason('');
  };

  const getLeaveTypeInfo = (type: string) => {
    return leaveTypes.find(t => t.value === type) || leaveTypes[4];
  };

  // Group requests by status
  const pendingRequests = leaveRequests.filter(r => r.status === 'pending');
  const processedRequests = leaveRequests.filter(r => r.status !== 'pending');

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading leave requests...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>
            {getLabel('leave_request')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Manage leave applications
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.newRequestButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowNewRequestModal(true)}
        >
          <Text style={styles.newRequestButtonText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
      >
        {/* Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: theme.card }]}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: theme.warning }]}>
              {pendingRequests.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Pending</Text>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: theme.success }]}>
              {leaveRequests.filter(r => r.status === 'approved').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Approved</Text>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: theme.error || '#ef4444' }]}>
              {leaveRequests.filter(r => r.status === 'rejected').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Rejected</Text>
          </View>
        </View>

        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Pending Requests ({pendingRequests.length})
            </Text>
            {pendingRequests.map((request) => (
              <TouchableOpacity
                key={request.id}
                style={[styles.requestCard, { backgroundColor: theme.card, borderLeftColor: getStatusColor(request.status) }]}
                onPress={() => handleRequestPress(request)}
              >
                <View style={styles.requestHeader}>
                  <View style={styles.requestTypeInfo}>
                    <Text style={styles.requestTypeIcon}>
                      {getLeaveTypeInfo(request.leaveType).icon}
                    </Text>
                    <View>
                      <Text style={[styles.requestType, { color: theme.text }]}>
                        {getLeaveTypeInfo(request.leaveType).label}
                      </Text>
                      <Text style={[styles.requestDates, { color: theme.textSecondary }]}>
                        {formatDate(request.startDate)} - {formatDate(request.endDate)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusTag, { backgroundColor: getStatusColor(request.status) + '20' }]}>
                    <Text style={styles.statusIcon}>{getStatusIcon(request.status)}</Text>
                    <Text style={[styles.statusText, { color: getStatusColor(request.status) }]}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.requestReason, { color: theme.textSecondary }]} numberOfLines={2}>
                  {request.reason}
                </Text>
                <View style={styles.requestFooter}>
                  <Text style={[styles.requestMeta, { color: theme.textSecondary }]}>
                    {calculateDays(request.startDate, request.endDate)} day(s) • Applied on {formatDate(request.appliedOn)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {/* Processed Requests */}
        {processedRequests.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>
              Previous Requests ({processedRequests.length})
            </Text>
            {processedRequests.map((request) => (
              <TouchableOpacity
                key={request.id}
                style={[styles.requestCard, { backgroundColor: theme.card, borderLeftColor: getStatusColor(request.status) }]}
                onPress={() => handleRequestPress(request)}
              >
                <View style={styles.requestHeader}>
                  <View style={styles.requestTypeInfo}>
                    <Text style={styles.requestTypeIcon}>
                      {getLeaveTypeInfo(request.leaveType).icon}
                    </Text>
                    <View>
                      <Text style={[styles.requestType, { color: theme.text }]}>
                        {getLeaveTypeInfo(request.leaveType).label}
                      </Text>
                      <Text style={[styles.requestDates, { color: theme.textSecondary }]}>
                        {formatDate(request.startDate)} - {formatDate(request.endDate)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusTag, { backgroundColor: getStatusColor(request.status) + '20' }]}>
                    <Text style={styles.statusIcon}>{getStatusIcon(request.status)}</Text>
                    <Text style={[styles.statusText, { color: getStatusColor(request.status) }]}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.requestReason, { color: theme.textSecondary }]} numberOfLines={2}>
                  {request.reason}
                </Text>
                <View style={styles.requestFooter}>
                  <Text style={[styles.requestMeta, { color: theme.textSecondary }]}>
                    {calculateDays(request.startDate, request.endDate)} day(s) • Applied on {formatDate(request.appliedOn)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}

        {leaveRequests.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No leave requests yet
            </Text>
            <TouchableOpacity
              style={[styles.emptyButton, { backgroundColor: theme.primary }]}
              onPress={() => setShowNewRequestModal(true)}
            >
              <Text style={styles.emptyButtonText}>Apply for Leave</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* New Request Modal */}
      <Modal
        visible={showNewRequestModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowNewRequestModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                New Leave Request
              </Text>
              <TouchableOpacity onPress={() => setShowNewRequestModal(false)}>
                <Text style={[styles.closeButton, { color: theme.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Leave Type */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Leave Type *</Text>
              <View style={styles.leaveTypeContainer}>
                {leaveTypes.map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    style={[
                      styles.leaveTypeOption,
                      {
                        backgroundColor: leaveType === type.value ? theme.primary : theme.background,
                        borderColor: leaveType === type.value ? theme.primary : theme.border,
                      }
                    ]}
                    onPress={() => setLeaveType(type.value)}
                  >
                    <Text style={styles.leaveTypeIcon}>{type.icon}</Text>
                    <Text style={[
                      styles.leaveTypeLabel,
                      { color: leaveType === type.value ? 'white' : theme.text }
                    ]}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Date Range */}
              <View style={styles.dateRow}>
                <View style={styles.dateInput}>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>Start Date *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textSecondary}
                    value={startDate}
                    onChangeText={setStartDate}
                  />
                </View>
                <View style={styles.dateInput}>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>End Date *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textSecondary}
                    value={endDate}
                    onChangeText={setEndDate}
                  />
                </View>
              </View>

              {/* Reason */}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Reason *</Text>
              <TextInput
                style={[styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                placeholder="Please provide the reason for leave..."
                placeholderTextColor={theme.textSecondary}
                value={reason}
                onChangeText={setReason}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.cancelButton, { borderColor: theme.border }]}
                onPress={() => {
                  setShowNewRequestModal(false);
                  resetForm();
                }}
              >
                <Text style={[styles.cancelButtonText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: theme.primary }]}
                onPress={handleSubmitRequest}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit Request</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Detail Modal */}
      <Modal
        visible={showDetailModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            {selectedRequest && (
              <>
                <View style={[styles.detailHeader, { backgroundColor: getStatusColor(selectedRequest.status) + '15' }]}>
                  <View style={styles.detailHeaderContent}>
                    <Text style={styles.detailTypeIcon}>
                      {getLeaveTypeInfo(selectedRequest.leaveType).icon}
                    </Text>
                    <View style={styles.detailTitleContent}>
                      <Text style={[styles.detailTitle, { color: theme.text }]}>
                        {getLeaveTypeInfo(selectedRequest.leaveType).label} Leave
                      </Text>
                      <View style={[styles.statusTag, { backgroundColor: getStatusColor(selectedRequest.status) + '20' }]}>
                        <Text style={styles.statusIcon}>{getStatusIcon(selectedRequest.status)}</Text>
                        <Text style={[styles.statusText, { color: getStatusColor(selectedRequest.status) }]}>
                          {selectedRequest.status.charAt(0).toUpperCase() + selectedRequest.status.slice(1)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <ScrollView style={styles.modalBody}>
                  <View style={styles.detailSection}>
                    <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Duration</Text>
                    <Text style={[styles.detailValue, { color: theme.text }]}>
                      {formatDate(selectedRequest.startDate)} - {formatDate(selectedRequest.endDate)}
                    </Text>
                    <Text style={[styles.detailSubvalue, { color: theme.primary }]}>
                      {calculateDays(selectedRequest.startDate, selectedRequest.endDate)} day(s)
                    </Text>
                  </View>

                  <View style={styles.detailSection}>
                    <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Reason</Text>
                    <Text style={[styles.detailValue, { color: theme.text }]}>
                      {selectedRequest.reason}
                    </Text>
                  </View>

                  <View style={styles.detailSection}>
                    <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Applied On</Text>
                    <Text style={[styles.detailValue, { color: theme.text }]}>
                      {formatDate(selectedRequest.appliedOn)}
                    </Text>
                  </View>

                  {selectedRequest.approvedBy && (
                    <View style={styles.detailSection}>
                      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                        {selectedRequest.status === 'approved' ? 'Approved By' : 'Reviewed By'}
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {selectedRequest.approvedBy}
                      </Text>
                      {selectedRequest.approvedOn && (
                        <Text style={[styles.detailSubvalue, { color: theme.textSecondary }]}>
                          on {formatDate(selectedRequest.approvedOn)}
                        </Text>
                      )}
                    </View>
                  )}

                  {selectedRequest.remarks && (
                    <View style={[styles.remarksSection, { backgroundColor: theme.background }]}>
                      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Remarks</Text>
                      <Text style={[styles.remarksText, { color: theme.text }]}>
                        "{selectedRequest.remarks}"
                      </Text>
                    </View>
                  )}
                </ScrollView>

                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={[styles.closeModalButton, { backgroundColor: theme.primary }]}
                    onPress={() => setShowDetailModal(false)}
                  >
                    <Text style={styles.closeModalButtonText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  newRequestButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  newRequestButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  summaryCard: {
    flexDirection: 'row',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  requestCard: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  requestTypeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  requestTypeIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  requestType: {
    fontSize: 16,
    fontWeight: '600',
  },
  requestDates: {
    fontSize: 13,
    marginTop: 2,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  statusIcon: {
    fontSize: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  requestReason: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  requestFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 10,
  },
  requestMeta: {
    fontSize: 12,
  },
  emptyCard: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 16,
  },
  emptyButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 24,
    padding: 5,
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  leaveTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  leaveTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  leaveTypeIcon: {
    fontSize: 16,
  },
  leaveTypeLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 20,
  },
  dateInput: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 100,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Detail Modal
  detailHeader: {
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  detailHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailTypeIcon: {
    fontSize: 40,
    marginRight: 15,
  },
  detailTitleContent: {
    flex: 1,
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  detailSection: {
    marginBottom: 20,
  },
  detailLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  detailSubvalue: {
    fontSize: 14,
    marginTop: 2,
  },
  remarksSection: {
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
  },
  remarksText: {
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  closeModalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeModalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
