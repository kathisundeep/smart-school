import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import DraggableFlatList, {
  ScaleDecorator,
  RenderItemParams,
} from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuthStore } from '@/stores/useAuthStore';
import { useConfigStore } from '@/stores/useConfigStore';
import { useTheme } from '@/components/ThemeProvider';
import { useQuickAccessStore } from '@/stores/useQuickAccessStore';

// Route mapping for all modules - ensures navigation always uses latest routes
const MODULE_ROUTES: Record<string, string> = {
  dashboard: '/(tabs)/dashboard',
  attendance: '/(tabs)/attendance',
  classwork: '/(tabs)/attendance',
  discipline: '/(tabs)/attendance',
  absenteeism: '/(tabs)/attendance',
  fees: '/(tabs)/fees',
  notifications: '/(tabs)/notifications',
  circular: '/(tabs)/notifications',
  announcements: '/(tabs)/notifications',
  assignments: '/(tabs)/assignments',
  homework: '/(tabs)/assignments',
  profile: '/(tabs)/profile',
  settings: '/(tabs)/profile',
  support: '/(tabs)/support',
  appointments: '/(tabs)/appointments',
  events: '/(tabs)/events',
  transport: '/(tabs)/transport',
  results: '/(tabs)/results',
  progress_report: '/(tabs)/results',
  timetable: '/(tabs)/timetable',
  exams: '/(tabs)/timetable',
  exam_timetable: '/(tabs)/timetable',
  calendar: '/(tabs)/timetable',
  leave_request: '/(tabs)/leave-request',
  messages: '/(tabs)/messages',
  digital_content: '/(tabs)/digital-content',
  library: '/(tabs)/digital-content',
  online_classes: '/(tabs)/digital-content',
};

interface ModuleItemConfig {
  id: string;
  labelKey: string;
  icon: string;
  enabled: boolean;
  order: number;
  route: string;
}

export default function EditQuickAccess() {
  const { user } = useAuthStore();
  const { getLabel, modules: availableModules } = useConfigStore();
  const { theme } = useTheme();
  const {
    customModules,
    isCustomized,
    setCustomModules,
    resetToDefault,
  } = useQuickAccessStore();

  const [moduleItems, setModuleItems] = useState<ModuleItemConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeModules();
  }, [availableModules, customModules, isCustomized]);

  const initializeModules = () => {
    if (availableModules.length === 0) {
      setIsLoading(true);
      return;
    }

    let items: ModuleItemConfig[];

    if (isCustomized && customModules.length > 0) {
      // Use custom configuration
      items = customModules.map((mod, index) => ({
        id: mod.id,
        labelKey: mod.labelKey,
        icon: mod.icon,
        enabled: mod.enabled,
        order: index,
        route: mod.route,
      }));

      // Add any new modules that weren't in the custom config
      availableModules.forEach(mod => {
        if (!items.find(item => item.id === mod.id)) {
          items.push({
            id: mod.id,
            labelKey: mod.labelKey,
            icon: mod.icon,
            enabled: false,
            order: items.length,
            route: mod.route,
          });
        }
      });
    } else {
      // Use default configuration from role
      items = availableModules.map((mod, index) => ({
        id: mod.id,
        labelKey: mod.labelKey,
        icon: mod.icon,
        enabled: true,
        order: index,
        route: mod.route,
      }));
    }

    setModuleItems(items.sort((a, b) => a.order - b.order));
    setIsLoading(false);
  };

  const handleToggleModule = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setModuleItems(prev =>
      prev.map(item =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  };

  const handleSelectAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setModuleItems(prev => prev.map(item => ({ ...item, enabled: true })));
  };

  const handleDeselectAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setModuleItems(prev => prev.map(item => ({ ...item, enabled: false })));
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    resetToDefault();
    // Re-initialize with defaults
    const items = availableModules.map((mod, index) => ({
      id: mod.id,
      labelKey: mod.labelKey,
      icon: mod.icon,
      enabled: true,
      order: index,
      route: mod.route,
    }));
    setModuleItems(items);
  };

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const customConfig = moduleItems.map((item, index) => ({
      id: item.id,
      labelKey: item.labelKey,
      icon: item.icon,
      enabled: item.enabled,
      order: index,
      // Use MODULE_ROUTES to ensure correct routes are saved
      route: MODULE_ROUTES[item.id] || item.route || '/(tabs)/dashboard',
    }));

    setCustomModules(customConfig);
    router.back();
  };

  const handleDragEnd = useCallback(({ data }: { data: ModuleItemConfig[] }) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const updatedData = data.map((item, index) => ({
      ...item,
      order: index,
    }));
    setModuleItems(updatedData);
  }, []);

  const handleDragBegin = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }, []);

  const renderItem = useCallback(({ item, drag, isActive, getIndex }: RenderItemParams<ModuleItemConfig>) => {
    const index = getIndex();
    return (
      <ScaleDecorator>
        <TouchableOpacity
          activeOpacity={1}
          onLongPress={drag}
          delayLongPress={150}
          disabled={isActive}
          style={[
            styles.moduleItem,
            {
              backgroundColor: isActive
                ? theme.primary + '30'
                : item.enabled
                  ? theme.card
                  : theme.background,
              borderColor: isActive
                ? theme.primary
                : item.enabled
                  ? theme.primary
                  : theme.border,
              transform: [{ scale: isActive ? 1.02 : 1 }],
              shadowOpacity: isActive ? 0.3 : 0.1,
              elevation: isActive ? 10 : 5,
            }
          ]}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandle}>
            <Text style={[styles.dragIcon, { color: theme.textSecondary }]}>⋮⋮</Text>
          </View>

          {/* Module Info */}
          <View style={[styles.moduleIcon, { backgroundColor: theme.primary + '20' }]}>
            <Text style={styles.moduleIconText}>{item.icon}</Text>
          </View>
          <View style={styles.moduleInfo}>
            <Text style={[styles.moduleName, { color: theme.text }]}>
              {getLabel(item.labelKey)}
            </Text>
            <Text style={[styles.moduleHint, { color: theme.textSecondary }]}>
              Hold & drag to reorder
            </Text>
          </View>

          {/* Toggle Switch */}
          <Switch
            value={item.enabled}
            onValueChange={() => handleToggleModule(item.id)}
            trackColor={{ false: theme.border, true: theme.primary + '60' }}
            thumbColor={item.enabled ? theme.primary : theme.textSecondary}
          />
        </TouchableOpacity>
      </ScaleDecorator>
    );
  }, [theme, getLabel, handleToggleModule]);

  const enabledCount = moduleItems.filter(item => item.enabled).length;
  const allSelected = moduleItems.every(item => item.enabled);
  const noneSelected = moduleItems.every(item => !item.enabled);

  if (isLoading) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaView edges={["top", "left", "right"]} style={[styles.container, { backgroundColor: theme.background }]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Loading modules...
            </Text>
          </View>
        </SafeAreaView>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.container, { backgroundColor: theme.background }]}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.card }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={[styles.backIcon, { color: theme.primary }]}>←</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Edit Quick Access</Text>
          <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
            <Text style={[styles.saveText, { color: theme.primary }]}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* Actions Bar */}
        <View style={[styles.actionsBar, { backgroundColor: theme.card }]}>
          <View style={styles.actionsLeft}>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.primary + '20' }]}
              onPress={handleSelectAll}
              disabled={allSelected}
            >
              <Text style={[styles.actionButtonText, { color: theme.primary, opacity: allSelected ? 0.5 : 1 }]}>
                Select All
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.error + '20' }]}
              onPress={handleDeselectAll}
              disabled={noneSelected}
            >
              <Text style={[styles.actionButtonText, { color: theme.error || '#ef4444', opacity: noneSelected ? 0.5 : 1 }]}>
                Deselect All
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[styles.resetButton, { borderColor: theme.textSecondary }]}
            onPress={handleReset}
          >
            <Text style={[styles.resetButtonText, { color: theme.textSecondary }]}>Reset</Text>
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoBar}>
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>
            {enabledCount} of {moduleItems.length} modules selected
          </Text>
          <Text style={[styles.infoHint, { color: theme.primary }]}>
            Long press to drag
          </Text>
        </View>

        {/* Draggable Module List */}
        <DraggableFlatList
          data={moduleItems}
          onDragEnd={handleDragEnd}
          onDragBegin={handleDragBegin}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          containerStyle={styles.listContainer}
          contentContainerStyle={styles.listContent}
          activationDistance={10}
        />

        {/* Save Button Fixed at Bottom */}
        <View style={[styles.bottomBar, { backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[styles.saveButtonLarge, { backgroundColor: theme.primary }]}
            onPress={handleSave}
          >
            <Text style={styles.saveButtonLargeText}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 5,
    width: 50,
  },
  backIcon: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  saveButton: {
    padding: 5,
    width: 50,
    alignItems: 'flex-end',
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  actionsLeft: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  resetButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  resetButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  infoText: {
    fontSize: 13,
  },
  infoHint: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 15,
    paddingBottom: 100,
  },
  moduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3.84,
  },
  dragHandle: {
    paddingRight: 10,
    paddingLeft: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dragIcon: {
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: -2,
  },
  moduleIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  moduleIconText: {
    fontSize: 22,
  },
  moduleInfo: {
    flex: 1,
  },
  moduleName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  moduleHint: {
    fontSize: 11,
  },
  bottomBar: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  saveButtonLarge: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonLargeText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
