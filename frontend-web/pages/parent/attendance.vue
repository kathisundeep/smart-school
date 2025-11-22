<template>
  <div>
    <PageHeader title="Children's Attendance" :breadcrumbs="breadcrumbs">
      <template #actions>
        <select v-model="selectedChildId" class="input" @change="fetchAttendance">
          <option value="">All Children</option>
          <option v-for="child in children" :key="child.studentId" :value="child.studentId">
            {{ child.student.user.name }}
          </option>
        </select>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
      <!-- Summary Cards -->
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
      </div>

      <!-- Details & Actions -->
      <div class="space-y-6">
        <!-- Selected Date Details -->
        <div v-if="selectedDate" class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">{{ formatDate(selectedDate.date) }}</h3>
          </div>
          <div class="card-body">
            <div v-if="selectedDate.attendance" class="space-y-3">
              <div>
                <p class="text-sm text-gray-600">Status</p>
                <p class="font-medium capitalize">{{ selectedDate.attendance.status }}</p>
              </div>
              <div v-if="selectedDate.attendance.checkInTime">
                <p class="text-sm text-gray-600">Check In Time</p>
                <p class="font-medium">{{ formatTime(selectedDate.attendance.checkInTime) }}</p>
              </div>
              <div v-if="selectedDate.attendance.checkOutTime">
                <p class="text-sm text-gray-600">Check Out Time</p>
                <p class="font-medium">{{ formatTime(selectedDate.attendance.checkOutTime) }}</p>
              </div>
              <div v-if="selectedDate.attendance.remarks">
                <p class="text-sm text-gray-600">Remarks</p>
                <p class="text-sm">{{ selectedDate.attendance.remarks }}</p>
              </div>
            </div>
            <div v-else class="text-center py-8 text-gray-500">
              <p>No attendance record for this date</p>
            </div>
          </div>
        </div>

        <!-- Leave Application -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Apply for Leave</h3>
          </div>
          <div class="card-body">
            <form @submit.prevent="applyLeave" class="space-y-4">
              <div>
                <label class="label">Child</label>
                <select v-model="leaveForm.studentId" class="input" required>
                  <option value="">Select Child</option>
                  <option v-for="child in children" :key="child.studentId" :value="child.studentId">
                    {{ child.student.user.name }}
                  </option>
                </select>
              </div>
              <div>
                <label class="label">From Date</label>
                <input v-model="leaveForm.fromDate" type="date" class="input" required />
              </div>
              <div>
                <label class="label">To Date</label>
                <input v-model="leaveForm.toDate" type="date" class="input" required />
              </div>
              <div>
                <label class="label">Reason</label>
                <textarea v-model="leaveForm.reason" rows="3" class="input" required></textarea>
              </div>
              <button type="submit" class="btn-primary w-full">
                Submit Leave Application
              </button>
            </form>
          </div>
        </div>

        <!-- Recent Leave Applications -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Recent Leave Applications</h3>
          </div>
          <div class="card-body">
            <div v-if="recentLeaves.length > 0" class="space-y-3">
              <div 
                v-for="leave in recentLeaves" 
                :key="leave.id"
                class="p-3 border rounded-lg"
              >
                <div class="flex justify-between items-start">
                  <div>
                    <p class="font-medium text-sm">{{ leave.student.name }}</p>
                    <p class="text-xs text-gray-600 mt-1">
                      {{ formatDate(leave.fromDate) }} - {{ formatDate(leave.toDate) }}
                    </p>
                    <p class="text-xs mt-1">{{ leave.reason }}</p>
                  </div>
                  <span :class="getLeaveStatusClass(leave.status)">
                    {{ leave.status }}
                  </span>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-8 text-gray-500 text-sm">
              No leave applications
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Monthly Report -->
    <div class="card mt-6">
      <div class="card-header flex justify-between items-center">
        <h3 class="text-lg font-semibold">Monthly Report</h3>
        <button @click="downloadReport" class="btn-secondary">
          <Icon name="mdi:download" class="mr-2" />
          Download Report
        </button>
      </div>
      <div class="card-body">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Child Name</th>
                <th>Class</th>
                <th>Total Days</th>
                <th>Present</th>
                <th>Absent</th>
                <th>Late</th>
                <th>Leave</th>
                <th>Holiday</th>
                <th>Percentage</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="report in monthlyReport" :key="report.studentId">
                <td>{{ report.studentName }}</td>
                <td>{{ report.className }}</td>
                <td>{{ report.totalDays }}</td>
                <td class="text-green-600">{{ report.present }}</td>
                <td class="text-red-600">{{ report.absent }}</td>
                <td class="text-yellow-600">{{ report.late }}</td>
                <td class="text-purple-600">{{ report.leave }}</td>
                <td class="text-gray-600">{{ report.holiday }}</td>
                <td>
                  <span class="font-medium" :class="report.percentage >= 75 ? 'text-green-600' : 'text-red-600'">
                    {{ report.percentage }}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate, formatTime } from '~/utils/date'

const route = useRoute()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: "Children's Attendance", to: '/parent/attendance' }
]

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const loading = ref(false)
const children = ref([])
const selectedChildId = ref(route.query.childId || '')
const currentDate = ref(new Date())
const selectedDate = ref(null)
const calendarDates = ref([])
const attendanceRecords = ref([])
const monthlyReport = ref([])
const recentLeaves = ref([])

const attendanceStats = ref({
  percentage: 0,
  present: 0,
  absent: 0,
  late: 0,
  leave: 0,
  holiday: 0
})

const leaveForm = ref({
  studentId: '',
  fromDate: '',
  toDate: '',
  reason: ''
})

const currentMonthYear = computed(() => {
  return currentDate.value.toLocaleDateString('en-US', { 
    month: 'long', 
    year: 'numeric' 
  })
})

// Fetch children
const fetchChildren = async () => {
  try {
    const response = await $api.get('/api/parent/children')
    children.value = response.data
  } catch (error) {
    showError('Failed to load children data')
  }
}

// Fetch attendance data
const fetchAttendance = async () => {
  loading.value = true
  try {
    const params = {
      month: currentDate.value.getMonth() + 1,
      year: currentDate.value.getFullYear()
    }
    
    if (selectedChildId.value) {
      params.studentId = selectedChildId.value
    }
    
    const response = await $api.get('/api/parent/attendance', { params })
    attendanceRecords.value = response.data.records
    attendanceStats.value = response.data.stats
    monthlyReport.value = response.data.monthlyReport
    
    buildCalendar()
  } catch (error) {
    showError('Failed to load attendance data')
  } finally {
    loading.value = false
  }
}

// Fetch recent leaves
const fetchRecentLeaves = async () => {
  try {
    const response = await $api.get('/api/parent/leaves/recent')
    recentLeaves.value = response.data
  } catch (error) {
    console.error('Failed to fetch leaves:', error)
  }
}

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
      r.session.date === dateStr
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

// Get leave status class
const getLeaveStatusClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    approved: 'badge badge-green',
    rejected: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

// Apply leave
const applyLeave = async () => {
  try {
    await $api.post('/api/parent/leaves/apply', leaveForm.value)
    showSuccess('Leave application submitted successfully')
    
    // Reset form
    leaveForm.value = {
      studentId: '',
      fromDate: '',
      toDate: '',
      reason: ''
    }
    
    fetchRecentLeaves()
  } catch (error) {
    showError('Failed to submit leave application')
  }
}

// Download report
const downloadReport = () => {
  // Implementation for downloading report
  showSuccess('Downloading report...')
}

// Watch for child selection change
watch(selectedChildId, () => {
  fetchAttendance()
})

onMounted(() => {
  fetchChildren()
  fetchAttendance()
  fetchRecentLeaves()
})
</script>