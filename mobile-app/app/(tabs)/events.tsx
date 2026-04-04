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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface EventItem {
  id: number;
  title: string;
  description: string;
  type: string;
  startDate: string;
  endDate: string;
  location: string;
  isAllDay: boolean;
}

export default function Events() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [showModal, setShowModal] = useState(false);

  const loadEvents = async () => {
    try {
      const data = await MockApiService.getEvents();
      // Sort by date
      const sorted = data.sort((a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
      );
      setEvents(sorted);
    } catch (error) {
      console.error('Failed to load events:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'academic': return theme.primary;
      case 'extracurricular': return theme.success;
      case 'meeting': return theme.warning;
      case 'holiday': return theme.error || '#ef4444';
      default: return theme.accent;
    }
  };

  const getEventTypeIcon = (type: string) => {
    switch (type) {
      case 'academic': return '📚';
      case 'extracurricular': return '🏆';
      case 'meeting': return '👥';
      case 'holiday': return '🎉';
      default: return '📅';
    }
  };

  const getDaysUntil = (dateString: string) => {
    const eventDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    eventDate.setHours(0, 0, 0, 0);
    const diffTime = eventDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 0) return 'Past';
    if (diffDays <= 7) return `In ${diffDays} days`;
    return formatDate(dateString);
  };

  const handleEventPress = (event: EventItem) => {
    setSelectedEvent(event);
    setShowModal(true);
  };

  const upcomingEvents = events.filter(e => new Date(e.startDate) >= new Date());
  const pastEvents = events.filter(e => new Date(e.startDate) < new Date());

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading events...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderEventCard = (event: EventItem) => (
    <TouchableOpacity
      key={event.id}
      style={[styles.eventCard, { backgroundColor: theme.card }]}
      onPress={() => handleEventPress(event)}
      activeOpacity={0.7}
    >
      <View style={[styles.eventTypeIndicator, { backgroundColor: getEventTypeColor(event.type) }]} />
      <View style={styles.eventContent}>
        <View style={styles.eventHeader}>
          <Text style={styles.eventIcon}>{getEventTypeIcon(event.type)}</Text>
          <View style={styles.eventTitleContainer}>
            <Text style={[styles.eventTitle, { color: theme.text }]} numberOfLines={1}>
              {event.title}
            </Text>
            <Text style={[styles.eventType, { color: getEventTypeColor(event.type) }]}>
              {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
            </Text>
          </View>
          <View style={[styles.daysTag, { backgroundColor: getEventTypeColor(event.type) + '20' }]}>
            <Text style={[styles.daysText, { color: getEventTypeColor(event.type) }]}>
              {getDaysUntil(event.startDate)}
            </Text>
          </View>
        </View>

        <Text style={[styles.eventDescription, { color: theme.textSecondary }]} numberOfLines={2}>
          {event.description}
        </Text>

        <View style={styles.eventDetails}>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>📍</Text>
            <Text style={[styles.detailText, { color: theme.textSecondary }]} numberOfLines={1}>
              {event.location}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailIcon}>🕐</Text>
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>
              {event.isAllDay ? 'All Day' : formatTime(event.startDate)}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('events')}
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
        {/* Summary */}
        <View style={[styles.summaryCard, { backgroundColor: theme.card }]}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: theme.primary }]}>{upcomingEvents.length}</Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Upcoming</Text>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: theme.success }]}>
              {upcomingEvents.filter(e => e.type === 'academic').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Academic</Text>
          </View>
          <View style={[styles.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: theme.warning }]}>
              {upcomingEvents.filter(e => e.type === 'meeting').length}
            </Text>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Meetings</Text>
          </View>
        </View>

        {/* Upcoming Events */}
        {upcomingEvents.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Upcoming Events ({upcomingEvents.length})
            </Text>
            {upcomingEvents.map(renderEventCard)}
          </>
        )}

        {/* Past Events */}
        {pastEvents.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>
              Past Events ({pastEvents.length})
            </Text>
            {pastEvents.map(renderEventCard)}
          </>
        )}

        {events.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No events found
            </Text>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Event Detail Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            {selectedEvent && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalIcon}>{getEventTypeIcon(selectedEvent.type)}</Text>
                  <View style={styles.modalHeaderText}>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>
                      {selectedEvent.title}
                    </Text>
                    <View style={[styles.modalTypeTag, { backgroundColor: getEventTypeColor(selectedEvent.type) + '20' }]}>
                      <Text style={[styles.modalTypeText, { color: getEventTypeColor(selectedEvent.type) }]}>
                        {selectedEvent.type.charAt(0).toUpperCase() + selectedEvent.type.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.modalDivider, { backgroundColor: theme.border }]} />

                <View style={styles.modalBody}>
                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalDetailIcon}>📅</Text>
                    <View>
                      <Text style={[styles.modalDetailLabel, { color: theme.textSecondary }]}>Date</Text>
                      <Text style={[styles.modalDetailValue, { color: theme.text }]}>
                        {formatDate(selectedEvent.startDate)}
                        {selectedEvent.startDate !== selectedEvent.endDate &&
                          ` - ${formatDate(selectedEvent.endDate)}`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalDetailIcon}>🕐</Text>
                    <View>
                      <Text style={[styles.modalDetailLabel, { color: theme.textSecondary }]}>Time</Text>
                      <Text style={[styles.modalDetailValue, { color: theme.text }]}>
                        {selectedEvent.isAllDay ? 'All Day' : `${formatTime(selectedEvent.startDate)} - ${formatTime(selectedEvent.endDate)}`}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalDetailRow}>
                    <Text style={styles.modalDetailIcon}>📍</Text>
                    <View>
                      <Text style={[styles.modalDetailLabel, { color: theme.textSecondary }]}>Location</Text>
                      <Text style={[styles.modalDetailValue, { color: theme.text }]}>
                        {selectedEvent.location}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalDescriptionSection}>
                    <Text style={[styles.modalDescriptionLabel, { color: theme.textSecondary }]}>Description</Text>
                    <Text style={[styles.modalDescription, { color: theme.text }]}>
                      {selectedEvent.description}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.closeButton, { backgroundColor: theme.primary }]}
                  onPress={() => setShowModal(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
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
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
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
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryDivider: {
    width: 1,
    height: '100%',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  eventCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  eventTypeIndicator: {
    width: 4,
  },
  eventContent: {
    flex: 1,
    padding: 15,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  eventTitleContainer: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  eventType: {
    fontSize: 12,
    fontWeight: '500',
  },
  daysTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  daysText: {
    fontSize: 11,
    fontWeight: '600',
  },
  eventDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  eventDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  detailText: {
    fontSize: 12,
    flex: 1,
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
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  modalIcon: {
    fontSize: 40,
    marginRight: 15,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalTypeTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  modalTypeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalDivider: {
    height: 1,
    marginVertical: 20,
  },
  modalBody: {
    marginBottom: 20,
  },
  modalDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalDetailIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
  },
  modalDetailLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  modalDetailValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalDescriptionSection: {
    marginTop: 10,
  },
  modalDescriptionLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 22,
  },
  closeButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
