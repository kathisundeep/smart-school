<template>
  <div>
    <PageHeader title="My Attendance" :breadcrumbs="breadcrumbs" />

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Overall Attendance</p>
              <p class="text-2xl font-bold">{{ attendanceStats.percentage }}%</p>
            </div>
            <Icon name="mdi:percent" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Present Days</p>
              <p class="text-2xl font-bold text-green-600">{{ attendanceStats.present }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Absent Days</p>
              <p class="text-2xl font-bold text-red-600">{{ attendanceStats.absent }}</p>
            </div>
            <Icon name="mdi:close-circle" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Late Days</p>
              <p class="text-2xl font-bold text-yellow-600">{{ attendanceStats.late }}</p>
            </div>
            <Icon name="mdi:clock-alert" class="text-3xl text-yellow-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Calendar View -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Attendance Calendar</h3>
            <div class="flex items-center space-x-2">
              <button @click="previousMonth" class="btn-icon">
                <Icon name="mdi:chevron-left" />
              </button>
              <span class="font-medium">{{ currentMonthYear }}</span>
              <button @click="nextMonth" class="btn-icon">
                <Icon name="mdi:chevron-right" />
              </button>
            </div>
          </div>
          <div class="card-body">
            <!-- Calendar Grid -->
            <div class="grid grid-cols-7 gap-1 mb-2">
              <div v-for="day in weekDays" :key="day" class="text-center text-sm font-medium text-gray-600 py-2">
                {{ day }}
              </div>
            </div>
            <div class="grid grid-cols-7 gap-1">
              <div
                v-for="date in calendarDates"
                :key="date.date"
                class="aspect-square p-2 border rounded-lg text-center cursor-pointer hover:bg-gray-50"
                :class="getDateClass(date)"
                @click="selectDate(date)"
              >
                <div class="text-sm">{{ date.day }}</div>
                <div v-if="date.attendance" class="mt-1">
                  <Icon 
                    :name="getAttendanceIcon(date.attendance.status)" 
                    :class="getAttendanceIconClass(date.attendance.status)"
                    class="text-lg"
                  />
                </div>
              </div>
            </div>

            <!-- Legend -->
            <div class="mt-4 flex flex-wrap gap-4 text-sm">
              <div class="flex items-center space-x-2">
                <Icon name="mdi:check-circle" class="text-green-500" />
                <span>Present</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:close-circle" class="text-red-500" />
                <span>Absent</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:clock-alert" class="text-yellow-500" />
                <span>Late</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:calendar-off" class="text-gray-500" />
                <span>Holiday</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:home" class="text-purple-500" />
                <span>Leave</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Subject-wise Attendance -->
        <div class="card mt-6">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Subject-wise Attendance</h3>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <div v-for="subject in subjectAttendance" :key="subject.id">
                <div class="flex justify-between items-center mb-1">
                  <span class="font-medium">{{ subject.name }}</span>
                  <span class="text-sm" :class="subject.percentage >= 75 ? 'text-green-600' : 'text-red-600'">
                    {{ subject.percentage }}%
                  </span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    class="h-2 rounded-full transition-all"
                    :class="getProgressBarColor(subject.percentage)"
                    :style="{ width: `${subject.percentage}%` }"
                  ></div>
                </div>
                <div class="flex justify-between text-xs text-gray-600 mt-1">
                  <span>{{ subject.present }}/{{ subject.total }} classes attended</span>
                  <span>Min Required: 75%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Today's Attendance -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Today's Status</h3>
          </div>
          <div class="card-body">
            <div v-if="todayAttendance" class="text-center">
              <div 
                class="h-20 w-20 rounded-full mx-auto flex items-center justify-center mb-4"
                :class="getAttendanceStatusColor(todayAttendance.status)"
              >
                <Icon 
                  :name="getAttendanceIcon(todayAttendance.status)" 
                  class="text-3xl text-white"
                />
              </div>
              <p class="text-lg font-semibold capitalize">{{ todayAttendance.status }}</p>
              <p v-if="todayAttendance.checkInTime" class="text-sm text-gray-600 mt-2">
                Check-in: {{ formatTime(todayAttendance.checkInTime) }}
              </p>
              <p v-if="todayAttendance.checkOutTime" class="text-sm text-gray-600">
                Check-out: {{ formatTime(todayAttendance.checkOutTime) }}
              </p>
            </div>
            <div v-else class="text-center py-8 text-gray-500">
              <Icon name="mdi:calendar-question" class="text-4xl mb-2" />
              <p>No attendance record for today</p>
            </div>
          </div>
        </div>

        <!-- Attendance Trend -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Monthly Trend</h3>
          </div>
          <div class="card-body">
            <canvas ref="trendChart" height="200"></canvas>
          </div>
        </div>

        <!-- Recent Attendance -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Recent Attendance</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div 
                v-for="record in recentAttendance" 
                :key="record.id"
                class="flex items-center justify-between p-2 rounded hover:bg-gray-50"
              >
                <div>
                  <p class="font-medium text-sm">{{ formatDate(record.date) }}</p>
                  <p class="text-xs text-gray-600">{{ record.day }}</p>
                </div>
                <span :class="getAttendanceBadgeClass(record.status)">
                  {{ record.status }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Attendance Summary -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">This Month Summary</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <span class="text-gray-600">Total Working Days</span>
                <span class="font-medium">{{ monthSummary.workingDays }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-600">Days Present</span>
                <span class="font-medium text-green-600">{{ monthSummary.present }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-600">Days Absent</span>
                <span class="font-medium text-red-600">{{ monthSummary.absent }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-600">Days Late</span>
                <span class="font-medium text-yellow-600">{{ monthSummary.late }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-600">Leaves Taken</span>
                <span class="font-medium text-purple-600">{{ monthSummary.leave }}</span>
              </div>
              <div class="pt-3 border-t">
                <div class="flex justify-between items-center">
                  <span class="font-medium">Attendance %</span>
                  <span class="text-lg font-bold" :class="monthSummary.percentage >= 75 ? 'text-green-600' : 'text-red-600'">
                    {{ monthSummary.percentage }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate, formatTime } from '~/utils/date'
import Chart from 'chart.js/auto'

const { $api } = useApi()
const { showError } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'My Attendance', to: '/student/attendance' }
]

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const currentDate = ref(new Date())
const selectedDate = ref(null)
const calendarDates = ref([])
const attendanceRecords = ref([])
const todayAttendance = ref(null)
const recentAttendance = ref([])
const subjectAttendance = ref([])
const trendChart = ref(null)
let chartInstance = null

const attendanceStats = ref({
  percentage: 92,
  present: 165,
  absent: 8,
  late: 7,
  leave: 5,
  holiday: 15
})

const monthSummary = ref({
  workingDays: 22,
  present: 18,
  absent: 2,
  late: 1,
  leave: 1,
  percentage: 82
})

const currentMonthYear = computed(() => {
  return currentDate.value.toLocaleDateString('en-US', { 
    month: 'long', 
    year: 'numeric' 
  })
})

// Build calendar
const buildCalendar = () => {
  const year = currentDate.value.getFullYear()
  const month = currentDate.value.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDate = new Date(firstDay)
  startDate.setDate(startDate.getDate() - firstDay.getDay())
  
  const dates = []
  const current = new Date(startDate)
  
  while (dates.length < 42) {
    const dateStr = current.toISOString().split('T')[0]
    const attendance = attendanceRecords.value.find(r => 
      r.date === dateStr
    )
    
    dates.push({
      date: dateStr,
      day: current.getDate(),
      isCurrentMonth: current.getMonth() === month,
      isToday: current.toDateString() === new Date().toDateString(),
      attendance
    })
    
    current.setDate(current.getDate() + 1)
  }
  
  calendarDates.value = dates
}

// Navigation
const previousMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() - 1)
  fetchAttendance()
}

const nextMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() + 1)
  fetchAttendance()
}

// Select date
const selectDate = (date) => {
  selectedDate.value = date
}

// Get date class
const getDateClass = (date) => {
  const classes = []
  
  if (!date.isCurrentMonth) {
    classes.push('text-gray-400')
  }
  
  if (date.isToday) {
    classes.push('bg-blue-50 font-bold')
  }
  
  if (date.attendance) {
    const statusClasses = {
      present: 'bg-green-50',
      absent: 'bg-red-50',
      late: 'bg-yellow-50',
      holiday: 'bg-gray-50',
      leave: 'bg-purple-50'
    }
    classes.push(statusClasses[date.attendance.status] || '')
  }
  
  return classes.join(' ')
}

// Get attendance icon
const getAttendanceIcon = (status) => {
  const icons = {
    present: 'mdi:check-circle',
    absent: 'mdi:close-circle',
    late: 'mdi:clock-alert',
    holiday: 'mdi:calendar-off',
    leave: 'mdi:home'
  }
  return icons[status] || 'mdi:help-circle'
}

// Get attendance icon class
const getAttendanceIconClass = (status) => {
  const classes = {
    present: 'text-green-500',
    absent: 'text-red-500',
    late: 'text-yellow-500',
    holiday: 'text-gray-500',
    leave: 'text-purple-500'
  }
  return classes[status] || 'text-gray-400'
}

// Get attendance status color
const getAttendanceStatusColor = (status) => {
  const colors = {
    present: 'bg-green-500',
    absent: 'bg-red-500',
    late: 'bg-yellow-500',
    holiday: 'bg-gray-500',
    leave: 'bg-purple-500'
  }
  return colors[status] || 'bg-gray-400'
}

// Get attendance badge class
const getAttendanceBadgeClass = (status) => {
  const classes = {
    present: 'badge badge-green',
    absent: 'badge badge-red',
    late: 'badge badge-yellow',
    holiday: 'badge badge-gray',
    leave: 'badge badge-purple'
  }
  return classes[status] || 'badge badge-gray'
}

// Get progress bar color
const getProgressBarColor = (percentage) => {
  if (percentage >= 80) return 'bg-green-500'
  if (percentage >= 75) return 'bg-blue-500'
  if (percentage >= 60) return 'bg-yellow-500'
  return 'bg-red-500'
}

// Fetch attendance data
const fetchAttendance = async () => {
  try {
    const response = await $api.get('/api/student/attendance', {
      params: {
        month: currentDate.value.getMonth() + 1,
        year: currentDate.value.getFullYear()
      }
    })
    
    attendanceRecords.value = response.data.records
    buildCalendar()
  } catch (error) {
    showError('Failed to load attendance data')
  }
}

// Initialize chart
const initChart = async () => {
  await nextTick()
  
  if (!trendChart.value) return
  
  if (chartInstance) {
    chartInstance.destroy()
  }
  
  chartInstance = new Chart(trendChart.value, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      datasets: [{
        label: 'Attendance %',
        data: [95, 92, 88, 93, 91, 92],
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: false,
          min: 70,
          max: 100,
          ticks: {
            callback: (value) => value + '%'
          }
        }
      }
    }
  })
}

onMounted(() => {
  // Mock data
  todayAttendance.value = {
    status: 'present',
    checkInTime: '8:45 AM',
    checkOutTime: null
  }
  
  recentAttendance.value = [
    { id: 1, date: '2024-12-20', day: 'Friday', status: 'present' },
    { id: 2, date: '2024-12-19', day: 'Thursday', status: 'present' },
    { id: 3, date: '2024-12-18', day: 'Wednesday', status: 'late' },
    { id: 4, date: '2024-12-17', day: 'Tuesday', status: 'present' },
    { id: 5, date: '2024-12-16', day: 'Monday', status: 'present' }
  ]
  
  subjectAttendance.value = [
    { id: 1, name: 'Mathematics', percentage: 92, present: 46, total: 50 },
    { id: 2, name: 'Science', percentage: 88, present: 44, total: 50 },
    { id: 3, name: 'English', percentage: 95, present: 38, total: 40 },
    { id: 4, name: 'History', percentage: 85, present: 34, total: 40 },
    { id: 5, name: 'Geography', percentage: 78, present: 31, total: 40 }
  ]
  
  // Mock attendance records for calendar
  const mockStatuses = ['present', 'present', 'present', 'absent', 'late', 'present', 'holiday']
  attendanceRecords.value = Array.from({ length: 30 }, (_, i) => ({
    date: new Date(2024, 11, i + 1).toISOString().split('T')[0],
    status: mockStatuses[Math.floor(Math.random() * mockStatuses.length)]
  }))
  
  buildCalendar()
  initChart()
  fetchAttendance()
})
</script>