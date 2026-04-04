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

interface PointEntry {
  id: string;
  date: string;
  type: 'merit' | 'demerit';
  points: number;
  reason: string;
  category: string;
  awardedBy: string;
  awardedTo: string;
}

interface StudentDiscipline {
  studentName: string;
  className: string;
  totalMerit: number;
  totalDemerit: number;
  netPoints: number;
  grade: 'A' | 'B' | 'C' | 'D';
  history: PointEntry[];
}

interface SchoolDisciplineOverview {
  totalStudents: number;
  averageMerit: number;
  averageDemerit: number;
  gradeDistribution: { grade: string; count: number; percentage: number }[];
}

// --- Mock Data ---

const mockStudentDiscipline: StudentDiscipline = {
  studentName: 'Aarav Sharma',
  className: 'Class 8-A',
  totalMerit: 42,
  totalDemerit: 8,
  netPoints: 34,
  grade: 'A',
  history: [
    { id: '1', date: '2026-04-03', type: 'merit', points: 5, reason: 'Won inter-school science quiz', category: 'Academics', awardedBy: 'Ms. Priya Nair', awardedTo: 'Aarav Sharma' },
    { id: '2', date: '2026-04-01', type: 'demerit', points: 2, reason: 'Late submission of homework', category: 'Academics', awardedBy: 'Mr. Ramesh Gupta', awardedTo: 'Aarav Sharma' },
    { id: '3', date: '2026-03-28', type: 'merit', points: 3, reason: 'Helped organize sports day event', category: 'Leadership', awardedBy: 'Mr. Anil Verma', awardedTo: 'Aarav Sharma' },
    { id: '4', date: '2026-03-25', type: 'merit', points: 5, reason: 'Perfect attendance for the month', category: 'Attendance', awardedBy: 'System', awardedTo: 'Aarav Sharma' },
    { id: '5', date: '2026-03-20', type: 'demerit', points: 3, reason: 'Disrupted class during lecture', category: 'Behavior', awardedBy: 'Ms. Priya Nair', awardedTo: 'Aarav Sharma' },
    { id: '6', date: '2026-03-15', type: 'merit', points: 4, reason: 'Excellent project presentation', category: 'Academics', awardedBy: 'Mr. Ramesh Gupta', awardedTo: 'Aarav Sharma' },
    { id: '7', date: '2026-03-10', type: 'merit', points: 2, reason: 'Volunteered for cleanliness drive', category: 'Community', awardedBy: 'Mr. Anil Verma', awardedTo: 'Priya Patel' },
    { id: '8', date: '2026-03-05', type: 'demerit', points: 3, reason: 'Uniform code violation', category: 'Discipline', awardedBy: 'Ms. Sunita Rao', awardedTo: 'Rohan Mehta' },
    { id: '9', date: '2026-03-01', type: 'merit', points: 5, reason: 'Top scorer in monthly test', category: 'Academics', awardedBy: 'Mr. Ramesh Gupta', awardedTo: 'Aarav Sharma' },
    { id: '10', date: '2026-02-25', type: 'merit', points: 3, reason: 'Basketball team captain - led to victory', category: 'Sports', awardedBy: 'Mr. Anil Verma', awardedTo: 'Aarav Sharma' },
  ],
};

const mockClasses = ['8-A', '8-B', '9-A', '9-B', '10-A', '10-B', '11-A', '11-B', '12-A'];

const mockStudentsByClass: Record<string, string[]> = {
  '8-A': ['Aarav Sharma', 'Priya Patel', 'Rohan Mehta', 'Sneha Reddy', 'Vikram Singh'],
  '8-B': ['Ananya Gupta', 'Karan Joshi', 'Diya Iyer', 'Arjun Kumar', 'Meera Nair'],
  '9-A': ['Ravi Tiwari', 'Pooja Deshmukh', 'Amit Kulkarni', 'Neha Kapoor', 'Siddharth Rao'],
  '9-B': ['Rahul Verma', 'Kavya Menon', 'Deepak Pandey', 'Ishita Bansal', 'Manish Shetty'],
  '10-A': ['Ananya Gupta', 'Tarun Bhatt', 'Simran Kaur', 'Nitin Agarwal', 'Ritika Jain'],
  '10-B': ['Sneha Reddy', 'Varun Malhotra', 'Swati Mishra', 'Pranav Nambiar', 'Aisha Khan'],
  '11-A': ['Aditya Saxena', 'Megha Pillai', 'Harsh Chauhan', 'Divya Rathi', 'Kunal Bose'],
  '11-B': ['Sakshi Dubey', 'Rohit Yadav', 'Ankita Srivastava', 'Gaurav Thakur', 'Nidhi Sharma'],
  '12-A': ['Vivek Oberoi', 'Shruti Iyer', 'Abhishek Jha', 'Pallavi Reddy', 'Mohit Choudhary'],
};

const mockCategories = ['Academics', 'Behavior', 'Attendance', 'Leadership', 'Sports', 'Community', 'Discipline'];

const mockRules = [
  'R-01: Academic Integrity',
  'R-02: Attendance Policy',
  'R-03: Uniform Code',
  'R-04: Behavior Standards',
  'R-05: Property Respect',
  'R-06: Anti-Bullying',
  'R-07: Digital Ethics',
  'R-08: Sports Conduct',
  'R-09: Lab Safety',
  'R-10: Community Service',
];

const mockSchoolOverview: SchoolDisciplineOverview = {
  totalStudents: 1240,
  averageMerit: 28.5,
  averageDemerit: 6.2,
  gradeDistribution: [
    { grade: 'A', count: 372, percentage: 30 },
    { grade: 'B', count: 496, percentage: 40 },
    { grade: 'C', count: 273, percentage: 22 },
    { grade: 'D', count: 99, percentage: 8 },
  ],
};

const mockTopPerformers = [
  { name: 'Ananya Gupta', className: '10-A', netPoints: 58, grade: 'A' },
  { name: 'Rahul Verma', className: '9-B', netPoints: 52, grade: 'A' },
  { name: 'Diya Iyer', className: '8-A', netPoints: 48, grade: 'A' },
  { name: 'Aarav Sharma', className: '8-A', netPoints: 34, grade: 'A' },
  { name: 'Sneha Reddy', className: '10-B', netPoints: 32, grade: 'A' },
];

const mockNeedAttention = [
  { name: 'Karan Joshi', className: '9-A', netPoints: -8, grade: 'D', recentIncident: 'Repeated tardiness' },
  { name: 'Nikhil Saxena', className: '7-C', netPoints: -5, grade: 'D', recentIncident: 'Bullying complaint' },
  { name: 'Ravi Tiwari', className: '8-B', netPoints: -3, grade: 'D', recentIncident: 'Damaged school property' },
];

export default function Discipline() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [awardModalVisible, setAwardModalVisible] = useState(false);

  // Teacher form state
  const [formType, setFormType] = useState<'merit' | 'demerit'>('merit');
  const [formClass, setFormClass] = useState('');
  const [formStudent, setFormStudent] = useState('');
  const [formPoints, setFormPoints] = useState('');
  const [formReason, setFormReason] = useState('');
  const [formCategory, setFormCategory] = useState('Academics');
  const [formRule, setFormRule] = useState('');
  const [classPickerVisible, setClassPickerVisible] = useState(false);
  const [studentPickerVisible, setStudentPickerVisible] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [rulePickerVisible, setRulePickerVisible] = useState(false);

  const isStudent = user?.role === 'student';
  const isParent = user?.role === 'parent';
  const isTeacher = user?.role === 'teacher';
  const isHOD = user?.role === 'hod';
  const isAdmin = user?.role === 'admin' || user?.role === 'management' || user?.role === 'principal';

  const filteredStudents = formClass ? (mockStudentsByClass[formClass] || []) : [];

  const resetFormState = () => {
    setFormType('merit');
    setFormClass('');
    setFormStudent('');
    setFormPoints('');
    setFormReason('');
    setFormCategory('Academics');
    setFormRule('');
    setClassPickerVisible(false);
    setStudentPickerVisible(false);
    setCategoryPickerVisible(false);
    setRulePickerVisible(false);
  };

  const loadData = async () => {
    try {
      await new Promise((res) => setTimeout(res, 600));
    } catch (error) {
      console.error('Failed to load discipline data:', error);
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

  const gradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return '#22c55e';
      case 'B': return theme.primary;
      case 'C': return '#f59e0b';
      case 'D': return theme.error;
      default: return theme.textSecondary;
    }
  };

  const getApprovalMessage = (): string => {
    const action = formType === 'merit' ? 'awarded' : 'deducted';
    if (user?.role === 'teacher') {
      return `Request will be sent to HOD for approval`;
    } else if (user?.role === 'hod') {
      return `Request will be sent to Principal for approval`;
    } else {
      return `Points will be ${action} directly`;
    }
  };

  const handleSubmitPoints = () => {
    const approvalMessage = getApprovalMessage();
    console.log('Submitting:', { formType, formClass, formStudent, formPoints, formReason, formCategory, formRule });

    Alert.alert(
      formType === 'merit' ? 'Award Points' : 'Deduct Points',
      approvalMessage,
      [{ text: 'OK' }]
    );

    setAwardModalVisible(false);
    resetFormState();
  };

  const handleCloseModal = () => {
    setAwardModalVisible(false);
    resetFormState();
  };

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading discipline data...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---- Student / Parent View ----
  const renderStudentView = () => {
    const data = mockStudentDiscipline;
    return (
      <>
        {/* Grade Card */}
        <View style={[styles.gradeCard, { backgroundColor: gradeColor(data.grade) }]}>
          <View style={styles.gradeCardTop}>
            <View>
              <Text style={styles.gradeStudentName}>{data.studentName}</Text>
              <Text style={styles.gradeClassName}>{data.className}</Text>
            </View>
            <View style={styles.gradeBigCircle}>
              <Text style={styles.gradeBigLetter}>{data.grade}</Text>
            </View>
          </View>
          <View style={styles.gradeDivider} />
          <View style={styles.gradeStatsRow}>
            <View style={styles.gradeStat}>
              <Text style={styles.gradeStatValue}>{data.totalMerit}</Text>
              <Text style={styles.gradeStatLabel}>Merit</Text>
            </View>
            <View style={styles.gradeStat}>
              <Text style={styles.gradeStatValue}>{data.totalDemerit}</Text>
              <Text style={styles.gradeStatLabel}>Demerit</Text>
            </View>
            <View style={styles.gradeStat}>
              <Text style={styles.gradeStatValue}>{data.netPoints}</Text>
              <Text style={styles.gradeStatLabel}>Net Points</Text>
            </View>
          </View>
        </View>

        {/* Points Summary */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Points Summary</Text>
          <View style={styles.summaryRow}>
            <View style={[styles.summaryBox, { backgroundColor: '#22c55e10' }]}>
              <Text style={styles.summaryIcon}>+</Text>
              <Text style={[styles.summaryValue, { color: '#22c55e' }]}>{data.totalMerit}</Text>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Merit Points</Text>
            </View>
            <View style={[styles.summaryBox, { backgroundColor: theme.error + '10' }]}>
              <Text style={[styles.summaryIcon, { color: theme.error }]}>-</Text>
              <Text style={[styles.summaryValue, { color: theme.error }]}>{data.totalDemerit}</Text>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Demerit Points</Text>
            </View>
          </View>
        </View>

        {/* Recent History */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Points History</Text>
          {data.history.map((entry) => (
            <View key={entry.id} style={[styles.historyItem, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
              <View style={[styles.historyDot, { backgroundColor: entry.type === 'merit' ? '#22c55e' : theme.error }]} />
              <View style={styles.historyContent}>
                <View style={styles.historyTop}>
                  <Text style={[styles.historyReason, { color: theme.text }]}>{entry.reason}</Text>
                  <Text style={[styles.historyPoints, { color: entry.type === 'merit' ? '#22c55e' : theme.error }]}>
                    {entry.type === 'merit' ? '+' : '-'}{entry.points}
                  </Text>
                </View>
                <View style={styles.historyMeta}>
                  <View style={[styles.historyBadge, { backgroundColor: theme.primary + '15' }]}>
                    <Text style={[styles.historyBadgeText, { color: theme.primary }]}>{entry.category}</Text>
                  </View>
                  <Text style={[styles.historyDate, { color: theme.textSecondary }]}>{entry.date}</Text>
                </View>
                <Text style={[styles.historyBy, { color: theme.textSecondary }]}>To: {entry.awardedTo}</Text>
                <Text style={[styles.historyBy, { color: theme.textSecondary }]}>By: {entry.awardedBy}</Text>
              </View>
            </View>
          ))}
        </View>
      </>
    );
  };

  // ---- Teacher / HOD View ----
  const renderTeacherView = () => (
    <>
      {renderStudentView()}

      {/* Award/Deduct Points Button */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => setAwardModalVisible(true)}
      >
        <Text style={styles.fabText}>+ Award / Deduct Points</Text>
      </TouchableOpacity>
    </>
  );

  // ---- Admin View ----
  const renderAdminView = () => (
    <>
      {/* School-wide overview */}
      <View style={[styles.overviewCard, { backgroundColor: theme.primary }]}>
        <Text style={styles.overviewTitle}>School Discipline Overview</Text>
        <Text style={styles.overviewSubtitle}>{mockSchoolOverview.totalStudents} Students</Text>
        <View style={styles.overviewStatsRow}>
          <View style={styles.overviewStat}>
            <Text style={styles.overviewStatValue}>{mockSchoolOverview.averageMerit}</Text>
            <Text style={styles.overviewStatLabel}>Avg Merit</Text>
          </View>
          <View style={styles.overviewStat}>
            <Text style={styles.overviewStatValue}>{mockSchoolOverview.averageDemerit}</Text>
            <Text style={styles.overviewStatLabel}>Avg Demerit</Text>
          </View>
          <View style={styles.overviewStat}>
            <Text style={styles.overviewStatValue}>{(mockSchoolOverview.averageMerit - mockSchoolOverview.averageDemerit).toFixed(1)}</Text>
            <Text style={styles.overviewStatLabel}>Avg Net</Text>
          </View>
        </View>
      </View>

      {/* Grade Distribution */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Grade Distribution</Text>
        {mockSchoolOverview.gradeDistribution.map((item) => (
          <View key={item.grade} style={styles.gradeDistRow}>
            <View style={[styles.gradeDistBadge, { backgroundColor: gradeColor(item.grade) }]}>
              <Text style={styles.gradeDistLetter}>{item.grade}</Text>
            </View>
            <View style={styles.gradeDistBar}>
              <View style={[styles.gradeDistFill, { width: `${item.percentage}%`, backgroundColor: gradeColor(item.grade) }]} />
            </View>
            <Text style={[styles.gradeDistCount, { color: theme.text }]}>{item.count}</Text>
            <Text style={[styles.gradeDistPct, { color: theme.textSecondary }]}>{item.percentage}%</Text>
          </View>
        ))}
      </View>

      {/* Top Performers */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Top Performers</Text>
        {mockTopPerformers.map((s, idx) => (
          <View key={idx} style={[styles.performerRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View style={[styles.rankBadge, { backgroundColor: idx < 3 ? '#f59e0b' : theme.primary + '20' }]}>
              <Text style={[styles.rankText, { color: idx < 3 ? '#fff' : theme.primary }]}>#{idx + 1}</Text>
            </View>
            <View style={styles.performerInfo}>
              <Text style={[styles.performerName, { color: theme.text }]}>{s.name}</Text>
              <Text style={[styles.performerClass, { color: theme.textSecondary }]}>{s.className}</Text>
            </View>
            <View style={styles.performerRight}>
              <Text style={[styles.performerPoints, { color: '#22c55e' }]}>{s.netPoints} pts</Text>
              <View style={[styles.performerGrade, { backgroundColor: gradeColor(s.grade) }]}>
                <Text style={styles.performerGradeLetter}>{s.grade}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Students Needing Attention */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.error }]}>Students Needing Attention</Text>
        {mockNeedAttention.map((s, idx) => (
          <View key={idx} style={[styles.attentionRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View style={[styles.attentionGrade, { backgroundColor: theme.error }]}>
              <Text style={styles.attentionGradeLetter}>{s.grade}</Text>
            </View>
            <View style={styles.attentionInfo}>
              <Text style={[styles.attentionName, { color: theme.text }]}>{s.name}</Text>
              <Text style={[styles.attentionClass, { color: theme.textSecondary }]}>{s.className}</Text>
              <Text style={[styles.attentionIncident, { color: theme.error }]}>{s.recentIncident}</Text>
            </View>
            <Text style={[styles.attentionPoints, { color: theme.error }]}>{s.netPoints} pts</Text>
          </View>
        ))}
      </View>

      {/* FAB for admin too */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => setAwardModalVisible(true)}
      >
        <Text style={styles.fabText}>+ Award / Deduct Points</Text>
      </TouchableOpacity>
    </>
  );

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>Discipline</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {(isStudent || isParent) && renderStudentView()}
        {(isTeacher || isHOD) && renderTeacherView()}
        {isAdmin && renderAdminView()}
        {!isStudent && !isParent && !isTeacher && !isHOD && !isAdmin && renderStudentView()}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Award/Deduct Modal */}
      <Modal visible={awardModalVisible} presentationStyle="pageSheet" animationType="slide">
        <View style={[styles.modalPageSheet, { backgroundColor: theme.card }]}>
          {/* Modal Header with Back Button */}
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <TouchableOpacity onPress={handleCloseModal} style={styles.modalBackBtn}>
              <Text style={[styles.modalBackArrow, { color: theme.primary }]}>{'\u2190'}</Text>
            </TouchableOpacity>
            <Text style={[styles.modalHeaderTitle, { color: theme.text }]}>Award / Deduct Points</Text>
            <View style={styles.modalBackBtn} />
          </View>

          <ScrollView style={styles.modalScrollContent} keyboardShouldPersistTaps="handled">
            {/* Merit / Demerit Toggle */}
            <View style={[styles.toggleRow, { backgroundColor: theme.background }]}>
              <TouchableOpacity
                style={[styles.toggleBtn, formType === 'merit' && { backgroundColor: '#22c55e' }]}
                onPress={() => setFormType('merit')}
              >
                <Text style={[styles.toggleText, { color: formType === 'merit' ? '#fff' : theme.textSecondary }]}>Merit (+)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, formType === 'demerit' && { backgroundColor: theme.error }]}
                onPress={() => setFormType('demerit')}
              >
                <Text style={[styles.toggleText, { color: formType === 'demerit' ? '#fff' : theme.textSecondary }]}>Demerit (-)</Text>
              </TouchableOpacity>
            </View>

            {/* Class Selector */}
            <Text style={[styles.formLabel, { color: theme.textSecondary }]}>Class</Text>
            <TouchableOpacity
              style={[styles.formPicker, { borderColor: theme.border }]}
              onPress={() => setClassPickerVisible(!classPickerVisible)}
            >
              <Text style={[styles.formPickerText, { color: formClass ? theme.text : theme.textSecondary, flex: 1 }]}>
                {formClass || 'Select a class'}
              </Text>
              <Text style={[styles.caretIcon, { color: theme.textSecondary }]}>{'\u25BC'}</Text>
            </TouchableOpacity>
            {classPickerVisible && (
              <View style={[styles.pickerDropdown, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <ScrollView style={{ maxHeight: 150 }}>
                  {mockClasses.map((cls) => (
                    <TouchableOpacity
                      key={cls}
                      style={styles.pickerItem}
                      onPress={() => {
                        setFormClass(cls);
                        setFormStudent('');
                        setClassPickerVisible(false);
                      }}
                    >
                      <Text style={[styles.pickerItemText, { color: theme.text }]}>{cls}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Student Selector */}
            <Text style={[styles.formLabel, { color: theme.textSecondary }]}>Student</Text>
            <TouchableOpacity
              style={[styles.formPicker, { borderColor: theme.border, opacity: formClass ? 1 : 0.5 }]}
              onPress={() => { if (formClass) setStudentPickerVisible(!studentPickerVisible); }}
            >
              <Text style={[styles.formPickerText, { color: formStudent ? theme.text : theme.textSecondary, flex: 1 }]}>
                {formStudent || (formClass ? 'Select a student' : 'Select a class first')}
              </Text>
              <Text style={[styles.caretIcon, { color: theme.textSecondary }]}>{'\u25BC'}</Text>
            </TouchableOpacity>
            {studentPickerVisible && (
              <View style={[styles.pickerDropdown, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <ScrollView style={{ maxHeight: 150 }}>
                  {filteredStudents.map((name) => (
                    <TouchableOpacity
                      key={name}
                      style={styles.pickerItem}
                      onPress={() => { setFormStudent(name); setStudentPickerVisible(false); }}
                    >
                      <Text style={[styles.pickerItemText, { color: theme.text }]}>{name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Points */}
            <Text style={[styles.formLabel, { color: theme.textSecondary }]}>Points</Text>
            <TextInput
              style={[styles.formInput, { borderColor: theme.border, color: theme.text }]}
              value={formPoints}
              onChangeText={setFormPoints}
              keyboardType="numeric"
              placeholder="e.g. 5"
              placeholderTextColor={theme.textSecondary}
            />

            {/* Category Selector */}
            <Text style={[styles.formLabel, { color: theme.textSecondary }]}>Category</Text>
            <TouchableOpacity
              style={[styles.formPicker, { borderColor: theme.border }]}
              onPress={() => setCategoryPickerVisible(!categoryPickerVisible)}
            >
              <Text style={[styles.formPickerText, { color: theme.text, flex: 1 }]}>{formCategory}</Text>
              <Text style={[styles.caretIcon, { color: theme.textSecondary }]}>{'\u25BC'}</Text>
            </TouchableOpacity>
            {categoryPickerVisible && (
              <View style={[styles.pickerDropdown, { backgroundColor: theme.background, borderColor: theme.border }]}>
                {mockCategories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={styles.pickerItem}
                    onPress={() => { setFormCategory(cat); setCategoryPickerVisible(false); }}
                  >
                    <Text style={[styles.pickerItemText, { color: theme.text }]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Rule Number Selector */}
            <Text style={[styles.formLabel, { color: theme.textSecondary }]}>Rule Number</Text>
            <TouchableOpacity
              style={[styles.formPicker, { borderColor: theme.border }]}
              onPress={() => setRulePickerVisible(!rulePickerVisible)}
            >
              <Text style={[styles.formPickerText, { color: formRule ? theme.text : theme.textSecondary, flex: 1 }]}>
                {formRule || 'Select a rule'}
              </Text>
              <Text style={[styles.caretIcon, { color: theme.textSecondary }]}>{'\u25BC'}</Text>
            </TouchableOpacity>
            {rulePickerVisible && (
              <View style={[styles.pickerDropdown, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <ScrollView style={{ maxHeight: 180 }}>
                  {mockRules.map((rule) => (
                    <TouchableOpacity
                      key={rule}
                      style={styles.pickerItem}
                      onPress={() => { setFormRule(rule); setRulePickerVisible(false); }}
                    >
                      <Text style={[styles.pickerItemText, { color: theme.text }]}>{rule}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Reason */}
            <Text style={[styles.formLabel, { color: theme.textSecondary }]}>Reason</Text>
            <TextInput
              style={[styles.formInput, styles.formTextArea, { borderColor: theme.border, color: theme.text }]}
              value={formReason}
              onChangeText={setFormReason}
              placeholder="Describe the reason..."
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
            />

            {/* Buttons */}
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={handleCloseModal}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSubmitBtn, { backgroundColor: formType === 'merit' ? '#22c55e' : theme.error }]}
                onPress={handleSubmitPoints}
              >
                <Text style={styles.modalSubmitText}>
                  {formType === 'merit' ? 'Award Points' : 'Deduct Points'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 24, fontWeight: 'bold' },
  content: { flex: 1, padding: 20 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 16 },
  gradeCard: { borderRadius: 16, padding: 20, marginBottom: 16 },
  gradeCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  gradeStudentName: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  gradeClassName: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  gradeBigCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center' },
  gradeBigLetter: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
  gradeDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 12 },
  gradeStatsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  gradeStat: { alignItems: 'center' },
  gradeStatValue: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  gradeStatLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  infoCard: { borderRadius: 16, padding: 20, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3.84, elevation: 5 },
  cardTitle: { fontSize: 18, fontWeight: '600', marginBottom: 15 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryBox: { flex: 1, padding: 16, borderRadius: 12, alignItems: 'center' },
  summaryIcon: { fontSize: 24, fontWeight: 'bold', color: '#22c55e' },
  summaryValue: { fontSize: 28, fontWeight: 'bold' },
  summaryLabel: { fontSize: 12, marginTop: 4 },
  historyItem: { flexDirection: 'row', paddingVertical: 12 },
  historyDot: { width: 10, height: 10, borderRadius: 5, marginTop: 6, marginRight: 12 },
  historyContent: { flex: 1 },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  historyReason: { fontSize: 14, flex: 1, marginRight: 8 },
  historyPoints: { fontSize: 16, fontWeight: 'bold' },
  historyMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  historyBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  historyBadgeText: { fontSize: 11, fontWeight: '600' },
  historyDate: { fontSize: 12 },
  historyBy: { fontSize: 12, marginTop: 1 },
  fab: { paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginBottom: 10 },
  fabText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  overviewCard: { borderRadius: 16, padding: 20, marginBottom: 16 },
  overviewTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  overviewSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 16 },
  overviewStatsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  overviewStat: { alignItems: 'center' },
  overviewStatValue: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  overviewStatLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  gradeDistRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  gradeDistBadge: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  gradeDistLetter: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  gradeDistBar: { flex: 1, height: 12, backgroundColor: '#f0f0f0', borderRadius: 6, overflow: 'hidden', marginRight: 10 },
  gradeDistFill: { height: '100%', borderRadius: 6 },
  gradeDistCount: { fontSize: 14, fontWeight: '600', width: 40, textAlign: 'right', marginRight: 6 },
  gradeDistPct: { fontSize: 13, width: 36, textAlign: 'right' },
  performerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  rankBadge: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  rankText: { fontSize: 13, fontWeight: 'bold' },
  performerInfo: { flex: 1 },
  performerName: { fontSize: 15, fontWeight: '600' },
  performerClass: { fontSize: 13, marginTop: 1 },
  performerRight: { alignItems: 'flex-end' },
  performerPoints: { fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  performerGrade: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  performerGradeLetter: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  attentionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  attentionGrade: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  attentionGradeLetter: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  attentionInfo: { flex: 1 },
  attentionName: { fontSize: 15, fontWeight: '600' },
  attentionClass: { fontSize: 13, marginTop: 1 },
  attentionIncident: { fontSize: 12, marginTop: 3 },
  attentionPoints: { fontSize: 15, fontWeight: 'bold' },
  modalPageSheet: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  modalBackBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  modalBackArrow: { fontSize: 28, fontWeight: '600' },
  modalHeaderTitle: { fontSize: 18, fontWeight: 'bold' },
  modalScrollContent: { flex: 1, padding: 24 },
  toggleRow: { flexDirection: 'row', borderRadius: 10, padding: 4, marginBottom: 16 },
  toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  toggleText: { fontSize: 14, fontWeight: '600' },
  formLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 8 },
  formPicker: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 4 },
  formPickerText: { fontSize: 15 },
  caretIcon: { fontSize: 12, marginLeft: 8 },
  pickerDropdown: { borderWidth: 1, borderRadius: 10, marginBottom: 8, overflow: 'hidden' },
  pickerItem: { paddingVertical: 10, paddingHorizontal: 14 },
  pickerItemText: { fontSize: 15 },
  formInput: { borderWidth: 1, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 14, fontSize: 15, marginBottom: 4 },
  formTextArea: { height: 80, textAlignVertical: 'top' },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  modalCancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  modalCancelText: { fontSize: 15, fontWeight: '600' },
  modalSubmitBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalSubmitText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
