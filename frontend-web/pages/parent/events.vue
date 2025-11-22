<template>
  <div>
    <PageHeader title="School Events" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <button @click="viewMode = viewMode === 'calendar' ? 'list' : 'calendar'" class="btn-secondary">
            <Icon :name="viewMode === 'calendar' ? 'mdi:view-list' : 'mdi:calendar'" class="mr-2" />
            {{ viewMode === 'calendar' ? 'List View' : 'Calendar View' }}
          </button>
          <button @click="exportEvents" class="btn-secondary">
            <Icon name="mdi:download" class="mr-2" />
            Export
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
              <p class="text-sm text-gray-600">Upcoming Events</p>
              <p class="text-2xl font-bold">{{ eventStats.upcoming }}</p>
            </div>
            <Icon name="mdi:calendar-clock" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">This Month</p>
              <p class="text-2xl font-bold">{{ eventStats.thisMonth }}</p>
            </div>
            <Icon name="mdi:calendar-month" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Registered</p>
              <p class="text-2xl font-bold">{{ eventStats.registered }}</p>
            </div>
            <Icon name="mdi:account-check" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Attended</p>
              <p class="text-2xl font-bold">{{ eventStats.attended }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Events List/Calendar -->
      <div class="lg:col-span-2">
        <!-- Calendar View -->
        <div v-if="viewMode === 'calendar'" class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Event Calendar</h3>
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
                class="min-h-[80px] p-2 border rounded-lg cursor-pointer hover:bg-gray-50"
                :class="getDateClass(date)"
                @click="selectDate(date)"
              >
                <div class="text-sm font-medium">{{ date.day }}</div>
                <div v-if="date.events && date.events.length > 0" class="mt-1 space-y-1">
                  <div 
                    v-for="(event, index) in date.events.slice(0, 2)" 
                    :key="event.id"
                    class="text-xs p-1 rounded truncate"
                    :class="getEventTypeClass(event.type)"
                  >
                    {{ event.title }}
                  </div>
                  <div v-if="date.events.length > 2" class="text-xs text-gray-500">
                    +{{ date.events.length - 2 }} more
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- List View -->
        <div v-else class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Upcoming Events</h3>
            <div class="flex items-center space-x-2">
              <select v-model="filterType" class="input input-sm">
                <option value="all">All Types</option>
                <option value="academic">Academic</option>
                <option value="cultural">Cultural</option>
                <option value="sports">Sports</option>
                <option value="holiday">Holiday</option>
                <option value="meeting">Parent Meeting</option>
                <option value="other">Other</option>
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

            <div v-else-if="filteredEvents.length > 0" class="space-y-4">
              <div 
                v-for="event in filteredEvents" 
                :key="event.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div class="flex justify-between items-start mb-3">
                  <div>
                    <div class="flex items-center space-x-2 mb-1">
                      <h4 class="font-semibold text-lg">{{ event.title }}</h4>
                      <span :class="getEventTypeBadgeClass(event.type)">
                        {{ event.type }}
                      </span>
                    </div>
                    <p class="text-gray-700">{{ event.description }}</p>
                  </div>
                  <div class="text-right">
                    <p class="text-sm text-gray-500">{{ formatEventDate(event.date) }}</p>
                    <p class="text-sm text-gray-500">{{ formatTime(event.startTime) }} - {{ formatTime(event.endTime) }}</p>
                  </div>
                </div>

                <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
                  <div>
                    <p class="text-gray-500">Venue</p>
                    <p class="font-medium">{{ event.venue }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">For Classes</p>
                    <p class="font-medium">{{ event.targetClasses || 'All Classes' }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Organizer</p>
                    <p class="font-medium">{{ event.organizer }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Registration</p>
                    <p class="font-medium">{{ event.requiresRegistration ? 'Required' : 'Not Required' }}</p>
                  </div>
                </div>

                <div v-if="event.attachments && event.attachments.length > 0" class="mb-3">
                  <p class="text-sm font-medium text-gray-600 mb-2">Attachments:</p>
                  <div class="flex flex-wrap gap-2">
                    <a 
                      v-for="attachment in event.attachments" 
                      :key="attachment.id"
                      :href="attachment.url"
                      target="_blank"
                      class="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm"
                    >
                      <Icon name="mdi:paperclip" />
                      <span>{{ attachment.name }}</span>
                    </a>
                  </div>
                </div>

                <div class="flex justify-between items-center">
                  <div v-if="event.registrationStatus" class="flex items-center space-x-2 text-sm">
                    <span class="text-gray-600">Status:</span>
                    <span :class="getRegistrationStatusClass(event.registrationStatus)">
                      {{ event.registrationStatus }}
                    </span>
                  </div>
                  <div class="flex space-x-2">
                    <button @click="viewEventDetails(event)" class="btn-secondary btn-sm">
                      View Details
                    </button>
                    <button 
                      v-if="event.requiresRegistration && !event.isRegistered && event.registrationOpen"
                      @click="registerForEvent(event)"
                      class="btn-primary btn-sm"
                    >
                      Register
                    </button>
                    <button 
                      v-if="event.isRegistered && event.canCancel"
                      @click="cancelRegistration(event)"
                      class="btn-secondary btn-sm text-red-600"
                    >
                      Cancel Registration
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="text-center py-12">
              <Icon name="mdi:calendar-blank" class="text-6xl text-gray-400 mb-4" />
              <p class="text-gray-600">No events found</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Next Event -->
        <div v-if="nextEvent" class="card bg-blue-50">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Next Event</h3>
          </div>
          <div class="card-body">
            <h4 class="font-semibold mb-2">{{ nextEvent.title }}</h4>
            <div class="space-y-2 text-sm">
              <div class="flex items-center space-x-2">
                <Icon name="mdi:calendar" class="text-gray-500" />
                <span>{{ formatEventDate(nextEvent.date) }}</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:clock-outline" class="text-gray-500" />
                <span>{{ formatTime(nextEvent.startTime) }}</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:map-marker" class="text-gray-500" />
                <span>{{ nextEvent.venue }}</span>
              </div>
            </div>
            <div class="mt-4">
              <p class="text-xs text-gray-600 mb-2">Time until event:</p>
              <p class="text-lg font-bold text-blue-600">{{ timeUntilEvent(nextEvent) }}</p>
            </div>
          </div>
        </div>

        <!-- Event Categories -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Event Categories</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div 
                v-for="category in eventCategories" 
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

        <!-- My Registrations -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">My Registrations</h3>
          </div>
          <div class="card-body">
            <div v-if="myRegistrations.length > 0" class="space-y-3">
              <div v-for="registration in myRegistrations" :key="registration.id" class="border-b pb-3 last:border-0">
                <h4 class="font-medium text-sm">{{ registration.eventTitle }}</h4>
                <p class="text-xs text-gray-600 mt-1">{{ formatEventDate(registration.date) }}</p>
                <div class="mt-2 flex items-center justify-between">
                  <span :class="getRegistrationStatusClass(registration.status)" class="text-xs">
                    {{ registration.status }}
                  </span>
                  <button @click="viewRegistration(registration)" class="text-blue-600 hover:text-blue-800 text-xs">
                    View →
                  </button>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-8 text-gray-500 text-sm">
              No registrations yet
            </div>
          </div>
        </div>

        <!-- Important Dates -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Important Dates</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="date in importantDates" :key="date.id" class="flex items-start space-x-3">
                <div class="flex-shrink-0">
                  <div class="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                    <span class="text-xs font-bold text-red-600">{{ getDateParts(date.date).day }}</span>
                  </div>
                </div>
                <div>
                  <p class="font-medium text-sm">{{ date.title }}</p>
                  <p class="text-xs text-gray-600">{{ getDateParts(date.date).month }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Event Registration Modal -->
    <Modal v-model="showRegistrationModal" title="Event Registration" size="lg">
      <div v-if="selectedEvent" class="space-y-4">
        <div class="bg-gray-50 rounded-lg p-4">
          <h4 class="font-semibold">{{ selectedEvent.title }}</h4>
          <div class="mt-2 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p class="text-gray-600">Date:</p>
              <p>{{ formatEventDate(selectedEvent.date) }}</p>
            </div>
            <div>
              <p class="text-gray-600">Time:</p>
              <p>{{ formatTime(selectedEvent.startTime) }} - {{ formatTime(selectedEvent.endTime) }}</p>
            </div>
            <div>
              <p class="text-gray-600">Venue:</p>
              <p>{{ selectedEvent.venue }}</p>
            </div>
            <div>
              <p class="text-gray-600">Registration Fee:</p>
              <p>{{ selectedEvent.fee ? `₹${selectedEvent.fee}` : 'Free' }}</p>
            </div>
          </div>
        </div>

        <div>
          <label class="label required">Select Children to Register</label>
          <div class="space-y-2">
            <label v-for="child in children" :key="child.studentId" class="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input 
                type="checkbox"
                :value="child.studentId"
                v-model="registrationForm.selectedChildren"
                class="checkbox"
              />
              <div>
                <p class="font-medium">{{ child.student.user.name }}</p>
                <p class="text-sm text-gray-600">{{ child.student.class.name }}</p>
              </div>
            </label>
          </div>
        </div>

        <div v-if="selectedEvent.requiresAdditionalInfo">
          <label class="label">Additional Information</label>
          <textarea 
            v-model="registrationForm.additionalInfo"
            rows="3"
            class="input"
            placeholder="Any special requirements or information..."
          ></textarea>
        </div>

        <div v-if="selectedEvent.fee > 0" class="bg-yellow-50 p-4 rounded-lg">
          <p class="text-sm font-medium text-yellow-800">Payment Information</p>
          <p class="text-sm text-yellow-700 mt-1">
            Total Fee: ₹{{ selectedEvent.fee * registrationForm.selectedChildren.length }}
            (₹{{ selectedEvent.fee }} per child)
          </p>
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showRegistrationModal = false" class="btn-secondary">
          Cancel
        </button>
        <button 
          @click="confirmRegistration" 
          class="btn-primary"
          :disabled="registrationForm.selectedChildren.length === 0"
        >
          Confirm Registration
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
  { label: 'School Events', to: '/parent/events' }
]

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const loading = ref(false)
const viewMode = ref('list')
const events = ref([])
const children = ref([])
const filterType = ref('all')
const filterChild = ref('')
const currentDate = ref(new Date())
const calendarDates = ref([])
const selectedDate = ref(null)
const showRegistrationModal = ref(false)
const selectedEvent = ref(null)
const nextEvent = ref(null)
const myRegistrations = ref([])
const importantDates = ref([])

const eventStats = ref({
  upcoming: 0,
  thisMonth: 0,
  registered: 0,
  attended: 0
})

const registrationForm = ref({
  selectedChildren: [],
  additionalInfo: ''
})

const eventCategories = ref([
  { type: 'all', name: 'All Events', icon: 'mdi:calendar', color: 'bg-gray-500', count: 0 },
  { type: 'academic', name: 'Academic', icon: 'mdi:school', color: 'bg-blue-500', count: 0 },
  { type: 'cultural', name: 'Cultural', icon: 'mdi:drama-masks', color: 'bg-purple-500', count: 0 },
  { type: 'sports', name: 'Sports', icon: 'mdi:soccer', color: 'bg-green-500', count: 0 },
  { type: 'holiday', name: 'Holidays', icon: 'mdi:beach', color: 'bg-yellow-500', count: 0 },
  { type: 'meeting', name: 'Parent Meetings', icon: 'mdi:account-group', color: 'bg-orange-500', count: 0 },
  { type: 'other', name: 'Other', icon: 'mdi:dots-horizontal', color: 'bg-gray-500', count: 0 }
])

const currentMonthYear = computed(() => {
  return currentDate.value.toLocaleDateString('en-US', { 
    month: 'long', 
    year: 'numeric' 
  })
})

// Filtered events
const filteredEvents = computed(() => {
  return events.value.filter(event => {
    const matchesType = filterType.value === 'all' || event.type === filterType.value
    const matchesChild = !filterChild.value || event.targetStudents?.includes(filterChild.value)
    return matchesType && matchesChild
  })
})

// Fetch events
const fetchEvents = async () => {
  loading.value = true
  try {
    const response = await $api.get('/api/parent/events')
    events.value = response.data.events
    eventStats.value = response.data.stats
    nextEvent.value = response.data.nextEvent
    myRegistrations.value = response.data.myRegistrations
    importantDates.value = response.data.importantDates
    
    // Update category counts
    eventCategories.value.forEach(category => {
      category.count = response.data.categoryCounts[category.type] || 0
    })
    
    if (viewMode.value === 'calendar') {
      buildCalendar()
    }
  } catch (error) {
    showError('Failed to load events')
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
    const dayEvents = events.value.filter(event => 
      new Date(event.date).toDateString() === current.toDateString()
    )
    
    dates.push({
      date: dateStr,
      day: current.getDate(),
      isCurrentMonth: current.getMonth() === month,
      isToday: current.toDateString() === new Date().toDateString(),
      events: dayEvents
    })
    
    current.setDate(current.getDate() + 1)
  }
  
  calendarDates.value = dates
}

// Navigation
const previousMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() - 1)
  buildCalendar()
}

const nextMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() + 1)
  buildCalendar()
}

// Select date
const selectDate = (date) => {
  selectedDate.value = date
  if (date.events && date.events.length > 0) {
    // Show events for selected date
    console.log('Events for', date.date, date.events)
  }
}

// Get date class
const getDateClass = (date) => {
  const classes = []
  
  if (!date.isCurrentMonth) {
    classes.push('text-gray-400 bg-gray-50')
  }
  
  if (date.isToday) {
    classes.push('bg-blue-50 font-bold')
  }
  
  if (date.events && date.events.length > 0) {
    classes.push('bg-yellow-50')
  }
  
  return classes.join(' ')
}

// Get event type class
const getEventTypeClass = (type) => {
  const classes = {
    academic: 'bg-blue-100 text-blue-700',
    cultural: 'bg-purple-100 text-purple-700',
    sports: 'bg-green-100 text-green-700',
    holiday: 'bg-yellow-100 text-yellow-700',
    meeting: 'bg-orange-100 text-orange-700',
    other: 'bg-gray-100 text-gray-700'
  }
  return classes[type] || 'bg-gray-100 text-gray-700'
}

// Get event type badge class
const getEventTypeBadgeClass = (type) => {
  const classes = {
    academic: 'badge badge-blue',
    cultural: 'badge badge-purple',
    sports: 'badge badge-green',
    holiday: 'badge badge-yellow',
    meeting: 'badge badge-orange',
    other: 'badge badge-gray'
  }
  return classes[type] || 'badge badge-gray'
}

// Get registration status class
const getRegistrationStatusClass = (status) => {
  const classes = {
    registered: 'badge badge-green',
    pending: 'badge badge-yellow',
    cancelled: 'badge badge-red',
    attended: 'badge badge-blue'
  }
  return classes[status] || 'badge badge-gray'
}

// Format event date
const formatEventDate = (date) => {
  return new Date(date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// Format time
const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  const hour = parseInt(hours)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour > 12 ? hour - 12 : hour || 12
  return `${displayHour}:${minutes} ${ampm}`
}

// Time until event
const timeUntilEvent = (event) => {
  const eventDate = new Date(`${event.date} ${event.startTime}`)
  const now = new Date()
  const diff = eventDate - now
  
  if (diff < 0) return 'Event passed'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  
  if (days > 0) {
    return `${days} day${days > 1 ? 's' : ''}, ${hours} hour${hours > 1 ? 's' : ''}`
  } else {
    return `${hours} hour${hours > 1 ? 's' : ''}`
  }
}

// Get date parts
const getDateParts = (date) => {
  const d = new Date(date)
  return {
    day: d.getDate(),
    month: d.toLocaleDateString('en-US', { month: 'short' })
  }
}

// View event details
const viewEventDetails = (event) => {
  router.push(`/parent/events/${event.id}`)
}

// Register for event
const registerForEvent = (event) => {
  selectedEvent.value = event
  registrationForm.value = {
    selectedChildren: [],
    additionalInfo: ''
  }
  showRegistrationModal.value = true
}

// Confirm registration
const confirmRegistration = async () => {
  if (registrationForm.value.selectedChildren.length === 0) {
    showError('Please select at least one child')
    return
  }
  
  try {
    await $api.post(`/api/parent/events/${selectedEvent.value.id}/register`, {
      studentIds: registrationForm.value.selectedChildren,
      additionalInfo: registrationForm.value.additionalInfo
    })
    
    showSuccess('Registration successful!')
    showRegistrationModal.value = false
    fetchEvents()
  } catch (error) {
    showError('Failed to register for event')
  }
}

// Cancel registration
const cancelRegistration = async (event) => {
  if (!confirm('Are you sure you want to cancel this registration?')) return
  
  try {
    await $api.delete(`/api/parent/events/${event.id}/registration`)
    showSuccess('Registration cancelled')
    fetchEvents()
  } catch (error) {
    showError('Failed to cancel registration')
  }
}

// View registration
const viewRegistration = (registration) => {
  router.push(`/parent/events/registration/${registration.id}`)
}

// Export events
const exportEvents = async () => {
  try {
    const response = await $api.get('/api/parent/events/export', {
      responseType: 'blob'
    })
    
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'school-events.ics')
    document.body.appendChild(link)
    link.click()
    link.remove()
    
    showSuccess('Events exported successfully')
  } catch (error) {
    showError('Failed to export events')
  }
}

onMounted(() => {
  fetchChildren()
  fetchEvents()
})
</script>