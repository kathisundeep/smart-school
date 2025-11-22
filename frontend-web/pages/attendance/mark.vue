<template>
  <div>
    <PageHeader title="Mark Attendance" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex items-center space-x-4">
          <div class="text-sm text-gray-600">
            {{ formatDate(selectedDate) }}
          </div>
          <button 
            v-if="session && session.status === 'in-progress'"
            @click="completeSession"
            class="btn-success"
          >
            <Icon name="mdi:check" class="mr-2" />
            Complete Session
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Selection Form -->
    <div v-if="!session" class="card mb-6">
      <div class="card-body">
        <h3 class="text-lg font-semibold mb-4">Select Class and Date</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="label required">Class</label>
            <select v-model="selectedClassId" class="input">
              <option value="">Select Class</option>
              <option v-for="cls in classes" :key="cls.id" :value="cls.id">
                {{ cls.name }}{{ cls.section ? ` - ${cls.section}` : '' }}
              </option>
            </select>
          </div>
          <div>
            <label class="label required">Date</label>
            <input 
              v-model="selectedDate" 
              type="date" 
              class="input"
              :max="todayDate"
            />
          </div>
          <div class="flex items-end">
            <button 
              @click="startAttendance"
              :disabled="!selectedClassId || !selectedDate"
              class="btn-primary"
            >
              <Icon name="mdi:play" class="mr-2" />
              Start Attendance
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Attendance Marking -->
    <div v-if="session" class="space-y-6">
      <!-- Quick Stats -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="card">
          <div class="card-body">
            <p class="text-sm text-gray-600">Total Students</p>
            <p class="text-2xl font-bold">{{ attendanceRecords.length }}</p>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <p class="text-sm text-gray-600">Present</p>
            <p class="text-2xl font-bold text-green-600">{{ presentCount }}</p>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <p class="text-sm text-gray-600">Absent</p>
            <p class="text-2xl font-bold text-red-600">{{ absentCount }}</p>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <p class="text-sm text-gray-600">Late</p>
            <p class="text-2xl font-bold text-yellow-600">{{ lateCount }}</p>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="card">
        <div class="p-4 border-b flex justify-between items-center">
          <h3 class="font-semibold">Quick Actions</h3>
          <div class="space-x-2">
            <button @click="markAllPresent" class="btn-sm btn-success">
              Mark All Present
            </button>
            <button @click="markAllAbsent" class="btn-sm btn-danger">
              Mark All Absent
            </button>
          </div>
        </div>
      </div>

      <!-- Student List -->
      <div class="card">
        <div class="p-4 border-b">
          <input 
            v-model="searchQuery"
            type="text"
            placeholder="Search student by name or roll number..."
            class="input w-full md:w-1/3"
          />
        </div>

        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Student
                </th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Roll No
                </th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Time In
                </th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr 
                v-for="record in filteredRecords" 
                :key="record.id"
                class="hover:bg-gray-50"
              >
                <td class="px-4 py-3">
                  <div class="flex items-center">
                    <div class="h-10 w-10 flex-shrink-0">
                      <img
                        v-if="record.student.user.profilePicture"
                        :src="record.student.user.profilePicture"
                        :alt="record.student.user.name"
                        class="h-10 w-10 rounded-full"
                      />
                      <div v-else class="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                        <Icon name="mdi:account" class="text-gray-600" />
                      </div>
                    </div>
                    <div class="ml-4">
                      <div class="text-sm font-medium text-gray-900">
                        {{ record.student.user.name }}
                      </div>
                      <div class="text-sm text-gray-500">
                        {{ record.student.user.phone }}
                      </div>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-3 text-sm">
                  {{ record.student.rollNo || 'N/A' }}
                </td>
                <td class="px-4 py-3">
                  <div class="flex justify-center space-x-2">
                    <button
                      @click="updateStatus(record, 'present')"
                      :class="[
                        'p-2 rounded-lg transition-colors',
                        record.status === 'present' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-gray-100 text-gray-400 hover:bg-green-50 hover:text-green-600'
                      ]"
                      title="Present"
                    >
                      <Icon name="mdi:check-circle" class="text-xl" />
                    </button>
                    <button
                      @click="updateStatus(record, 'absent')"
                      :class="[
                        'p-2 rounded-lg transition-colors',
                        record.status === 'absent' 
                          ? 'bg-red-100 text-red-700' 
                          : 'bg-gray-100 text-gray-400 hover:bg-red-50 hover:text-red-600'
                      ]"
                      title="Absent"
                    >
                      <Icon name="mdi:close-circle" class="text-xl" />
                    </button>
                    <button
                      @click="updateStatus(record, 'late')"
                      :class="[
                        'p-2 rounded-lg transition-colors',
                        record.status === 'late' 
                          ? 'bg-yellow-100 text-yellow-700' 
                          : 'bg-gray-100 text-gray-400 hover:bg-yellow-50 hover:text-yellow-600'
                      ]"
                      title="Late"
                    >
                      <Icon name="mdi:clock-alert" class="text-xl" />
                    </button>
                    <button
                      @click="updateStatus(record, 'leave')"
                      :class="[
                        'p-2 rounded-lg transition-colors',
                        record.status === 'leave' 
                          ? 'bg-purple-100 text-purple-700' 
                          : 'bg-gray-100 text-gray-400 hover:bg-purple-50 hover:text-purple-600'
                      ]"
                      title="On Leave"
                    >
                      <Icon name="mdi:calendar-remove" class="text-xl" />
                    </button>
                  </div>
                </td>
                <td class="px-4 py-3 text-sm">
                  <input
                    v-model="record.timeIn"
                    type="time"
                    class="input input-sm"
                    :disabled="record.status !== 'present' && record.status !== 'late'"
                    @change="updateRecord(record)"
                  />
                </td>
                <td class="px-4 py-3">
                  <input
                    v-model="record.remarks"
                    type="text"
                    placeholder="Add remarks..."
                    class="input input-sm"
                    @change="updateRecord(record)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex justify-between">
        <button @click="cancelSession" class="btn-secondary">
          <Icon name="mdi:close" class="mr-2" />
          Cancel
        </button>
        <div class="space-x-3">
          <button @click="saveProgress" class="btn-secondary">
            <Icon name="mdi:content-save" class="mr-2" />
            Save Progress
          </button>
          <button @click="completeSession" class="btn-primary">
            <Icon name="mdi:check-all" class="mr-2" />
            Complete Attendance
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError, confirm } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Attendance', to: '/attendance' },
  { label: 'Mark Attendance', to: '/attendance/mark' }
]

const classes = ref([])
const selectedClassId = ref('')
const selectedDate = ref(new Date().toISOString().split('T')[0])
const session = ref(null)
const attendanceRecords = ref([])
const searchQuery = ref('')
const isSaving = ref(false)

const todayDate = computed(() => new Date().toISOString().split('T')[0])

const filteredRecords = computed(() => {
  if (!searchQuery.value) return attendanceRecords.value
  
  const query = searchQuery.value.toLowerCase()
  return attendanceRecords.value.filter(record => 
    record.student.user.name.toLowerCase().includes(query) ||
    (record.student.rollNo && record.student.rollNo.toLowerCase().includes(query))
  )
})

const presentCount = computed(() => 
  attendanceRecords.value.filter(r => r.status === 'present').length
)

const absentCount = computed(() => 
  attendanceRecords.value.filter(r => r.status === 'absent').length
)

const lateCount = computed(() => 
  attendanceRecords.value.filter(r => r.status === 'late').length
)

// Fetch classes on mount
const fetchClasses = async () => {
  try {
    const response = await $api.get('/api/classes')
    classes.value = response.data
  } catch (error) {
    showError('Failed to load classes')
  }
}

// Start new attendance session
const startAttendance = async () => {
  if (!selectedClassId.value || !selectedDate.value) {
    showError('Please select class and date')
    return
  }

  try {
    const response = await $api.post('/api/attendance/sessions', {
      classId: selectedClassId.value,
      date: selectedDate.value
    })
    
    session.value = response.data
    attendanceRecords.value = response.data.attendanceRecords.map(record => ({
      ...record,
      timeIn: record.timeIn ? new Date(record.timeIn).toTimeString().slice(0, 5) : new Date().toTimeString().slice(0, 5)
    }))
    
    showSuccess('Attendance session started')
  } catch (error) {
    if (error.response?.data?.error?.includes('already exists')) {
      // Load existing session
      const response = await $api.get('/api/attendance/sessions', {
        params: {
          classId: selectedClassId.value,
          date: selectedDate.value
        }
      })
      
      if (response.data.data.length > 0) {
        const existingSession = response.data.data[0]
        const sessionDetails = await $api.get(`/api/attendance/sessions/${existingSession.id}`)
        session.value = sessionDetails.data
        attendanceRecords.value = sessionDetails.data.attendanceRecords.map(record => ({
          ...record,
          timeIn: record.timeIn ? new Date(record.timeIn).toTimeString().slice(0, 5) : ''
        }))
        showSuccess('Loaded existing attendance session')
      }
    } else {
      showError('Failed to start attendance session')
    }
  }
}

// Update attendance status
const updateStatus = async (record, status) => {
  record.status = status
  if (status === 'present' || status === 'late') {
    if (!record.timeIn) {
      record.timeIn = new Date().toTimeString().slice(0, 5)
    }
  } else {
    record.timeIn = ''
  }
  
  await updateRecord(record)
}

// Update individual record
const updateRecord = debounce(async (record) => {
  try {
    await $api.put(`/api/attendance/records/${record.id}`, {
      status: record.status,
      remarks: record.remarks,
      timeIn: record.timeIn ? `${selectedDate.value}T${record.timeIn}:00` : null
    })
  } catch (error) {
    showError('Failed to update attendance')
  }
}, 500)

// Mark all present
const markAllPresent = () => {
  attendanceRecords.value.forEach(record => {
    record.status = 'present'
    record.timeIn = new Date().toTimeString().slice(0, 5)
  })
  saveAllRecords()
}

// Mark all absent
const markAllAbsent = () => {
  attendanceRecords.value.forEach(record => {
    record.status = 'absent'
    record.timeIn = ''
  })
  saveAllRecords()
}

// Save all records
const saveAllRecords = async () => {
  if (isSaving.value) return
  
  isSaving.value = true
  try {
    const records = attendanceRecords.value.map(record => ({
      recordId: record.id,
      status: record.status,
      remarks: record.remarks,
      timeIn: record.timeIn ? `${selectedDate.value}T${record.timeIn}:00` : null
    }))
    
    await $api.put(`/api/attendance/sessions/${session.value.id}/bulk-update`, {
      records
    })
    
    showSuccess('Attendance updated')
  } catch (error) {
    showError('Failed to update attendance')
  } finally {
    isSaving.value = false
  }
}

// Save progress
const saveProgress = () => {
  saveAllRecords()
}

// Complete session
const completeSession = async () => {
  const confirmed = await confirm(
    'Complete Attendance',
    'Are you sure you want to complete this attendance session? This action cannot be undone.'
  )
  
  if (!confirmed) return
  
  try {
    await saveAllRecords()
    await $api.put(`/api/attendance/sessions/${session.value.id}/complete`)
    showSuccess('Attendance session completed')
    router.push('/attendance')
  } catch (error) {
    showError('Failed to complete attendance session')
  }
}

// Cancel session
const cancelSession = async () => {
  const confirmed = await confirm(
    'Cancel Session',
    'Are you sure you want to cancel? Any unsaved changes will be lost.'
  )
  
  if (confirmed) {
    session.value = null
    attendanceRecords.value = []
    selectedClassId.value = ''
  }
}

// Initialize
fetchClasses()
</script>