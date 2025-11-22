<template>
  <div>
    <!-- Stats Overview -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card v-for="stat in stats" :key="stat.label">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">{{ stat.label }}</p>
            <p class="text-2xl font-bold">{{ stat.value }}</p>
            <p v-if="stat.change" :class="[
              'text-xs mt-1',
              stat.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
            ]">
              <Icon :name="stat.changeType === 'increase' ? 'mdi:trending-up' : 'mdi:trending-down'" class="inline" />
              {{ stat.change }} from last month
            </p>
          </div>
          <div :class="['p-3 rounded-full', stat.bgClass]">
            <Icon :name="stat.icon" :class="['h-6 w-6', stat.iconClass]" />
          </div>
        </div>
      </Card>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Quick Actions -->
      <Card class="lg:col-span-1">
        <template #header>
          <h3 class="text-lg font-semibold">Quick Actions</h3>
        </template>
        <div class="grid grid-cols-2 gap-3">
          <NuxtLink
            v-for="action in quickActions"
            :key="action.to"
            :to="action.to"
            class="flex flex-col items-center p-4 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div :class="['p-3 rounded-full mb-2', action.bgClass]">
              <Icon :name="action.icon" :class="['h-6 w-6', action.iconClass]" />
            </div>
            <span class="text-sm text-center">{{ action.label }}</span>
          </NuxtLink>
        </div>
      </Card>

      <!-- Recent Activities -->
      <Card class="lg:col-span-2">
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold">Recent Activities</h3>
            <NuxtLink to="/notifications" class="text-sm text-primary-600 hover:text-primary-700">
              View All
            </NuxtLink>
          </div>
        </template>
        <div class="space-y-4">
          <div v-for="activity in recentActivities" :key="activity.id" class="flex items-start space-x-3">
            <div :class="['p-2 rounded-full', activity.bgClass]">
              <Icon :name="activity.icon" :class="['h-4 w-4', activity.iconClass]" />
            </div>
            <div class="flex-1">
              <p class="text-sm text-gray-900">{{ activity.title }}</p>
              <p class="text-xs text-gray-500 mt-1">{{ activity.time }}</p>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      <!-- Enrollment Trend -->
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Enrollment Trend</h3>
        </template>
        <div class="h-64">
          <LineChart :data="enrollmentData" />
        </div>
      </Card>

      <!-- Fee Collection Status -->
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Fee Collection Status</h3>
        </template>
        <div class="space-y-4">
          <div v-for="item in feeStatus" :key="item.label">
            <div class="flex justify-between mb-1">
              <span class="text-sm font-medium">{{ item.label }}</span>
              <span class="text-sm text-gray-600">${{ item.amount.toLocaleString() }}</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div 
                :class="['h-2 rounded-full', item.color]" 
                :style="{ width: `${item.percentage}%` }"
              ></div>
            </div>
          </div>
          <div class="pt-4 border-t">
            <div class="flex justify-between text-sm">
              <span class="font-medium">Total Expected</span>
              <span class="font-bold">${{ totalExpectedFees.toLocaleString() }}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- Upcoming Events & Announcements -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      <!-- Upcoming Events -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold">Upcoming Events</h3>
            <NuxtLink to="/events" class="text-sm text-primary-600 hover:text-primary-700">
              View All
            </NuxtLink>
          </div>
        </template>
        <div class="space-y-3">
          <div v-for="event in upcomingEvents" :key="event.id" class="flex items-start space-x-3">
            <div class="flex-shrink-0 w-12 h-12 bg-primary-100 rounded-lg flex flex-col items-center justify-center">
              <span class="text-xs font-bold text-primary-600">{{ event.day }}</span>
              <span class="text-xs text-primary-600">{{ event.month }}</span>
            </div>
            <div class="flex-1">
              <p class="text-sm font-medium text-gray-900">{{ event.title }}</p>
              <p class="text-xs text-gray-500">{{ event.time }} • {{ event.location }}</p>
            </div>
          </div>
        </div>
      </Card>

      <!-- Recent Announcements -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold">Recent Announcements</h3>
            <NuxtLink to="/notifications/send" class="text-sm text-primary-600 hover:text-primary-700">
              New Announcement
            </NuxtLink>
          </div>
        </template>
        <div class="space-y-3">
          <div v-for="announcement in recentAnnouncements" :key="announcement.id" class="border-l-4 border-primary-500 pl-4">
            <p class="text-sm font-medium text-gray-900">{{ announcement.title }}</p>
            <p class="text-xs text-gray-600 mt-1">{{ announcement.content }}</p>
            <p class="text-xs text-gray-500 mt-2">{{ announcement.time }}</p>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import LineChart from '~/components/charts/LineChart.vue'

definePageMeta({
  middleware: 'auth'
})

const { $api } = useApi()

const stats = ref([
  {
    label: 'Total Students',
    value: '1,245',
    icon: 'mdi:account-group',
    bgClass: 'bg-blue-100',
    iconClass: 'text-blue-600',
    change: '+5%',
    changeType: 'increase'
  },
  {
    label: 'Total Teachers',
    value: '68',
    icon: 'mdi:human-male-board',
    bgClass: 'bg-green-100',
    iconClass: 'text-green-600',
    change: '+2',
    changeType: 'increase'
  },
  {
    label: 'Active Classes',
    value: '42',
    icon: 'mdi:google-classroom',
    bgClass: 'bg-purple-100',
    iconClass: 'text-purple-600'
  },
  {
    label: 'Fee Collection',
    value: '85%',
    icon: 'mdi:currency-usd',
    bgClass: 'bg-orange-100',
    iconClass: 'text-orange-600',
    change: '+12%',
    changeType: 'increase'
  }
])

const quickActions = [
  {
    label: 'Add Student',
    icon: 'mdi:account-plus',
    to: '/students/new',
    bgClass: 'bg-blue-100',
    iconClass: 'text-blue-600'
  },
  {
    label: 'Mark Attendance',
    icon: 'mdi:clipboard-check',
    to: '/attendance/mark',
    bgClass: 'bg-green-100',
    iconClass: 'text-green-600'
  },
  {
    label: 'Collect Fees',
    icon: 'mdi:cash',
    to: '/fees/collect',
    bgClass: 'bg-orange-100',
    iconClass: 'text-orange-600'
  },
  {
    label: 'New Enquiry',
    icon: 'mdi:message-question',
    to: '/enquiries/new',
    bgClass: 'bg-purple-100',
    iconClass: 'text-purple-600'
  },
  {
    label: 'Send Notice',
    icon: 'mdi:bullhorn',
    to: '/notifications/send',
    bgClass: 'bg-red-100',
    iconClass: 'text-red-600'
  },
  {
    label: 'Reports',
    icon: 'mdi:chart-line',
    to: '/finance/reports',
    bgClass: 'bg-indigo-100',
    iconClass: 'text-indigo-600'
  }
]

const recentActivities = ref([
  {
    id: 1,
    title: 'New student admission - John Doe (Grade 10)',
    time: '2 hours ago',
    icon: 'mdi:account-plus',
    bgClass: 'bg-blue-100',
    iconClass: 'text-blue-600'
  },
  {
    id: 2,
    title: 'Fee payment received from Sarah Johnson - $500',
    time: '3 hours ago',
    icon: 'mdi:cash-check',
    bgClass: 'bg-green-100',
    iconClass: 'text-green-600'
  },
  {
    id: 3,
    title: 'Attendance marked for Grade 9A',
    time: '5 hours ago',
    icon: 'mdi:clipboard-check',
    bgClass: 'bg-purple-100',
    iconClass: 'text-purple-600'
  },
  {
    id: 4,
    title: 'New enquiry received for Grade 6',
    time: '1 day ago',
    icon: 'mdi:message',
    bgClass: 'bg-orange-100',
    iconClass: 'text-orange-600'
  }
])

const enrollmentData = ref({
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  datasets: [
    {
      label: 'Students',
      data: [1150, 1160, 1175, 1180, 1190, 1195, 1200, 1210, 1225, 1235, 1240, 1245],
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4
    }
  ]
})

const feeStatus = ref([
  {
    label: 'Collected',
    amount: 425000,
    percentage: 85,
    color: 'bg-green-500'
  },
  {
    label: 'Pending',
    amount: 50000,
    percentage: 10,
    color: 'bg-yellow-500'
  },
  {
    label: 'Overdue',
    amount: 25000,
    percentage: 5,
    color: 'bg-red-500'
  }
])

const totalExpectedFees = computed(() => {
  return feeStatus.value.reduce((sum, item) => sum + item.amount, 0)
})

const upcomingEvents = ref([
  {
    id: 1,
    title: 'Parent-Teacher Meeting',
    day: '25',
    month: 'JAN',
    time: '10:00 AM',
    location: 'Main Hall'
  },
  {
    id: 2,
    title: 'Annual Sports Day',
    day: '05',
    month: 'FEB',
    time: '9:00 AM',
    location: 'Sports Ground'
  },
  {
    id: 3,
    title: 'Science Exhibition',
    day: '15',
    month: 'FEB',
    time: '2:00 PM',
    location: 'Science Lab'
  }
])

const recentAnnouncements = ref([
  {
    id: 1,
    title: 'Holiday Notice',
    content: 'School will remain closed on 26th January for Republic Day',
    time: '2 hours ago'
  },
  {
    id: 2,
    title: 'Exam Schedule Released',
    content: 'Final exam schedule for Grade 10 & 12 has been published',
    time: '1 day ago'
  },
  {
    id: 3,
    title: 'New Library Books',
    content: 'New collection of reference books now available in library',
    time: '3 days ago'
  }
])

onMounted(async () => {
  // Fetch dashboard data
  try {
    // const response = await $api.get('/api/admin/dashboard')
    // Update stats with real data
  } catch (error) {
    console.error('Failed to fetch dashboard data:', error)
  }
})
</script>