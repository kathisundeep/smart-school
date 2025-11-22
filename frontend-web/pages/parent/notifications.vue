<template>
  <div>
    <PageHeader title="Notifications" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <button @click="markAllAsRead" class="btn-secondary">
            <Icon name="mdi:check-all" class="mr-2" />
            Mark All Read
          </button>
          <button @click="showSettingsModal = true" class="btn-secondary">
            <Icon name="mdi:cog" class="mr-2" />
            Settings
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">All Notifications</p>
              <p class="text-2xl font-bold">{{ notificationStats.total }}</p>
            </div>
            <Icon name="mdi:bell" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Unread</p>
              <p class="text-2xl font-bold text-red-600">{{ notificationStats.unread }}</p>
            </div>
            <Icon name="mdi:bell-badge" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Today</p>
              <p class="text-2xl font-bold">{{ notificationStats.today }}</p>
            </div>
            <Icon name="mdi:calendar-today" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">This Week</p>
              <p class="text-2xl font-bold">{{ notificationStats.thisWeek }}</p>
            </div>
            <Icon name="mdi:calendar-week" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Notifications List -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Recent Notifications</h3>
            <div class="flex items-center space-x-2">
              <select v-model="filterType" class="input input-sm">
                <option value="all">All Types</option>
                <option value="academic">Academic</option>
                <option value="attendance">Attendance</option>
                <option value="fee">Fee & Payments</option>
                <option value="event">Events</option>
                <option value="homework">Homework</option>
                <option value="announcement">Announcements</option>
                <option value="message">Messages</option>
              </select>
              <select v-model="filterChild" class="input input-sm">
                <option value="">All Children</option>
                <option v-for="child in children" :key="child.studentId" :value="child.studentId">
                  {{ child.student.user.name }}
                </option>
              </select>
            </div>
          </div>
          <div class="card-body">
            <div v-if="loading" class="text-center py-12">
              <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            </div>

            <div v-else-if="filteredNotifications.length > 0">
              <!-- Group by date -->
              <div v-for="group in groupedNotifications" :key="group.date" class="mb-6">
                <h4 class="text-sm font-medium text-gray-600 mb-3">{{ group.label }}</h4>
                <div class="space-y-2">
                  <div 
                    v-for="notification in group.notifications" 
                    :key="notification.id"
                    @click="viewNotification(notification)"
                    class="p-4 border rounded-lg cursor-pointer hover:shadow-sm transition-all"
                    :class="!notification.isRead ? 'bg-blue-50 border-blue-200' : ''"
                  >
                    <div class="flex items-start space-x-3">
                      <div class="flex-shrink-0">
                        <div 
                          class="h-10 w-10 rounded-full flex items-center justify-center"
                          :class="getNotificationIconClass(notification.type)"
                        >
                          <Icon :name="getNotificationIcon(notification.type)" class="text-white" />
                        </div>
                      </div>
                      <div class="flex-1">
                        <div class="flex justify-between items-start">
                          <div>
                            <h4 class="font-medium">{{ notification.title }}</h4>
                            <p class="text-sm text-gray-700 mt-1">{{ notification.message }}</p>
                            <div class="flex items-center space-x-3 mt-2 text-xs text-gray-500">
                              <span>{{ formatTime(notification.createdAt) }}</span>
                              <span v-if="notification.relatedChild">•</span>
                              <span v-if="notification.relatedChild">{{ notification.relatedChild }}</span>
                            </div>
                          </div>
                          <div v-if="!notification.isRead" class="h-2 w-2 bg-blue-500 rounded-full"></div>
                        </div>
                        
                        <!-- Action buttons -->
                        <div v-if="notification.actions && notification.actions.length > 0" class="mt-3 flex items-center space-x-2">
                          <button 
                            v-for="action in notification.actions" 
                            :key="action.id"
                            @click.stop="handleAction(notification, action)"
                            class="btn-sm"
                            :class="action.primary ? 'btn-primary' : 'btn-secondary'"
                          >
                            {{ action.label }}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="text-center py-12">
              <Icon name="mdi:bell-off-outline" class="text-6xl text-gray-400 mb-4" />
              <p class="text-gray-600">No notifications found</p>
            </div>

            <!-- Load More -->
            <div v-if="hasMore" class="text-center mt-6">
              <button @click="loadMore" class="btn-secondary">
                Load More
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Notification Categories -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Categories</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div 
                v-for="category in categories" 
                :key="category.type"
                @click="filterType = category.type"
                class="flex items-center justify-between p-2 rounded cursor-pointer hover:bg-gray-50"
                :class="filterType === category.type ? 'bg-blue-50 text-blue-600' : ''"
              >
                <div class="flex items-center space-x-3">
                  <div 
                    class="h-8 w-8 rounded-full flex items-center justify-center"
                    :class="category.color"
                  >
                    <Icon :name="category.icon" class="text-white text-sm" />
                  </div>
                  <span class="text-sm">{{ category.name }}</span>
                </div>
                <span class="text-sm font-medium">{{ category.count }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Notification Preferences -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Quick Preferences</h3>
          </div>
          <div class="card-body space-y-3">
            <div v-for="pref in quickPreferences" :key="pref.id" class="flex items-center justify-between">
              <label class="flex items-center space-x-2 cursor-pointer">
                <input 
                  type="checkbox"
                  v-model="pref.enabled"
                  @change="updatePreference(pref)"
                  class="checkbox"
                />
                <span class="text-sm">{{ pref.label }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Recent Activity -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Recent Activity</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="activity in recentActivities" :key="activity.id" class="flex items-start space-x-3">
                <div 
                  class="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0"
                  :class="getActivityColor(activity.type)"
                >
                  <Icon :name="getActivityIcon(activity.type)" class="text-white text-sm" />
                </div>
                <div class="flex-1">
                  <p class="text-sm">{{ activity.description }}</p>
                  <p class="text-xs text-gray-500">{{ formatTime(activity.timestamp) }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Settings Modal -->
    <Modal v-model="showSettingsModal" title="Notification Settings" size="lg">
      <div class="space-y-6">
        <!-- Notification Channels -->
        <div>
          <h4 class="font-medium mb-3">Notification Channels</h4>
          <div class="space-y-2">
            <div v-for="channel in notificationChannels" :key="channel.id" class="flex items-center justify-between p-3 border rounded-lg">
              <div class="flex items-center space-x-3">
                <Icon :name="channel.icon" class="text-xl" />
                <div>
                  <p class="font-medium">{{ channel.name }}</p>
                  <p class="text-sm text-gray-600">{{ channel.description }}</p>
                </div>
              </div>
              <label class="toggle">
                <input type="checkbox" v-model="channel.enabled" />
                <span class="toggle-slider"></span>
              </label>
            </div>
          </div>
        </div>

        <!-- Notification Types -->
        <div>
          <h4 class="font-medium mb-3">Notification Types</h4>
          <div class="grid grid-cols-2 gap-3">
            <div v-for="type in notificationTypes" :key="type.id" class="flex items-center space-x-2">
              <input type="checkbox" v-model="type.enabled" class="checkbox" />
              <label class="text-sm">{{ type.label }}</label>
            </div>
          </div>
        </div>

        <!-- Quiet Hours -->
        <div>
          <h4 class="font-medium mb-3">Quiet Hours</h4>
          <div class="flex items-center space-x-3 mb-3">
            <input type="checkbox" v-model="quietHoursEnabled" class="checkbox" />
            <label>Enable quiet hours</label>
          </div>
          <div v-if="quietHoursEnabled" class="grid grid-cols-2 gap-3">
            <div>
              <label class="label">From</label>
              <input type="time" v-model="quietHours.from" class="input" />
            </div>
            <div>
              <label class="label">To</label>
              <input type="time" v-model="quietHours.to" class="input" />
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showSettingsModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="saveSettings" class="btn-primary">
          Save Settings
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: 'Notifications', to: '/parent/notifications' }
]

const loading = ref(false)
const notifications = ref([])
const children = ref([])
const filterType = ref('all')
const filterChild = ref('')
const hasMore = ref(true)
const currentPage = ref(1)
const showSettingsModal = ref(false)

const notificationStats = ref({
  total: 0,
  unread: 0,
  today: 0,
  thisWeek: 0
})

const categories = ref([
  { type: 'all', name: 'All', icon: 'mdi:bell', color: 'bg-gray-500', count: 0 },
  { type: 'academic', name: 'Academic', icon: 'mdi:school', color: 'bg-blue-500', count: 0 },
  { type: 'attendance', name: 'Attendance', icon: 'mdi:calendar-check', color: 'bg-green-500', count: 0 },
  { type: 'fee', name: 'Fee & Payments', icon: 'mdi:currency-inr', color: 'bg-orange-500', count: 0 },
  { type: 'event', name: 'Events', icon: 'mdi:calendar-star', color: 'bg-purple-500', count: 0 },
  { type: 'homework', name: 'Homework', icon: 'mdi:book-open', color: 'bg-yellow-500', count: 0 },
  { type: 'announcement', name: 'Announcements', icon: 'mdi:bullhorn', color: 'bg-red-500', count: 0 },
  { type: 'message', name: 'Messages', icon: 'mdi:message', color: 'bg-indigo-500', count: 0 }
])

const quickPreferences = ref([
  { id: 'email', label: 'Email Notifications', enabled: true },
  { id: 'sms', label: 'SMS Alerts', enabled: true },
  { id: 'push', label: 'Push Notifications', enabled: true },
  { id: 'urgent', label: 'Urgent Only', enabled: false }
])

const recentActivities = ref([])

const notificationChannels = ref([
  { id: 'email', name: 'Email', description: 'Receive notifications via email', icon: 'mdi:email', enabled: true },
  { id: 'sms', name: 'SMS', description: 'Get text messages for urgent updates', icon: 'mdi:message-text', enabled: true },
  { id: 'push', name: 'Push Notifications', description: 'Mobile app notifications', icon: 'mdi:cellphone', enabled: true },
  { id: 'inapp', name: 'In-App', description: 'Notifications within the app', icon: 'mdi:bell', enabled: true }
])

const notificationTypes = ref([
  { id: 'attendance', label: 'Attendance Updates', enabled: true },
  { id: 'homework', label: 'New Homework', enabled: true },
  { id: 'grades', label: 'Grades & Results', enabled: true },
  { id: 'fees', label: 'Fee Reminders', enabled: true },
  { id: 'events', label: 'School Events', enabled: true },
  { id: 'announcements', label: 'Announcements', enabled: true },
  { id: 'messages', label: 'New Messages', enabled: true },
  { id: 'emergency', label: 'Emergency Alerts', enabled: true }
])

const quietHoursEnabled = ref(false)
const quietHours = ref({
  from: '22:00',
  to: '07:00'
})

// Filtered notifications
const filteredNotifications = computed(() => {
  return notifications.value.filter(notification => {
    const matchesType = filterType.value === 'all' || notification.type === filterType.value
    const matchesChild = !filterChild.value || notification.studentId === filterChild.value
    return matchesType && matchesChild
  })
})

// Group notifications by date
const groupedNotifications = computed(() => {
  const groups = {}
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  filteredNotifications.value.forEach(notification => {
    const date = new Date(notification.createdAt)
    let label = ''
    
    if (date.toDateString() === today.toDateString()) {
      label = 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      label = 'Yesterday'
    } else {
      label = formatDate(notification.createdAt)
    }
    
    if (!groups[label]) {
      groups[label] = []
    }
    groups[label].push(notification)
  })
  
  return Object.keys(groups).map(label => ({
    label,
    date: label,
    notifications: groups[label]
  }))
})

// Fetch notifications
const fetchNotifications = async () => {
  loading.value = true
  try {
    const response = await $api.get('/api/parent/notifications', {
      params: {
        page: currentPage.value,
        type: filterType.value !== 'all' ? filterType.value : undefined,
        studentId: filterChild.value || undefined
      }
    })
    
    if (currentPage.value === 1) {
      notifications.value = response.data.notifications
    } else {
      notifications.value.push(...response.data.notifications)
    }
    
    notificationStats.value = response.data.stats
    hasMore.value = response.data.hasMore
    
    // Update category counts
    categories.value.forEach(category => {
      category.count = response.data.categoryCounts[category.type] || 0
    })
    
    // Update recent activities
    recentActivities.value = response.data.recentActivities
  } catch (error) {
    showError('Failed to load notifications')
  } finally {
    loading.value = false
  }
}

// Fetch children
const fetchChildren = async () => {
  try {
    const response = await $api.get('/api/parent/children')
    children.value = response.data
  } catch (error) {
    console.error('Failed to load children:', error)
  }
}

// Get notification icon
const getNotificationIcon = (type) => {
  const icons = {
    academic: 'mdi:school',
    attendance: 'mdi:calendar-check',
    fee: 'mdi:currency-inr',
    event: 'mdi:calendar-star',
    homework: 'mdi:book-open',
    announcement: 'mdi:bullhorn',
    message: 'mdi:message'
  }
  return icons[type] || 'mdi:bell'
}

// Get notification icon class
const getNotificationIconClass = (type) => {
  const classes = {
    academic: 'bg-blue-500',
    attendance: 'bg-green-500',
    fee: 'bg-orange-500',
    event: 'bg-purple-500',
    homework: 'bg-yellow-500',
    announcement: 'bg-red-500',
    message: 'bg-indigo-500'
  }
  return classes[type] || 'bg-gray-500'
}

// Get activity icon
const getActivityIcon = (type) => {
  const icons = {
    view: 'mdi:eye',
    read: 'mdi:check',
    action: 'mdi:cursor-default-click'
  }
  return icons[type] || 'mdi:circle'
}

// Get activity color
const getActivityColor = (type) => {
  const colors = {
    view: 'bg-blue-500',
    read: 'bg-green-500',
    action: 'bg-purple-500'
  }
  return colors[type] || 'bg-gray-500'
}

// Format time
const formatTime = (date) => {
  const notificationDate = new Date(date)
  const now = new Date()
  const diffMs = now - notificationDate
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  
  return notificationDate.toLocaleDateString()
}

// View notification
const viewNotification = async (notification) => {
  // Mark as read if not already
  if (!notification.isRead) {
    try {
      await $api.put(`/api/parent/notifications/${notification.id}/read`)
      notification.isRead = true
      notificationStats.value.unread--
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }
  
  // Navigate based on notification type
  if (notification.link) {
    router.push(notification.link)
  }
}

// Handle notification action
const handleAction = async (notification, action) => {
  try {
    await $api.post(`/api/parent/notifications/${notification.id}/action`, {
      actionId: action.id
    })
    
    showSuccess('Action completed successfully')
    
    // Refresh notifications
    fetchNotifications()
  } catch (error) {
    showError('Failed to complete action')
  }
}

// Mark all as read
const markAllAsRead = async () => {
  try {
    await $api.put('/api/parent/notifications/read-all')
    notifications.value.forEach(n => n.isRead = true)
    notificationStats.value.unread = 0
    showSuccess('All notifications marked as read')
  } catch (error) {
    showError('Failed to mark notifications as read')
  }
}

// Update preference
const updatePreference = async (pref) => {
  try {
    await $api.put('/api/parent/notifications/preferences', {
      [pref.id]: pref.enabled
    })
  } catch (error) {
    showError('Failed to update preference')
  }
}

// Save settings
const saveSettings = async () => {
  try {
    await $api.put('/api/parent/notifications/settings', {
      channels: notificationChannels.value,
      types: notificationTypes.value,
      quietHours: quietHoursEnabled.value ? quietHours.value : null
    })
    
    showSuccess('Settings saved successfully')
    showSettingsModal.value = false
  } catch (error) {
    showError('Failed to save settings')
  }
}

// Load more notifications
const loadMore = () => {
  currentPage.value++
  fetchNotifications()
}

onMounted(() => {
  fetchChildren()
  fetchNotifications()
})
</script>