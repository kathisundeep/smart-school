<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Student Header -->
    <div class="mb-8">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Welcome back, {{ student?.name }}!</h1>
      <p class="text-gray-600 dark:text-gray-400 mt-1">
        Class {{ student?.class }} - Section {{ student?.section }} | Roll No: {{ student?.rollNumber }}
      </p>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 dark:text-gray-400">Attendance</p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">92%</p>
            <p class="text-xs text-green-600">Present today</p>
          </div>
          <div class="p-3 rounded-full bg-green-100 dark:bg-green-900/20">
            <Icon name="heroicons:calendar-days" class="h-6 w-6 text-green-600" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 dark:text-gray-400">Pending Homework</p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">3</p>
            <p class="text-xs text-orange-600">Due this week</p>
          </div>
          <div class="p-3 rounded-full bg-orange-100 dark:bg-orange-900/20">
            <Icon name="heroicons:document-text" class="h-6 w-6 text-orange-600" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 dark:text-gray-400">Upcoming Exams</p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">2</p>
            <p class="text-xs text-blue-600">This month</p>
          </div>
          <div class="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20">
            <Icon name="heroicons:clipboard-document-check" class="h-6 w-6 text-blue-600" />
          </div>
        </div>
      </Card>

      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600 dark:text-gray-400">Overall Grade</p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">A+</p>
            <p class="text-xs text-purple-600">85% average</p>
          </div>
          <div class="p-3 rounded-full bg-purple-100 dark:bg-purple-900/20">
            <Icon name="heroicons:academic-cap" class="h-6 w-6 text-purple-600" />
          </div>
        </div>
      </Card>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Today's Classes -->
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Today's Classes</h3>
        </template>
        <div class="space-y-3">
          <div v-for="cls in todayClasses" :key="cls.id" class="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div class="flex items-center space-x-3">
              <div :class="[
                'w-1 h-12 rounded-full',
                cls.status === 'ongoing' ? 'bg-green-500' : 'bg-gray-300'
              ]"></div>
              <div>
                <p class="font-medium text-gray-900 dark:text-white">{{ cls.subject }}</p>
                <p class="text-sm text-gray-600 dark:text-gray-400">{{ cls.teacher }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-sm font-medium text-gray-900 dark:text-white">{{ cls.time }}</p>
              <p class="text-xs text-gray-600 dark:text-gray-400">Room {{ cls.room }}</p>
            </div>
          </div>
        </div>
      </Card>

      <!-- Recent Announcements -->
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Recent Announcements</h3>
        </template>
        <div class="space-y-3">
          <div v-for="announcement in announcements" :key="announcement.id" class="border-l-4 border-blue-500 pl-4">
            <p class="font-medium text-gray-900 dark:text-white">{{ announcement.title }}</p>
            <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">{{ announcement.description }}</p>
            <p class="text-xs text-gray-500 mt-2">{{ announcement.date }}</p>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAppStore } from '~/stores/useApp'

// Use default layout with role-based menu
definePageMeta({
  layout: 'default',
  middleware: 'auth'
})

const app = useAppStore()
const student = ref(app.profile)

const todayClasses = ref([
  { id: 1, subject: 'Mathematics', teacher: 'Mr. Johnson', time: '9:00 AM', room: '201', status: 'completed' },
  { id: 2, subject: 'Physics', teacher: 'Mrs. Smith', time: '10:00 AM', room: '302', status: 'ongoing' },
  { id: 3, subject: 'English', teacher: 'Ms. Davis', time: '11:00 AM', room: '105', status: 'upcoming' },
  { id: 4, subject: 'Chemistry', teacher: 'Dr. Brown', time: '2:00 PM', room: '304', status: 'upcoming' }
])

const announcements = ref([
  { id: 1, title: 'Sports Day Registration', description: 'Register for annual sports day events by Friday', date: '2 hours ago' },
  { id: 2, title: 'Science Fair', description: 'Submit your project proposals for the science fair', date: 'Yesterday' },
  { id: 3, title: 'Parent-Teacher Meeting', description: 'Scheduled for next Saturday, 10 AM', date: '2 days ago' }
])

onMounted(() => {
  // Load student-specific data
  console.log('Loading student dashboard...')
})
</script>