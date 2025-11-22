<template>
  <div class="container mx-auto px-4 py-8">
    <div class="bg-white rounded-lg shadow-lg p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-800">
          <Icon name="ic:baseline-event" class="mr-2 text-blue-600" />
          Events & Calendar
        </h1>
        <div class="flex space-x-2">
          <button
            @click="showCalendarView = !showCalendarView"
            :class="showCalendarView ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'"
            class="px-4 py-2 rounded-lg hover:opacity-80 flex items-center"
          >
            <Icon :name="showCalendarView ? 'ic:baseline-view-list' : 'ic:baseline-calendar-month'" class="mr-2" />
            {{ showCalendarView ? 'List View' : 'Calendar View' }}
          </button>
          <NuxtLink
            to="/events/create"
            class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 flex items-center"
          >
            <Icon name="ic:baseline-add" class="mr-2" />
            Create Event
          </NuxtLink>
        </div>
      </div>

      <!-- Calendar View -->
      <div v-if="showCalendarView" class="mb-6">
        <div class="flex justify-between items-center mb-4">
          <div class="flex items-center space-x-4">
            <button
              @click="changeMonth(-1)"
              class="p-2 rounded-full hover:bg-gray-100"
            >
              <Icon name="ic:baseline-chevron-left" />
            </button>
            <h2 class="text-xl font-semibold">
              {{ getMonthName(currentMonth) }} {{ currentYear }}
            </h2>
            <button
              @click="changeMonth(1)"
              class="p-2 rounded-full hover:bg-gray-100"
            >
              <Icon name="ic:baseline-chevron-right" />
            </button>
          </div>
          <button
            @click="goToToday"
            class="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
          >
            Today
          </button>
        </div>

        <!-- Calendar Grid -->
        <div class="border rounded-lg overflow-hidden">
          <!-- Calendar Header -->
          <div class="grid grid-cols-7 bg-gray-50">
            <div
              v-for="day in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']"
              :key="day"
              class="p-3 text-center font-medium text-gray-600 border-r border-b"
            >
              {{ day }}
            </div>
          </div>

          <!-- Calendar Body -->
          <div class="grid grid-cols-7">
            <div
              v-for="(day, index) in calendarDays"
              :key="index"
              :class="{
                'bg-gray-50': !day.isCurrentMonth,
                'bg-blue-50': day.isToday,
                'cursor-pointer hover:bg-gray-100': day.events.length > 0
              }"
              class="min-h-[120px] p-2 border-r border-b relative"
              @click="selectDate(day.date)"
            >
              <div class="font-medium text-sm mb-1"
                   :class="{
                     'text-gray-400': !day.isCurrentMonth,
                     'text-blue-600 font-bold': day.isToday
                   }">
                {{ day.date.getDate() }}
              </div>
              
              <!-- Events for this day -->
              <div class="space-y-1">
                <div
                  v-for="event in day.events.slice(0, 3)"
                  :key="event.id"
                  @click.stop="openEventDetails(event)"
                  :class="{
                    'bg-red-100 text-red-800 border-red-200': event.type === 'holiday',
                    'bg-blue-100 text-blue-800 border-blue-200': event.type === 'academic',
                    'bg-green-100 text-green-800 border-green-200': event.type === 'extracurricular',
                    'bg-yellow-100 text-yellow-800 border-yellow-200': event.type === 'meeting'
                  }"
                  class="text-xs p-1 rounded border cursor-pointer hover:opacity-75 truncate"
                >
                  {{ event.title }}
                </div>
                <div
                  v-if="day.events.length > 3"
                  class="text-xs text-gray-500 cursor-pointer hover:text-gray-700"
                  @click.stop="showMoreEvents(day)"
                >
                  +{{ day.events.length - 3 }} more
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- List View -->
      <div v-else>
        <!-- Filters -->
        <div class="mb-6 grid grid-cols-1 md:grid-cols-5 gap-4">
          <select
            v-model="filters.type"
            @change="fetchEvents"
            class="border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="">All Types</option>
            <option value="academic">Academic</option>
            <option value="extracurricular">Extracurricular</option>
            <option value="holiday">Holiday</option>
            <option value="meeting">Meeting</option>
          </select>

          <input
            type="date"
            v-model="filters.startDate"
            @change="fetchEvents"
            class="border border-gray-300 rounded-lg px-3 py-2"
          />

          <input
            type="date"
            v-model="filters.endDate"
            @change="fetchEvents"
            class="border border-gray-300 rounded-lg px-3 py-2"
          />

          <select
            v-model="filters.classId"
            @change="fetchEvents"
            class="border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="">All Classes</option>
            <option v-for="cls in classes" :key="cls.id" :value="cls.id">
              {{ cls.name }} {{ cls.section }}
            </option>
          </select>

          <input
            v-model="searchQuery"
            @input="debouncedSearch"
            placeholder="Search events..."
            class="border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>

        <!-- Events List -->
        <div v-if="loading" class="flex justify-center py-8">
          <Icon name="eos-icons:loading" class="text-4xl text-blue-500" />
        </div>

        <div v-else-if="events.length === 0" class="text-center py-8 text-gray-500">
          <Icon name="ic:baseline-event" class="text-6xl mb-4" />
          <p>No events found</p>
          <NuxtLink
            to="/events/create"
            class="inline-block mt-4 bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
          >
            Create Your First Event
          </NuxtLink>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="event in events"
            :key="event.id"
            class="border rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer"
            :class="{
              'border-l-4 border-l-red-500 bg-red-50': event.type === 'holiday',
              'border-l-4 border-l-blue-500 bg-blue-50': event.type === 'academic',
              'border-l-4 border-l-green-500 bg-green-50': event.type === 'extracurricular',
              'border-l-4 border-l-yellow-500 bg-yellow-50': event.type === 'meeting'
            }"
            @click="openEventDetails(event)"
          >
            <div class="flex justify-between items-start">
              <div class="flex-1">
                <div class="flex items-center mb-2">
                  <Icon
                    :name="getEventIcon(event.type)"
                    :class="`mr-2 text-${getEventColor(event.type)}-500`"
                  />
                  <h3 class="text-lg font-semibold text-gray-800">{{ event.title }}</h3>
                  <span
                    :class="`ml-2 px-2 py-1 rounded-full text-xs font-medium bg-${getEventColor(event.type)}-100 text-${getEventColor(event.type)}-800`"
                  >
                    {{ event.type }}
                  </span>
                </div>

                <p v-if="event.description" class="text-gray-600 mb-3">
                  {{ event.description }}
                </p>

                <div class="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                  <div class="flex items-center">
                    <Icon name="ic:baseline-schedule" class="mr-1" />
                    {{ formatEventDate(event) }}
                  </div>
                  <div v-if="event.location" class="flex items-center">
                    <Icon name="ic:baseline-location-on" class="mr-1" />
                    {{ event.location }}
                  </div>
                  <div v-if="event.class" class="flex items-center">
                    <Icon name="ic:baseline-class" class="mr-1" />
                    {{ event.class.name }} {{ event.class.section }}
                  </div>
                  <div v-if="event._count?.rsvps > 0" class="flex items-center">
                    <Icon name="ic:baseline-people" class="mr-1" />
                    {{ event._count.rsvps }} attending
                  </div>
                </div>
              </div>

              <div class="ml-4 flex items-center space-x-2">
                <!-- RSVP Status -->
                <div v-if="event.userRSVP" class="flex items-center">
                  <Icon
                    :name="getRSVPIcon(event.userRSVP.status)"
                    :class="`mr-1 text-${getRSVPColor(event.userRSVP.status)}-500`"
                  />
                  <span class="text-sm font-medium">{{ event.userRSVP.status }}</span>
                </div>

                <!-- Actions -->
                <div class="flex space-x-1">
                  <NuxtLink
                    :to="`/events/${event.id}`"
                    class="text-blue-500 hover:text-blue-700 p-2"
                  >
                    <Icon name="ic:baseline-visibility" />
                  </NuxtLink>
                  <NuxtLink
                    v-if="canEdit(event)"
                    :to="`/events/${event.id}/edit`"
                    class="text-green-500 hover:text-green-700 p-2"
                  >
                    <Icon name="ic:baseline-edit" />
                  </NuxtLink>
                  <button
                    v-if="canDelete(event)"
                    @click.stop="deleteEvent(event.id)"
                    class="text-red-500 hover:text-red-700 p-2"
                  >
                    <Icon name="ic:baseline-delete" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="mt-6 flex justify-center space-x-2">
          <button
            @click="changePage(currentPage - 1)"
            :disabled="currentPage === 1"
            class="bg-gray-200 text-gray-600 px-3 py-1 rounded disabled:opacity-50"
          >
            Previous
          </button>
          <span class="px-3 py-1">{{ currentPage }} / {{ totalPages }}</span>
          <button
            @click="changePage(currentPage + 1)"
            :disabled="currentPage === totalPages"
            class="bg-gray-200 text-gray-600 px-3 py-1 rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      <!-- Upcoming Events Sidebar -->
      <div v-if="!showCalendarView" class="mt-8 bg-gray-50 rounded-lg p-4">
        <h3 class="text-lg font-semibold mb-4 flex items-center">
          <Icon name="ic:baseline-upcoming" class="mr-2 text-blue-500" />
          Upcoming Events
        </h3>
        <div v-if="upcomingEvents.length === 0" class="text-gray-500 text-sm">
          No upcoming events
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="event in upcomingEvents.slice(0, 5)"
            :key="event.id"
            class="flex items-center justify-between p-3 bg-white rounded border hover:shadow-sm cursor-pointer"
            @click="openEventDetails(event)"
          >
            <div>
              <p class="font-medium text-sm">{{ event.title }}</p>
              <p class="text-xs text-gray-500">{{ formatDate(event.startDate) }}</p>
            </div>
            <Icon
              :name="getEventIcon(event.type)"
              :class="`text-${getEventColor(event.type)}-500`"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Event Details Modal -->
    <EventDetailsModal
      v-if="showEventModal"
      :event="selectedEvent"
      @close="showEventModal = false"
      @rsvp-updated="onRSVPUpdated"
      @event-updated="onEventUpdated"
      @event-deleted="onEventDeleted"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { debounce } from 'lodash'

definePageMeta({
  middleware: 'auth'
})

const authStore = useAuthStore()

const loading = ref(false)
const events = ref([])
const upcomingEvents = ref([])
const classes = ref([])
const currentPage = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')
const showCalendarView = ref(false)
const showEventModal = ref(false)
const selectedEvent = ref(null)

// Calendar state
const currentMonth = ref(new Date().getMonth())
const currentYear = ref(new Date().getFullYear())
const calendarEvents = ref([])

const filters = reactive({
  type: '',
  startDate: '',
  endDate: '',
  classId: ''
})

const calendarDays = computed(() => {
  const year = currentYear.value
  const month = currentMonth.value
  
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDate = new Date(firstDay)
  startDate.setDate(startDate.getDate() - firstDay.getDay()) // Start from Sunday
  
  const days = []
  const today = new Date()
  
  for (let i = 0; i < 42; i++) { // 6 weeks * 7 days
    const date = new Date(startDate)
    date.setDate(startDate.getDate() + i)
    
    // Get events for this date
    const dayEvents = calendarEvents.value.filter(event => {
      const eventStart = new Date(event.startDate)
      const eventEnd = new Date(event.endDate)
      return date >= eventStart && date <= eventEnd
    })
    
    days.push({
      date,
      isCurrentMonth: date.getMonth() === month,
      isToday: date.toDateString() === today.toDateString(),
      events: dayEvents
    })
  }
  
  return days
})

const fetchEvents = async () => {
  try {
    loading.value = true
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: '20'
    })

    if (filters.type) params.append('type', filters.type)
    if (filters.startDate) params.append('startDate', filters.startDate)
    if (filters.endDate) params.append('endDate', filters.endDate)
    if (filters.classId) params.append('classId', filters.classId)
    if (searchQuery.value) params.append('search', searchQuery.value)

    const { data } = await $fetch(`/api/events?${params}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    events.value = data.data
    totalPages.value = data.pagination?.totalPages || 1
  } catch (error) {
    console.error('Failed to fetch events:', error)
    useNuxtApp().$toast.error('Failed to load events')
  } finally {
    loading.value = false
  }
}

const fetchCalendarEvents = async () => {
  try {
    const { data } = await $fetch(`/api/events/calendar/view?month=${currentMonth.value + 1}&year=${currentYear.value}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    calendarEvents.value = data.data.events
    upcomingEvents.value = data.data.upcomingEvents
  } catch (error) {
    console.error('Failed to fetch calendar events:', error)
  }
}

const fetchClasses = async () => {
  try {
    const response = await $fetch('/api/classes', {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    classes.value = response.data || response
  } catch (error) {
    console.error('Failed to fetch classes:', error)
  }
}

const changeMonth = (direction) => {
  if (direction === 1) {
    if (currentMonth.value === 11) {
      currentMonth.value = 0
      currentYear.value++
    } else {
      currentMonth.value++
    }
  } else {
    if (currentMonth.value === 0) {
      currentMonth.value = 11
      currentYear.value--
    } else {
      currentMonth.value--
    }
  }
  fetchCalendarEvents()
}

const goToToday = () => {
  const today = new Date()
  currentMonth.value = today.getMonth()
  currentYear.value = today.getFullYear()
  fetchCalendarEvents()
}

const openEventDetails = (event) => {
  selectedEvent.value = event
  showEventModal.value = true
}

const selectDate = (date) => {
  const dayEvents = calendarEvents.value.filter(event => {
    const eventStart = new Date(event.startDate)
    const eventEnd = new Date(event.endDate)
    return date >= eventStart && date <= eventEnd
  })
  
  if (dayEvents.length === 1) {
    openEventDetails(dayEvents[0])
  } else if (dayEvents.length > 1) {
    // Show multiple events modal or list
    showMoreEvents({ date, events: dayEvents })
  }
}

const showMoreEvents = (day) => {
  // Implementation for showing more events
  console.log('Show more events for:', day)
}

const deleteEvent = async (eventId) => {
  if (!confirm('Are you sure you want to delete this event?')) return

  try {
    await $fetch(`/api/events/${eventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    events.value = events.value.filter(e => e.id !== eventId)
    useNuxtApp().$toast.success('Event deleted successfully')
  } catch (error) {
    console.error('Failed to delete event:', error)
    useNuxtApp().$toast.error('Failed to delete event')
  }
}

const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchEvents()
  }
}

const debouncedSearch = debounce(() => {
  currentPage.value = 1
  fetchEvents()
}, 300)

const onRSVPUpdated = (updatedRSVP) => {
  // Update event in the list
  const eventIndex = events.value.findIndex(e => e.id === updatedRSVP.eventId)
  if (eventIndex !== -1) {
    events.value[eventIndex].userRSVP = updatedRSVP
  }
}

const onEventUpdated = (updatedEvent) => {
  const eventIndex = events.value.findIndex(e => e.id === updatedEvent.id)
  if (eventIndex !== -1) {
    events.value[eventIndex] = updatedEvent
  }
  fetchCalendarEvents() // Refresh calendar
}

const onEventDeleted = (eventId) => {
  events.value = events.value.filter(e => e.id !== eventId)
  fetchCalendarEvents() // Refresh calendar
  showEventModal.value = false
}

const canEdit = (event) => {
  return event.createdBy?.id === authStore.user?.id || authStore.hasPermission('event.update')
}

const canDelete = (event) => {
  return event.createdBy?.id === authStore.user?.id || authStore.hasPermission('event.delete')
}

const getMonthName = (month) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  return months[month]
}

const getEventIcon = (type) => {
  const icons = {
    academic: 'ic:baseline-school',
    extracurricular: 'ic:baseline-sports',
    holiday: 'ic:baseline-celebration',
    meeting: 'ic:baseline-meeting-room'
  }
  return icons[type] || 'ic:baseline-event'
}

const getEventColor = (type) => {
  const colors = {
    academic: 'blue',
    extracurricular: 'green',
    holiday: 'red',
    meeting: 'yellow'
  }
  return colors[type] || 'gray'
}

const getRSVPIcon = (status) => {
  const icons = {
    attending: 'ic:baseline-check-circle',
    'not-attending': 'ic:baseline-cancel',
    maybe: 'ic:baseline-help'
  }
  return icons[status] || 'ic:baseline-help'
}

const getRSVPColor = (status) => {
  const colors = {
    attending: 'green',
    'not-attending': 'red',
    maybe: 'yellow'
  }
  return colors[status] || 'gray'
}

const formatDate = (date) => {
  return new Date(date).toLocaleDateString()
}

const formatEventDate = (event) => {
  const start = new Date(event.startDate)
  const end = new Date(event.endDate)
  
  if (start.toDateString() === end.toDateString()) {
    return start.toLocaleDateString()
  } else {
    return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`
  }
}

// Watch for calendar view changes
watch(showCalendarView, (newValue) => {
  if (newValue) {
    fetchCalendarEvents()
  }
})

onMounted(() => {
  fetchEvents()
  fetchClasses()
  fetchCalendarEvents()
})
</script>