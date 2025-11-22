<template>
  <div>
    <PageHeader title="My Timetable" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="selectedWeek" class="input" @change="fetchTimetable">
            <option v-for="week in weeks" :key="week.value" :value="week.value">
              {{ week.label }}
            </option>
          </select>
          <button @click="downloadTimetable" class="btn-secondary">
            <Icon name="mdi:download" class="mr-2" />
            Download
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Current Class Info -->
    <div v-if="currentClass" class="card mb-6 bg-blue-50">
      <div class="card-body">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold text-blue-900">Current Class</h3>
            <p class="text-blue-800">{{ currentClass.subject }} with {{ currentClass.teacher }}</p>
            <p class="text-sm text-blue-700">Room {{ currentClass.room }} • Period {{ currentClass.period }}</p>
          </div>
          <div class="text-right">
            <p class="text-blue-700 text-sm">Time Remaining</p>
            <p class="text-2xl font-bold text-blue-900">{{ currentClass.timeRemaining }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Timetable Grid -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Weekly Schedule</h3>
      </div>
      <div class="card-body">
        <div class="overflow-x-auto">
          <table class="min-w-full">
            <thead>
              <tr class="border-b">
                <th class="text-left py-3 px-2 font-medium w-20">Time</th>
                <th v-for="day in weekDays" :key="day" class="text-center py-3 px-2 font-medium">
                  {{ day }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="period in periods" :key="period.id" class="border-b hover:bg-gray-50">
                <td class="py-3 px-2 text-center font-medium text-gray-600">
                  <div class="text-sm">{{ period.startTime }}</div>
                  <div class="text-xs text-gray-500">{{ period.endTime }}</div>
                </td>
                <td v-for="day in weekDays" :key="`${period.id}-${day}`" class="py-3 px-2 text-center">
                  <div 
                    v-if="getClassForPeriod(period.id, day)"
                    class="p-2 rounded-lg cursor-pointer hover:shadow-md transition-shadow"
                    :class="getClassCardColor(getClassForPeriod(period.id, day))"
                    @click="viewClassDetails(getClassForPeriod(period.id, day))"
                  >
                    <div class="font-medium text-sm">{{ getClassForPeriod(period.id, day).subject }}</div>
                    <div class="text-xs opacity-80">{{ getClassForPeriod(period.id, day).teacher }}</div>
                    <div class="text-xs opacity-70">{{ getClassForPeriod(period.id, day).room }}</div>
                  </div>
                  <div v-else class="h-16 flex items-center justify-center text-gray-400">
                    <span class="text-sm">Free</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Today's Schedule -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Today's Classes</h3>
          </div>
          <div class="card-body">
            <div v-if="todayClasses.length > 0" class="space-y-3">
              <div 
                v-for="class_ in todayClasses" 
                :key="class_.id"
                class="flex items-center space-x-4 p-3 border rounded-lg"
                :class="class_.isActive ? 'bg-blue-50 border-blue-200' : ''"
              >
                <div class="text-center min-w-[80px]">
                  <p class="text-sm font-medium">{{ class_.period }}</p>
                  <p class="text-xs text-gray-600">{{ class_.startTime }}</p>
                  <p class="text-xs text-gray-600">{{ class_.endTime }}</p>
                </div>
                <div class="flex-1">
                  <h4 class="font-medium">{{ class_.subject }}</h4>
                  <p class="text-sm text-gray-600">{{ class_.teacher }}</p>
                  <p class="text-xs text-gray-500">Room {{ class_.room }}</p>
                </div>
                <div class="text-right">
                  <div v-if="class_.isActive">
                    <span class="badge badge-blue">Current</span>
                  </div>
                  <div v-else-if="class_.isNext">
                    <span class="badge badge-orange">Next</span>
                  </div>
                  <div v-else-if="class_.isCompleted">
                    <Icon name="mdi:check-circle" class="text-green-500" />
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-8 text-gray-500">
              <Icon name="mdi:calendar-off" class="text-4xl mb-2" />
              <p>No classes today</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Next Class -->
        <div v-if="nextClass" class="card bg-orange-50">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Next Class</h3>
          </div>
          <div class="card-body">
            <h4 class="font-semibold mb-2">{{ nextClass.subject }}</h4>
            <div class="space-y-2 text-sm">
              <div class="flex items-center space-x-2">
                <Icon name="mdi:account" class="text-gray-500" />
                <span>{{ nextClass.teacher }}</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:map-marker" class="text-gray-500" />
                <span>Room {{ nextClass.room }}</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:clock-outline" class="text-gray-500" />
                <span>{{ nextClass.startTime }} - {{ nextClass.endTime }}</span>
              </div>
            </div>
            <div class="mt-3">
              <p class="text-xs text-gray-600">Starts in:</p>
              <p class="text-lg font-bold text-orange-600">{{ nextClass.startsIn }}</p>
            </div>
          </div>
        </div>

        <!-- Weekly Summary -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">This Week</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div class="flex justify-between">
                <span class="text-gray-600">Total Classes</span>
                <span class="font-medium">{{ weekSummary.totalClasses }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Attended</span>
                <span class="font-medium text-green-600">{{ weekSummary.attended }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Missed</span>
                <span class="font-medium text-red-600">{{ weekSummary.missed }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Free Periods</span>
                <span class="font-medium">{{ weekSummary.freePeriods }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Subject Schedule -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Subject Schedule</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div v-for="subject in subjectSchedule" :key="subject.name" class="flex justify-between items-center">
                <div>
                  <p class="font-medium text-sm">{{ subject.name }}</p>
                  <p class="text-xs text-gray-600">{{ subject.teacher }}</p>
                </div>
                <div class="text-right">
                  <p class="text-sm font-medium">{{ subject.periodsThisWeek }}/week</p>
                  <p class="text-xs text-gray-500">{{ subject.nextClass }}</p>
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
          <div class="card-body space-y-2">
            <button @click="setReminder" class="btn-secondary w-full justify-start">
              <Icon name="mdi:bell-plus" class="mr-2" />
              Set Class Reminder
            </button>
            <button @click="viewRoomMap" class="btn-secondary w-full justify-start">
              <Icon name="mdi:map" class="mr-2" />
              View Room Map
            </button>
            <button @click="markAbsent" class="btn-secondary w-full justify-start">
              <Icon name="mdi:calendar-remove" class="mr-2" />
              Report Absence
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Class Details Modal -->
    <Modal v-model="showClassModal" :title="`${selectedClass?.subject} - ${selectedClass?.teacher}`" size="lg">
      <div v-if="selectedClass" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-sm text-gray-600">Time</p>
            <p class="font-medium">{{ selectedClass.startTime }} - {{ selectedClass.endTime }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Room</p>
            <p class="font-medium">{{ selectedClass.room }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Day</p>
            <p class="font-medium">{{ selectedClass.day }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Period</p>
            <p class="font-medium">{{ selectedClass.period }}</p>
          </div>
        </div>

        <div v-if="selectedClass.description">
          <p class="text-sm text-gray-600">Description</p>
          <p>{{ selectedClass.description }}</p>
        </div>

        <div v-if="selectedClass.homework">
          <p class="text-sm text-gray-600">Today's Homework</p>
          <div class="bg-yellow-50 p-3 rounded">
            <p class="text-sm">{{ selectedClass.homework }}</p>
          </div>
        </div>

        <div v-if="selectedClass.resources && selectedClass.resources.length > 0">
          <p class="text-sm text-gray-600">Resources</p>
          <div class="space-y-2">
            <a 
              v-for="resource in selectedClass.resources" 
              :key="resource.id"
              :href="resource.url"
              target="_blank"
              class="flex items-center space-x-2 text-blue-600 hover:text-blue-800"
            >
              <Icon name="mdi:link" />
              <span>{{ resource.name }}</span>
            </a>
          </div>
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showClassModal = false" class="btn-secondary">
          Close
        </button>
        <button @click="addToCalendar" class="btn-primary">
          <Icon name="mdi:calendar-plus" class="mr-2" />
          Add to Calendar
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'My Timetable', to: '/student/timetable' }
]

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const selectedWeek = ref('current')
const timetableData = ref({})
const periods = ref([])
const todayClasses = ref([])
const currentClass = ref(null)
const nextClass = ref(null)
const subjectSchedule = ref([])
const showClassModal = ref(false)
const selectedClass = ref(null)

const weeks = [
  { value: 'current', label: 'This Week' },
  { value: 'next', label: 'Next Week' },
  { value: 'previous', label: 'Previous Week' }
]

const weekSummary = ref({
  totalClasses: 30,
  attended: 28,
  missed: 2,
  freePeriods: 10
})

// Get class for specific period and day
const getClassForPeriod = (periodId, day) => {
  return timetableData.value[day]?.find(c => c.period === periodId)
}

// Get class card color based on subject
const getClassCardColor = (classInfo) => {
  const colors = {
    'Mathematics': 'bg-blue-100 text-blue-800',
    'Science': 'bg-green-100 text-green-800',
    'English': 'bg-purple-100 text-purple-800',
    'History': 'bg-orange-100 text-orange-800',
    'Geography': 'bg-teal-100 text-teal-800',
    'Physics': 'bg-indigo-100 text-indigo-800',
    'Chemistry': 'bg-pink-100 text-pink-800',
    'Biology': 'bg-emerald-100 text-emerald-800'
  }
  return colors[classInfo.subject] || 'bg-gray-100 text-gray-800'
}

// View class details
const viewClassDetails = (classInfo) => {
  selectedClass.value = classInfo
  showClassModal.value = true
}

// Quick actions
const setReminder = () => {
  showSuccess('Class reminder set!')
}

const viewRoomMap = () => {
  showSuccess('Opening room map...')
}

const markAbsent = () => {
  showSuccess('Absence reported successfully')
}

const downloadTimetable = () => {
  showSuccess('Downloading timetable...')
}

const addToCalendar = () => {
  showSuccess('Added to calendar!')
  showClassModal.value = false
}

// Fetch timetable data
const fetchTimetable = async () => {
  try {
    const response = await $api.get('/api/student/timetable', {
      params: { week: selectedWeek.value }
    })
    
    timetableData.value = response.data.timetable
    periods.value = response.data.periods
    todayClasses.value = response.data.todayClasses
    currentClass.value = response.data.currentClass
    nextClass.value = response.data.nextClass
    subjectSchedule.value = response.data.subjectSchedule
  } catch (error) {
    showError('Failed to load timetable')
  }
}

onMounted(() => {
  // Mock data
  periods.value = [
    { id: 1, startTime: '9:00', endTime: '9:50' },
    { id: 2, startTime: '10:00', endTime: '10:50' },
    { id: 3, startTime: '11:00', endTime: '11:50' },
    { id: 4, startTime: '12:00', endTime: '12:50' },
    { id: 5, startTime: '1:00', endTime: '1:50' },
    { id: 6, startTime: '2:00', endTime: '2:50' },
    { id: 7, startTime: '3:00', endTime: '3:50' }
  ]
  
  timetableData.value = {
    Monday: [
      { period: 1, subject: 'Mathematics', teacher: 'Mr. John Smith', room: '201', day: 'Monday' },
      { period: 2, subject: 'Science', teacher: 'Dr. Emily Brown', room: '301', day: 'Monday' },
      { period: 3, subject: 'English', teacher: 'Ms. Lisa Davis', room: '101', day: 'Monday' },
      { period: 5, subject: 'History', teacher: 'Mr. Robert Wilson', room: '202', day: 'Monday' },
      { period: 6, subject: 'Geography', teacher: 'Ms. Sarah Johnson', room: '302', day: 'Monday' }
    ],
    Tuesday: [
      { period: 1, subject: 'Physics', teacher: 'Dr. Michael Brown', room: '401', day: 'Tuesday' },
      { period: 2, subject: 'Mathematics', teacher: 'Mr. John Smith', room: '201', day: 'Tuesday' },
      { period: 3, subject: 'Chemistry', teacher: 'Dr. Alice White', room: '402', day: 'Tuesday' },
      { period: 4, subject: 'English', teacher: 'Ms. Lisa Davis', room: '101', day: 'Tuesday' },
      { period: 6, subject: 'Biology', teacher: 'Dr. Tom Green', room: '403', day: 'Tuesday' }
    ],
    Wednesday: [
      { period: 1, subject: 'Mathematics', teacher: 'Mr. John Smith', room: '201', day: 'Wednesday' },
      { period: 2, subject: 'History', teacher: 'Mr. Robert Wilson', room: '202', day: 'Wednesday' },
      { period: 3, subject: 'Physics', teacher: 'Dr. Michael Brown', room: '401', day: 'Wednesday' },
      { period: 4, subject: 'Chemistry', teacher: 'Dr. Alice White', room: '402', day: 'Wednesday' },
      { period: 5, subject: 'English', teacher: 'Ms. Lisa Davis', room: '101', day: 'Wednesday' }
    ],
    Thursday: [
      { period: 1, subject: 'Biology', teacher: 'Dr. Tom Green', room: '403', day: 'Thursday' },
      { period: 2, subject: 'Mathematics', teacher: 'Mr. John Smith', room: '201', day: 'Thursday' },
      { period: 3, subject: 'Geography', teacher: 'Ms. Sarah Johnson', room: '302', day: 'Thursday' },
      { period: 4, subject: 'Physics', teacher: 'Dr. Michael Brown', room: '401', day: 'Thursday' },
      { period: 6, subject: 'History', teacher: 'Mr. Robert Wilson', room: '202', day: 'Thursday' }
    ],
    Friday: [
      { period: 1, subject: 'English', teacher: 'Ms. Lisa Davis', room: '101', day: 'Friday' },
      { period: 2, subject: 'Chemistry', teacher: 'Dr. Alice White', room: '402', day: 'Friday' },
      { period: 3, subject: 'Mathematics', teacher: 'Mr. John Smith', room: '201', day: 'Friday' },
      { period: 4, subject: 'Biology', teacher: 'Dr. Tom Green', room: '403', day: 'Friday' },
      { period: 5, subject: 'Geography', teacher: 'Ms. Sarah Johnson', room: '302', day: 'Friday' }
    ]
  }
  
  todayClasses.value = [
    { id: 1, period: '1st', startTime: '9:00', endTime: '9:50', subject: 'Mathematics', teacher: 'Mr. John Smith', room: '201', isCompleted: true },
    { id: 2, period: '2nd', startTime: '10:00', endTime: '10:50', subject: 'Science', teacher: 'Dr. Emily Brown', room: '301', isCompleted: true },
    { id: 3, period: '3rd', startTime: '11:00', endTime: '11:50', subject: 'English', teacher: 'Ms. Lisa Davis', room: '101', isActive: true },
    { id: 4, period: '5th', startTime: '1:00', endTime: '1:50', subject: 'History', teacher: 'Mr. Robert Wilson', room: '202', isNext: true },
    { id: 5, period: '6th', startTime: '2:00', endTime: '2:50', subject: 'Geography', teacher: 'Ms. Sarah Johnson', room: '302', isNext: false }
  ]
  
  currentClass.value = {
    subject: 'English',
    teacher: 'Ms. Lisa Davis',
    room: '101',
    period: '3rd',
    timeRemaining: '25 min'
  }
  
  nextClass.value = {
    subject: 'History',
    teacher: 'Mr. Robert Wilson',
    room: '202',
    startTime: '1:00',
    endTime: '1:50',
    startsIn: '1h 10min'
  }
  
  subjectSchedule.value = [
    { name: 'Mathematics', teacher: 'Mr. John Smith', periodsThisWeek: 5, nextClass: 'Tomorrow 9:00' },
    { name: 'Science', teacher: 'Dr. Emily Brown', periodsThisWeek: 4, nextClass: 'Tomorrow 10:00' },
    { name: 'English', teacher: 'Ms. Lisa Davis', periodsThisWeek: 4, nextClass: 'Now' },
    { name: 'History', teacher: 'Mr. Robert Wilson', periodsThisWeek: 3, nextClass: 'Next (1:00)' },
    { name: 'Geography', teacher: 'Ms. Sarah Johnson', periodsThisWeek: 3, nextClass: 'Today 2:00' }
  ]
  
  fetchTimetable()
})
</script>