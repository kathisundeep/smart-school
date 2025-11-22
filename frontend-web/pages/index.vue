<template>
  <div class="min-h-screen bg-secondary-50 dark:bg-secondary-900">
    <!-- Header -->
    <header class="bg-white dark:bg-secondary-800 border-b border-secondary-200 dark:border-secondary-700">
      <div class="px-6 py-4">
        <div class="flex items-center justify-between">
          <!-- Logo and Welcome -->
          <div class="flex items-center space-x-4">
            <div class="flex items-center space-x-3">
              <img 
                :src="branding?.logoBase64 || '/default-logo.png'" 
                class="h-10 w-10 rounded-lg shadow-sm" 
                alt="School Logo"
              />
              <div>
                <h1 class="text-xl font-bold text-secondary-900 dark:text-white">
                  {{ branding?.name || 'Smart School' }}
                </h1>
                <p class="text-sm text-secondary-600 dark:text-secondary-400">
                  {{ t('welcome_back') }}, {{ user?.name || 'User' }}
                </p>
              </div>
            </div>
          </div>

          <!-- Header Actions -->
          <div class="flex items-center space-x-4">
            <!-- Notifications -->
            <button class="relative p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white transition-colors rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700">
              <BellIcon class="h-6 w-6" />
              <span v-if="unreadNotifications > 0" class="absolute -top-1 -right-1 bg-danger-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {{ unreadNotifications }}
              </span>
            </button>

            <!-- Dark Mode Toggle -->
            <button 
              class="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white transition-colors rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700"
              @click="toggleDarkMode"
            >
              <SunIcon v-if="$colorMode.value === 'dark'" class="h-6 w-6" />
              <MoonIcon v-else class="h-6 w-6" />
            </button>

            <!-- User Menu -->
            <div class="relative">
              <button 
                class="flex items-center space-x-2 p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
                @click="showUserMenu = !showUserMenu"
              >
                <div class="h-8 w-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center text-white font-medium text-sm">
                  {{ (user?.name || 'U').charAt(0).toUpperCase() }}
                </div>
                <ChevronDownIcon class="h-4 w-4 text-secondary-600 dark:text-secondary-400" />
              </button>

              <!-- Dropdown Menu -->
              <div 
                v-if="showUserMenu"
                v-click-outside="() => showUserMenu = false"
                class="absolute right-0 mt-2 w-48 bg-white dark:bg-secondary-800 rounded-xl shadow-lg border border-secondary-200 dark:border-secondary-700 py-2 z-50 animate-fade-in"
              >
                <NuxtLink
                  to="/profile" 
                  class="flex items-center px-4 py-2 text-sm text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700"
                >
                  <UserIcon class="h-4 w-4 mr-3" />
                  Profile
                </NuxtLink>
                <NuxtLink
                  to="/settings" 
                  class="flex items-center px-4 py-2 text-sm text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700"
                >
                  <CogIcon class="h-4 w-4 mr-3" />
                  Settings
                </NuxtLink>
                <hr class="my-2 border-secondary-200 dark:border-secondary-700" />
                <button
                  class="flex items-center w-full px-4 py-2 text-sm text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                  @click="logout"
                >
                  <ArrowLeftOnRectangleIcon class="h-4 w-4 mr-3" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="px-6 py-8 max-w-7xl mx-auto">
      <!-- Quick Stats -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card
          v-for="stat in quickStats"
          :key="stat.label"
          :loading="statsLoading"
          class="p-6 hover:shadow-lg transition-shadow cursor-pointer"
          @click="navigateTo(stat.link)"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-secondary-600 dark:text-secondary-400">
                {{ stat.label }}
              </p>
              <p class="text-3xl font-bold text-secondary-900 dark:text-white mt-1">
                {{ stat.loading ? '...' : stat.value }}
              </p>
              <div class="flex items-center mt-2">
                <span 
                  :class="[
                    'text-xs font-medium',
                    stat.change > 0 ? 'text-success-600' : stat.change < 0 ? 'text-danger-600' : 'text-secondary-500'
                  ]"
                >
                  {{ stat.change > 0 ? '+' : '' }}{{ stat.change }}%
                </span>
                <span class="text-xs text-secondary-500 ml-1">vs last month</span>
              </div>
            </div>
            <div :class="[
              'p-3 rounded-xl',
              stat.bgColor
            ]">
              <component :is="stat.icon" :class="['h-6 w-6', stat.iconColor]" />
            </div>
          </div>
        </Card>
      </div>

      <!-- Charts Section -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <!-- Attendance Chart -->
        <Card title="Attendance Trends" class="p-0">
          <div class="p-6 pb-0">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-semibold text-secondary-900 dark:text-white">
                Attendance Trends
              </h3>
              <select class="form-select text-sm border-secondary-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-secondary-800 dark:border-secondary-700">
                <option>Last 7 days</option>
                <option>Last 30 days</option>
                <option>Last 3 months</option>
              </select>
            </div>
          </div>
          <div class="px-6 pb-6 h-80">
            <LineChart
              :labels="attendanceChart.labels"
              :datasets="attendanceChart.datasets"
              :loading="chartsLoading"
            />
          </div>
        </Card>

        <!-- Performance Chart -->
        <Card title="Academic Performance" class="p-0">
          <div class="p-6 pb-0">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-semibold text-secondary-900 dark:text-white">
                Academic Performance
              </h3>
              <select class="form-select text-sm border-secondary-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-secondary-800 dark:border-secondary-700">
                <option>This Semester</option>
                <option>Last Semester</option>
                <option>This Year</option>
              </select>
            </div>
          </div>
          <div class="px-6 pb-6 h-80">
            <LineChart
              :labels="performanceChart.labels"
              :datasets="performanceChart.datasets"
              :loading="chartsLoading"
            />
          </div>
        </Card>
      </div>

      <!-- Recent Activities and Upcoming Events -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Recent Activities -->
        <Card>
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold text-secondary-900 dark:text-white">
                Recent Activities
              </h3>
              <NuxtLink 
                to="/activities"
                class="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                View All
              </NuxtLink>
            </div>
          </template>

          <div class="space-y-4">
            <div
              v-for="activity in recentActivities"
              :key="activity.id"
              class="flex items-start space-x-3 p-3 rounded-lg hover:bg-secondary-50 dark:hover:bg-secondary-800 transition-colors"
            >
              <div :class="[
                'p-2 rounded-lg flex-shrink-0',
                activity.bgColor
              ]">
                <component :is="activity.icon" :class="['h-4 w-4', activity.iconColor]" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-secondary-900 dark:text-white">
                  {{ activity.title }}
                </p>
                <p class="text-sm text-secondary-600 dark:text-secondary-400">
                  {{ activity.description }}
                </p>
                <p class="text-xs text-secondary-500 dark:text-secondary-500 mt-1">
                  {{ formatTime(activity.timestamp) }}
                </p>
              </div>
            </div>
          </div>
        </Card>

        <!-- Upcoming Events -->
        <Card>
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold text-secondary-900 dark:text-white">
                Upcoming Events
              </h3>
              <NuxtLink 
                to="/events"
                class="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                View Calendar
              </NuxtLink>
            </div>
          </template>

          <div class="space-y-4">
            <div
              v-for="event in upcomingEvents"
              :key="event.id"
              class="flex items-center space-x-4 p-3 rounded-lg hover:bg-secondary-50 dark:hover:bg-secondary-800 transition-colors"
            >
              <div class="flex flex-col items-center justify-center bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400 rounded-lg p-2 min-w-[3rem]">
                <span class="text-xs font-medium">{{ formatEventDate(event.date).month }}</span>
                <span class="text-lg font-bold">{{ formatEventDate(event.date).day }}</span>
              </div>
              <div class="flex-1">
                <p class="text-sm font-medium text-secondary-900 dark:text-white">
                  {{ event.title }}
                </p>
                <p class="text-sm text-secondary-600 dark:text-secondary-400">
                  {{ event.location }} • {{ event.time }}
                </p>
                <Badge :variant="event.type === 'academic' ? 'primary' : 'secondary'" size="xs" class="mt-1">
                  {{ event.type }}
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { useAppStore } from '~/stores/useApp'
import { useI18n } from 'vue-i18n'
import { useColorMode } from '#colorMode'
import {
  BellIcon,
  SunIcon,
  MoonIcon,
  ChevronDownIcon,
  UserIcon,
  CogIcon,
  ArrowLeftOnRectangleIcon,
  AcademicCapIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  CalendarIcon,
  BookOpenIcon,
  PlusIcon,
  CheckCircleIcon
} from '@heroicons/vue/24/outline'
import axios from 'axios'

const app = useAppStore()
const { t } = useI18n()
const { $colorMode } = useNuxtApp()

// Reactive state
const showUserMenu = ref(false)
const statsLoading = ref(true)
const chartsLoading = ref(true)
const unreadNotifications = ref(3)

// Get user data from store
const user = computed(() => app.profile || {
  name: 'Guest',
  email: '',
  role: ''
})

// Ensure branding object always exists
const branding = computed(() => app.branding || {
  logoBase64: '/default-logo.png',
  name: 'Smart School',
  theme: 'light'
})

// Quick stats data
const quickStats = ref([
  {
    label: 'Total Students',
    value: 1248,
    change: 12,
    icon: UserGroupIcon,
    bgColor: 'bg-blue-100 dark:bg-blue-900',
    iconColor: 'text-blue-600 dark:text-blue-400',
    link: '/students'
  },
  {
    label: 'Total Staff',
    value: 84,
    change: 3,
    icon: AcademicCapIcon,
    bgColor: 'bg-green-100 dark:bg-green-900',
    iconColor: 'text-green-600 dark:text-green-400',
    link: '/staff'
  },
  {
    label: 'Active Classes',
    value: 42,
    change: 0,
    icon: ClipboardDocumentListIcon,
    bgColor: 'bg-purple-100 dark:bg-purple-900',
    iconColor: 'text-purple-600 dark:text-purple-400',
    link: '/classes'
  },
  {
    label: 'Today\'s Events',
    value: 8,
    change: -2,
    icon: CalendarIcon,
    bgColor: 'bg-orange-100 dark:bg-orange-900',
    iconColor: 'text-orange-600 dark:text-orange-400',
    link: '/events'
  }
])

// Chart data
const attendanceChart = reactive({
  labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  datasets: [
    {
      label: 'Students',
      data: [95, 92, 88, 94, 96, 85, 90],
      borderColor: '#3B82F6',
      backgroundColor: '#3B82F620',
      tension: 0.4
    },
    {
      label: 'Staff',
      data: [98, 94, 96, 98, 95, 90, 92],
      borderColor: '#10B981',
      backgroundColor: '#10B98120',
      tension: 0.4
    }
  ]
})

const performanceChart = reactive({
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  datasets: [
    {
      label: 'Average Score',
      data: [78, 82, 85, 83, 87, 89],
      borderColor: '#8B5CF6',
      backgroundColor: '#8B5CF620',
      tension: 0.4
    }
  ]
})

// Recent activities data
const recentActivities = ref([
  {
    id: 1,
    title: 'New Student Admission',
    description: 'Sarah Johnson enrolled in Grade 10-A',
    timestamp: new Date(Date.now() - 2 * 60 * 1000),
    icon: PlusIcon,
    bgColor: 'bg-blue-100 dark:bg-blue-900',
    iconColor: 'text-blue-600 dark:text-blue-400'
  },
  {
    id: 2,
    title: 'Exam Results Published',
    description: 'Grade 12 Mid-term results are now available',
    timestamp: new Date(Date.now() - 30 * 60 * 1000),
    icon: ClipboardDocumentListIcon,
    bgColor: 'bg-green-100 dark:bg-green-900',
    iconColor: 'text-green-600 dark:text-green-400'
  },
  {
    id: 3,
    title: 'Staff Meeting Completed',
    description: 'Monthly staff meeting concluded successfully',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    icon: CheckCircleIcon,
    bgColor: 'bg-purple-100 dark:bg-purple-900',
    iconColor: 'text-purple-600 dark:text-purple-400'
  }
])

// Upcoming events data
const upcomingEvents = ref([
  {
    id: 1,
    title: 'Annual Science Fair',
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    time: '9:00 AM',
    location: 'Main Auditorium',
    type: 'academic'
  },
  {
    id: 2,
    title: 'Parent-Teacher Meeting',
    date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    time: '2:00 PM',
    location: 'Conference Hall',
    type: 'meeting'
  },
  {
    id: 3,
    title: 'Sports Day',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    time: '8:00 AM',
    location: 'Sports Ground',
    type: 'extracurricular'
  }
])

// Methods
const toggleDarkMode = () => {
  $colorMode.preference = $colorMode.value === 'dark' ? 'light' : 'dark'
}

const logout = async () => {
  // Get tenant code before clearing data
  const tenantCode = localStorage.getItem('tenant-code')
  const userRole = user.value?.role?.toLowerCase()
  
  // Use the store's logout method
  app.logout()
  
  // Clear all stored data
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth-token')
    localStorage.removeItem('refresh-token')
    localStorage.removeItem('tenant-code')
    sessionStorage.clear()
  }
  
  // Determine login path based on tenant and role
  let loginPath = '/login'
  
  if (tenantCode && tenantCode !== 'SUPERADMIN') {
    // Tenant-specific login
    loginPath = `/login/${tenantCode}`
  } else if (userRole === 'superadmin') {
    // Super admin login
    loginPath = '/super-admin/login'
  }
  
  // Navigate to logout page with redirect
  await navigateTo(`/logout?redirect=${encodeURIComponent(loginPath)}`)
}

const formatTime = (timestamp: Date) => {
  const now = new Date()
  const diff = now.getTime() - timestamp.getTime()
  
  if (diff < 60 * 1000) {
    return 'Just now'
  } else if (diff < 60 * 60 * 1000) {
    const minutes = Math.floor(diff / (60 * 1000))
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`
  } else if (diff < 24 * 60 * 60 * 1000) {
    const hours = Math.floor(diff / (60 * 60 * 1000))
    return `${hours} hour${hours > 1 ? 's' : ''} ago`
  } else {
    const days = Math.floor(diff / (24 * 60 * 60 * 1000))
    return `${days} day${days > 1 ? 's' : ''} ago`
  }
}

const formatEventDate = (date: Date) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return {
    day: date.getDate().toString().padStart(2, '0'),
    month: months[date.getMonth()]
  }
}

const loadDashboardData = async () => {
  try {
    statsLoading.value = true
    chartsLoading.value = true
    
    // Simulate API call delay
    setTimeout(() => {
      statsLoading.value = false
      chartsLoading.value = false
    }, 1500)
    
    // In a real app, you would fetch data from your API:
    // const response = await axios.get('/api/dashboard/stats')
    // quickStats.value = response.data.stats
    
  } catch (error) {
    console.error('Error loading dashboard data:', error)
    statsLoading.value = false
    chartsLoading.value = false
  }
}

// Click outside directive
const vClickOutside = {
  beforeMount(el: any, binding: any) {
    el.clickOutsideEvent = (event: Event) => {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value()
      }
    }
    document.addEventListener('click', el.clickOutsideEvent)
  },
  unmounted(el: any) {
    document.removeEventListener('click', el.clickOutsideEvent)
  }
}

// Check authentication and load data on mount
onMounted(async () => {
  if (process.client) {
    // Check if token exists
    const token = app.token || localStorage.getItem('auth-token')
    if (!token) {
      await navigateTo('/login')
      return
    }
  }
  
  // Load dashboard data
  loadDashboardData()
})
</script>

<i18n lang="json">
{
  "en": {
    "title": "Dashboard",
    "welcome_back": "Welcome back",
    "settings": "Settings"
  },
  "hi": {
    "title": "डैशबोर्ड",
    "welcome_back": "वापसी पर स्वागत है",
    "settings": "सेटिंग्स"
  },
  "te": {
    "title": "డ్యాష్‌బోర్డ్",
    "welcome_back": "తిరిగి స్వాగతం",
    "settings": "సెట్టింగ్స్"
  }
}
</i18n>
