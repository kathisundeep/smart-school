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

interface Announcement {
  id: number;
  title: string;
  content: string;
  author: string;
  authorId: string;
  date: string;
  targetAudience: 'all' | 'parents' | 'students' | 'teachers';
  classFilter?: string;
  isImportant: boolean;
  hasAttachment: boolean;
}

interface ClassInfo {
  id: string;
  name: string;
  section: string;
  studentCount: number;
}

const AUDIENCE_OPTIONS = [
  { id: 'all', label: 'Everyone', icon: '👥' },
  { id: 'parents', label: 'Parents', icon: '👨‍👩‍👧' },
  { id: 'students', label: 'Students', icon: '🎒' },
  { id: 'teachers', label: 'Teachers', icon: '👨‍🏫' },
];

export default function Announcements() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const isTeacher = user?.role === 'teacher';
  const isManagement = user?.role === 'management' || user?.role === 'admin';
  const canCreate = isTeacher || isManagement;

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [teacherClasses, setTeacherClasses] = useState<ClassInfo[]>([]);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [form, setForm] = useState({
    title: '',
    content: '',
    targetAudience: 'all' as 'all' | 'parents' | 'students' | 'teachers',
    classFilter: '',
    isImportant: false,
  });

  // Filter state
  const [activeFilter, setActiveFilter] = useState<'all' | 'mine' | 'important'>('all');

  const loadAnnouncements = async () => {
    try {
      const [data, classes] = await Promise.all([
        MockApiService.getAnnouncements(),
        canCreate ? MockApiService.getTeacherClasses(user?.id || 'teacher-1') : Promise.resolve([]),
      ]);
      setAnnouncements(data);
      setTeacherClasses(classes);
    } catch (error) {
      console.error('Failed to load announcements:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAnnouncements();
  };

  const resetForm = () => {
    setForm({
      title: '',
      content: '',
      targetAudience: 'all',
      classFilter: '',
      isImportant: false,
    });
  };

  const openCreateModal = () => {
    resetForm();
    setEditingAnnouncement(null);
    setShowCreateModal(true);
  };

  const openEditModal = (announcement: Announcement) => {
    setForm({
      title: announcement.title,
      content: announcement.content,
      targetAudience: announcement.targetAudience,
      classFilter: announcement.classFilter || '',
      isImportant: announcement.isImportant,
    });
    setEditingAnnouncement(announcement);
    setShowCreateModal(true);
  };

  const openDetailModal = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setShowDetailModal(true);
  };

  const validateForm = () => {
    if (!form.title.trim()) {
      Alert.alert('Validation Error', 'Please enter a title');
      return false;
    }
    if (!form.content.trim()) {
      Alert.alert('Validation Error', 'Please enter content');
      return false;
    }
    return true;
  };

  const saveAnnouncement = async () => {
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      if (editingAnnouncement) {
        await MockApiService.updateAnnouncement(editingAnnouncement.id, {
          ...form,
          authorId: user?.id || 'teacher-1',
          author: user?.name || 'Teacher',
        });
        Alert.alert('Success', 'Announcement updated successfully!');
      } else {
        await MockApiService.createAnnouncement({
          ...form,
          authorId: user?.id || 'teacher-1',
          author: user?.name || 'Teacher',
        });
        Alert.alert('Success', 'Announcement created successfully!');
      }
      setShowCreateModal(false);
      loadAnnouncements();
    } catch (error) {
      console.error('Failed to save announcement:', error);
      Alert.alert('Error', 'Failed to save announcement');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAnnouncement = async (announcement: Announcement) => {
    Alert.alert(
      'Delete Announcement',
      `Are you sure you want to delete "${announcement.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await MockApiService.deleteAnnouncement(announcement.id);
              Alert.alert('Success', 'Announcement deleted successfully!');
              setShowDetailModal(false);
              loadAnnouncements();
            } catch (error) {
              console.error('Failed to delete announcement:', error);
              Alert.alert('Error', 'Failed to delete announcement');
            }
          }
        }
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  };

  const getAudienceIcon = (audience: string) => {
    const option = AUDIENCE_OPTIONS.find(o => o.id === audience);
    return option?.icon || '👥';
  };

  const getAudienceLabel = (audience: string) => {
    const option = AUDIENCE_OPTIONS.find(o => o.id === audience);
    return option?.label || 'Everyone';
  };

  // Filter announcements
  const filteredAnnouncements = React.useMemo(() => {
    let filtered = [...announcements];

    if (activeFilter === 'mine') {
      filtered = filtered.filter(a => a.authorId === user?.id);
    } else if (activeFilter === 'important') {
      filtered = filtered.filter(a => a.isImportant);
    }

    // Sort by date (newest first)
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [announcements, activeFilter, user?.id]);

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading announcements...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: theme.text }]}>
            Announcements
          </Text>
          {canCreate && (
            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: theme.primary }]}
              onPress={openCreateModal}
            >
              <Text style={styles.createButtonText}>+ Create</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filterContainer, { backgroundColor: theme.card }]}>
        <TouchableOpacity
          style={[
            styles.filterTab,
            activeFilter === 'all' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setActiveFilter('all')}
        >
          <Text style={[
            styles.filterTabText,
            { color: activeFilter === 'all' ? 'white' : theme.textSecondary }
          ]}>
            All
          </Text>
        </TouchableOpacity>
        {canCreate && (
          <TouchableOpacity
            style={[
              styles.filterTab,
              activeFilter === 'mine' && { backgroundColor: theme.primary }
            ]}
            onPress={() => setActiveFilter('mine')}
          >
            <Text style={[
              styles.filterTabText,
              { color: activeFilter === 'mine' ? 'white' : theme.textSecondary }
            ]}>
              My Posts
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.filterTab,
            activeFilter === 'important' && { backgroundColor: theme.primary }
          ]}
          onPress={() => setActiveFilter('important')}
        >
          <Text style={[
            styles.filterTabText,
            { color: activeFilter === 'important' ? 'white' : theme.textSecondary }
          ]}>
            Important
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
        {filteredAnnouncements.length > 0 ? (
          filteredAnnouncements.map((announcement) => (
            <TouchableOpacity
              key={announcement.id}
              style={[
                styles.announcementCard,
                { backgroundColor: theme.card },
                announcement.isImportant && styles.importantCard,
              ]}
              onPress={() => openDetailModal(announcement)}
              activeOpacity={0.7}
            >
              {announcement.isImportant && (
                <View style={[styles.importantIndicator, { backgroundColor: '#ef4444' }]} />
              )}
              <View style={styles.announcementContent}>
                <View style={styles.announcementHeader}>
                  <View style={styles.announcementMeta}>
                    <Text style={styles.audienceIcon}>{getAudienceIcon(announcement.targetAudience)}</Text>
                    <View style={[styles.audienceTag, { backgroundColor: theme.primary + '20' }]}>
                      <Text style={[styles.audienceText, { color: theme.primary }]}>
                        {getAudienceLabel(announcement.targetAudience)}
                      </Text>
                    </View>
                    {announcement.isImportant && (
                      <View style={[styles.importantTag, { backgroundColor: '#ef444420' }]}>
                        <Text style={styles.importantText}>Important</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.announcementDate, { color: theme.textSecondary }]}>
                    {formatDate(announcement.date)}
                  </Text>
                </View>

                <Text style={[styles.announcementTitle, { color: theme.text }]} numberOfLines={2}>
                  {announcement.title}
                </Text>
                <Text style={[styles.announcementPreview, { color: theme.textSecondary }]} numberOfLines={2}>
                  {announcement.content}
                </Text>

                <View style={styles.announcementFooter}>
                  <Text style={[styles.authorText, { color: theme.textSecondary }]}>
                    By {announcement.author}
                  </Text>
                  {announcement.hasAttachment && (
                    <View style={styles.attachmentIndicator}>
                      <Text style={styles.attachmentIcon}>📎</Text>
                      <Text style={[styles.attachmentText, { color: theme.textSecondary }]}>
                        Attachment
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>📢</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No announcements yet
            </Text>
            {canCreate && (
              <TouchableOpacity
                style={[styles.emptyActionButton, { backgroundColor: theme.primary }]}
                onPress={openCreateModal}
              >
                <Text style={styles.emptyActionText}>Create Announcement</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Create/Edit Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {editingAnnouncement ? 'Edit Announcement' : 'Create Announcement'}
              </Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Text style={[styles.modalClose, { color: theme.primary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Title */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Title *</Text>
                <TextInput
                  style={[styles.formInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
                  value={form.title}
                  onChangeText={(value) => setForm(prev => ({ ...prev, title: value }))}
                  placeholder="Announcement title"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>

              {/* Content */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Content *</Text>
                <TextInput
                  style={[
                    styles.formInput,
                    styles.formTextarea,
                    { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }
                  ]}
                  value={form.content}
                  onChangeText={(value) => setForm(prev => ({ ...prev, content: value }))}
                  placeholder="Write your announcement..."
                  placeholderTextColor={theme.textSecondary}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                />
              </View>

              {/* Target Audience */}
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Target Audience</Text>
                <View style={styles.audienceOptions}>
                  {AUDIENCE_OPTIONS.map((option) => (
                    <TouchableOpacity
                      key={option.id}
                      style={[
                        styles.audienceOption,
                        {
                          backgroundColor: form.targetAudience === option.id ? theme.primary : theme.background,
                          borderColor: theme.primary,
                        }
                      ]}
                      onPress={() => setForm(prev => ({ ...prev, targetAudience: option.id as any }))}
                    >
                      <Text style={styles.audienceOptionIcon}>{option.icon}</Text>
                      <Text style={[
                        styles.audienceOptionText,
                        { color: form.targetAudience === option.id ? 'white' : theme.text }
                      ]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Class Filter */}
              {teacherClasses.length > 0 && (
                <View style={styles.formGroup}>
                  <Text style={[styles.formLabel, { color: theme.text }]}>Class Filter (Optional)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.classOptions}>
                      <TouchableOpacity
                        style={[
                          styles.classOption,
                          {
                            backgroundColor: !form.classFilter ? theme.primary : theme.background,
                            borderColor: theme.primary,
                          }
                        ]}
                        onPress={() => setForm(prev => ({ ...prev, classFilter: '' }))}
                      >
                        <Text style={[
                          styles.classOptionText,
                          { color: !form.classFilter ? 'white' : theme.text }
                        ]}>
                          All Classes
                        </Text>
                      </TouchableOpacity>
                      {teacherClasses.map((cls) => (
                        <TouchableOpacity
                          key={cls.id}
                          style={[
                            styles.classOption,
                            {
                              backgroundColor: form.classFilter === cls.id ? theme.primary : theme.background,
                              borderColor: theme.primary,
                            }
                          ]}
                          onPress={() => setForm(prev => ({ ...prev, classFilter: cls.id }))}
                        >
                          <Text style={[
                            styles.classOptionText,
                            { color: form.classFilter === cls.id ? 'white' : theme.text }
                          ]}>
                            {cls.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              )}

              {/* Important Toggle */}
              <TouchableOpacity
                style={[
                  styles.importantToggle,
                  {
                    backgroundColor: form.isImportant ? '#ef444420' : theme.background,
                    borderColor: form.isImportant ? '#ef4444' : theme.border,
                  }
                ]}
                onPress={() => setForm(prev => ({ ...prev, isImportant: !prev.isImportant }))}
              >
                <Text style={styles.importantToggleIcon}>{form.isImportant ? '🔴' : '⚪'}</Text>
                <Text style={[styles.importantToggleText, { color: form.isImportant ? '#ef4444' : theme.text }]}>
                  Mark as Important
                </Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.saveButton, { backgroundColor: theme.primary }]}
                onPress={saveAnnouncement}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingAnnouncement ? 'Update Announcement' : 'Post Announcement'}
                  </Text>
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
            {selectedAnnouncement && (
              <>
                <View style={styles.detailHeader}>
                  <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                    <Text style={[styles.backButtonText, { color: theme.primary }]}>← Back</Text>
                  </TouchableOpacity>
                  {selectedAnnouncement.authorId === user?.id && (
                    <View style={styles.detailActions}>
                      <TouchableOpacity
                        style={[styles.detailActionButton, { backgroundColor: theme.primary + '20' }]}
                        onPress={() => {
                          setShowDetailModal(false);
                          openEditModal(selectedAnnouncement);
                        }}
                      >
                        <Text style={[styles.detailActionText, { color: theme.primary }]}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.detailActionButton, { backgroundColor: '#ef444420' }]}
                        onPress={() => deleteAnnouncement(selectedAnnouncement)}
                      >
                        <Text style={[styles.detailActionText, { color: '#ef4444' }]}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <ScrollView style={styles.detailBody}>
                  <View style={styles.detailMeta}>
                    <Text style={styles.detailAudienceIcon}>{getAudienceIcon(selectedAnnouncement.targetAudience)}</Text>
                    <View style={[styles.audienceTag, { backgroundColor: theme.primary + '20' }]}>
                      <Text style={[styles.audienceText, { color: theme.primary }]}>
                        {getAudienceLabel(selectedAnnouncement.targetAudience)}
                      </Text>
                    </View>
                    {selectedAnnouncement.isImportant && (
                      <View style={[styles.importantTag, { backgroundColor: '#ef444420' }]}>
                        <Text style={styles.importantText}>Important</Text>
                      </View>
                    )}
                  </View>

                  <Text style={[styles.detailTitle, { color: theme.text }]}>
                    {selectedAnnouncement.title}
                  </Text>

                  <View style={styles.detailInfo}>
                    <Text style={[styles.detailAuthor, { color: theme.textSecondary }]}>
                      Posted by {selectedAnnouncement.author}
                    </Text>
                    <Text style={[styles.detailDate, { color: theme.textSecondary }]}>
                      {new Date(selectedAnnouncement.date).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>

                  <View style={[styles.detailDivider, { backgroundColor: theme.border }]} />

                  <Text style={[styles.detailContent, { color: theme.text }]}>
                    {selectedAnnouncement.content}
                  </Text>

                  {selectedAnnouncement.hasAttachment && (
                    <View style={[styles.attachmentSection, { backgroundColor: theme.background }]}>
                      <Text style={styles.attachmentSectionIcon}>📎</Text>
                      <View style={styles.attachmentSectionContent}>
                        <Text style={[styles.attachmentSectionTitle, { color: theme.text }]}>
                          Attachment
                        </Text>
                        <Text style={[styles.attachmentSectionText, { color: theme.textSecondary }]}>
                          document.pdf
                        </Text>
                      </View>
                      <TouchableOpacity style={[styles.downloadButton, { backgroundColor: theme.primary }]}>
                        <Text style={styles.downloadButtonText}>Download</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </ScrollView>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  createButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 10,
    marginHorizontal: 15,
    marginTop: 15,
    borderRadius: 12,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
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
  announcementCard: {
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
  importantCard: {
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  importantIndicator: {
    width: 4,
  },
  announcementContent: {
    flex: 1,
    padding: 15,
  },
  announcementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  announcementMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  audienceIcon: {
    fontSize: 16,
  },
  audienceTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  audienceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  importantTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  importantText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#ef4444',
  },
  announcementDate: {
    fontSize: 12,
  },
  announcementTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  announcementPreview: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  announcementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorText: {
    fontSize: 12,
  },
  attachmentIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  attachmentIcon: {
    fontSize: 14,
  },
  attachmentText: {
    fontSize: 12,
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
    fontSize: 16,
    marginBottom: 15,
  },
  emptyActionButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyActionText: {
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
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  formInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
  },
  formTextarea: {
    height: 120,
    paddingTop: 12,
  },
  audienceOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  audienceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  audienceOptionIcon: {
    fontSize: 16,
  },
  audienceOptionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  classOptions: {
    flexDirection: 'row',
    gap: 10,
  },
  classOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  classOptionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  importantToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  importantToggleIcon: {
    fontSize: 16,
  },
  importantToggleText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Detail Modal Styles
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  detailActions: {
    flexDirection: 'row',
    gap: 10,
  },
  detailActionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  detailActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  detailBody: {
    padding: 20,
  },
  detailMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
  },
  detailAudienceIcon: {
    fontSize: 24,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  detailInfo: {
    marginBottom: 15,
  },
  detailAuthor: {
    fontSize: 14,
    marginBottom: 4,
  },
  detailDate: {
    fontSize: 13,
  },
  detailDivider: {
    height: 1,
    marginBottom: 15,
  },
  detailContent: {
    fontSize: 16,
    lineHeight: 24,
  },
  attachmentSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
    gap: 12,
  },
  attachmentSectionIcon: {
    fontSize: 24,
  },
  attachmentSectionContent: {
    flex: 1,
  },
  attachmentSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  attachmentSectionText: {
    fontSize: 12,
  },
  downloadButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  downloadButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
});
