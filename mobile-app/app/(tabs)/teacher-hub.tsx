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

interface SalaryBreakdown {
  basic: number;
  hra: number;
  da: number;
  specialAllowance: number;
  grossSalary: number;
  pf: number;
  professionalTax: number;
  incomeTax: number;
  totalDeductions: number;
  netPay: number;
}

interface PayslipRecord {
  month: string;
  year: number;
  grossSalary: number;
  deductions: number;
  netPay: number;
  status: 'paid' | 'pending' | 'processing';
  paidDate: string | null;
}

interface PerformanceScore {
  category: string;
  score: number;
  maxScore: number;
  trend: 'up' | 'down' | 'stable';
}

interface DailyClassEntry {
  time: string;
  subject: string;
  className: string;
  room: string;
  status: 'completed' | 'upcoming' | 'in-progress';
  notes: string;
}

interface WeeklyPlanDay {
  day: string;
  date: string;
  classes: { time: string; subject: string; className: string; topic: string }[];
}

// --- Mock Data ---

const mockSalary: SalaryBreakdown = {
  basic: 45000,
  hra: 18000,
  da: 9000,
  specialAllowance: 8000,
  grossSalary: 80000,
  pf: 5400,
  professionalTax: 200,
  incomeTax: 4500,
  totalDeductions: 10100,
  netPay: 69900,
};

const mockPayslips: PayslipRecord[] = [
  { month: 'March', year: 2026, grossSalary: 80000, deductions: 10100, netPay: 69900, status: 'paid', paidDate: '2026-03-28' },
  { month: 'February', year: 2026, grossSalary: 80000, deductions: 10100, netPay: 69900, status: 'paid', paidDate: '2026-02-27' },
  { month: 'January', year: 2026, grossSalary: 80000, deductions: 10100, netPay: 69900, status: 'paid', paidDate: '2026-01-29' },
  { month: 'December', year: 2025, grossSalary: 80000, deductions: 10100, netPay: 69900, status: 'paid', paidDate: '2025-12-28' },
  { month: 'November', year: 2025, grossSalary: 78000, deductions: 9800, netPay: 68200, status: 'paid', paidDate: '2025-11-28' },
  { month: 'October', year: 2025, grossSalary: 78000, deductions: 9800, netPay: 68200, status: 'paid', paidDate: '2025-10-29' },
];

const mockPerformance: PerformanceScore[] = [
  { category: 'Teaching Quality', score: 88, maxScore: 100, trend: 'up' },
  { category: 'Student Feedback', score: 92, maxScore: 100, trend: 'up' },
  { category: 'Attendance', score: 96, maxScore: 100, trend: 'stable' },
  { category: 'Curriculum Completion', score: 78, maxScore: 100, trend: 'down' },
  { category: 'Co-curricular Contribution', score: 85, maxScore: 100, trend: 'up' },
];

const mockDailyLog: DailyClassEntry[] = [
  { time: '8:00 - 8:45 AM', subject: 'Mathematics', className: 'Class 8-A', room: 'Room 201', status: 'completed', notes: 'Covered quadratic equations. 3 students absent.' },
  { time: '8:50 - 9:35 AM', subject: 'Mathematics', className: 'Class 9-B', room: 'Room 305', status: 'completed', notes: 'Trigonometry intro. Good class participation.' },
  { time: '10:00 - 10:45 AM', subject: 'Mathematics', className: 'Class 10-A', room: 'Room 401', status: 'in-progress', notes: '' },
  { time: '11:00 - 11:45 AM', subject: 'Mathematics', className: 'Class 7-C', room: 'Room 108', status: 'upcoming', notes: '' },
  { time: '12:30 - 1:15 PM', subject: 'Mathematics', className: 'Class 8-B', room: 'Room 204', status: 'upcoming', notes: '' },
  { time: '2:00 - 2:45 PM', subject: 'Free Period', className: '-', room: 'Staff Room', status: 'upcoming', notes: 'Parent meeting at 2:15 PM' },
  { time: '3:00 - 3:45 PM', subject: 'Math Club', className: 'Activity', room: 'Lab 3', status: 'upcoming', notes: 'Prepare for inter-school olympiad' },
];

const mockWeeklyPlan: WeeklyPlanDay[] = [
  {
    day: 'Monday', date: '2026-04-06',
    classes: [
      { time: '8:00 AM', subject: 'Maths', className: '8-A', topic: 'Quadratic Equations - Practice' },
      { time: '8:50 AM', subject: 'Maths', className: '9-B', topic: 'Trigonometric Ratios' },
      { time: '10:00 AM', subject: 'Maths', className: '10-A', topic: 'Statistics - Mean, Median, Mode' },
      { time: '11:00 AM', subject: 'Maths', className: '7-C', topic: 'Integers - Multiplication' },
    ],
  },
  {
    day: 'Tuesday', date: '2026-04-07',
    classes: [
      { time: '8:00 AM', subject: 'Maths', className: '10-A', topic: 'Probability Introduction' },
      { time: '9:50 AM', subject: 'Maths', className: '8-B', topic: 'Linear Equations' },
      { time: '11:00 AM', subject: 'Maths', className: '9-B', topic: 'Trigonometry - Problems' },
    ],
  },
  {
    day: 'Wednesday', date: '2026-04-08',
    classes: [
      { time: '8:00 AM', subject: 'Maths', className: '8-A', topic: 'Quadratic Equations - Test' },
      { time: '10:00 AM', subject: 'Maths', className: '7-C', topic: 'Integers - Division' },
      { time: '12:30 PM', subject: 'Maths', className: '8-B', topic: 'Linear Equations - Word Problems' },
    ],
  },
  {
    day: 'Thursday', date: '2026-04-09',
    classes: [
      { time: '8:00 AM', subject: 'Maths', className: '9-B', topic: 'Heights and Distances' },
      { time: '8:50 AM', subject: 'Maths', className: '10-A', topic: 'Probability - Problems' },
      { time: '11:00 AM', subject: 'Maths', className: '8-A', topic: 'Arithmetic Progressions Intro' },
      { time: '2:00 PM', subject: 'Maths', className: '7-C', topic: 'Fractions Revision' },
    ],
  },
  {
    day: 'Friday', date: '2026-04-10',
    classes: [
      { time: '8:00 AM', subject: 'Maths', className: '8-B', topic: 'Linear Equations Test' },
      { time: '10:00 AM', subject: 'Maths', className: '10-A', topic: 'Revision Class' },
      { time: '3:00 PM', subject: 'Math Club', className: 'Activity', topic: 'Olympiad Prep Session' },
    ],
  },
];

export default function TeacherHub() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'salary' | 'performance' | 'daily' | 'weekly'>('daily');
  const [payslipModalVisible, setPayslipModalVisible] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipRecord | null>(null);

  const loadData = async () => {
    try {
      await new Promise((res) => setTimeout(res, 600));
    } catch (error) {
      console.error('Failed to load teacher hub data:', error);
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

  const trendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '↑';
      case 'down': return '↓';
      case 'stable': return '→';
      default: return '';
    }
  };

  const trendColor = (trend: string) => {
    switch (trend) {
      case 'up': return '#22c55e';
      case 'down': return theme.error;
      case 'stable': return '#f59e0b';
      default: return theme.textSecondary;
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#22c55e';
      case 'in-progress': return '#f59e0b';
      case 'upcoming': return theme.textSecondary;
      case 'paid': return '#22c55e';
      case 'pending': return theme.error;
      case 'processing': return '#f59e0b';
      default: return theme.textSecondary;
    }
  };

  const formatCurrency = (amount: number) => `Rs. ${amount.toLocaleString()}`;

  const overallScore = Math.round(
    mockPerformance.reduce((sum, p) => sum + p.score, 0) / mockPerformance.length
  );

  if (user?.role !== 'teacher' && user?.role !== 'admin') {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]}>Teacher Hub</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>🔒</Text>
          <Text style={[styles.restrictedText, { color: theme.text }]}>Access Restricted</Text>
          <Text style={[styles.restrictedSubtext, { color: theme.textSecondary }]}>
            This section is available for teachers only.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading teacher hub...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---- Salary Tab ----
  const renderSalaryTab = () => (
    <>
      {/* Net Pay Hero */}
      <View style={[styles.heroCard, { backgroundColor: theme.primary }]}>
        <Text style={styles.heroLabel}>Net Pay (This Month)</Text>
        <Text style={styles.heroAmount}>{formatCurrency(mockSalary.netPay)}</Text>
        <Text style={styles.heroSub}>Gross: {formatCurrency(mockSalary.grossSalary)} | Deductions: {formatCurrency(mockSalary.totalDeductions)}</Text>
      </View>

      {/* Earnings */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Earnings</Text>
        {[
          { label: 'Basic Salary', value: mockSalary.basic },
          { label: 'House Rent Allowance (HRA)', value: mockSalary.hra },
          { label: 'Dearness Allowance (DA)', value: mockSalary.da },
          { label: 'Special Allowance', value: mockSalary.specialAllowance },
        ].map((item, idx) => (
          <View key={idx} style={[styles.salaryRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <Text style={[styles.salaryLabel, { color: theme.textSecondary }]}>{item.label}</Text>
            <Text style={[styles.salaryValue, { color: '#22c55e' }]}>{formatCurrency(item.value)}</Text>
          </View>
        ))}
        <View style={styles.salaryTotalRow}>
          <Text style={[styles.salaryTotalLabel, { color: theme.text }]}>Gross Salary</Text>
          <Text style={[styles.salaryTotalValue, { color: theme.text }]}>{formatCurrency(mockSalary.grossSalary)}</Text>
        </View>
      </View>

      {/* Deductions */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Deductions</Text>
        {[
          { label: 'Provident Fund (PF)', value: mockSalary.pf },
          { label: 'Professional Tax', value: mockSalary.professionalTax },
          { label: 'Income Tax (TDS)', value: mockSalary.incomeTax },
        ].map((item, idx) => (
          <View key={idx} style={[styles.salaryRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <Text style={[styles.salaryLabel, { color: theme.textSecondary }]}>{item.label}</Text>
            <Text style={[styles.salaryValue, { color: theme.error }]}>- {formatCurrency(item.value)}</Text>
          </View>
        ))}
        <View style={styles.salaryTotalRow}>
          <Text style={[styles.salaryTotalLabel, { color: theme.text }]}>Total Deductions</Text>
          <Text style={[styles.salaryTotalValue, { color: theme.error }]}>{formatCurrency(mockSalary.totalDeductions)}</Text>
        </View>
      </View>

      {/* Payslip History */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Payslip History</Text>
        {mockPayslips.map((slip, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.payslipRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
            onPress={() => { setSelectedPayslip(slip); setPayslipModalVisible(true); }}
          >
            <View style={styles.payslipLeft}>
              <Text style={[styles.payslipMonth, { color: theme.text }]}>{slip.month} {slip.year}</Text>
              <Text style={[styles.payslipDate, { color: theme.textSecondary }]}>
                {slip.paidDate ? `Paid on ${slip.paidDate}` : 'Pending'}
              </Text>
            </View>
            <View style={styles.payslipRight}>
              <Text style={[styles.payslipAmount, { color: theme.text }]}>{formatCurrency(slip.netPay)}</Text>
              <View style={[styles.payslipStatus, { backgroundColor: statusColor(slip.status) + '15' }]}>
                <Text style={[styles.payslipStatusText, { color: statusColor(slip.status) }]}>
                  {slip.status.charAt(0).toUpperCase() + slip.status.slice(1)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );

  // ---- Performance Tab ----
  const renderPerformanceTab = () => (
    <>
      {/* Overall Score */}
      <View style={[styles.heroCard, { backgroundColor: overallScore >= 85 ? '#22c55e' : overallScore >= 70 ? '#f59e0b' : theme.error }]}>
        <Text style={styles.heroLabel}>Overall Performance Score</Text>
        <Text style={styles.heroAmount}>{overallScore}/100</Text>
        <Text style={styles.heroSub}>Based on 5 evaluation categories</Text>
      </View>

      {/* Score Breakdown */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Score Breakdown</Text>
        {mockPerformance.map((perf, idx) => (
          <View key={idx} style={[styles.perfRow, { borderBottomWidth: idx < mockPerformance.length - 1 ? 1 : 0, borderBottomColor: theme.border }]}>
            <View style={styles.perfInfo}>
              <Text style={[styles.perfCategory, { color: theme.text }]}>{perf.category}</Text>
              <View style={styles.perfBarOuter}>
                <View style={[styles.perfBarInner, { width: `${perf.score}%`, backgroundColor: perf.score >= 85 ? '#22c55e' : perf.score >= 70 ? '#f59e0b' : theme.error }]} />
              </View>
            </View>
            <View style={styles.perfScoreArea}>
              <Text style={[styles.perfScore, { color: theme.text }]}>{perf.score}</Text>
              <Text style={[styles.perfTrend, { color: trendColor(perf.trend) }]}>
                {trendIcon(perf.trend)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Tips */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Improvement Tips</Text>
        {[
          { icon: '📚', tip: 'Complete the remaining chapters for Class 10 by this week to improve Curriculum Completion score.' },
          { icon: '📝', tip: 'Submit weekly reports on time to maintain consistent performance tracking.' },
          { icon: '🌟', tip: 'Great student feedback! Continue engaging activities in class.' },
        ].map((item, idx) => (
          <View key={idx} style={[styles.tipRow, { borderBottomWidth: idx < 2 ? 1 : 0, borderBottomColor: theme.border }]}>
            <Text style={styles.tipIcon}>{item.icon}</Text>
            <Text style={[styles.tipText, { color: theme.textSecondary }]}>{item.tip}</Text>
          </View>
        ))}
      </View>
    </>
  );

  // ---- Daily Log Tab ----
  const renderDailyTab = () => (
    <>
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Today's Schedule</Text>
        <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>Saturday, April 4, 2026</Text>
        {mockDailyLog.map((entry, idx) => (
          <View key={idx} style={[styles.dailyItem, { borderBottomWidth: idx < mockDailyLog.length - 1 ? 1 : 0, borderBottomColor: theme.border }]}>
            <View style={styles.dailyTimeline}>
              <View style={[styles.dailyDot, { backgroundColor: statusColor(entry.status) }]} />
              {idx < mockDailyLog.length - 1 && (
                <View style={[styles.dailyLine, { backgroundColor: theme.border }]} />
              )}
            </View>
            <View style={styles.dailyContent}>
              <View style={styles.dailyHeader}>
                <Text style={[styles.dailyTime, { color: theme.textSecondary }]}>{entry.time}</Text>
                <View style={[styles.dailyStatusBadge, { backgroundColor: statusColor(entry.status) + '15' }]}>
                  <Text style={[styles.dailyStatusText, { color: statusColor(entry.status) }]}>
                    {entry.status === 'in-progress' ? 'In Progress' : entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
                  </Text>
                </View>
              </View>
              <Text style={[styles.dailySubject, { color: theme.text }]}>{entry.subject}</Text>
              <Text style={[styles.dailyMeta, { color: theme.textSecondary }]}>
                {entry.className} | {entry.room}
              </Text>
              {entry.notes ? (
                <View style={[styles.dailyNotesBox, { backgroundColor: theme.primary + '08' }]}>
                  <Text style={[styles.dailyNotes, { color: theme.textSecondary }]}>{entry.notes}</Text>
                </View>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </>
  );

  // ---- Weekly Plan Tab ----
  const renderWeeklyTab = () => (
    <>
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Weekly Teaching Plan</Text>
        <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>Week of April 6 - 10, 2026</Text>
      </View>

      {mockWeeklyPlan.map((day, dayIdx) => (
        <View key={dayIdx} style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <View style={styles.weekDayHeader}>
            <Text style={[styles.weekDayName, { color: theme.primary }]}>{day.day}</Text>
            <Text style={[styles.weekDayDate, { color: theme.textSecondary }]}>{day.date}</Text>
          </View>
          {day.classes.map((cls, clsIdx) => (
            <View key={clsIdx} style={[styles.weekClassRow, { borderBottomWidth: clsIdx < day.classes.length - 1 ? 1 : 0, borderBottomColor: theme.border }]}>
              <Text style={[styles.weekClassTime, { color: theme.textSecondary }]}>{cls.time}</Text>
              <View style={styles.weekClassInfo}>
                <Text style={[styles.weekClassName, { color: theme.text }]}>{cls.subject} - {cls.className}</Text>
                <Text style={[styles.weekClassTopic, { color: theme.textSecondary }]}>{cls.topic}</Text>
              </View>
            </View>
          ))}
        </View>
      ))}
    </>
  );

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>Teacher Hub</Text>
      </View>

      {/* Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: theme.card }]}>
        {(['daily', 'weekly', 'salary', 'performance'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, selectedTab === tab && { borderBottomWidth: 2, borderBottomColor: theme.primary }]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[styles.tabText, { color: selectedTab === tab ? theme.primary : theme.textSecondary }]}>
              {tab === 'daily' ? 'Today' : tab === 'weekly' ? 'Week' : tab === 'salary' ? 'Salary' : 'Performance'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {selectedTab === 'salary' && renderSalaryTab()}
        {selectedTab === 'performance' && renderPerformanceTab()}
        {selectedTab === 'daily' && renderDailyTab()}
        {selectedTab === 'weekly' && renderWeeklyTab()}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Payslip Detail Modal */}
      <Modal visible={payslipModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            {selectedPayslip && (
              <>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Payslip - {selectedPayslip.month} {selectedPayslip.year}
                </Text>

                <View style={[styles.modalRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                  <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>Gross Salary</Text>
                  <Text style={[styles.modalValue, { color: '#22c55e' }]}>{formatCurrency(selectedPayslip.grossSalary)}</Text>
                </View>
                <View style={[styles.modalRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
                  <Text style={[styles.modalLabel, { color: theme.textSecondary }]}>Total Deductions</Text>
                  <Text style={[styles.modalValue, { color: theme.error }]}>- {formatCurrency(selectedPayslip.deductions)}</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={[styles.modalTotalLabel, { color: theme.text }]}>Net Pay</Text>
                  <Text style={[styles.modalTotalValue, { color: theme.primary }]}>{formatCurrency(selectedPayslip.netPay)}</Text>
                </View>

                <View style={[styles.modalStatusRow, { backgroundColor: statusColor(selectedPayslip.status) + '10' }]}>
                  <Text style={[styles.modalStatusText, { color: statusColor(selectedPayslip.status) }]}>
                    Status: {selectedPayslip.status.charAt(0).toUpperCase() + selectedPayslip.status.slice(1)}
                  </Text>
                  {selectedPayslip.paidDate && (
                    <Text style={[styles.modalPaidDate, { color: theme.textSecondary }]}>
                      Paid on: {selectedPayslip.paidDate}
                    </Text>
                  )}
                </View>
              </>
            )}
            <TouchableOpacity
              style={[styles.modalClose, { backgroundColor: theme.primary }]}
              onPress={() => setPayslipModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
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
  restrictedText: { fontSize: 20, fontWeight: 'bold', marginBottom: 8 },
  restrictedSubtext: { fontSize: 15, textAlign: 'center' },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  tabButton: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '600' },
  heroCard: { borderRadius: 16, padding: 20, marginBottom: 16, alignItems: 'center' },
  heroLabel: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 6 },
  heroAmount: { fontSize: 32, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  infoCard: { borderRadius: 16, padding: 20, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3.84, elevation: 5 },
  cardTitle: { fontSize: 18, fontWeight: '600', marginBottom: 4 },
  cardSubtitle: { fontSize: 13, marginBottom: 15 },
  salaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  salaryLabel: { fontSize: 14, flex: 1 },
  salaryValue: { fontSize: 15, fontWeight: '600' },
  salaryTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12 },
  salaryTotalLabel: { fontSize: 15, fontWeight: 'bold' },
  salaryTotalValue: { fontSize: 17, fontWeight: 'bold' },
  payslipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  payslipLeft: {},
  payslipMonth: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  payslipDate: { fontSize: 12 },
  payslipRight: { alignItems: 'flex-end' },
  payslipAmount: { fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  payslipStatus: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  payslipStatusText: { fontSize: 11, fontWeight: '600' },
  perfRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  perfInfo: { flex: 1, marginRight: 12 },
  perfCategory: { fontSize: 14, fontWeight: '500', marginBottom: 8 },
  perfBarOuter: { height: 8, backgroundColor: '#f0f0f0', borderRadius: 4, overflow: 'hidden' },
  perfBarInner: { height: '100%', borderRadius: 4 },
  perfScoreArea: { flexDirection: 'row', alignItems: 'center', width: 60, justifyContent: 'flex-end' },
  perfScore: { fontSize: 18, fontWeight: 'bold', marginRight: 6 },
  perfTrend: { fontSize: 18, fontWeight: 'bold' },
  tipRow: { flexDirection: 'row', paddingVertical: 12 },
  tipIcon: { fontSize: 20, marginRight: 12 },
  tipText: { flex: 1, fontSize: 14, lineHeight: 20 },
  dailyItem: { flexDirection: 'row', paddingVertical: 6 },
  dailyTimeline: { alignItems: 'center', marginRight: 14, paddingTop: 4 },
  dailyDot: { width: 12, height: 12, borderRadius: 6 },
  dailyLine: { width: 2, flex: 1, marginVertical: 4 },
  dailyContent: { flex: 1, paddingBottom: 16 },
  dailyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  dailyTime: { fontSize: 12 },
  dailyStatusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  dailyStatusText: { fontSize: 11, fontWeight: '600' },
  dailySubject: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  dailyMeta: { fontSize: 13, marginBottom: 4 },
  dailyNotesBox: { padding: 8, borderRadius: 8, marginTop: 4 },
  dailyNotes: { fontSize: 13, lineHeight: 18 },
  weekDayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  weekDayName: { fontSize: 17, fontWeight: 'bold' },
  weekDayDate: { fontSize: 13 },
  weekClassRow: { flexDirection: 'row', paddingVertical: 12 },
  weekClassTime: { fontSize: 13, width: 70, paddingTop: 2 },
  weekClassInfo: { flex: 1 },
  weekClassName: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  weekClassTopic: { fontSize: 13 },
  modalOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 24 },
  modalContent: { borderRadius: 16, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  modalLabel: { fontSize: 14 },
  modalValue: { fontSize: 15, fontWeight: '600' },
  modalTotalLabel: { fontSize: 16, fontWeight: 'bold' },
  modalTotalValue: { fontSize: 18, fontWeight: 'bold' },
  modalStatusRow: { padding: 12, borderRadius: 10, marginTop: 12, marginBottom: 16 },
  modalStatusText: { fontSize: 14, fontWeight: '600' },
  modalPaidDate: { fontSize: 13, marginTop: 4 },
  modalClose: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalCloseText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
