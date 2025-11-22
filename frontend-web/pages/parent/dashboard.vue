<template>
  <div>
    <PageHeader title="Parent Dashboard" :breadcrumbs="breadcrumbs" />

    <!-- Children Overview -->
    <div class="mb-6">
      <h3 class="text-lg font-semibold mb-4">My Children</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div 
          v-for="child in children" 
          :key="child.studentId"
          class="card cursor-pointer hover:shadow-md transition-shadow"
          @click="selectChild(child)"
          :class="selectedChild?.studentId === child.studentId ? 'ring-2 ring-blue-500' : ''"
        >
          <div class="card-body">
            <div class="flex items-center">
              <div class="h-12 w-12 flex-shrink-0">
                <img
                  v-if="child.student.user.profilePicture"
                  :src="child.student.user.profilePicture"
                  :alt="child.student.user.name"
                  class="h-12 w-12 rounded-full"
                />
                <div v-else class="h-12 w-12 rounded-full bg-gray-300 flex items-center justify-center">
                  <Icon name="mdi:account" class="text-gray-600" />
                </div>
              </div>
              <div class="ml-4 flex-1">
                <h4 class="font-medium">{{ child.student.user.name }}</h4>
                <p class="text-sm text-gray-600">
                  {{ child.student.class.name }}{{ child.student.class.section ? ` - ${child.student.class.section}` : '' }}
                </p>
              </div>
              <Icon 
                v-if="selectedChild?.studentId === child.studentId"
                name="mdi:check-circle" 
                class="text-blue-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Selected Child Details -->
    <div v-if="selectedChild">
      <!-- Quick Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Today's Attendance</p>
                <p class="text-xl font-bold" :class="todayAttendance?.status === 'present' ? 'text-green-600' : 'text-red-600'">
                  {{ formatAttendanceStatus(todayAttendance?.status) }}
                </p>
              </div>
              <Icon name="mdi:calendar-check" class="text-3xl text-blue-500" />
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Monthly Attendance</p>
                <p class="text-xl font-bold">{{ attendanceSummary.percentage }}%</p>
              </div>
              <Icon name="mdi:chart-line" class="text-3xl text-green-500" />
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Pending Fees</p>
                <p class="text-xl font-bold text-red-600">₹{{ formatCurrency(feeSummary.totalDue) }}</p>
              </div>
              <Icon name="mdi:currency-inr" class="text-3xl text-red-500" />
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Upcoming Homework</p>
                <p class="text-xl font-bold">{{ upcomingHomework.length }}</p>
              </div>
              <Icon name="mdi:book-open" class="text-3xl text-purple-500" />
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Main Content -->
        <div class="lg:col-span-2 space-y-6">
          <!-- Attendance Details -->
          <div class="card">
            <div class="card-header flex justify-between items-center">
              <h3 class="text-lg font-semibold">Attendance This Month</h3>
              <button @click="viewDetailedAttendance" class="text-blue-600 hover:text-blue-800 text-sm">
                View Details →
              </button>
            </div>
            <div class="card-body">
              <div class="grid grid-cols-5 gap-2">
                <div class="text-center">
                  <p class="text-xs text-gray-600">Present</p>
                  <p class="text-2xl font-bold text-green-600">{{ attendanceSummary.present }}</p>
                </div>
                <div class="text-center">
                  <p class="text-xs text-gray-600">Absent</p>
                  <p class="text-2xl font-bold text-red-600">{{ attendanceSummary.absent }}</p>
                </div>
                <div class="text-center">
                  <p class="text-xs text-gray-600">Late</p>
                  <p class="text-2xl font-bold text-yellow-600">{{ attendanceSummary.late }}</p>
                </div>
                <div class="text-center">
                  <p class="text-xs text-gray-600">Holiday</p>
                  <p class="text-2xl font-bold text-gray-600">{{ attendanceSummary.holiday }}</p>
                </div>
                <div class="text-center">
                  <p class="text-xs text-gray-600">Leave</p>
                  <p class="text-2xl font-bold text-purple-600">{{ attendanceSummary.leave }}</p>
                </div>
              </div>
              
              <!-- Recent Attendance -->
              <div class="mt-4 space-y-2">
                <p class="text-sm font-medium text-gray-700">Last 5 Days</p>
                <div class="space-y-1">
                  <div 
                    v-for="record in recentAttendance" 
                    :key="record.id"
                    class="flex items-center justify-between p-2 rounded hover:bg-gray-50"
                  >
                    <span class="text-sm">{{ formatDate(record.session.date) }}</span>
                    <span :class="getAttendanceBadgeClass(record.status)">
                      {{ record.status }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Homework -->
          <div class="card">
            <div class="card-header flex justify-between items-center">
              <h3 class="text-lg font-semibold">Homework</h3>
              <button @click="viewAllHomework" class="text-blue-600 hover:text-blue-800 text-sm">
                View All →
              </button>
            </div>
            <div class="card-body">
              <div v-if="upcomingHomework.length > 0" class="space-y-3">
                <div 
                  v-for="homework in upcomingHomework.slice(0, 3)" 
                  :key="homework.id"
                  class="p-3 border rounded-lg hover:shadow-sm"
                >
                  <div class="flex justify-between items-start">
                    <div class="flex-1">
                      <h4 class="font-medium">{{ homework.title }}</h4>
                      <p class="text-sm text-gray-600 mt-1">{{ homework.details }}</p>
                    </div>
                    <span class="text-sm text-gray-500">
                      Due: {{ formatDate(homework.dueDate) }}
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="text-center py-8 text-gray-500">
                No homework assigned
              </div>
            </div>
          </div>

          <!-- Fee Details -->
          <div class="card">
            <div class="card-header flex justify-between items-center">
              <h3 class="text-lg font-semibold">Fee Status</h3>
              <button @click="viewFeeDetails" class="text-blue-600 hover:text-blue-800 text-sm">
                View Details →
              </button>
            </div>
            <div class="card-body">
              <div v-if="feeSummary.feeStructures && feeSummary.feeStructures.length > 0">
                <div class="space-y-2">
                  <div 
                    v-for="fee in feeSummary.feeStructures.filter(f => f.due > 0)" 
                    :key="fee.id"
                    class="flex justify-between items-center p-3 bg-gray-50 rounded"
                  >
                    <div>
                      <p class="font-medium">{{ fee.category.name }}</p>
                      <p class="text-sm text-gray-600">Due: {{ formatDate(fee.dueDate) }}</p>
                    </div>
                    <p class="font-medium text-red-600">₹{{ formatCurrency(fee.due) }}</p>
                  </div>
                </div>
                
                <div class="mt-4 pt-4 border-t">
                  <div class="flex justify-between items-center">
                    <span class="font-medium">Total Pending:</span>
                    <span class="text-lg font-bold text-red-600">₹{{ formatCurrency(feeSummary.totalDue) }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="text-center py-8 text-gray-500">
                No pending fees
              </div>
            </div>
          </div>
        </div>

        <!-- Sidebar -->
        <div class="space-y-6">
          <!-- Teachers -->
          <div class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">Class Teachers</h3>
            </div>
            <div class="card-body">
              <div class="space-y-3">
                <div v-for="teacher in teachers" :key="teacher.id" class="flex items-center space-x-3">
                  <div class="h-10 w-10 flex-shrink-0">
                    <img
                      v-if="teacher.user.profilePicture"
                      :src="teacher.user.profilePicture"
                      :alt="teacher.user.name"
                      class="h-10 w-10 rounded-full"
                    />
                    <div v-else class="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <Icon name="mdi:account" class="text-gray-600 text-sm" />
                    </div>
                  </div>
                  <div class="flex-1">
                    <p class="font-medium text-sm">{{ teacher.user.name }}</p>
                    <p class="text-xs text-gray-600">{{ teacher.user.email }}</p>
                  </div>
                  <button 
                    @click="messageTeacher(teacher)"
                    class="text-blue-600 hover:text-blue-800"
                    title="Send Message"
                  >
                    <Icon name="mdi:message" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Notifications -->
          <div class="card">
            <div class="card-header flex justify-between items-center">
              <h3 class="text-lg font-semibold">Notifications</h3>
              <span v-if="unreadCount > 0" class="badge badge-red">{{ unreadCount }}</span>
            </div>
            <div class="card-body">
              <div v-if="notifications.length > 0" class="space-y-3">
                <div 
                  v-for="notification in notifications.slice(0, 5)" 
                  :key="notification.id"
                  class="p-3 rounded-lg cursor-pointer hover:bg-gray-50"
                  :class="!notification.isRead ? 'bg-blue-50' : ''"
                  @click="markAsRead(notification)"
                >
                  <h4 class="font-medium text-sm">{{ notification.title }}</h4>
                  <p class="text-xs text-gray-600 mt-1">{{ notification.message }}</p>
                  <p class="text-xs text-gray-500 mt-2">{{ formatDate(notification.createdAt) }}</p>
                </div>
              </div>
              <div v-else class="text-center py-8 text-gray-500 text-sm">
                No notifications
              </div>
            </div>
          </div>

          <!-- School Announcements -->
          <div class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">School Announcements</h3>
            </div>
            <div class="card-body">
              <div v-if="announcements.length > 0" class="space-y-3">
                <div 
                  v-for="announcement in announcements.slice(0, 3)" 
                  :key="announcement.id"
                  class="pb-3 border-b last:border-0"
                >
                  <h4 class="font-medium text-sm">{{ announcement.title }}</h4>
                  <p class="text-xs text-gray-600 mt-1">{{ announcement.content }}</p>
                </div>
              </div>
              <div v-else class="text-center py-8 text-gray-500 text-sm">
                No announcements
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- No Children -->
    <div v-else-if="children.length === 0 && !loading" class="card">
      <div class="card-body text-center py-12">
        <Icon name="mdi:account-child" class="text-6xl text-gray-400 mb-4" />
        <p class="text-gray-600">No children linked to your account.</p>
        <p class="text-sm text-gray-500 mt-2">Please contact the school administration.</p>
      </div>
    </div>

    <!-- Message Teacher Modal -->
    <Modal v-model="showMessageModal" title="Send Message" size="lg">
      <div v-if="selectedTeacher" class="space-y-4">
        <div class="p-3 bg-gray-50 rounded-lg">
          <p class="text-sm text-gray-600">To:</p>
          <p class="font-medium">{{ selectedTeacher.user.name }}</p>
        </div>
        
        <div>
          <label class="label required">Subject</label>
          <input 
            v-model="messageForm.subject" 
            type="text" 
            class="input"
            placeholder="Enter subject..."
            required
          />
        </div>
        
        <div>
          <label class="label required">Message</label>
          <textarea 
            v-model="messageForm.message"
            rows="5"
            class="input"
            placeholder="Type your message..."
            required
          ></textarea>
        </div>
      </div>
      
      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showMessageModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="sendMessage" class="btn-primary">
          Send Message
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' }
]

const loading = ref(false)
const children = ref([])
const selectedChild = ref(null)
const todayAttendance = ref(null)
const attendanceSummary = ref({
  present: 0,
  absent: 0,
  late: 0,
  holiday: 0,
  leave: 0,
  percentage: 0
})
const recentAttendance = ref([])
const feeSummary = ref({
  feeStructures: [],
  totalDue: 0
})
const upcomingHomework = ref([])
const teachers = ref([])
const notifications = ref([])
const announcements = ref([])

const showMessageModal = ref(false)
const selectedTeacher = ref(null)
const messageForm = ref({
  subject: '',
  message: ''
})

const unreadCount = computed(() => 
  notifications.value.filter(n => !n.isRead).length
)

// Fetch children
const fetchChildren = async () => {
  loading.value = true
  try {
    const response = await $api.get('/api/parent/children')
    children.value = response.data
    
    if (children.value.length > 0) {
      selectChild(children.value[0])
    }
  } catch (error) {
    showError('Failed to load children data')
  } finally {
    loading.value = false
  }
}

// Select a child
const selectChild = (child) => {
  selectedChild.value = child
  fetchChildData()
}

// Fetch child-specific data
const fetchChildData = async () => {
  if (!selectedChild.value) return
  
  const studentId = selectedChild.value.studentId
  
  // Fetch all data in parallel
  await Promise.all([
    fetchAttendance(studentId),
    fetchFees(studentId),
    fetchHomework(studentId),
    fetchTeachers(studentId)
  ])
}

// Fetch attendance
const fetchAttendance = async (studentId) => {
  try {
    const response = await $api.get(`/api/parent/children/${studentId}/attendance`)
    attendanceSummary.value = response.data.stats
    recentAttendance.value = response.data.records.slice(0, 5)
    
    // Find today's attendance
    const today = new Date().toDateString()
    todayAttendance.value = response.data.records.find(r => 
      new Date(r.session.date).toDateString() === today
    )
  } catch (error) {
    console.error('Failed to fetch attendance:', error)
  }
}

// Fetch fees
const fetchFees = async (studentId) => {
  try {
    const response = await $api.get(`/api/parent/children/${studentId}/fees`)
    feeSummary.value = response.data.summary || { feeStructures: [], totalDue: 0 }
  } catch (error) {
    console.error('Failed to fetch fees:', error)
  }
}

// Fetch homework
const fetchHomework = async (studentId) => {
  try {
    const response = await $api.get(`/api/parent/children/${studentId}/homework`)
    upcomingHomework.value = response.data
  } catch (error) {
    console.error('Failed to fetch homework:', error)
  }
}

// Fetch teachers
const fetchTeachers = async (studentId) => {
  try {
    const response = await $api.get(`/api/parent/children/${studentId}/teachers`)
    teachers.value = response.data
  } catch (error) {
    console.error('Failed to fetch teachers:', error)
  }
}

// Fetch notifications
const fetchNotifications = async () => {
  try {
    const response = await $api.get('/api/parent/notifications')
    notifications.value = response.data.data
  } catch (error) {
    console.error('Failed to fetch notifications:', error)
  }
}

// Fetch announcements
const fetchAnnouncements = async () => {
  try {
    const response = await $api.get('/api/parent/announcements')
    announcements.value = response.data
  } catch (error) {
    console.error('Failed to fetch announcements:', error)
  }
}

// Format functions
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN').format(amount || 0)
}

const formatAttendanceStatus = (status) => {
  if (!status || status === 'not-marked') return 'Not Marked'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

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

// Navigation functions
const viewDetailedAttendance = () => {
  router.push(`/parent/children/${selectedChild.value.studentId}/attendance`)
}

const viewFeeDetails = () => {
  router.push(`/parent/children/${selectedChild.value.studentId}/fees`)
}

const viewAllHomework = () => {
  router.push(`/parent/children/${selectedChild.value.studentId}/homework`)
}

// Message teacher
const messageTeacher = (teacher) => {
  selectedTeacher.value = teacher
  messageForm.value = {
    subject: '',
    message: ''
  }
  showMessageModal.value = true
}

const sendMessage = async () => {
  if (!messageForm.value.subject || !messageForm.value.message) {
    showError('Please fill all fields')
    return
  }
  
  try {
    await $api.post('/api/parent/messages', {
      recipientId: selectedTeacher.value.userId,
      subject: messageForm.value.subject,
      message: messageForm.value.message,
      studentId: selectedChild.value.studentId
    })
    
    showSuccess('Message sent successfully')
    showMessageModal.value = false
  } catch (error) {
    showError('Failed to send message')
  }
}

// Mark notification as read
const markAsRead = async (notification) => {
  if (notification.isRead) return
  
  try {
    await $api.put(`/api/parent/notifications/${notification.id}/read`)
    notification.isRead = true
  } catch (error) {
    console.error('Failed to mark notification as read:', error)
  }
}

// Initialize
onMounted(() => {
  fetchChildren()
  fetchNotifications()
  fetchAnnouncements()
})
</script>