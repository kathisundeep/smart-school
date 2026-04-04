import React, { useState, useEffect, useRef } from 'react';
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
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface Teacher {
  id: string;
  name: string;
  subject: string;
  email: string;
  phone: string;
  avatar: string;
  qualification: string;
  experience: string;
  isClassTeacher: boolean;
}

interface TeacherWithSubject {
  id: string;
  name: string;
  subject: string;
  avatar: string;
  isClassTeacher: boolean;
  classId: string;
}

interface Message {
  id: number;
  text: string;
  sender: 'parent' | 'teacher' | 'student';
  timestamp: string;
}

interface Conversation {
  id: number;
  teacherId: string;
  teacherName: string;
  subject: string;
  classId?: string;
  messages: Message[];
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

interface MessageThread {
  id: number;
  parentId: string;
  parentName: string;
  studentId: string;
  studentName: string;
  classId: string;
  subject: string;
  messages: Message[];
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export default function Messages() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const isTeacher = user?.role === 'teacher';
  const isParent = user?.role === 'parent';

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teachersForStudent, setTeachersForStudent] = useState<TeacherWithSubject[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [teacherMessages, setTeacherMessages] = useState<MessageThread[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | TeacherWithSubject | null>(null);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showTeacherListModal, setShowTeacherListModal] = useState(false);
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);
  const [currentThread, setCurrentThread] = useState<MessageThread | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Teacher filter state
  const [teacherFilter, setTeacherFilter] = useState<'all' | 'unread'>('all');

  const scrollViewRef = useRef<ScrollView>(null);

  const loadData = async () => {
    try {
      if (isTeacher) {
        // Load teacher's messages (grouped by parent/student)
        const messages = await MockApiService.getTeacherMessages(user?.id || 'teacher-1');
        setTeacherMessages(messages);
      } else if (isParent) {
        // Load teachers assigned to the student's class
        const studentId = user?.children?.[0] || 'student-1';
        const [teachersForClass, teacherList, messageList] = await Promise.all([
          MockApiService.getTeachersForStudent(studentId),
          MockApiService.getTeachers(),
          MockApiService.getMessages(user?.id || ''),
        ]);
        setTeachersForStudent(teachersForClass);
        setTeachers(teacherList);
        setConversations(messageList as Conversation[]);
      } else {
        // Student view
        const [teacherList, messageList] = await Promise.all([
          MockApiService.getTeachers(),
          MockApiService.getMessages(user?.id || ''),
        ]);
        setTeachers(teacherList);
        setConversations(messageList as Conversation[]);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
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

  const getSubjectColor = (subject: string) => {
    const colors: Record<string, string> = {
      'Mathematics': '#3b82f6',
      'English': '#8b5cf6',
      'Science': '#10b981',
      'Social Studies': '#f59e0b',
      'Hindi': '#ef4444',
      'Computer Science': '#06b6d4',
      'Physics': '#6366f1',
      'Chemistry': '#14b8a6',
      'Biology': '#22c55e',
    };
    return colors[subject] || theme.primary;
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return date.toLocaleDateString('en-IN', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    }
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const handleConversationPress = (conversation: Conversation) => {
    const teacher = isParent
      ? teachersForStudent.find(t => t.id === conversation.teacherId) || teachers.find(t => t.id === conversation.teacherId)
      : teachers.find(t => t.id === conversation.teacherId);
    if (teacher) {
      setSelectedTeacher(teacher);
      setCurrentConversation(conversation);
      setShowChatModal(true);
    }
  };

  const handleThreadPress = (thread: MessageThread) => {
    setCurrentThread(thread);
    setShowChatModal(true);
  };

  const handleTeacherSelect = async (teacher: Teacher | TeacherWithSubject) => {
    setSelectedTeacher(teacher);
    setShowTeacherListModal(false);

    // Check if conversation exists with this teacher for the subject
    const existingConversation = conversations.find(c =>
      c.teacherId === teacher.id &&
      c.subject === teacher.subject
    );
    if (existingConversation) {
      setCurrentConversation(existingConversation);
    } else {
      // Create new conversation
      setCurrentConversation({
        id: Date.now(),
        teacherId: teacher.id,
        teacherName: teacher.name,
        subject: teacher.subject,
        classId: 'classId' in teacher ? teacher.classId : undefined,
        messages: [],
        lastMessage: '',
        lastMessageTime: new Date().toISOString(),
        unreadCount: 0,
      });
    }
    setShowChatModal(true);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    if (isTeacher && currentThread) {
      // Teacher sending reply to parent
      setIsSending(true);
      try {
        await MockApiService.sendMessage(user?.id || '', currentThread.parentId, newMessage);

        const newMsg: Message = {
          id: Date.now(),
          text: newMessage,
          sender: 'teacher',
          timestamp: new Date().toISOString(),
        };

        setCurrentThread(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: [...prev.messages, newMsg],
            lastMessage: newMessage,
            lastMessageTime: new Date().toISOString(),
          };
        });

        setNewMessage('');
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      } catch (error) {
        console.error('Failed to send message:', error);
      } finally {
        setIsSending(false);
      }
    } else if (selectedTeacher && currentConversation) {
      // Parent/Student sending message to teacher
      setIsSending(true);
      try {
        await MockApiService.sendMessageToTeacher(
          user?.children?.[0] || user?.id || '',
          selectedTeacher.subject,
          newMessage
        );

        const newMsg: Message = {
          id: Date.now(),
          text: newMessage,
          sender: 'parent',
          timestamp: new Date().toISOString(),
        };

        setCurrentConversation(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            messages: [...prev.messages, newMsg],
            lastMessage: newMessage,
            lastMessageTime: new Date().toISOString(),
          };
        });

        setNewMessage('');
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      } catch (error) {
        console.error('Failed to send message:', error);
      } finally {
        setIsSending(false);
      }
    }
  };

  const totalUnread = isTeacher
    ? teacherMessages.reduce((sum, t) => sum + t.unreadCount, 0)
    : conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  // Filter teacher messages
  const filteredTeacherMessages = React.useMemo(() => {
    if (teacherFilter === 'unread') {
      return teacherMessages.filter(t => t.unreadCount > 0);
    }
    return teacherMessages;
  }, [teacherMessages, teacherFilter]);

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading messages...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Teacher View
  if (isTeacher) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Messages</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Parent communications
            </Text>
          </View>
          {totalUnread > 0 && (
            <View style={[styles.unreadBadgeLarge, { backgroundColor: theme.primary }]}>
              <Text style={styles.unreadTextLarge}>{totalUnread}</Text>
            </View>
          )}
        </View>

        {/* Filter Tabs */}
        <View style={[styles.filterContainer, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[
              styles.filterTab,
              teacherFilter === 'all' && { backgroundColor: theme.primary }
            ]}
            onPress={() => setTeacherFilter('all')}
          >
            <Text style={[
              styles.filterTabText,
              { color: teacherFilter === 'all' ? 'white' : theme.textSecondary }
            ]}>
              All Messages
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterTab,
              teacherFilter === 'unread' && { backgroundColor: theme.primary }
            ]}
            onPress={() => setTeacherFilter('unread')}
          >
            <Text style={[
              styles.filterTabText,
              { color: teacherFilter === 'unread' ? 'white' : theme.textSecondary }
            ]}>
              Unread ({totalUnread})
            </Text>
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
          {filteredTeacherMessages.length > 0 ? (
            filteredTeacherMessages.map((thread) => (
              <TouchableOpacity
                key={thread.id}
                style={[styles.threadCard, { backgroundColor: theme.card }]}
                onPress={() => handleThreadPress(thread)}
              >
                <View style={[styles.threadAvatar, { backgroundColor: getSubjectColor(thread.subject) }]}>
                  <Text style={styles.threadAvatarText}>
                    {thread.parentName.charAt(0)}
                  </Text>
                </View>
                <View style={styles.threadContent}>
                  <View style={styles.threadHeader}>
                    <Text style={[styles.threadName, { color: theme.text }]}>
                      {thread.parentName}
                    </Text>
                    <Text style={[styles.threadTime, { color: theme.textSecondary }]}>
                      {formatTime(thread.lastMessageTime)}
                    </Text>
                  </View>
                  <View style={styles.threadMeta}>
                    <Text style={[styles.threadStudent, { color: theme.textSecondary }]}>
                      Re: {thread.studentName}
                    </Text>
                    <View style={[styles.threadClassTag, { backgroundColor: getSubjectColor(thread.subject) + '20' }]}>
                      <Text style={[styles.threadClassText, { color: getSubjectColor(thread.subject) }]}>
                        {thread.classId}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.threadPreview, { color: theme.textSecondary }]} numberOfLines={1}>
                    {thread.lastMessage}
                  </Text>
                </View>
                {thread.unreadCount > 0 && (
                  <View style={[styles.unreadBadge, { backgroundColor: theme.primary }]}>
                    <Text style={styles.unreadText}>{thread.unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
              <Text style={styles.emptyIcon}>💬</Text>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {teacherFilter === 'unread' ? 'No unread messages' : 'No messages yet'}
              </Text>
              <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
                Parent messages will appear here
              </Text>
            </View>
          )}

          <View style={{ height: 30 }} />
        </ScrollView>

        {/* Teacher Chat Modal */}
        <Modal
          visible={showChatModal}
          animationType="slide"
          transparent={false}
          onRequestClose={() => {
            setShowChatModal(false);
            setCurrentThread(null);
          }}
        >
          <SafeAreaView style={[styles.chatContainer, { backgroundColor: theme.background }]}>
            <View style={[styles.chatHeader, { backgroundColor: theme.card }]}>
              <TouchableOpacity
                onPress={() => {
                  setShowChatModal(false);
                  setCurrentThread(null);
                }}
                style={styles.backButton}
              >
                <Text style={[styles.backButtonText, { color: theme.primary }]}>←</Text>
              </TouchableOpacity>
              {currentThread && (
                <View style={styles.chatHeaderInfo}>
                  <View style={[styles.chatHeaderAvatar, { backgroundColor: getSubjectColor(currentThread.subject) }]}>
                    <Text style={styles.chatHeaderAvatarText}>
                      {currentThread.parentName.charAt(0)}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.chatHeaderName, { color: theme.text }]}>
                      {currentThread.parentName}
                    </Text>
                    <Text style={[styles.chatHeaderSubject, { color: theme.textSecondary }]}>
                      {currentThread.studentName} • {currentThread.classId}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              contentContainerStyle={styles.messagesContent}
              onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: false })}
            >
              {currentThread?.messages.length === 0 ? (
                <View style={styles.emptyChat}>
                  <Text style={styles.emptyChatIcon}>💬</Text>
                  <Text style={[styles.emptyChatText, { color: theme.textSecondary }]}>
                    Start the conversation
                  </Text>
                </View>
              ) : (
                currentThread?.messages.map((message) => (
                  <View
                    key={message.id}
                    style={[
                      styles.messageBubble,
                      message.sender === 'teacher' ? styles.sentMessage : styles.receivedMessage,
                      {
                        backgroundColor: message.sender === 'teacher' ? theme.primary : theme.card,
                      }
                    ]}
                  >
                    <Text style={[
                      styles.messageText,
                      { color: message.sender === 'teacher' ? 'white' : theme.text }
                    ]}>
                      {message.text}
                    </Text>
                    <Text style={[
                      styles.messageTime,
                      { color: message.sender === 'teacher' ? 'rgba(255,255,255,0.7)' : theme.textSecondary }
                    ]}>
                      {formatMessageTime(message.timestamp)}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>

            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              keyboardVerticalOffset={0}
            >
              <View style={[styles.inputContainer, { backgroundColor: theme.card }]}>
                <TextInput
                  style={[styles.messageInput, { backgroundColor: theme.background, color: theme.text }]}
                  placeholder="Type a message..."
                  placeholderTextColor={theme.textSecondary}
                  value={newMessage}
                  onChangeText={setNewMessage}
                  multiline
                  maxLength={1000}
                />
                <TouchableOpacity
                  style={[
                    styles.sendButton,
                    { backgroundColor: newMessage.trim() ? theme.primary : theme.border }
                  ]}
                  onPress={handleSendMessage}
                  disabled={!newMessage.trim() || isSending}
                >
                  {isSending ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text style={styles.sendButtonText}>➤</Text>
                  )}
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  }

  // Parent/Student View
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Messages</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Chat with teachers
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.newChatButton, { backgroundColor: theme.primary }]}
          onPress={() => setShowTeacherListModal(true)}
        >
          <Text style={styles.newChatButtonText}>+ New Chat</Text>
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
        {/* Teachers by Subject for Smart Routing */}
        {isParent && teachersForStudent.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Teachers by Subject
            </Text>
            <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
              Messages are routed to the correct teacher based on your child's class
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teacherScroll}>
              {teachersForStudent.map((teacher, index) => (
                <TouchableOpacity
                  key={`${teacher.id}-${index}`}
                  style={[styles.teacherCard, { backgroundColor: theme.card }]}
                  onPress={() => handleTeacherSelect(teacher)}
                >
                  <View style={[styles.subjectBadge, { backgroundColor: getSubjectColor(teacher.subject) }]}>
                    <Text style={styles.subjectBadgeText}>{teacher.subject.substring(0, 3)}</Text>
                  </View>
                  <Image source={{ uri: teacher.avatar }} style={styles.teacherAvatar} />
                  <Text style={[styles.teacherName, { color: theme.text }]} numberOfLines={1}>
                    {teacher.name.split(' ')[0]}
                  </Text>
                  <Text style={[styles.teacherSubject, { color: getSubjectColor(teacher.subject) }]} numberOfLines={1}>
                    {teacher.subject}
                  </Text>
                  {teacher.isClassTeacher && (
                    <View style={[styles.classTeacherTag, { backgroundColor: theme.primary }]}>
                      <Text style={styles.classTeacherText}>CT</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {/* All Teachers (fallback for students) */}
        {!isParent && teachers.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Teachers</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teacherScroll}>
              {teachers.map((teacher) => (
                <TouchableOpacity
                  key={teacher.id}
                  style={[styles.teacherCard, { backgroundColor: theme.card }]}
                  onPress={() => handleTeacherSelect(teacher)}
                >
                  <Image source={{ uri: teacher.avatar }} style={styles.teacherAvatar} />
                  <Text style={[styles.teacherName, { color: theme.text }]} numberOfLines={1}>
                    {teacher.name.split(' ')[0]}
                  </Text>
                  <Text style={[styles.teacherSubject, { color: getSubjectColor(teacher.subject) }]} numberOfLines={1}>
                    {teacher.subject.substring(0, 8)}
                  </Text>
                  {teacher.isClassTeacher && (
                    <View style={[styles.classTeacherTag, { backgroundColor: theme.primary }]}>
                      <Text style={styles.classTeacherText}>CT</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        {/* Conversations */}
        <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>
          Conversations {totalUnread > 0 && `(${totalUnread} unread)`}
        </Text>

        {conversations.length > 0 ? (
          conversations.map((conversation) => {
            const teacher = isParent
              ? teachersForStudent.find(t => t.id === conversation.teacherId) || teachers.find(t => t.id === conversation.teacherId)
              : teachers.find(t => t.id === conversation.teacherId);
            return (
              <TouchableOpacity
                key={conversation.id}
                style={[styles.conversationCard, { backgroundColor: theme.card }]}
                onPress={() => handleConversationPress(conversation)}
              >
                <Image
                  source={{ uri: teacher && 'avatar' in teacher ? teacher.avatar : 'https://ui-avatars.com/api/?name=Teacher' }}
                  style={styles.conversationAvatar}
                />
                <View style={styles.conversationContent}>
                  <View style={styles.conversationHeader}>
                    <Text style={[styles.conversationName, { color: theme.text }]}>
                      {conversation.teacherName}
                    </Text>
                    <Text style={[styles.conversationTime, { color: theme.textSecondary }]}>
                      {formatTime(conversation.lastMessageTime)}
                    </Text>
                  </View>
                  <View style={styles.conversationFooter}>
                    <Text style={[styles.conversationSubject, { color: getSubjectColor(conversation.subject) }]}>
                      {conversation.subject}
                    </Text>
                    <Text style={[styles.conversationPreview, { color: theme.textSecondary }]} numberOfLines={1}>
                      {conversation.lastMessage}
                    </Text>
                  </View>
                </View>
                {conversation.unreadCount > 0 && (
                  <View style={[styles.unreadBadge, { backgroundColor: theme.primary }]}>
                    <Text style={styles.unreadText}>{conversation.unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No conversations yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Start a chat with your child's teacher
            </Text>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Teacher List Modal */}
      <Modal
        visible={showTeacherListModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTeacherListModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Select Teacher</Text>
              <TouchableOpacity onPress={() => setShowTeacherListModal(false)}>
                <Text style={[styles.closeButton, { color: theme.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {isParent && teachersForStudent.length > 0 && (
                <>
                  <Text style={[styles.modalSectionTitle, { color: theme.text }]}>
                    Your Child's Teachers
                  </Text>
                  {teachersForStudent.map((teacher, index) => (
                    <TouchableOpacity
                      key={`${teacher.id}-${index}`}
                      style={[styles.teacherListItem, { borderBottomColor: theme.border }]}
                      onPress={() => handleTeacherSelect(teacher)}
                    >
                      <Image source={{ uri: teacher.avatar }} style={styles.teacherListAvatar} />
                      <View style={styles.teacherListInfo}>
                        <View style={styles.teacherListHeader}>
                          <Text style={[styles.teacherListName, { color: theme.text }]}>
                            {teacher.name}
                          </Text>
                          {teacher.isClassTeacher && (
                            <View style={[styles.classTeacherBadge, { backgroundColor: theme.primary + '20' }]}>
                              <Text style={[styles.classTeacherBadgeText, { color: theme.primary }]}>
                                Class Teacher
                              </Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.teacherListMeta}>
                          <View style={[styles.subjectTag, { backgroundColor: getSubjectColor(teacher.subject) + '20' }]}>
                            <Text style={[styles.subjectTagText, { color: getSubjectColor(teacher.subject) }]}>
                              {teacher.subject}
                            </Text>
                          </View>
                          <Text style={[styles.teacherListClass, { color: theme.textSecondary }]}>
                            Class {teacher.classId}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </>
              )}

              {teachers.length > 0 && (
                <>
                  <Text style={[styles.modalSectionTitle, { color: theme.text, marginTop: 15 }]}>
                    All Teachers
                  </Text>
                  {teachers.map((teacher) => (
                    <TouchableOpacity
                      key={teacher.id}
                      style={[styles.teacherListItem, { borderBottomColor: theme.border }]}
                      onPress={() => handleTeacherSelect(teacher)}
                    >
                      <Image source={{ uri: teacher.avatar }} style={styles.teacherListAvatar} />
                      <View style={styles.teacherListInfo}>
                        <View style={styles.teacherListHeader}>
                          <Text style={[styles.teacherListName, { color: theme.text }]}>
                            {teacher.name}
                          </Text>
                          {teacher.isClassTeacher && (
                            <View style={[styles.classTeacherBadge, { backgroundColor: theme.primary + '20' }]}>
                              <Text style={[styles.classTeacherBadgeText, { color: theme.primary }]}>
                                Class Teacher
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.teacherListSubject, { color: getSubjectColor(teacher.subject) }]}>
                          {teacher.subject}
                        </Text>
                        <Text style={[styles.teacherListQualification, { color: theme.textSecondary }]}>
                          {teacher.qualification} • {teacher.experience}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Parent/Student Chat Modal */}
      <Modal
        visible={showChatModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowChatModal(false)}
      >
        <SafeAreaView style={[styles.chatContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.chatHeader, { backgroundColor: theme.card }]}>
            <TouchableOpacity onPress={() => setShowChatModal(false)} style={styles.backButton}>
              <Text style={[styles.backButtonText, { color: theme.primary }]}>←</Text>
            </TouchableOpacity>
            {selectedTeacher && (
              <View style={styles.chatHeaderInfo}>
                <Image
                  source={{ uri: 'avatar' in selectedTeacher ? selectedTeacher.avatar : 'https://ui-avatars.com/api/?name=Teacher' }}
                  style={styles.chatHeaderAvatarImg}
                />
                <View>
                  <Text style={[styles.chatHeaderName, { color: theme.text }]}>
                    {selectedTeacher.name}
                  </Text>
                  <Text style={[styles.chatHeaderSubject, { color: getSubjectColor(selectedTeacher.subject) }]}>
                    {selectedTeacher.subject}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: false })}
          >
            {currentConversation?.messages.length === 0 ? (
              <View style={styles.emptyChat}>
                <Text style={styles.emptyChatIcon}>👋</Text>
                <Text style={[styles.emptyChatText, { color: theme.textSecondary }]}>
                  Start the conversation
                </Text>
                <Text style={[styles.emptyChatSubtext, { color: theme.textSecondary }]}>
                  Ask your doubts or share concerns about your child's progress
                </Text>
              </View>
            ) : (
              currentConversation?.messages.map((message) => (
                <View
                  key={message.id}
                  style={[
                    styles.messageBubble,
                    message.sender === 'parent' ? styles.sentMessage : styles.receivedMessage,
                    {
                      backgroundColor: message.sender === 'parent' ? theme.primary : theme.card,
                    }
                  ]}
                >
                  <Text style={[
                    styles.messageText,
                    { color: message.sender === 'parent' ? 'white' : theme.text }
                  ]}>
                    {message.text}
                  </Text>
                  <Text style={[
                    styles.messageTime,
                    { color: message.sender === 'parent' ? 'rgba(255,255,255,0.7)' : theme.textSecondary }
                  ]}>
                    {formatMessageTime(message.timestamp)}
                  </Text>
                </View>
              ))
            )}
          </ScrollView>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={0}
          >
            <View style={[styles.inputContainer, { backgroundColor: theme.card }]}>
              <TextInput
                style={[styles.messageInput, { backgroundColor: theme.background, color: theme.text }]}
                placeholder="Type a message..."
                placeholderTextColor={theme.textSecondary}
                value={newMessage}
                onChangeText={setNewMessage}
                multiline
                maxLength={1000}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  { backgroundColor: newMessage.trim() ? theme.primary : theme.border }
                ]}
                onPress={handleSendMessage}
                disabled={!newMessage.trim() || isSending}
              >
                {isSending ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.sendButtonText}>➤</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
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
  newChatButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  newChatButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  unreadBadgeLarge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  unreadTextLarge: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 6,
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterTabText: {
    fontSize: 13,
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontSize: 12,
    marginBottom: 12,
  },
  teacherScroll: {
    marginBottom: 10,
  },
  teacherCard: {
    width: 90,
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  subjectBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  subjectBadgeText: {
    color: 'white',
    fontSize: 9,
    fontWeight: 'bold',
  },
  teacherAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginBottom: 8,
  },
  teacherName: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  teacherSubject: {
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
  },
  classTeacherTag: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  classTeacherText: {
    color: 'white',
    fontSize: 9,
    fontWeight: 'bold',
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  threadAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadAvatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  threadContent: {
    flex: 1,
  },
  threadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  threadName: {
    fontSize: 16,
    fontWeight: '600',
  },
  threadTime: {
    fontSize: 12,
  },
  threadMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  threadStudent: {
    fontSize: 12,
  },
  threadClassTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  threadClassText: {
    fontSize: 10,
    fontWeight: '600',
  },
  threadPreview: {
    fontSize: 14,
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  conversationAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
  },
  conversationTime: {
    fontSize: 12,
  },
  conversationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  conversationSubject: {
    fontSize: 12,
    fontWeight: '500',
  },
  conversationPreview: {
    fontSize: 14,
    flex: 1,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyCard: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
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
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  teacherListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  teacherListAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  teacherListInfo: {
    flex: 1,
  },
  teacherListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  teacherListName: {
    fontSize: 16,
    fontWeight: '600',
  },
  classTeacherBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  classTeacherBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  teacherListMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subjectTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  subjectTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  teacherListClass: {
    fontSize: 12,
  },
  teacherListSubject: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  teacherListQualification: {
    fontSize: 12,
  },
  // Chat styles
  chatContainer: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 5,
    marginRight: 10,
  },
  backButtonText: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  chatHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeaderAvatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  chatHeaderAvatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: '600',
  },
  chatHeaderSubject: {
    fontSize: 12,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 15,
  },
  emptyChat: {
    alignItems: 'center',
    paddingTop: 50,
  },
  emptyChatIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyChatText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyChatSubtext: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 10,
  },
  sentMessage: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  receivedMessage: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 5,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  messageInput: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    maxHeight: 100,
    fontSize: 15,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonText: {
    color: 'white',
    fontSize: 20,
  },
});
