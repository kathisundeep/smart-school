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
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface StaffMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  department: string;
  isClassTeacher?: boolean;
}

interface TimeSlot {
  id: number;
  time: string;
  available: boolean;
}

interface Appointment {
  id: number;
  staffId: string;
  staffName: string;
  staffRole: string;
  date: string;
  time: string;
  purpose: string;
  notes: string;
  status: string;
  createdAt: string;
}

const PURPOSES = ['Academic', 'Behavioral', 'General', 'Career Counseling'];

export default function Appointments() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  // Booking form state
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [selectedPurpose, setSelectedPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [appointmentsData, staffData] = await Promise.all([
        MockApiService.getAppointments(user?.id || ''),
        MockApiService.getStaffForAppointments(),
      ]);
      setAppointments(appointmentsData);
      setStaff(staffData);
    } catch (error) {
      console.error('Failed to load appointments:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const loadAvailableSlots = async (staffId: string, date: string) => {
    setIsLoadingSlots(true);
    try {
      const slots = await MockApiService.getAvailableSlots(staffId, date);
      setAvailableSlots(slots);
    } catch (error) {
      console.error('Failed to load slots:', error);
    } finally {
      setIsLoadingSlots(false);
    }
  };

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    if (selectedStaff) {
      loadAvailableSlots(selectedStaff.id, date);
    }
  };

  const handleStaffSelect = (staffMember: StaffMember) => {
    setSelectedStaff(staffMember);
    setSelectedSlot(null);
    if (selectedDate) {
      loadAvailableSlots(staffMember.id, selectedDate);
    }
  };

  const handleBookAppointment = async () => {
    if (!selectedStaff || !selectedDate || !selectedSlot || !selectedPurpose) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await MockApiService.bookAppointment({
        staffId: selectedStaff.id,
        date: selectedDate,
        time: selectedSlot.time,
        purpose: selectedPurpose,
        notes,
      });
      Alert.alert('Success', 'Appointment booked successfully!');
      setShowBookingModal(false);
      resetBookingForm();
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to book appointment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: number) => {
    Alert.alert(
      'Cancel Appointment',
      'Are you sure you want to cancel this appointment?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await MockApiService.cancelAppointment(appointmentId);
              Alert.alert('Success', 'Appointment cancelled successfully.');
              loadData();
              setShowDetailModal(false);
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel appointment.');
            }
          },
        },
      ]
    );
  };

  const resetBookingForm = () => {
    setSelectedStaff(null);
    setSelectedDate('');
    setAvailableSlots([]);
    setSelectedSlot(null);
    setSelectedPurpose('');
    setNotes('');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return theme.success;
      case 'pending': return theme.warning;
      case 'completed': return theme.primary;
      case 'cancelled': return theme.error || '#ef4444';
      default: return theme.textSecondary;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getNextWeekDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = 1; i <= 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      if (date.getDay() !== 0) { // Skip Sundays
        dates.push({
          value: date.toISOString().split('T')[0],
          label: date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        });
      }
    }
    return dates;
  };

  const renderStaffCard = (staffMember: StaffMember) => (
    <TouchableOpacity
      key={staffMember.id}
      style={[
        styles.staffCard,
        {
          backgroundColor: selectedStaff?.id === staffMember.id ? theme.primary + '20' : theme.card,
          borderColor: selectedStaff?.id === staffMember.id ? theme.primary : theme.border,
        }
      ]}
      onPress={() => handleStaffSelect(staffMember)}
    >
      <Image source={{ uri: staffMember.avatar }} style={styles.staffAvatar} />
      <View style={styles.staffInfo}>
        <Text style={[styles.staffName, { color: theme.text }]}>{staffMember.name}</Text>
        <Text style={[styles.staffRole, { color: theme.primary }]}>{staffMember.role}</Text>
        <Text style={[styles.staffDept, { color: theme.textSecondary }]}>{staffMember.department}</Text>
      </View>
      {staffMember.isClassTeacher && (
        <View style={[styles.classTeacherBadge, { backgroundColor: theme.success + '20' }]}>
          <Text style={[styles.classTeacherText, { color: theme.success }]}>CT</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderAppointmentCard = (appointment: Appointment) => (
    <TouchableOpacity
      key={appointment.id}
      style={[styles.appointmentCard, { backgroundColor: theme.card }]}
      onPress={() => {
        setSelectedAppointment(appointment);
        setShowDetailModal(true);
      }}
    >
      <View style={styles.appointmentHeader}>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(appointment.status) }]}>
            {appointment.status.toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.appointmentDate, { color: theme.textSecondary }]}>
          {formatDate(appointment.date)}
        </Text>
      </View>
      <Text style={[styles.appointmentStaff, { color: theme.text }]}>{appointment.staffName}</Text>
      <Text style={[styles.appointmentRole, { color: theme.primary }]}>{appointment.staffRole}</Text>
      <View style={styles.appointmentMeta}>
        <Text style={[styles.appointmentTime, { color: theme.textSecondary }]}>
          🕐 {appointment.time}
        </Text>
        <Text style={[styles.appointmentPurpose, { color: theme.textSecondary }]}>
          📋 {appointment.purpose}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderBookingModal = () => (
    <Modal
      visible={showBookingModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowBookingModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Book Appointment</Text>
            <TouchableOpacity onPress={() => {
              setShowBookingModal(false);
              resetBookingForm();
            }}>
              <Text style={[styles.closeButton, { color: theme.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {/* Staff Selection */}
            <Text style={[styles.sectionLabel, { color: theme.text }]}>Select Staff *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.staffScroll}>
              {staff.map(renderStaffCard)}
            </ScrollView>

            {/* Date Selection */}
            <Text style={[styles.sectionLabel, { color: theme.text }]}>Select Date *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
              {getNextWeekDates().map(date => (
                <TouchableOpacity
                  key={date.value}
                  style={[
                    styles.dateChip,
                    {
                      backgroundColor: selectedDate === date.value ? theme.primary : theme.card,
                      borderColor: selectedDate === date.value ? theme.primary : theme.border,
                    }
                  ]}
                  onPress={() => handleDateChange(date.value)}
                >
                  <Text style={[
                    styles.dateChipText,
                    { color: selectedDate === date.value ? '#ffffff' : theme.text }
                  ]}>
                    {date.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Time Slots */}
            {selectedStaff && selectedDate && (
              <>
                <Text style={[styles.sectionLabel, { color: theme.text }]}>Select Time *</Text>
                {isLoadingSlots ? (
                  <ActivityIndicator size="small" color={theme.primary} style={{ marginVertical: 20 }} />
                ) : (
                  <View style={styles.slotsGrid}>
                    {availableSlots.map(slot => (
                      <TouchableOpacity
                        key={slot.id}
                        style={[
                          styles.slotChip,
                          {
                            backgroundColor: !slot.available ? theme.border :
                              selectedSlot?.id === slot.id ? theme.primary : theme.card,
                            borderColor: selectedSlot?.id === slot.id ? theme.primary : theme.border,
                            opacity: slot.available ? 1 : 0.5,
                          }
                        ]}
                        onPress={() => slot.available && setSelectedSlot(slot)}
                        disabled={!slot.available}
                      >
                        <Text style={[
                          styles.slotText,
                          {
                            color: selectedSlot?.id === slot.id ? '#ffffff' :
                              slot.available ? theme.text : theme.textSecondary
                          }
                        ]}>
                          {slot.time}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}

            {/* Purpose Selection */}
            <Text style={[styles.sectionLabel, { color: theme.text }]}>Purpose *</Text>
            <View style={styles.purposeGrid}>
              {PURPOSES.map(purpose => (
                <TouchableOpacity
                  key={purpose}
                  style={[
                    styles.purposeChip,
                    {
                      backgroundColor: selectedPurpose === purpose ? theme.primary : theme.card,
                      borderColor: selectedPurpose === purpose ? theme.primary : theme.border,
                    }
                  ]}
                  onPress={() => setSelectedPurpose(purpose)}
                >
                  <Text style={[
                    styles.purposeText,
                    { color: selectedPurpose === purpose ? '#ffffff' : theme.text }
                  ]}>
                    {purpose}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Notes */}
            <Text style={[styles.sectionLabel, { color: theme.text }]}>Additional Notes</Text>
            <TextInput
              style={[styles.notesInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
              placeholder="Any specific topics or concerns to discuss..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
              value={notes}
              onChangeText={setNotes}
            />
          </ScrollView>

          <View style={[styles.modalFooter, { backgroundColor: theme.card }]}>
            <TouchableOpacity
              style={[styles.bookButton, { backgroundColor: theme.primary, opacity: isSubmitting ? 0.7 : 1 }]}
              onPress={handleBookAppointment}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.bookButtonText}>Book Appointment</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderDetailModal = () => (
    <Modal
      visible={showDetailModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowDetailModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.detailModalContent, { backgroundColor: theme.card }]}>
          {selectedAppointment && (
            <>
              <View style={styles.detailHeader}>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedAppointment.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(selectedAppointment.status) }]}>
                    {selectedAppointment.status.toUpperCase()}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                  <Text style={[styles.closeButton, { color: theme.text }]}>✕</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.detailTitle, { color: theme.text }]}>{selectedAppointment.staffName}</Text>
              <Text style={[styles.detailRole, { color: theme.primary }]}>{selectedAppointment.staffRole}</Text>

              <View style={[styles.detailRow, { borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Date</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{formatDate(selectedAppointment.date)}</Text>
              </View>
              <View style={[styles.detailRow, { borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Time</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{selectedAppointment.time}</Text>
              </View>
              <View style={[styles.detailRow, { borderColor: theme.border }]}>
                <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Purpose</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{selectedAppointment.purpose}</Text>
              </View>
              {selectedAppointment.notes && (
                <View style={[styles.detailRow, { borderColor: theme.border }]}>
                  <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>Notes</Text>
                  <Text style={[styles.detailValue, { color: theme.text }]}>{selectedAppointment.notes}</Text>
                </View>
              )}

              <View style={styles.detailActions}>
                <TouchableOpacity
                  style={[styles.detailButton, { borderColor: theme.border }]}
                  onPress={() => setShowDetailModal(false)}
                >
                  <Text style={[styles.detailButtonText, { color: theme.text }]}>Close</Text>
                </TouchableOpacity>
                {(selectedAppointment.status === 'confirmed' || selectedAppointment.status === 'pending') && (
                  <TouchableOpacity
                    style={[styles.detailButton, styles.cancelAppointmentButton]}
                    onPress={() => handleCancelAppointment(selectedAppointment.id)}
                  >
                    <Text style={styles.cancelAppointmentText}>Cancel Appointment</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading appointments...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const upcomingAppointments = appointments.filter(a => a.status === 'confirmed' || a.status === 'pending');
  const pastAppointments = appointments.filter(a => a.status === 'completed' || a.status === 'cancelled');

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('appointments') || 'Appointments'}
        </Text>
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
        {/* Book New Appointment Button */}
        <TouchableOpacity
          style={[styles.bookNewButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowBookingModal(true)}
        >
          <Text style={styles.bookNewButtonText}>+ Book New Appointment</Text>
        </TouchableOpacity>

        {/* Upcoming Appointments */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Upcoming Appointments ({upcomingAppointments.length})
        </Text>
        {upcomingAppointments.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No upcoming appointments
            </Text>
          </View>
        ) : (
          upcomingAppointments.map(renderAppointmentCard)
        )}

        {/* Past Appointments */}
        {pastAppointments.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>
              Past Appointments ({pastAppointments.length})
            </Text>
            {pastAppointments.map(renderAppointmentCard)}
          </>
        )}
      </ScrollView>

      {renderBookingModal()}
      {renderDetailModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  content: {
    flex: 1,
    padding: 15,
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  bookNewButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  bookNewButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  appointmentCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  appointmentDate: {
    fontSize: 13,
  },
  appointmentStaff: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 2,
  },
  appointmentRole: {
    fontSize: 14,
    marginBottom: 10,
  },
  appointmentMeta: {
    flexDirection: 'row',
    gap: 20,
  },
  appointmentTime: {
    fontSize: 13,
  },
  appointmentPurpose: {
    fontSize: 13,
  },
  emptyCard: {
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  modalBody: {
    flex: 1,
    padding: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 10,
  },
  staffScroll: {
    flexGrow: 0,
    marginBottom: 10,
  },
  staffCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    minWidth: 200,
  },
  staffAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  staffInfo: {
    flex: 1,
  },
  staffName: {
    fontSize: 15,
    fontWeight: '600',
  },
  staffRole: {
    fontSize: 13,
    marginTop: 2,
  },
  staffDept: {
    fontSize: 12,
    marginTop: 2,
  },
  classTeacherBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  classTeacherText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateScroll: {
    flexGrow: 0,
    marginBottom: 10,
  },
  dateChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 10,
    borderWidth: 1,
  },
  dateChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  slotChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 90,
    alignItems: 'center',
  },
  slotText: {
    fontSize: 13,
    fontWeight: '500',
  },
  purposeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  purposeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  purposeText: {
    fontSize: 13,
    fontWeight: '500',
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
    textAlignVertical: 'top',
    minHeight: 80,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  bookButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  bookButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  detailModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  detailRole: {
    fontSize: 16,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  detailActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  detailButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  detailButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  cancelAppointmentButton: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  cancelAppointmentText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
});
