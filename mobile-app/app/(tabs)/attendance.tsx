import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';

export default function Attendance() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  // Mock attendance data
  const attendanceData = {
    present: 105,
    absent: 10,
    total: 115,
    percentage: 91.3,
    recentRecords: [
      { date: '2024-01-15', status: 'present', subject: 'Mathematics' },
      { date: '2024-01-14', status: 'present', subject: 'Science' },
      { date: '2024-01-13', status: 'absent', subject: 'English' },
      { date: '2024-01-12', status: 'present', subject: 'History' },
      { date: '2024-01-11', status: 'present', subject: 'Geography' },
    ],
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present':
        return theme.success;
      case 'absent':
        return theme.error;
      default:
        return theme.warning;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('attendance')}
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Attendance Summary */}
        <View style={[styles.summaryCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Attendance Summary
          </Text>
          
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: theme.success }]}>
                {attendanceData.present}
              </Text>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                Present
              </Text>
            </View>
            
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: theme.error }]}>
                {attendanceData.absent}
              </Text>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                Absent
              </Text>
            </View>
            
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: theme.primary }]}>
                {attendanceData.percentage}%
              </Text>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                Overall
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Records */}
        <View style={[styles.recordsCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Recent Records
          </Text>
          
          {attendanceData.recentRecords.map((record, index) => (
            <BlurView key={index} intensity={10} style={[
              styles.recordItem, 
              { backgroundColor: theme.surface + '50' }
            ]}>
              <View style={styles.recordInfo}>
                <Text style={[styles.recordSubject, { color: theme.text }]}>
                  {record.subject}
                </Text>
                <Text style={[styles.recordDate, { color: theme.textSecondary }]}>
                  {record.date}
                </Text>
              </View>
              
              <View 
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(record.status) }
                ]}
              >
                <Text style={styles.statusText}>
                  {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                </Text>
              </View>
            </BlurView>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  summaryCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 14,
  },
  recordsCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  recordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
  },
  recordInfo: {
    flex: 1,
  },
  recordSubject: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  recordDate: {
    fontSize: 14,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});