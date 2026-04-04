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
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';

interface RoomAssignment {
  hostelName: string;
  blockName: string;
  roomNumber: string;
  floorNumber: number;
  roomType: string;
  bedNumber: string;
  roommates: string[];
  wardenName: string;
  wardenPhone: string;
  monthlyFee: number;
  lastPaidDate: string;
  nextDueDate: string;
}

interface MessMenuItem {
  meal: string;
  time: string;
  items: string[];
}

interface HostelRule {
  id: string;
  title: string;
  description: string;
  category: string;
}

interface HostelComplaint {
  id: string;
  studentName: string;
  roomNumber: string;
  subject: string;
  status: 'open' | 'in-progress' | 'resolved';
  date: string;
}

interface OccupancyStats {
  hostelName: string;
  totalRooms: number;
  occupied: number;
  vacant: number;
  maintenance: number;
}

// --- Mock Data ---

const mockRoomAssignment: RoomAssignment = {
  hostelName: 'Vidya Bhavan Boys Hostel',
  blockName: 'Block A',
  roomNumber: 'A-204',
  floorNumber: 2,
  roomType: 'Triple Sharing',
  bedNumber: 'Bed 2',
  roommates: ['Arjun Mehta', 'Vikram Singh'],
  wardenName: 'Mr. Rajesh Kumar',
  wardenPhone: '+91-9876543210',
  monthlyFee: 8500,
  lastPaidDate: '2026-03-05',
  nextDueDate: '2026-04-05',
};

const mockMessMenu: MessMenuItem[] = [
  { meal: 'Breakfast', time: '7:00 - 8:30 AM', items: ['Poha / Upma', 'Bread & Butter', 'Milk / Tea', 'Banana'] },
  { meal: 'Lunch', time: '12:30 - 1:30 PM', items: ['Rice', 'Dal Tadka', 'Aloo Gobi', 'Roti', 'Salad', 'Curd'] },
  { meal: 'Snacks', time: '4:30 - 5:30 PM', items: ['Samosa', 'Tea / Coffee'] },
  { meal: 'Dinner', time: '7:30 - 9:00 PM', items: ['Rice / Pulao', 'Paneer Butter Masala', 'Roti', 'Raita', 'Sweet'] },
];

const mockHostelRules: HostelRule[] = [
  { id: '1', title: 'Curfew Timing', description: 'All students must be inside the hostel by 9:00 PM on weekdays and 10:00 PM on weekends.', category: 'Timing' },
  { id: '2', title: 'Visitor Policy', description: 'Visitors are allowed only in the common area between 4:00 PM and 6:00 PM on weekdays.', category: 'Visitors' },
  { id: '3', title: 'Mess Attendance', description: 'Students must swipe their ID card at the mess for each meal.', category: 'Mess' },
  { id: '4', title: 'Room Cleanliness', description: 'Rooms will be inspected every Saturday. Repeated untidiness will result in a warning.', category: 'Hygiene' },
  { id: '5', title: 'Electrical Appliances', description: 'Personal heaters, irons, and cooking appliances are strictly prohibited in rooms.', category: 'Safety' },
  { id: '6', title: 'Leave Application', description: 'Students must submit leave application 24 hours in advance through the app or warden.', category: 'Leave' },
];

const mockComplaints: HostelComplaint[] = [
  { id: '1', studentName: 'Rahul Sharma', roomNumber: 'A-102', subject: 'Leaking tap in bathroom', status: 'in-progress', date: '2026-04-02' },
  { id: '2', studentName: 'Priya Patel', roomNumber: 'B-305', subject: 'Fan not working', status: 'open', date: '2026-04-03' },
  { id: '3', studentName: 'Arjun Mehta', roomNumber: 'A-204', subject: 'Window glass broken', status: 'resolved', date: '2026-03-28' },
  { id: '4', studentName: 'Sneha Reddy', roomNumber: 'B-110', subject: 'No hot water supply', status: 'open', date: '2026-04-04' },
  { id: '5', studentName: 'Karan Joshi', roomNumber: 'A-310', subject: 'Mattress replacement needed', status: 'in-progress', date: '2026-04-01' },
];

const mockOccupancyStats: OccupancyStats[] = [
  { hostelName: 'Vidya Bhavan Boys', totalRooms: 120, occupied: 108, vacant: 8, maintenance: 4 },
  { hostelName: 'Saraswati Girls', totalRooms: 100, occupied: 92, vacant: 5, maintenance: 3 },
  { hostelName: 'Scholars Block', totalRooms: 60, occupied: 55, vacant: 3, maintenance: 2 },
];

const mockRoomAllocations = [
  { roomNumber: 'A-101', students: ['Amit Kumar', 'Ravi Shankar'], capacity: 3, status: 'partial' },
  { roomNumber: 'A-102', students: ['Rahul Sharma', 'Deepak Verma', 'Suresh Yadav'], capacity: 3, status: 'full' },
  { roomNumber: 'A-103', students: [], capacity: 3, status: 'vacant' },
  { roomNumber: 'A-104', students: ['Nikhil Gupta', 'Ankit Mishra'], capacity: 2, status: 'full' },
  { roomNumber: 'A-105', students: [], capacity: 2, status: 'maintenance' },
];

export default function Hostel() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'room' | 'mess' | 'rules'>('room');
  const [rulesModalVisible, setRulesModalVisible] = useState(false);
  const [selectedRule, setSelectedRule] = useState<HostelRule | null>(null);

  const isStudentOrParent = user?.role === 'student' || user?.role === 'parent';
  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'admin';

  const loadData = async () => {
    try {
      await new Promise((res) => setTimeout(res, 600));
    } catch (error) {
      console.error('Failed to load hostel data:', error);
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

  const statusColor = (status: string) => {
    switch (status) {
      case 'open': return theme.error;
      case 'in-progress': return '#f59e0b';
      case 'resolved': return '#22c55e';
      case 'full': return theme.primary;
      case 'partial': return '#f59e0b';
      case 'vacant': return '#22c55e';
      case 'maintenance': return theme.error;
      default: return theme.textSecondary;
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading hostel info...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ---- Student / Parent View ----
  const renderStudentView = () => (
    <>
      {/* Tab Selector */}
      <View style={[styles.tabRow, { backgroundColor: theme.card }]}>
        {(['room', 'mess', 'rules'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, selectedTab === tab && { backgroundColor: theme.primary }]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[styles.tabText, { color: selectedTab === tab ? '#fff' : theme.textSecondary }]}>
              {tab === 'room' ? 'My Room' : tab === 'mess' ? 'Mess Menu' : 'Rules'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {selectedTab === 'room' && (
        <>
          {/* Room Card */}
          <View style={[styles.heroCard, { backgroundColor: theme.primary }]}>
            <View style={styles.heroRow}>
              <Text style={styles.heroIcon}>🏠</Text>
              <View style={styles.heroInfo}>
                <Text style={styles.heroTitle}>{mockRoomAssignment.roomNumber}</Text>
                <Text style={styles.heroSubtitle}>{mockRoomAssignment.roomType} | {mockRoomAssignment.bedNumber}</Text>
              </View>
            </View>
            <View style={styles.heroDivider} />
            <Text style={styles.heroDetail}>{mockRoomAssignment.hostelName}</Text>
            <Text style={styles.heroDetail}>{mockRoomAssignment.blockName} - Floor {mockRoomAssignment.floorNumber}</Text>
          </View>

          {/* Roommates */}
          <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Roommates</Text>
            {mockRoomAssignment.roommates.map((name, idx) => (
              <View key={idx} style={styles.roommateRow}>
                <View style={[styles.roommateAvatar, { backgroundColor: theme.primary + '20' }]}>
                  <Text style={styles.roommateAvatarText}>{name.charAt(0)}</Text>
                </View>
                <Text style={[styles.roommateName, { color: theme.text }]}>{name}</Text>
              </View>
            ))}
          </View>

          {/* Warden Contact */}
          <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Warden Contact</Text>
            <View style={styles.wardenRow}>
              <View style={[styles.wardenAvatar, { backgroundColor: theme.primary + '20' }]}>
                <Text style={styles.wardenAvatarText}>👨‍💼</Text>
              </View>
              <View style={styles.wardenInfo}>
                <Text style={[styles.wardenName, { color: theme.text }]}>{mockRoomAssignment.wardenName}</Text>
                <Text style={[styles.wardenPhone, { color: theme.textSecondary }]}>{mockRoomAssignment.wardenPhone}</Text>
              </View>
              <TouchableOpacity
                style={[styles.callButton, { backgroundColor: '#22c55e' }]}
                onPress={() => Linking.openURL(`tel:${mockRoomAssignment.wardenPhone}`)}
              >
                <Text style={styles.callButtonText}>📞 Call</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Fee Info */}
          <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Room Fees</Text>
            <View style={styles.feeRow}>
              <View style={[styles.feeBox, { backgroundColor: theme.primary + '10' }]}>
                <Text style={[styles.feeLabel, { color: theme.textSecondary }]}>Monthly Fee</Text>
                <Text style={[styles.feeValue, { color: theme.primary }]}>Rs. {mockRoomAssignment.monthlyFee.toLocaleString()}</Text>
              </View>
              <View style={[styles.feeBox, { backgroundColor: theme.error + '10' }]}>
                <Text style={[styles.feeLabel, { color: theme.textSecondary }]}>Next Due</Text>
                <Text style={[styles.feeValue, { color: theme.error }]}>{mockRoomAssignment.nextDueDate}</Text>
              </View>
            </View>
            <Text style={[styles.feePaidNote, { color: theme.textSecondary }]}>
              Last paid: {mockRoomAssignment.lastPaidDate}
            </Text>
          </View>
        </>
      )}

      {selectedTab === 'mess' && (
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Today's Mess Menu</Text>
          {mockMessMenu.map((item, idx) => (
            <View key={idx} style={[styles.messItem, idx < mockMessMenu.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
              <View style={styles.messHeader}>
                <Text style={[styles.messMeal, { color: theme.text }]}>{item.meal}</Text>
                <Text style={[styles.messTime, { color: theme.textSecondary }]}>{item.time}</Text>
              </View>
              <Text style={[styles.messItems, { color: theme.textSecondary }]}>{item.items.join(' | ')}</Text>
            </View>
          ))}
        </View>
      )}

      {selectedTab === 'rules' && (
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Hostel Rules</Text>
          {mockHostelRules.map((rule) => (
            <TouchableOpacity
              key={rule.id}
              style={[styles.ruleItem, { borderBottomWidth: 1, borderBottomColor: theme.border }]}
              onPress={() => { setSelectedRule(rule); setRulesModalVisible(true); }}
            >
              <View style={[styles.ruleBadge, { backgroundColor: theme.primary + '15' }]}>
                <Text style={[styles.ruleBadgeText, { color: theme.primary }]}>{rule.category}</Text>
              </View>
              <Text style={[styles.ruleTitle, { color: theme.text }]}>{rule.title}</Text>
              <Text style={[styles.ruleChevron, { color: theme.textSecondary }]}>{'>'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </>
  );

  // ---- Teacher / Admin View ----
  const renderAdminView = () => (
    <>
      {/* Occupancy Stats */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Occupancy Overview</Text>
        {mockOccupancyStats.map((stat, idx) => (
          <View key={idx} style={[styles.statBlock, idx < mockOccupancyStats.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border, paddingBottom: 12, marginBottom: 12 }]}>
            <Text style={[styles.statHostelName, { color: theme.text }]}>{stat.hostelName}</Text>
            <View style={styles.statRow}>
              <View style={[styles.statItem, { backgroundColor: theme.primary + '10' }]}>
                <Text style={[styles.statNumber, { color: theme.primary }]}>{stat.occupied}</Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Occupied</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: '#22c55e10' }]}>
                <Text style={[styles.statNumber, { color: '#22c55e' }]}>{stat.vacant}</Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Vacant</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: theme.error + '10' }]}>
                <Text style={[styles.statNumber, { color: theme.error }]}>{stat.maintenance}</Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Maint.</Text>
              </View>
              <View style={[styles.statItem, { backgroundColor: theme.border + '40' }]}>
                <Text style={[styles.statNumber, { color: theme.text }]}>{stat.totalRooms}</Text>
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total</Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Room Allocation List */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Room Allocations (Block A)</Text>
        {mockRoomAllocations.map((room, idx) => (
          <View key={idx} style={[styles.roomRow, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View style={styles.roomLeft}>
              <Text style={[styles.roomNum, { color: theme.text }]}>{room.roomNumber}</Text>
              <Text style={[styles.roomStudents, { color: theme.textSecondary }]}>
                {room.students.length > 0 ? room.students.join(', ') : 'No students'}
              </Text>
            </View>
            <View style={[styles.roomStatusBadge, { backgroundColor: statusColor(room.status) + '15' }]}>
              <Text style={[styles.roomStatusText, { color: statusColor(room.status) }]}>
                {room.status.charAt(0).toUpperCase() + room.status.slice(1)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Complaints */}
      <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Recent Complaints</Text>
        {mockComplaints.map((complaint) => (
          <View key={complaint.id} style={[styles.complaintItem, { borderBottomWidth: 1, borderBottomColor: theme.border }]}>
            <View style={styles.complaintTop}>
              <Text style={[styles.complaintSubject, { color: theme.text }]}>{complaint.subject}</Text>
              <View style={[styles.complaintStatusBadge, { backgroundColor: statusColor(complaint.status) + '15' }]}>
                <Text style={[styles.complaintStatusText, { color: statusColor(complaint.status) }]}>
                  {complaint.status}
                </Text>
              </View>
            </View>
            <Text style={[styles.complaintMeta, { color: theme.textSecondary }]}>
              {complaint.studentName} | Room {complaint.roomNumber} | {complaint.date}
            </Text>
          </View>
        ))}
      </View>
    </>
  );

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>Hostel</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
      >
        {isStudentOrParent && renderStudentView()}
        {isTeacherOrAdmin && renderAdminView()}
        {!isStudentOrParent && !isTeacherOrAdmin && renderStudentView()}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Rule Detail Modal */}
      <Modal visible={rulesModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            {selectedRule && (
              <>
                <View style={[styles.modalBadge, { backgroundColor: theme.primary + '15' }]}>
                  <Text style={[styles.modalBadgeText, { color: theme.primary }]}>{selectedRule.category}</Text>
                </View>
                <Text style={[styles.modalTitle, { color: theme.text }]}>{selectedRule.title}</Text>
                <Text style={[styles.modalBody, { color: theme.textSecondary }]}>{selectedRule.description}</Text>
              </>
            )}
            <TouchableOpacity
              style={[styles.modalClose, { backgroundColor: theme.primary }]}
              onPress={() => setRulesModalVisible(false)}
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
  tabRow: { flexDirection: 'row', borderRadius: 12, padding: 4, marginBottom: 16 },
  tabButton: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '600' },
  heroCard: { borderRadius: 16, padding: 20, marginBottom: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  heroIcon: { fontSize: 36, marginRight: 14 },
  heroInfo: { flex: 1 },
  heroTitle: { fontSize: 26, fontWeight: 'bold', color: '#fff' },
  heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 10 },
  heroDetail: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginBottom: 2 },
  infoCard: { borderRadius: 16, padding: 20, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3.84, elevation: 5 },
  cardTitle: { fontSize: 18, fontWeight: '600', marginBottom: 15 },
  roommateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  roommateAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  roommateAvatarText: { fontSize: 18, fontWeight: '600' },
  roommateName: { fontSize: 16 },
  wardenRow: { flexDirection: 'row', alignItems: 'center' },
  wardenAvatar: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  wardenAvatarText: { fontSize: 24 },
  wardenInfo: { flex: 1 },
  wardenName: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  wardenPhone: { fontSize: 14 },
  callButton: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
  callButtonText: { color: 'white', fontSize: 14, fontWeight: '600' },
  feeRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  feeBox: { flex: 1, padding: 15, borderRadius: 12, alignItems: 'center' },
  feeLabel: { fontSize: 12, marginBottom: 4 },
  feeValue: { fontSize: 18, fontWeight: 'bold' },
  feePaidNote: { fontSize: 13, textAlign: 'center' },
  messItem: { paddingVertical: 14 },
  messHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  messMeal: { fontSize: 16, fontWeight: '600' },
  messTime: { fontSize: 13 },
  messItems: { fontSize: 14, lineHeight: 20 },
  ruleItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  ruleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginRight: 12 },
  ruleBadgeText: { fontSize: 11, fontWeight: '600' },
  ruleTitle: { flex: 1, fontSize: 15 },
  ruleChevron: { fontSize: 18, marginLeft: 8 },
  statBlock: {},
  statHostelName: { fontSize: 16, fontWeight: '600', marginBottom: 10 },
  statRow: { flexDirection: 'row', gap: 8 },
  statItem: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: 'bold' },
  statLabel: { fontSize: 11, marginTop: 2 },
  roomRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  roomLeft: { flex: 1 },
  roomNum: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  roomStudents: { fontSize: 13 },
  roomStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  roomStatusText: { fontSize: 12, fontWeight: '600' },
  complaintItem: { paddingVertical: 12 },
  complaintTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  complaintSubject: { fontSize: 15, fontWeight: '500', flex: 1, marginRight: 8 },
  complaintStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  complaintStatusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  complaintMeta: { fontSize: 13 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 30 },
  modalContent: { borderRadius: 16, padding: 24, width: '100%' },
  modalBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, marginBottom: 12 },
  modalBadgeText: { fontSize: 12, fontWeight: '600' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  modalBody: { fontSize: 15, lineHeight: 22, marginBottom: 20 },
  modalClose: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalCloseText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
