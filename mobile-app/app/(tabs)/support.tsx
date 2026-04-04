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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface TicketMessage {
  id: number;
  sender: string;
  message: string;
  timestamp: string;
}

interface Ticket {
  id: number;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  messages: TicketMessage[];
}

const CATEGORIES = ['Technical', 'Academic', 'Administrative', 'Feedback'];
const PRIORITIES = ['Low', 'Medium', 'High'];

export default function Support() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [filterStatus, setFilterStatus] = useState('All');

  // Create ticket form state
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reply state
  const [replyMessage, setReplyMessage] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  const loadTickets = async () => {
    try {
      const data = await MockApiService.getSupportTickets(user?.id || '');
      setTickets(data);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadTickets();
  };

  const handleCreateTicket = async () => {
    if (!subject.trim() || !category || !description.trim()) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await MockApiService.createSupportTicket({
        subject,
        category,
        priority,
        description,
      });
      Alert.alert('Success', result.message);
      setShowCreateModal(false);
      resetCreateForm();
      loadTickets();
    } catch (error) {
      Alert.alert('Error', 'Failed to create ticket. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyMessage.trim() || !selectedTicket) return;

    setIsSendingReply(true);
    try {
      await MockApiService.addTicketReply(selectedTicket.id, replyMessage);
      // Update the local ticket with the new message
      const newMessage: TicketMessage = {
        id: Date.now(),
        sender: 'user',
        message: replyMessage,
        timestamp: new Date().toISOString(),
      };
      setSelectedTicket({
        ...selectedTicket,
        messages: [...selectedTicket.messages, newMessage],
      });
      setReplyMessage('');
    } catch (error) {
      Alert.alert('Error', 'Failed to send reply.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const resetCreateForm = () => {
    setSubject('');
    setCategory('');
    setPriority('Medium');
    setDescription('');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open': return theme.warning;
      case 'In Progress': return theme.primary;
      case 'Resolved': return theme.success;
      case 'Closed': return theme.textSecondary;
      default: return theme.text;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return theme.error || '#ef4444';
      case 'Medium': return theme.warning;
      case 'Low': return theme.success;
      default: return theme.textSecondary;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const filteredTickets = filterStatus === 'All'
    ? tickets
    : tickets.filter(t => t.status === filterStatus);

  const renderTicketCard = (ticket: Ticket) => (
    <TouchableOpacity
      key={ticket.id}
      style={[styles.ticketCard, { backgroundColor: theme.card }]}
      onPress={() => {
        setSelectedTicket(ticket);
        setShowDetailModal(true);
      }}
    >
      <View style={styles.ticketHeader}>
        <Text style={[styles.ticketNumber, { color: theme.primary }]}>{ticket.ticketNumber}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(ticket.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(ticket.status) }]}>
            {ticket.status}
          </Text>
        </View>
      </View>
      <Text style={[styles.ticketSubject, { color: theme.text }]} numberOfLines={2}>
        {ticket.subject}
      </Text>
      <View style={styles.ticketMeta}>
        <View style={[styles.categoryBadge, { backgroundColor: theme.background }]}>
          <Text style={[styles.categoryText, { color: theme.textSecondary }]}>{ticket.category}</Text>
        </View>
        <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(ticket.priority) + '20' }]}>
          <Text style={[styles.priorityText, { color: getPriorityColor(ticket.priority) }]}>
            {ticket.priority}
          </Text>
        </View>
      </View>
      <View style={styles.ticketFooter}>
        <Text style={[styles.ticketDate, { color: theme.textSecondary }]}>
          Created: {formatDate(ticket.createdAt)}
        </Text>
        <Text style={[styles.messageCount, { color: theme.primary }]}>
          💬 {ticket.messages.length}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderMessage = (msg: TicketMessage, isLast: boolean) => (
    <View
      key={msg.id}
      style={[
        styles.messageContainer,
        msg.sender === 'user' ? styles.userMessage : styles.supportMessage,
      ]}
    >
      <View style={[
        styles.messageBubble,
        {
          backgroundColor: msg.sender === 'user' ? theme.primary : theme.background,
        }
      ]}>
        <Text style={[
          styles.messageText,
          { color: msg.sender === 'user' ? '#ffffff' : theme.text }
        ]}>
          {msg.message}
        </Text>
        <Text style={[
          styles.messageTime,
          { color: msg.sender === 'user' ? 'rgba(255,255,255,0.7)' : theme.textSecondary }
        ]}>
          {formatTime(msg.timestamp)}
        </Text>
      </View>
      <Text style={[styles.messageSender, { color: theme.textSecondary }]}>
        {msg.sender === 'user' ? 'You' : 'Support Team'}
      </Text>
    </View>
  );

  const renderCreateModal = () => (
    <Modal
      visible={showCreateModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowCreateModal(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Create Support Ticket</Text>
            <TouchableOpacity onPress={() => {
              setShowCreateModal(false);
              resetCreateForm();
            }}>
              <Text style={[styles.closeButton, { color: theme.text }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {/* Subject */}
            <Text style={[styles.inputLabel, { color: theme.text }]}>Subject *</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
              placeholder="Brief description of your issue"
              placeholderTextColor={theme.textSecondary}
              value={subject}
              onChangeText={setSubject}
            />

            {/* Category */}
            <Text style={[styles.inputLabel, { color: theme.text }]}>Category *</Text>
            <View style={styles.optionsGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor: category === cat ? theme.primary : theme.card,
                      borderColor: category === cat ? theme.primary : theme.border,
                    }
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[
                    styles.optionText,
                    { color: category === cat ? '#ffffff' : theme.text }
                  ]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Priority */}
            <Text style={[styles.inputLabel, { color: theme.text }]}>Priority</Text>
            <View style={styles.optionsGrid}>
              {PRIORITIES.map(pri => (
                <TouchableOpacity
                  key={pri}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor: priority === pri ? getPriorityColor(pri) : theme.card,
                      borderColor: priority === pri ? getPriorityColor(pri) : theme.border,
                    }
                  ]}
                  onPress={() => setPriority(pri)}
                >
                  <Text style={[
                    styles.optionText,
                    { color: priority === pri ? '#ffffff' : theme.text }
                  ]}>
                    {pri}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Description */}
            <Text style={[styles.inputLabel, { color: theme.text }]}>Description *</Text>
            <TextInput
              style={[styles.textArea, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
              placeholder="Please provide detailed information about your issue..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={5}
              value={description}
              onChangeText={setDescription}
            />

            {/* Attachment placeholder */}
            <TouchableOpacity style={[styles.attachButton, { borderColor: theme.border }]}>
              <Text style={[styles.attachButtonText, { color: theme.textSecondary }]}>
                📎 Add Attachment (Coming Soon)
              </Text>
            </TouchableOpacity>
          </ScrollView>

          <View style={[styles.modalFooter, { backgroundColor: theme.card }]}>
            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: theme.primary, opacity: isSubmitting ? 0.7 : 1 }]}
              onPress={handleCreateTicket}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Submit Ticket</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderDetailModal = () => (
    <Modal
      visible={showDetailModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowDetailModal(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={[styles.detailModalContent, { backgroundColor: theme.background }]}>
          {selectedTicket && (
            <>
              <View style={[styles.detailHeader, { backgroundColor: theme.card }]}>
                <View>
                  <Text style={[styles.detailTicketNumber, { color: theme.primary }]}>
                    {selectedTicket.ticketNumber}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedTicket.status) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(selectedTicket.status) }]}>
                      {selectedTicket.status}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                  <Text style={[styles.closeButton, { color: theme.text }]}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.detailInfo, { backgroundColor: theme.card }]}>
                <Text style={[styles.detailSubject, { color: theme.text }]}>{selectedTicket.subject}</Text>
                <View style={styles.detailMeta}>
                  <Text style={[styles.detailMetaText, { color: theme.textSecondary }]}>
                    {selectedTicket.category} • {selectedTicket.priority} Priority
                  </Text>
                  <Text style={[styles.detailMetaText, { color: theme.textSecondary }]}>
                    Created: {formatDate(selectedTicket.createdAt)}
                  </Text>
                </View>
              </View>

              <ScrollView style={styles.messagesContainer}>
                {selectedTicket.messages.map((msg, index) =>
                  renderMessage(msg, index === selectedTicket.messages.length - 1)
                )}
              </ScrollView>

              {selectedTicket.status !== 'Closed' && selectedTicket.status !== 'Resolved' && (
                <View style={[styles.replyContainer, { backgroundColor: theme.card }]}>
                  <TextInput
                    style={[styles.replyInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                    placeholder="Type your reply..."
                    placeholderTextColor={theme.textSecondary}
                    value={replyMessage}
                    onChangeText={setReplyMessage}
                    multiline
                  />
                  <TouchableOpacity
                    style={[styles.sendButton, { backgroundColor: theme.primary, opacity: isSendingReply || !replyMessage.trim() ? 0.5 : 1 }]}
                    onPress={handleSendReply}
                    disabled={isSendingReply || !replyMessage.trim()}
                  >
                    {isSendingReply ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text style={styles.sendButtonText}>Send</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading tickets...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('support') || 'Support'}
        </Text>
      </View>

      {/* Filter tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
        {['All', 'Open', 'In Progress', 'Resolved', 'Closed'].map(status => (
          <TouchableOpacity
            key={status}
            style={[
              styles.filterTab,
              {
                backgroundColor: filterStatus === status ? theme.primary : 'transparent',
                borderColor: filterStatus === status ? theme.primary : theme.border,
              }
            ]}
            onPress={() => setFilterStatus(status)}
          >
            <Text style={[
              styles.filterTabText,
              { color: filterStatus === status ? '#ffffff' : theme.text }
            ]}>
              {status}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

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
        {/* Create Ticket Button */}
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowCreateModal(true)}
        >
          <Text style={styles.createButtonText}>+ Create New Ticket</Text>
        </TouchableOpacity>

        {/* Tickets List */}
        {filteredTickets.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>🎫</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No {filterStatus !== 'All' ? filterStatus.toLowerCase() : ''} tickets found
            </Text>
          </View>
        ) : (
          filteredTickets.map(renderTicketCard)
        )}
      </ScrollView>

      {renderCreateModal()}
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
  filterContainer: {
    flexGrow: 0,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  createButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  ticketCard: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketNumber: {
    fontSize: 13,
    fontWeight: '600',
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
  ticketSubject: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    lineHeight: 22,
  },
  ticketMeta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 12,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '500',
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketDate: {
    fontSize: 12,
  },
  messageCount: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyCard: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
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
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    fontSize: 15,
    textAlignVertical: 'top',
    minHeight: 120,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  attachButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  attachButtonText: {
    fontSize: 14,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  submitButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  detailModalContent: {
    height: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  detailTicketNumber: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  detailInfo: {
    padding: 15,
    marginHorizontal: 15,
    borderRadius: 12,
  },
  detailSubject: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  detailMeta: {
    gap: 4,
  },
  detailMetaText: {
    fontSize: 13,
  },
  messagesContainer: {
    flex: 1,
    padding: 15,
  },
  messageContainer: {
    marginBottom: 15,
  },
  userMessage: {
    alignItems: 'flex-end',
  },
  supportMessage: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
  },
  messageSender: {
    fontSize: 11,
    marginTop: 4,
  },
  replyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  replyInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 80,
  },
  sendButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
