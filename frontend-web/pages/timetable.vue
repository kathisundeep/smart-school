<template>
  <div>
    <PageHeader title="Timetable Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="outline" @click="generateTimetable">
          <Icon name="mdi:auto-fix" class="mr-2" />
          Auto Generate
        </Button>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:plus" class="mr-2" />
          Add Period
        </Button>
      </template>
    </PageHeader>

    <!-- Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="filters.class"
          placeholder="Select Class"
          :options="classOptions"
          @change="fetchTimetable"
        />
        <Select
          v-model="filters.section"
          placeholder="Select Section"
          :options="sectionOptions"
          :disabled="!filters.class"
          @change="fetchTimetable"
        />
        <Select
          v-model="filters.teacher"
          placeholder="Select Teacher"
          :options="teacherOptions"
          @change="fetchTimetable"
        />
        <div class="flex space-x-2">
          <Button variant="outline" @click="printTimetable">
            <Icon name="mdi:printer" class="mr-2" />
            Print
          </Button>
          <Button variant="outline" @click="exportTimetable">
            <Icon name="mdi:download" class="mr-2" />
            Export
          </Button>
        </div>
      </div>
    </Card>

    <!-- Timetable Grid -->
    <Card v-if="filters.class && filters.section">
      <div class="overflow-x-auto">
        <table class="w-full timetable-grid">
          <thead>
            <tr>
              <th class="sticky left-0 bg-white z-10 border p-3 text-center font-semibold">Time</th>
              <th v-for="day in weekDays" :key="day" class="border p-3 text-center font-semibold">
                {{ day }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(period, index) in periods" :key="index">
              <td class="sticky left-0 bg-gray-50 z-10 border p-3 text-center font-medium">
                {{ period.startTime }} - {{ period.endTime }}
              </td>
              <td
                v-for="day in weekDays"
                :key="day"
                class="border p-2 relative group hover:bg-gray-50 cursor-pointer"
                @click="onCellClick(day, period)"
              >
                <div v-if="getPeriodData(day, period)" class="p-2 rounded-lg bg-primary-50 border border-primary-200">
                  <div class="font-medium text-sm">{{ getPeriodData(day, period).subject }}</div>
                  <div class="text-xs text-gray-600 mt-1">{{ getPeriodData(day, period).teacher }}</div>
                  <div class="text-xs text-gray-500">{{ getPeriodData(day, period).room }}</div>
                  
                  <div class="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      @click.stop="editPeriod(getPeriodData(day, period))"
                      class="text-blue-600 hover:text-blue-800 mr-1"
                    >
                      <Icon name="mdi:pencil" class="text-sm" />
                    </button>
                    <button
                      @click.stop="deletePeriod(getPeriodData(day, period))"
                      class="text-red-600 hover:text-red-800"
                    >
                      <Icon name="mdi:delete" class="text-sm" />
                    </button>
                  </div>
                </div>
                <div v-else-if="isBreak(period)" class="text-center text-gray-500 font-medium">
                  {{ period.type === 'break' ? 'Break' : 'Lunch' }}
                </div>
                <div v-else class="h-16 flex items-center justify-center text-gray-400 opacity-0 group-hover:opacity-100">
                  <Icon name="mdi:plus" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Legend -->
      <div class="mt-4 flex items-center space-x-6 text-sm">
        <div class="flex items-center">
          <div class="w-4 h-4 bg-primary-50 border border-primary-200 rounded mr-2"></div>
          <span>Regular Class</span>
        </div>
        <div class="flex items-center">
          <div class="w-4 h-4 bg-gray-100 border border-gray-300 rounded mr-2"></div>
          <span>Break/Lunch</span>
        </div>
      </div>
    </Card>

    <!-- Teacher View -->
    <Card v-else-if="filters.teacher">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monday</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tuesday</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Wednesday</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thursday</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Friday</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="(period, index) in teacherSchedule" :key="index">
              <td class="px-4 py-3 font-medium">{{ period.time }}</td>
              <td v-for="day in ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']" :key="day" class="px-4 py-3">
                <div v-if="period[day]" class="text-sm">
                  <div class="font-medium">{{ period[day].class }}</div>
                  <div class="text-gray-600">{{ period[day].subject }}</div>
                  <div class="text-gray-500 text-xs">Room {{ period[day].room }}</div>
                </div>
                <span v-else class="text-gray-400">-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <!-- Empty State -->
    <div v-else class="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
      <div class="text-center">
        <Icon name="mdi:calendar-blank" class="text-6xl text-gray-400 mb-4" />
        <p class="text-gray-500">Select a class and section or teacher to view timetable</p>
      </div>
    </div>

    <!-- Create/Edit Period Modal -->
    <Modal v-model:show="showCreateModal" :title="editingPeriod ? 'Edit Period' : 'Add Period'" size="md">
      <form @submit.prevent="savePeriod" class="space-y-4">
        <Select
          v-model="periodForm.subjectId"
          label="Subject"
          :options="subjectOptions"
          required
        />
        <Select
          v-model="periodForm.teacherId"
          label="Teacher"
          :options="teacherOptions"
          required
        />
        <Input
          v-model="periodForm.room"
          label="Room/Location"
          placeholder="Room 101"
          required
        />
        <div v-if="!editingPeriod">
          <label class="block text-sm font-medium text-gray-700 mb-2">Days</label>
          <div class="space-y-2">
            <label v-for="day in weekDays" :key="day" class="flex items-center">
              <input
                v-model="periodForm.days"
                :value="day.toLowerCase()"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">{{ day }}</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ editingPeriod ? 'Update' : 'Add' }} Period
          </Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Timetable', to: '/timetable' }
]

const showCreateModal = ref(false)
const editingPeriod = ref<any>(null)
const saving = ref(false)
const selectedCell = ref<any>(null)

const filters = reactive({
  class: '',
  section: '',
  teacher: ''
})

const periodForm = reactive({
  subjectId: '',
  teacherId: '',
  room: '',
  days: [] as string[]
})

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

const periods = [
  { startTime: '08:00', endTime: '08:45', type: 'class' },
  { startTime: '08:45', endTime: '09:30', type: 'class' },
  { startTime: '09:30', endTime: '10:15', type: 'class' },
  { startTime: '10:15', endTime: '10:30', type: 'break' },
  { startTime: '10:30', endTime: '11:15', type: 'class' },
  { startTime: '11:15', endTime: '12:00', type: 'class' },
  { startTime: '12:00', endTime: '12:45', type: 'lunch' },
  { startTime: '12:45', endTime: '13:30', type: 'class' },
  { startTime: '13:30', endTime: '14:15', type: 'class' },
  { startTime: '14:15', endTime: '15:00', type: 'class' }
]

// Mock timetable data
const timetableData = ref([
  {
    day: 'monday',
    period: { startTime: '08:00', endTime: '08:45' },
    subject: 'Mathematics',
    teacher: 'Mr. John Smith',
    room: 'Room 101'
  },
  {
    day: 'monday',
    period: { startTime: '08:45', endTime: '09:30' },
    subject: 'English',
    teacher: 'Ms. Sarah Johnson',
    room: 'Room 102'
  },
  {
    day: 'tuesday',
    period: { startTime: '08:00', endTime: '08:45' },
    subject: 'Science',
    teacher: 'Dr. Emily Brown',
    room: 'Lab 1'
  }
])

const teacherSchedule = ref([
  {
    time: '08:00 - 08:45',
    monday: { class: 'Grade 10A', subject: 'Mathematics', room: '101' },
    tuesday: { class: 'Grade 9B', subject: 'Mathematics', room: '102' },
    wednesday: null,
    thursday: { class: 'Grade 10B', subject: 'Mathematics', room: '101' },
    friday: { class: 'Grade 8A', subject: 'Mathematics', room: '103' }
  },
  {
    time: '08:45 - 09:30',
    monday: null,
    tuesday: { class: 'Grade 10A', subject: 'Mathematics', room: '101' },
    wednesday: { class: 'Grade 9A', subject: 'Mathematics', room: '102' },
    thursday: null,
    friday: { class: 'Grade 10B', subject: 'Mathematics', room: '101' }
  }
])

const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!filters.class) return []
  return [
    { value: '1', label: 'Section A' },
    { value: '2', label: 'Section B' },
    { value: '3', label: 'Section C' }
  ]
})

const teacherOptions = [
  { value: '1', label: 'Mr. John Smith' },
  { value: '2', label: 'Ms. Sarah Johnson' },
  { value: '3', label: 'Dr. Emily Brown' },
  { value: '4', label: 'Mr. David Wilson' }
]

const subjectOptions = [
  { value: '1', label: 'Mathematics' },
  { value: '2', label: 'Science' },
  { value: '3', label: 'English' },
  { value: '4', label: 'History' },
  { value: '5', label: 'Geography' }
]

const getPeriodData = (day: string, period: any) => {
  return timetableData.value.find(
    t => t.day === day.toLowerCase() && 
    t.period.startTime === period.startTime && 
    t.period.endTime === period.endTime
  )
}

const isBreak = (period: any) => {
  return period.type === 'break' || period.type === 'lunch'
}

const onCellClick = (day: string, period: any) => {
  if (isBreak(period)) return
  
  selectedCell.value = { day, period }
  if (!getPeriodData(day, period)) {
    periodForm.days = [day.toLowerCase()]
    showCreateModal.value = true
  }
}

const fetchTimetable = async () => {
  // Fetch timetable data based on filters
  console.log('Fetching timetable...')
}

const generateTimetable = () => {
  showInfo('Auto-generating timetable...')
  // Implement auto-generation logic
}

const printTimetable = () => {
  window.print()
}

const exportTimetable = () => {
  showInfo('Exporting timetable...')
  // Implement export functionality
}

const editPeriod = (periodData: any) => {
  editingPeriod.value = periodData
  periodForm.subjectId = '1' // Map to actual ID
  periodForm.teacherId = '1' // Map to actual ID
  periodForm.room = periodData.room
  showCreateModal.value = true
}

const deletePeriod = async (periodData: any) => {
  if (confirm('Delete this period?')) {
    timetableData.value = timetableData.value.filter(t => t !== periodData)
    showSuccess('Period deleted successfully')
  }
}

const savePeriod = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingPeriod.value) {
      // Update existing period
      Object.assign(editingPeriod.value, {
        subject: subjectOptions.find(s => s.value === periodForm.subjectId)?.label,
        teacher: teacherOptions.find(t => t.value === periodForm.teacherId)?.label,
        room: periodForm.room
      })
      showSuccess('Period updated successfully')
    } else {
      // Add new period
      if (selectedCell.value) {
        periodForm.days.forEach(day => {
          timetableData.value.push({
            day,
            period: selectedCell.value.period,
            subject: subjectOptions.find(s => s.value === periodForm.subjectId)?.label || '',
            teacher: teacherOptions.find(t => t.value === periodForm.teacherId)?.label || '',
            room: periodForm.room
          })
        })
      }
      showSuccess('Period added successfully')
    }
    
    closeCreateModal()
  } catch (error) {
    showError('Failed to save period')
  } finally {
    saving.value = false
  }
}

const closeCreateModal = () => {
  showCreateModal.value = false
  editingPeriod.value = null
  selectedCell.value = null
  // Reset form
  periodForm.subjectId = ''
  periodForm.teacherId = ''
  periodForm.room = ''
  periodForm.days = []
}

watch(() => filters.class, () => {
  filters.section = ''
})
</script>

<style scoped>
.timetable-grid td {
  min-width: 120px;
  height: 80px;
}

@media print {
  .timetable-grid {
    font-size: 12px;
  }
}
</style>