<template>
  <div>
    <PageHeader title="Staff Dashboard" :breadcrumbs="breadcrumbs" />

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">My Tasks</p>
              <p class="text-2xl font-bold">{{ dashboardStats.tasks }}</p>
            </div>
            <Icon name="mdi:clipboard-check" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Leave Balance</p>
              <p class="text-2xl font-bold">{{ dashboardStats.leaveBalance }}</p>
            </div>
            <Icon name="mdi:calendar-clock" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Students Assigned</p>
              <p class="text-2xl font-bold">{{ dashboardStats.students }}</p>
            </div>
            <Icon name="mdi:account-group" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Pending Approvals</p>
              <p class="text-2xl font-bold">{{ dashboardStats.approvals }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Main Content -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Recent Tasks -->
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Recent Tasks</h3>
            <button @click="viewAllTasks" class="text-blue-600 hover:text-blue-800 text-sm">
              View All →
            </button>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="task in recentTasks" :key="task.id" class="flex items-center justify-between p-3 border rounded-lg">
                <div class="flex items-center space-x-3">
                  <div 
                    class="h-10 w-10 rounded-full flex items-center justify-center"
                    :class="getTaskPriorityColor(task.priority)"
                  >
                    <Icon :name="getTaskIcon(task.type)" class="text-white" />
                  </div>
                  <div>
                    <h4 class="font-medium">{{ task.title }}</h4>
                    <p class="text-sm text-gray-600">{{ task.description }}</p>
                    <p class="text-xs text-gray-500">Due: {{ formatDate(task.dueDate) }}</p>
                  </div>
                </div>
                <span :class="getTaskStatusClass(task.status)">
                  {{ task.status }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Schedule -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Today's Schedule</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="schedule in todaySchedule" :key="schedule.id" class="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                <div class="text-center min-w-[60px]">
                  <p class="text-sm font-medium">{{ schedule.time }}</p>
                </div>
                <div class="flex-1">
                  <h4 class="font-medium">{{ schedule.activity }}</h4>
                  <p class="text-sm text-gray-600">{{ schedule.location }}</p>
                </div>
                <div v-if="schedule.isActive" class="badge badge-green">
                  Current
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Quick Actions</h3>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
              <button @click="markAttendance" class="btn-secondary w-full">
                <Icon name="mdi:calendar-check" class="mr-2" />
                Mark Attendance
              </button>
              <button @click="applyLeave" class="btn-secondary w-full">
                <Icon name="mdi:calendar-remove" class="mr-2" />
                Apply Leave
              </button>
              <button @click="viewTimetable" class="btn-secondary w-full">
                <Icon name="mdi:timetable" class="mr-2" />
                View Timetable
              </button>
              <button @click="accessInventory" class="btn-secondary w-full">
                <Icon name="mdi:package-variant" class="mr-2" />
                Inventory
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Notifications -->
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Notifications</h3>
            <span v-if="unreadCount > 0" class="badge badge-red">{{ unreadCount }}</span>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div 
                v-for="notification in notifications" 
                :key="notification.id"
                class="p-3 rounded-lg cursor-pointer hover:bg-gray-50"
                :class="!notification.isRead ? 'bg-blue-50' : ''"
              >
                <h4 class="font-medium text-sm">{{ notification.title }}</h4>
                <p class="text-xs text-gray-600 mt-1">{{ notification.message }}</p>
                <p class="text-xs text-gray-500 mt-2">{{ formatDate(notification.createdAt) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Leave Status -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Leave Status</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div class="flex justify-between">
                <span class="text-gray-600">Annual Leave</span>
                <span class="font-medium">{{ leaveBalance.annual }}/20</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Sick Leave</span>
                <span class="font-medium">{{ leaveBalance.sick }}/15</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Casual Leave</span>
                <span class="font-medium">{{ leaveBalance.casual }}/10</span>
              </div>
            </div>
            
            <div class="mt-4 pt-4 border-t">
              <h4 class="font-medium text-sm mb-2">Recent Applications</h4>
              <div class="space-y-2">
                <div v-for="leave in recentLeaves" :key="leave.id" class="flex justify-between items-center">
                  <div>
                    <p class="text-sm">{{ leave.type }}</p>
                    <p class="text-xs text-gray-600">{{ formatDate(leave.date) }}</p>
                  </div>
                  <span :class="getLeaveStatusClass(leave.status)" class="text-xs">
                    {{ leave.status }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Announcements -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Staff Announcements</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="announcement in announcements" :key="announcement.id" class="border-b pb-3 last:border-0">
                <h4 class="font-medium text-sm">{{ announcement.title }}</h4>
                <p class="text-xs text-gray-600 mt-1">{{ announcement.content }}</p>
                <p class="text-xs text-gray-500 mt-2">{{ formatDate(announcement.date) }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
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
const { showSuccess } = useToast()

const breadcrumbs = [
  { label: 'Staff Portal', to: '/staff/dashboard' }
]

const dashboardStats = ref({
  tasks: 8,
  leaveBalance: 15,
  students: 120,
  approvals: 3
})

const recentTasks = ref([])
const todaySchedule = ref([])
const notifications = ref([])
const announcements = ref([])
const recentLeaves = ref([])

const leaveBalance = ref({
  annual: 15,
  sick: 12,
  casual: 8
})

const unreadCount = computed(() => 
  notifications.value.filter(n => !n.isRead).length
)

const getTaskPriorityColor = (priority) => {
  const colors = {
    high: 'bg-red-500',
    medium: 'bg-yellow-500',
    low: 'bg-green-500'
  }
  return colors[priority] || 'bg-gray-500'
}

const getTaskIcon = (type) => {
  const icons = {
    attendance: 'mdi:calendar-check',
    grading: 'mdi:clipboard-text',
    meeting: 'mdi:account-group',
    admin: 'mdi:cog'
  }
  return icons[type] || 'mdi:clipboard-check'
}

const getTaskStatusClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    'in-progress': 'badge badge-blue',
    completed: 'badge badge-green',
    overdue: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

const getLeaveStatusClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    approved: 'badge badge-green',
    rejected: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

// Quick actions
const markAttendance = () => {
  router.push('/staff/attendance')
}

const applyLeave = () => {
  router.push('/staff/leaves')
}

const viewTimetable = () => {
  router.push('/staff/timetable')
}

const accessInventory = () => {
  router.push('/staff/inventory')
}

const viewAllTasks = () => {
  router.push('/staff/tasks')
}

onMounted(() => {
  // Mock data
  recentTasks.value = [
    {
      id: 1,
      title: 'Mark Class 10A Attendance',
      description: 'Morning session attendance',
      type: 'attendance',
      priority: 'high',
      status: 'pending',
      dueDate: '2024-12-23'
    },
    {
      id: 2,
      title: 'Grade Mathematics Papers',
      description: 'Mid-term exam papers',
      type: 'grading',
      priority: 'medium',
      status: 'in-progress',
      dueDate: '2024-12-25'
    },
    {
      id: 3,
      title: 'Staff Meeting Preparation',
      description: 'Prepare monthly report',
      type: 'meeting',
      priority: 'medium',
      status: 'pending',
      dueDate: '2024-12-24'
    }
  ]
  
  todaySchedule.value = [
    { id: 1, time: '9:00', activity: 'Mathematics - Class 10A', location: 'Room 201', isActive: false },
    { id: 2, time: '10:00', activity: 'Mathematics - Class 10B', location: 'Room 201', isActive: true },
    { id: 3, time: '11:00', activity: 'Staff Meeting', location: 'Conference Room', isActive: false },
    { id: 4, time: '2:00', activity: 'Mathematics - Class 9A', location: 'Room 201', isActive: false }
  ]
  
  notifications.value = [
    {
      id: 1,
      title: 'New Policy Update',
      message: 'Updated attendance policy has been published',
      createdAt: '2024-12-22',
      isRead: false
    },
    {
      id: 2,
      title: 'Leave Approved',
      message: 'Your leave application for Dec 25 has been approved',
      createdAt: '2024-12-21',
      isRead: true
    }
  ]
  
  announcements.value = [
    {
      id: 1,
      title: 'Holiday Schedule',
      content: 'School will remain closed from Dec 25-27',
      date: '2024-12-20'
    },
    {
      id: 2,
      title: 'Training Workshop',
      content: 'Digital teaching methods workshop on Jan 5',
      date: '2024-12-19'
    }
  ]
  
  recentLeaves.value = [
    { id: 1, type: 'Annual', date: '2024-12-25', status: 'approved' },
    { id: 2, type: 'Sick', date: '2024-12-18', status: 'approved' }
  ]
})
</script>