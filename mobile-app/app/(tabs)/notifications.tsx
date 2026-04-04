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

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export default function Notifications() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);
  const [showModal, setShowModal] = useState(false);

  const loadNotifications = async () => {
    try {
      const data = await MockApiService.getNotifications(user?.id);
      setNotifications(data);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'warning': return '⚠️';
      case 'success': return '✅';
      case 'info': return 'ℹ️';
      case 'error': return '❌';
      case 'assignment': return '📝';
      case 'fee': return '💰';
      case 'meeting': return '👥';
      case 'announcement': return '📢';
      default: return '🔔';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'warning': return theme.warning;
      case 'success': return theme.success;
      case 'error': return theme.error || '#ef4444';
      case 'info':
      default: return theme.primary;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatFullDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
  };

  const handleNotificationPress = (notification: NotificationItem) => {
    setSelectedNotification(notification);
    setShowModal(true);

    // Mark as read when opened
    if (!notification.isRead) {
      setNotifications(notifications.map(n =>
        n.id === notification.id ? { ...n, isRead: true } : n
      ));
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedNotification(null);
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading notifications...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View style={styles.headerTop}>
          <Text style={[styles.title, { color: theme.text }]}>
            {getLabel('notifications')}
          </Text>
          {unreadCount > 0 && (
            <View style={[styles.badge, { backgroundColor: theme.primary }]}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={[styles.markAllButton, { backgroundColor: theme.primary }]}
            onPress={markAllAsRead}
          >
            <Text style={styles.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
        )}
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
        {notifications.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No notifications yet
            </Text>
          </View>
        ) : (
          <>
            {/* Unread Notifications */}
            {notifications.filter(n => !n.isRead).length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  New ({notifications.filter(n => !n.isRead).length})
                </Text>
                {notifications.filter(n => !n.isRead).map((notification) => (
                  <TouchableOpacity
                    key={notification.id}
                    style={[
                      styles.notificationCard,
                      {
                        backgroundColor: getNotificationColor(notification.type) + '10',
                        borderColor: getNotificationColor(notification.type),
                        borderLeftWidth: 4,
                      }
                    ]}
                    onPress={() => handleNotificationPress(notification)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.notificationContent}>
                      <View style={styles.notificationHeader}>
                        <View style={[
                          styles.iconContainer,
                          { backgroundColor: getNotificationColor(notification.type) + '20' }
                        ]}>
                          <Text style={styles.notificationIcon}>
                            {getNotificationIcon(notification.type)}
                          </Text>
                        </View>
                        <View style={styles.notificationTextContent}>
                          <Text style={[
                            styles.notificationTitle,
                            { color: theme.text, fontWeight: '600' }
                          ]}>
                            {notification.title}
                          </Text>
                          <Text
                            style={[styles.notificationMessage, { color: theme.textSecondary }]}
                            numberOfLines={2}
                          >
                            {notification.message}
                          </Text>
                          <Text style={[styles.notificationTime, { color: theme.textSecondary }]}>
                            {formatTimeAgo(notification.createdAt)}
                          </Text>
                        </View>
                        <View style={[styles.unreadIndicator, { backgroundColor: getNotificationColor(notification.type) }]} />
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {/* Read Notifications */}
            {notifications.filter(n => n.isRead).length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 20 }]}>
                  Earlier ({notifications.filter(n => n.isRead).length})
                </Text>
                {notifications.filter(n => n.isRead).map((notification) => (
                  <TouchableOpacity
                    key={notification.id}
                    style={[
                      styles.notificationCard,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        borderWidth: 1,
                      }
                    ]}
                    onPress={() => handleNotificationPress(notification)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.notificationContent}>
                      <View style={styles.notificationHeader}>
                        <View style={[
                          styles.iconContainer,
                          { backgroundColor: theme.background }
                        ]}>
                          <Text style={styles.notificationIcon}>
                            {getNotificationIcon(notification.type)}
                          </Text>
                        </View>
                        <View style={styles.notificationTextContent}>
                          <Text style={[
                            styles.notificationTitle,
                            { color: theme.text }
                          ]}>
                            {notification.title}
                          </Text>
                          <Text
                            style={[styles.notificationMessage, { color: theme.textSecondary }]}
                            numberOfLines={2}
                          >
                            {notification.message}
                          </Text>
                          <Text style={[styles.notificationTime, { color: theme.textSecondary }]}>
                            {formatTimeAgo(notification.createdAt)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Notification Detail Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            {selectedNotification && (
              <>
                {/* Modal Header */}
                <View style={[
                  styles.modalHeader,
                  { backgroundColor: getNotificationColor(selectedNotification.type) + '15' }
                ]}>
                  <View style={[
                    styles.modalIconContainer,
                    { backgroundColor: getNotificationColor(selectedNotification.type) + '30' }
                  ]}>
                    <Text style={styles.modalIcon}>
                      {getNotificationIcon(selectedNotification.type)}
                    </Text>
                  </View>
                  <View style={styles.modalHeaderText}>
                    <Text style={[styles.modalTitle, { color: theme.text }]}>
                      {selectedNotification.title}
                    </Text>
                    <View style={[
                      styles.modalTypeTag,
                      { backgroundColor: getNotificationColor(selectedNotification.type) + '20' }
                    ]}>
                      <Text style={[
                        styles.modalTypeText,
                        { color: getNotificationColor(selectedNotification.type) }
                      ]}>
                        {selectedNotification.type.charAt(0).toUpperCase() + selectedNotification.type.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Modal Body */}
                <ScrollView style={styles.modalBody}>
                  <Text style={[styles.modalTimestamp, { color: theme.textSecondary }]}>
                    📅 {formatFullDate(selectedNotification.createdAt)}
                  </Text>

                  <View style={[styles.modalDivider, { backgroundColor: theme.border }]} />

                  <Text style={[styles.modalMessage, { color: theme.text }]}>
                    {selectedNotification.message}
                  </Text>
                </ScrollView>

                {/* Modal Footer */}
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={[styles.closeButton, { backgroundColor: theme.primary }]}
                    onPress={handleCloseModal}
                  >
                    <Text style={styles.closeButtonText}>Close</Text>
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  badge: {
    marginLeft: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    minWidth: 24,
    alignItems: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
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
  markAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  markAllText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  notificationCard: {
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  notificationContent: {
    padding: 15,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationIcon: {
    fontSize: 22,
  },
  notificationTextContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 14,
    marginBottom: 6,
    lineHeight: 20,
  },
  notificationTime: {
    fontSize: 12,
  },
  unreadIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 5,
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
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  modalIcon: {
    fontSize: 28,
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
  modalBody: {
    padding: 20,
    paddingTop: 0,
  },
  modalTimestamp: {
    fontSize: 14,
    marginBottom: 15,
  },
  modalDivider: {
    height: 1,
    marginBottom: 15,
  },
  modalMessage: {
    fontSize: 16,
    lineHeight: 26,
  },
  modalFooter: {
    padding: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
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
