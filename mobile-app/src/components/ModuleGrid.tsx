import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useTheme } from './ThemeProvider';
import { useConfigStore } from '@/stores/useConfigStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { ModuleItem } from '@/types/config';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = (width - 60) / 2; // 2 columns with padding

interface ModuleGridProps {
  modules: ModuleItem[];
}

const ModuleCard: React.FC<{ module: ModuleItem; index: number }> = ({ 
  module, 
  index 
}) => {
  const router = useRouter();
  const { theme } = useTheme();
  const { getLabel } = useConfigStore();
  
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    opacity.value = withTiming(1, { duration: 500 + index * 100 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSpring(0.95, { duration: 150 }, () => {
      scale.value = withSpring(1, { duration: 150 });
    });
    
    // Navigate to module
    router.push(module.route);
  };

  // Create a subtle gradient effect with background color variations

  return (
    <Animated.View style={[animatedStyle, styles.cardContainer]}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[
          styles.card,
          {
            backgroundColor: theme.card,
            shadowColor: theme.primary,
          },
        ]}
      >
        <View 
          style={[
            styles.gradientBackground,
            { backgroundColor: theme.primary + '10' }
          ]}
        />
        
        <BlurView intensity={10} style={styles.blurOverlay}>
          <View style={styles.cardContent}>
            <View 
              style={[
                styles.iconContainer,
                { backgroundColor: theme.primary + '20' }
              ]}
            >
              <Text style={styles.icon}>{module.icon}</Text>
            </View>
            
            <Text 
              style={[
                styles.cardTitle, 
                { color: theme.text }
              ]}
              numberOfLines={2}
            >
              {getLabel(module.labelKey)}
            </Text>
            
            {module.badge && (
              <View 
                style={[
                  styles.badge,
                  { backgroundColor: theme.accent }
                ]}
              >
                <Text style={styles.badgeText}>{module.badge}</Text>
              </View>
            )}
          </View>
        </BlurView>
      </TouchableOpacity>
    </Animated.View>
  );
};

export const ModuleGrid: React.FC<ModuleGridProps> = ({ modules }) => {
  const { theme } = useTheme();
  
  return (
    <ScrollView 
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.grid}>
        {modules.map((module, index) => (
          <ModuleCard 
            key={module.id} 
            module={module} 
            index={index}
          />
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
  },
  cardContainer: {
    width: ITEM_WIDTH,
    marginBottom: 16,
  },
  card: {
    height: 140,
    borderRadius: 24,
    overflow: 'hidden',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  gradientBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  blurOverlay: {
    flex: 1,
    padding: 16,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    fontSize: 24,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    flex: 1,
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});