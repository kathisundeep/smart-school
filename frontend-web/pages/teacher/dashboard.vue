<template>
  <div class="p-6">
    <!-- Page Header -->
    <PageHeader title="Teacher Dashboard" />
    
    <!-- Welcome Section -->
    <div class="mb-8">
      <h2 class="text-2xl font-semibold text-secondary-900 dark:text-white mb-2">
        Welcome back, {{ teacherName }}!
      </h2>
      <p class="text-secondary-600 dark:text-secondary-400">
        Your teaching schedule and tasks for today
      </p>
    </div>
    
    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <Card>
        <div class="p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-secondary-600 dark:text-secondary-400">
                Today's Classes
              </p>
              <p class="text-2xl font-semibold text-secondary-900 dark:text-white mt-1">
                5
              </p>
              <p class="text-sm text-secondary-500 dark:text-secondary-400 mt-1">
                2 completed, 3 pending
              </p>
            </div>
            <div class="p-3 bg-primary-100 dark:bg-primary-900/20 rounded-lg">
              <AcademicCapIcon class="h-6 w-6 text-primary-600 dark:text-primary-400" />
            </div>
          </div>
        </div>
      </Card>
      
      <Card>
        <div class="p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-secondary-600 dark:text-secondary-400">
                Attendance Pending
              </p>
              <p class="text-2xl font-semibold text-secondary-900 dark:text-white mt-1">
                2
              </p>
              <p class="text-sm text-secondary-500 dark:text-secondary-400 mt-1">
                Classes to mark
              </p>
            </div>
            <div class="p-3 bg-warning-100 dark:bg-warning-900/20 rounded-lg">
              <ClipboardDocumentListIcon class="h-6 w-6 text-warning-600 dark:text-warning-400" />
            </div>
          </div>
        </div>
      </Card>
      
      <Card>
        <div class="p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-secondary-600 dark:text-secondary-400">
                Homework to Review
              </p>
              <p class="text-2xl font-semibold text-secondary-900 dark:text-white mt-1">
                18
              </p>
              <p class="text-sm text-secondary-500 dark:text-secondary-400 mt-1">
                Submissions pending
              </p>
            </div>
            <div class="p-3 bg-info-100 dark:bg-info-900/20 rounded-lg">
              <DocumentTextIcon class="h-6 w-6 text-info-600 dark:text-info-400" />
            </div>
          </div>
        </div>
      </Card>
      
      <Card>
        <div class="p-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-secondary-600 dark:text-secondary-400">
                Total Students
              </p>
              <p class="text-2xl font-semibold text-secondary-900 dark:text-white mt-1">
                156
              </p>
              <p class="text-sm text-secondary-500 dark:text-secondary-400 mt-1">
                Across all classes
              </p>
            </div>
            <div class="p-3 bg-success-100 dark:bg-success-900/20 rounded-lg">
              <UserGroupIcon class="h-6 w-6 text-success-600 dark:text-success-400" />
            </div>
          </div>
        </div>
      </Card>
    </div>
    
    <!-- Main Content Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Today's Schedule -->
      <div class="lg:col-span-2">
        <Card>
          <div class="p-6">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-semibold text-secondary-900 dark:text-white">
                Today's Schedule
              </h3>
              <Button size="sm" variant="outline" @click="markAllAttendance">
                Mark All Attendance
              </Button>
            </div>
            
            <div class="space-y-4">
              <div v-for="(schedule, index) in todaySchedule" :key="index" 
                class="flex items-center justify-between p-4 border border-secondary-200 dark:border-secondary-700 rounded-lg hover:bg-secondary-50 dark:hover:bg-secondary-800 transition-colors">
                <div class="flex items-center space-x-4">
                  <div class="flex-shrink-0">
                    <div class="w-12 h-12 bg-primary-100 dark:bg-primary-900/20 rounded-lg flex items-center justify-center">
                      <span class="text-sm font-semibold text-primary-600 dark:text-primary-400">
                        {{ schedule.period }}
                      </span>
                    </div>
                  </div>
                  <div>
                    <h4 class="text-sm font-medium text-secondary-900 dark:text-white">
                      {{ schedule.class }} - {{ schedule.subject }}
                    </h4>
                    <p class="text-sm text-secondary-600 dark:text-secondary-400">
                      Room {{ schedule.room }} • {{ schedule.students }} students
                    </p>
                  </div>
                </div>
                <div class="flex items-center space-x-2">
                  <Badge :variant="schedule.attendanceMarked ? 'success' : 'warning'" size="xs">
                    {{ schedule.attendanceMarked ? 'Marked' : 'Pending' }}
                  </Badge>
                  <p class="text-sm font-medium text-secondary-600 dark:text-secondary-400">
                    {{ schedule.time }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
      
      <!-- Quick Actions & Notifications -->
      <div class="space-y-6">
        <!-- Quick Actions -->
        <Card>
          <div class="p-6">
            <h3 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
              Quick Actions
            </h3>
            
            <div class="space-y-3">
              <Button variant="outline" class="w-full justify-start" @click="navigateTo('/teacher/attendance')">
                <ClipboardDocumentListIcon class="h-5 w-5 mr-2" />
                Mark Attendance
              </Button>
              <Button variant="outline" class="w-full justify-start" @click="navigateTo('/teacher/homework/assign')">
                <DocumentTextIcon class="h-5 w-5 mr-2" />
                Assign Homework
              </Button>
              <Button variant="outline" class="w-full justify-start" @click="navigateTo('/teacher/gradebook')">
                <ChartBarIcon class="h-5 w-5 mr-2" />
                Update Grades
              </Button>
              <Button variant="outline" class="w-full justify-start" @click="navigateTo('/notifications/send')">
                <BellIcon class="h-5 w-5 mr-2" />
                Send Notification
              </Button>
            </div>
          </div>
        </Card>
        
        <!-- Recent Activities -->
        <Card>
          <div class="p-6">
            <h3 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">
              Recent Activities
            </h3>
            
            <div class="space-y-3">
              <div v-for="(activity, index) in recentActivities" :key="index"
                class="flex items-start space-x-3">
                <div class="flex-shrink-0">
                  <div class="w-2 h-2 bg-primary-500 rounded-full mt-1.5"></div>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-secondary-900 dark:text-white">
                    {{ activity.description }}
                  </p>
                  <p class="text-xs text-secondary-500 dark:text-secondary-400 mt-1">
                    {{ activity.time }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { 
  AcademicCapIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
  UserGroupIcon,
  ChartBarIcon,
  BellIcon
} from '@heroicons/vue/24/outline'

definePageMeta({
  middleware: ['auth', 'role-guard']
})

const authStore = useAuthStore()

// Computed
const teacherName = computed(() => authStore.user?.name?.split(' ')[0] || 'Teacher')

// Mock data
const todaySchedule = ref([
  {
    period: '1',
    time: '9:00 AM',
    class: 'Class 10A',
    subject: 'Mathematics',
    room: '201',
    students: 32,
    attendanceMarked: true
  },
  {
    period: '2',
    time: '10:00 AM',
    class: 'Class 9B',
    subject: 'Mathematics',
    room: '202',
    students: 28,
    attendanceMarked: true
  },
  {
    period: '3',
    time: '11:00 AM',
    class: 'Class 11A',
    subject: 'Advanced Math',
    room: '301',
    students: 25,
    attendanceMarked: false
  },
  {
    period: '5',
    time: '2:00 PM',
    class: 'Class 10B',
    subject: 'Mathematics',
    room: '201',
    students: 30,
    attendanceMarked: false
  },
  {
    period: '6',
    time: '3:00 PM',
    class: 'Class 9A',
    subject: 'Mathematics',
    room: '202',
    students: 29,
    attendanceMarked: false
  }
])

const recentActivities = ref([
  {
    description: 'Homework assigned to Class 10A',
    time: '30 minutes ago'
  },
  {
    description: 'Attendance marked for Class 9B',
    time: '1 hour ago'
  },
  {
    description: 'Grades updated for Mid-term exam',
    time: '2 hours ago'
  },
  {
    description: 'Parent meeting scheduled',
    time: 'Yesterday'
  }
])

// Methods
const markAllAttendance = () => {
  navigateTo('/teacher/attendance')
}
</script>