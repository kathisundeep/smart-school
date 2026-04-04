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
  Image,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface ContentItem {
  id: number;
  title: string;
  subject: string;
  type: string;
  thumbnail: string;
  progress: number;
  description: string;
  duration?: string;
  pages?: number;
  questions?: number;
  lessons?: number;
  classFilter?: string;
}

const SUBJECTS = ['All', 'Mathematics', 'Science', 'English', 'Hindi', 'Social Studies', 'Computer Science'];
const CONTENT_TYPES = ['All', 'video', 'pdf', 'quiz', 'course'];
const ADD_SUBJECTS = ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies', 'Computer Science'];
const ADD_TYPES = ['video', 'pdf', 'quiz', 'course'];
const CLASSES = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

const INITIAL_FORM = {
  title: '',
  subject: '',
  type: 'video',
  classFilter: '',
  description: '',
};

export default function DigitalContent() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [content, setContent] = useState<ContentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [showSubjectDropdown, setShowSubjectDropdown] = useState(false);
  const [showClassDropdown, setShowClassDropdown] = useState(false);

  const isTeacher = user?.role === 'teacher';
  const isStudentOrParent = user?.role === 'student' || user?.role === 'parent';
  const userClass = user?.grade ? `Class ${user.grade}` : '';

  const loadContent = async () => {
    try {
      const data = await MockApiService.getDigitalContent(
        selectedSubject === 'All' ? undefined : selectedSubject,
        selectedType === 'All' ? undefined : selectedType
      );
      setContent(data as ContentItem[]);
    } catch (error) {
      console.error('Failed to load digital content:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, [selectedSubject, selectedType]);

  const onRefresh = () => {
    setRefreshing(true);
    loadContent();
  };

  const filteredContent = isStudentOrParent && userClass
    ? content.filter(item => !item.classFilter || item.classFilter === userClass)
    : content;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return '🎬';
      case 'pdf': return '📄';
      case 'quiz': return '❓';
      case 'course': return '📚';
      default: return '📱';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'video': return '#ef4444';
      case 'pdf': return '#f59e0b';
      case 'quiz': return '#10b981';
      case 'course': return '#8b5cf6';
      default: return theme.primary;
    }
  };

  const getContentMeta = (item: ContentItem) => {
    switch (item.type) {
      case 'video': return item.duration || '';
      case 'pdf': return `${item.pages} pages`;
      case 'quiz': return `${item.questions} questions`;
      case 'course': return `${item.lessons} lessons`;
      default: return '';
    }
  };

  const getProgressColor = (progress: number) => {
    if (progress === 100) return theme.success;
    if (progress > 50) return theme.primary;
    if (progress > 0) return theme.warning;
    return theme.textSecondary;
  };

  const handleContentPress = (item: ContentItem) => {
    setSelectedContent(item);
    setShowDetailModal(true);
  };

  const handleAddContent = () => {
    if (!form.title.trim()) {
      Alert.alert('Validation Error', 'Please enter a title');
      return;
    }
    if (!form.subject) {
      Alert.alert('Validation Error', 'Please select a subject');
      return;
    }
    if (!form.classFilter) {
      Alert.alert('Validation Error', 'Please select a class');
      return;
    }
    if (!form.description.trim()) {
      Alert.alert('Validation Error', 'Please enter a description');
      return;
    }

    const newItem: ContentItem = {
      id: Date.now(),
      title: form.title.trim(),
      subject: form.subject,
      type: form.type,
      classFilter: form.classFilter,
      description: form.description.trim(),
      thumbnail: `https://ui-avatars.com/api/?name=${encodeURIComponent(form.title.trim())}&background=${getTypeColor(form.type).replace('#', '')}&color=ffffff`,
      progress: 0,
      ...(form.type === 'video' ? { duration: '0 min' } : {}),
      ...(form.type === 'pdf' ? { pages: 0 } : {}),
      ...(form.type === 'quiz' ? { questions: 0 } : {}),
      ...(form.type === 'course' ? { lessons: 0 } : {}),
    };

    setContent(prev => [newItem, ...prev]);
    setShowAddModal(false);
    setForm(INITIAL_FORM);
    Alert.alert('Success', 'Digital content added successfully!');
  };

  const renderFilterChips = (options: string[], selected: string, onSelect: (value: string) => void) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
      {options.map(option => (
        <TouchableOpacity
          key={option}
          style={[
            styles.filterChip,
            {
              backgroundColor: selected === option ? theme.primary : theme.card,
              borderColor: selected === option ? theme.primary : theme.border,
            }
          ]}
          onPress={() => onSelect(option)}
        >
          <Text style={[
            styles.filterChipText,
            { color: selected === option ? '#ffffff' : theme.text }
          ]}>
            {option === 'All' ? option : (option.charAt(0).toUpperCase() + option.slice(1))}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderContentCard = (item: ContentItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.contentCard, { backgroundColor: theme.card }]}
      onPress={() => handleContentPress(item)}
    >
      <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />
      <View style={styles.contentInfo}>
        <View style={styles.contentHeader}>
          <View style={[styles.typeBadge, { backgroundColor: getTypeColor(item.type) + '20' }]}>
            <Text style={styles.typeIcon}>{getTypeIcon(item.type)}</Text>
            <Text style={[styles.typeText, { color: getTypeColor(item.type) }]}>
              {item.type.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.subject, { color: theme.textSecondary }]}>{item.subject}</Text>
        </View>
        <Text style={[styles.contentTitle, { color: theme.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[styles.contentMeta, { color: theme.textSecondary }]}>
          {getContentMeta(item)}
        </Text>
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: getProgressColor(item.progress),
                  width: `${item.progress}%`,
                }
              ]}
            />
          </View>
          <Text style={[styles.progressText, { color: getProgressColor(item.progress) }]}>
            {item.progress}%
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderDetailModal = () => (
    <Modal
      visible={showDetailModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowDetailModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          {selectedContent && (
            <>
              <Image source={{ uri: selectedContent.thumbnail }} style={styles.modalThumbnail} />
              <View style={styles.modalBody}>
                <View style={[styles.typeBadge, { backgroundColor: getTypeColor(selectedContent.type) + '20' }]}>
                  <Text style={styles.typeIcon}>{getTypeIcon(selectedContent.type)}</Text>
                  <Text style={[styles.typeText, { color: getTypeColor(selectedContent.type) }]}>
                    {selectedContent.type.toUpperCase()}
                  </Text>
                </View>
                <Text style={[styles.modalTitle, { color: theme.text }]}>{selectedContent.title}</Text>
                <Text style={[styles.modalSubject, { color: theme.primary }]}>{selectedContent.subject}</Text>
                <Text style={[styles.modalDescription, { color: theme.textSecondary }]}>
                  {selectedContent.description}
                </Text>
                <View style={styles.modalMeta}>
                  <Text style={[styles.modalMetaText, { color: theme.textSecondary }]}>
                    {getContentMeta(selectedContent)}
                  </Text>
                  <Text style={[styles.modalMetaText, { color: getProgressColor(selectedContent.progress) }]}>
                    Progress: {selectedContent.progress}%
                  </Text>
                </View>
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton, { borderColor: theme.border }]}
                    onPress={() => setShowDetailModal(false)}
                  >
                    <Text style={[styles.cancelButtonText, { color: theme.text }]}>Close</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.actionButton, { backgroundColor: theme.primary }]}
                    onPress={() => {
                      setShowDetailModal(false);
                      // In a real app, this would open the content
                    }}
                  >
                    <Text style={styles.actionButtonText}>
                      {selectedContent.type === 'video' ? 'Play' :
                       selectedContent.type === 'pdf' ? 'View' :
                       selectedContent.type === 'quiz' ? 'Start Quiz' : 'Continue'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  const renderAddModal = () => (
    <Modal
      visible={showAddModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowAddModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
          <ScrollView style={styles.modalBody}>
            <Text style={[styles.modalTitle, { color: theme.text, marginTop: 0 }]}>Add Digital Content</Text>

            {/* Title */}
            <Text style={[styles.formLabel, { color: theme.text }]}>Title</Text>
            <TextInput
              style={[styles.formInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
              placeholder="Enter content title"
              placeholderTextColor={theme.textSecondary}
              value={form.title}
              onChangeText={(text) => setForm(prev => ({ ...prev, title: text }))}
            />

            {/* Subject Dropdown */}
            <Text style={[styles.formLabel, { color: theme.text }]}>Subject</Text>
            <TouchableOpacity
              style={[styles.formInput, styles.dropdownButton, { backgroundColor: theme.background, borderColor: theme.border }]}
              onPress={() => { setShowSubjectDropdown(!showSubjectDropdown); setShowClassDropdown(false); }}
            >
              <Text style={{ color: form.subject ? theme.text : theme.textSecondary }}>
                {form.subject || 'Select subject'}
              </Text>
              <Text style={{ color: theme.textSecondary }}>{showSubjectDropdown ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {showSubjectDropdown && (
              <View style={[styles.dropdownList, { backgroundColor: theme.card, borderColor: theme.border }]}>
                {ADD_SUBJECTS.map(subj => (
                  <TouchableOpacity
                    key={subj}
                    style={[styles.dropdownItem, { borderBottomColor: theme.border }]}
                    onPress={() => { setForm(prev => ({ ...prev, subject: subj })); setShowSubjectDropdown(false); }}
                  >
                    <Text style={[styles.dropdownItemText, { color: form.subject === subj ? theme.primary : theme.text }]}>
                      {subj}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Type Chips */}
            <Text style={[styles.formLabel, { color: theme.text }]}>Type</Text>
            <View style={styles.typeChipsRow}>
              {ADD_TYPES.map(type => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: form.type === type ? getTypeColor(type) : theme.background,
                      borderColor: form.type === type ? getTypeColor(type) : theme.border,
                    }
                  ]}
                  onPress={() => setForm(prev => ({ ...prev, type }))}
                >
                  <Text style={styles.typeChipIcon}>{getTypeIcon(type)}</Text>
                  <Text style={[
                    styles.typeChipText,
                    { color: form.type === type ? '#ffffff' : theme.text }
                  ]}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Class Dropdown */}
            <Text style={[styles.formLabel, { color: theme.text }]}>Class</Text>
            <TouchableOpacity
              style={[styles.formInput, styles.dropdownButton, { backgroundColor: theme.background, borderColor: theme.border }]}
              onPress={() => { setShowClassDropdown(!showClassDropdown); setShowSubjectDropdown(false); }}
            >
              <Text style={{ color: form.classFilter ? theme.text : theme.textSecondary }}>
                {form.classFilter || 'Select class'}
              </Text>
              <Text style={{ color: theme.textSecondary }}>{showClassDropdown ? '▲' : '▼'}</Text>
            </TouchableOpacity>
            {showClassDropdown && (
              <View style={[styles.dropdownList, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                  {CLASSES.map(cls => (
                    <TouchableOpacity
                      key={cls}
                      style={[styles.dropdownItem, { borderBottomColor: theme.border }]}
                      onPress={() => { setForm(prev => ({ ...prev, classFilter: cls })); setShowClassDropdown(false); }}
                    >
                      <Text style={[styles.dropdownItemText, { color: form.classFilter === cls ? theme.primary : theme.text }]}>
                        {cls}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Description */}
            <Text style={[styles.formLabel, { color: theme.text }]}>Description</Text>
            <TextInput
              style={[styles.formInput, styles.textArea, { backgroundColor: theme.background, color: theme.text, borderColor: theme.border }]}
              placeholder="Enter content description"
              placeholderTextColor={theme.textSecondary}
              value={form.description}
              onChangeText={(text) => setForm(prev => ({ ...prev, description: text }))}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { borderColor: theme.border }]}
                onPress={() => { setShowAddModal(false); setForm(INITIAL_FORM); setShowSubjectDropdown(false); setShowClassDropdown(false); }}
              >
                <Text style={[styles.cancelButtonText, { color: theme.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.actionButton, { backgroundColor: theme.primary }]}
                onPress={handleAddContent}
              >
                <Text style={styles.actionButtonText}>Add Content</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Loading content...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('digital_content') || 'Digital Content'}
        </Text>
      </View>

      {isStudentOrParent && userClass ? (
        <View style={[styles.classNote, { backgroundColor: theme.primary + '15' }]}>
          <Text style={[styles.classNoteText, { color: theme.primary }]}>
            Showing content for your class ({userClass})
          </Text>
        </View>
      ) : null}

      <View style={styles.filtersContainer}>
        <Text style={[styles.filterLabel, { color: theme.textSecondary }]}>Subject</Text>
        {renderFilterChips(SUBJECTS, selectedSubject, setSelectedSubject)}
        <Text style={[styles.filterLabel, { color: theme.textSecondary, marginTop: 10 }]}>Type</Text>
        {renderFilterChips(CONTENT_TYPES, selectedType, setSelectedType)}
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
        {filteredContent.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No content found for the selected filters
            </Text>
          </View>
        ) : (
          <View style={styles.contentGrid}>
            {filteredContent.map(renderContentCard)}
          </View>
        )}
      </ScrollView>

      {isTeacher && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: theme.primary }]}
          onPress={() => setShowAddModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {renderDetailModal()}
      {renderAddModal()}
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
  classNote: {
    marginHorizontal: 15,
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  classNoteText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filtersContainer: {
    padding: 15,
    paddingBottom: 5,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  contentGrid: {
    paddingBottom: 20,
  },
  contentCard: {
    flexDirection: 'row',
    borderRadius: 12,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  thumbnail: {
    width: 100,
    height: 120,
  },
  contentInfo: {
    flex: 1,
    padding: 12,
  },
  contentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  typeIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  subject: {
    fontSize: 11,
  },
  contentTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 20,
  },
  contentMeta: {
    fontSize: 12,
    marginBottom: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
    width: 35,
    textAlign: 'right',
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
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalThumbnail: {
    width: '100%',
    height: 200,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalBody: {
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 6,
  },
  modalSubject: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  modalDescription: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
  },
  modalMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalMetaText: {
    fontSize: 13,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actionButton: {},
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '600',
    lineHeight: 30,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 14,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: {
    minHeight: 100,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownList: {
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  dropdownItemText: {
    fontSize: 15,
  },
  typeChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  typeChipIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  typeChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
