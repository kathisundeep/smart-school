import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { MockApiService } from '@/services/mockApiService';

interface TransportStop {
  name: string;
  time: string;
  sequence: number;
  isPickup?: boolean;
}

interface TransportInfo {
  routeName: string;
  routeDescription: string;
  vehicleNumber: string;
  vehicleType: string;
  driverName: string;
  driverPhone: string;
  pickupTime: string;
  dropTime: string;
  stopName: string;
  stopLandmark: string;
  stops: TransportStop[];
}

export default function Transport() {
  const { user } = useAuthStore();
  const { getLabel } = useConfigStore();
  const { theme } = useTheme();

  const [transportInfo, setTransportInfo] = useState<TransportInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTransport = async () => {
    try {
      const studentId = user?.children?.[0] || user?.id || 'student-1';
      const data = await MockApiService.getTransportInfo(studentId);
      setTransportInfo(data);
    } catch (error) {
      console.error('Failed to load transport:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTransport();
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    loadTransport();
  };

  const handleCallDriver = () => {
    if (transportInfo?.driverPhone) {
      Linking.openURL(`tel:${transportInfo.driverPhone}`);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading transport info...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!transportInfo) {
    return (
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]}>
            {getLabel('transport')}
          </Text>
        </View>
        <View style={styles.content}>
          <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
            <Text style={styles.emptyIcon}>🚌</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No transport assigned
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Contact school administration for transport services
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          {getLabel('transport')}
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
        {/* Bus Card */}
        <View style={[styles.busCard, { backgroundColor: theme.primary }]}>
          <View style={styles.busCardHeader}>
            <Text style={styles.busIcon}>🚌</Text>
            <View style={styles.busInfo}>
              <Text style={styles.busNumber}>{transportInfo.vehicleNumber}</Text>
              <Text style={styles.busType}>{transportInfo.vehicleType}</Text>
            </View>
          </View>
          <View style={styles.routeInfo}>
            <Text style={styles.routeName}>{transportInfo.routeName}</Text>
            <Text style={styles.routeDescription}>{transportInfo.routeDescription}</Text>
          </View>
        </View>

        {/* Pickup Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Your Pickup Details</Text>

          <View style={styles.pickupDetails}>
            <View style={styles.pickupItem}>
              <View style={[styles.pickupIconContainer, { backgroundColor: theme.success + '20' }]}>
                <Text style={styles.pickupIcon}>📍</Text>
              </View>
              <View style={styles.pickupInfo}>
                <Text style={[styles.pickupLabel, { color: theme.textSecondary }]}>Stop Name</Text>
                <Text style={[styles.pickupValue, { color: theme.text }]}>{transportInfo.stopName}</Text>
                <Text style={[styles.pickupSubvalue, { color: theme.textSecondary }]}>
                  {transportInfo.stopLandmark}
                </Text>
              </View>
            </View>

            <View style={styles.timingsRow}>
              <View style={[styles.timeBox, { backgroundColor: theme.success + '10' }]}>
                <Text style={[styles.timeLabel, { color: theme.textSecondary }]}>Pickup</Text>
                <Text style={[styles.timeValue, { color: theme.success }]}>{transportInfo.pickupTime}</Text>
              </View>
              <View style={[styles.timeBox, { backgroundColor: theme.warning + '10' }]}>
                <Text style={[styles.timeLabel, { color: theme.textSecondary }]}>Drop</Text>
                <Text style={[styles.timeValue, { color: theme.warning }]}>{transportInfo.dropTime}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Driver Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Driver Information</Text>

          <View style={styles.driverContainer}>
            <View style={[styles.driverAvatar, { backgroundColor: theme.primary + '20' }]}>
              <Text style={styles.driverAvatarText}>👨‍✈️</Text>
            </View>
            <View style={styles.driverInfo}>
              <Text style={[styles.driverName, { color: theme.text }]}>{transportInfo.driverName}</Text>
              <Text style={[styles.driverPhone, { color: theme.textSecondary }]}>{transportInfo.driverPhone}</Text>
            </View>
            <TouchableOpacity
              style={[styles.callButton, { backgroundColor: theme.success }]}
              onPress={handleCallDriver}
            >
              <Text style={styles.callButtonText}>📞 Call</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Route Stops */}
        <View style={[styles.infoCard, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Route Stops</Text>

          <View style={styles.stopsContainer}>
            {transportInfo.stops.map((stop, index) => (
              <View key={index} style={styles.stopItem}>
                <View style={styles.stopTimeline}>
                  <View style={[
                    styles.stopDot,
                    {
                      backgroundColor: stop.isPickup ? theme.success : theme.primary,
                      borderColor: stop.isPickup ? theme.success : theme.primary,
                    }
                  ]}>
                    {stop.isPickup && <Text style={styles.stopDotText}>✓</Text>}
                  </View>
                  {index < transportInfo.stops.length - 1 && (
                    <View style={[styles.stopLine, { backgroundColor: theme.border }]} />
                  )}
                </View>
                <View style={[
                  styles.stopInfo,
                  stop.isPickup && { backgroundColor: theme.success + '10', borderRadius: 8, padding: 10, marginLeft: -10 }
                ]}>
                  <View style={styles.stopHeader}>
                    <Text style={[
                      styles.stopName,
                      { color: theme.text },
                      stop.isPickup && { fontWeight: 'bold' }
                    ]}>
                      {stop.name}
                      {stop.isPickup && ' (Your Stop)'}
                    </Text>
                    <Text style={[styles.stopTime, { color: stop.isPickup ? theme.success : theme.textSecondary }]}>
                      {stop.time}
                    </Text>
                  </View>
                  {stop.isPickup && (
                    <Text style={[styles.stopNote, { color: theme.success }]}>
                      Please be ready 5 minutes before pickup time
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Emergency Contact */}
        <View style={[styles.emergencyCard, { backgroundColor: theme.error + '10', borderColor: theme.error }]}>
          <Text style={[styles.emergencyTitle, { color: theme.error || '#ef4444' }]}>🚨 Emergency Contact</Text>
          <Text style={[styles.emergencyText, { color: theme.text }]}>
            In case of any emergency, contact the school transport helpline:
          </Text>
          <TouchableOpacity
            style={[styles.emergencyButton, { backgroundColor: theme.error || '#ef4444' }]}
            onPress={() => Linking.openURL('tel:+919876500000')}
          >
            <Text style={styles.emergencyButtonText}>📞 +91-9876-500-000</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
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
  busCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  busCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  busIcon: {
    fontSize: 40,
    marginRight: 15,
  },
  busInfo: {
    flex: 1,
  },
  busNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  busType: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  routeInfo: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    paddingTop: 15,
  },
  routeName: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  routeDescription: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  infoCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  pickupDetails: {},
  pickupItem: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  pickupIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pickupIcon: {
    fontSize: 20,
  },
  pickupInfo: {
    flex: 1,
  },
  pickupLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  pickupValue: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  pickupSubvalue: {
    fontSize: 13,
  },
  timingsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeBox: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  timeLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  timeValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  driverContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverAvatarText: {
    fontSize: 24,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  driverPhone: {
    fontSize: 14,
  },
  callButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  callButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  stopsContainer: {
    marginTop: 5,
  },
  stopItem: {
    flexDirection: 'row',
  },
  stopTimeline: {
    alignItems: 'center',
    marginRight: 15,
  },
  stopDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopDotText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  stopLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  stopInfo: {
    flex: 1,
    paddingBottom: 20,
  },
  stopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stopName: {
    fontSize: 15,
    flex: 1,
  },
  stopTime: {
    fontSize: 14,
    fontWeight: '600',
  },
  stopNote: {
    fontSize: 12,
    marginTop: 4,
  },
  emergencyCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
  },
  emergencyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  emergencyText: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  emergencyButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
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
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});
