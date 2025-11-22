<template>
  <div>
    <PageHeader title="Attendance Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <NuxtLink to="/attendance/mark">
          <button class="btn-primary">
            <Icon name="mdi:check-all" class="mr-2" />
            Mark Attendance
          </button>
        </NuxtLink>
      </template>
    </PageHeader>

    <!-- Today's Summary -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Students</p>
              <p class="text-2xl font-bold">{{ summary.totalStudents }}</p>
            </div>
            <Icon name="mdi:account-group" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Present</p>
              <p class="text-2xl font-bold text-green-600">{{ summary.present }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Absent</p>
              <p class="text-2xl font-bold text-red-600">{{ summary.absent }}</p>
            </div>
            <Icon name="mdi:close-circle" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Attendance %</p>
              <p class="text-2xl font-bold">{{ summary.percentage }}%</p>
            </div>
            <Icon name="mdi:percent" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="label">Class</label>
            <select v-model="filters.classId" class="input" @change="fetchSessions">
              <option value="">All Classes</option>
              <option v-for="cls in classes" :key="cls.id" :value="cls.id">
                {{ cls.name }}{{ cls.section ? ` - ${cls.section}` : '' }}
              </option>
            </select>
          </div>
          <div>
            <label class="label">Date</label>
            <input 
              v-model="filters.date" 
              type="date" 
              class="input"
              :max="todayDate"
              @change="fetchSessions"
            />
          </div>
          <div>
            <label class="label">Status</label>
            <select v-model="filters.status" class="input" @change="fetchSessions">
              <option value="">All</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div class="flex items-end">
            <button @click="resetFilters" class="btn-secondary">
              <Icon name="mdi:refresh" class="mr-2" />
              Reset
            </button>
          </div>
        </div>
      </div>

      <!-- Sessions Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Date
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Class
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Teacher
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Total
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Present
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Absent
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="session in sessions" :key="session.id" class="hover:bg-gray-50">
              <td class="px-4 py-3 text-sm">
                {{ formatDate(session.date) }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ session.class.name }}{{ session.class.section ? ` - ${session.class.section}` : '' }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ session.takenBy.name }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ session._count.attendanceRecords }}
              </td>
              <td class="px-4 py-3 text-sm text-green-600 font-medium">
                {{ session.totalPresent }}
              </td>
              <td class="px-4 py-3 text-sm text-red-600 font-medium">
                {{ session.totalAbsent }}
              </td>
              <td class="px-4 py-3">
                <span :class="session.status === 'completed' ? 'badge badge-green' : 'badge badge-yellow'">
                  {{ session.status === 'completed' ? 'Completed' : 'In Progress' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <NuxtLink :to="`/attendance/sessions/${session.id}`">
                    <button class="text-blue-600 hover:text-blue-800" title="View/Edit">
                      <Icon name="mdi:eye" />
                    </button>
                  </NuxtLink>
                  <button 
                    @click="viewReport(session)"
                    class="text-gray-600 hover:text-gray-800" 
                    title="Report"
                  >
                    <Icon name="mdi:chart-bar" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="p-4 border-t" v-if="pagination.totalPages > 1">
        <Pagination 
          :current-page="pagination.page" 
          :total-pages="pagination.totalPages"
          @change="changePage"
        />
      </div>

      <!-- Empty State -->
      <div v-if="sessions.length === 0 && !loading" class="p-8 text-center">
        <Icon name="mdi:calendar-check" class="text-4xl text-gray-400 mb-2" />
        <p class="text-gray-500">No attendance sessions found</p>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="card cursor-pointer hover:shadow-md transition-shadow" @click="$router.push('/attendance/reports')">
        <div class="card-body">
          <div class="flex items-center">
            <Icon name="mdi:file-chart" class="text-3xl text-blue-500 mr-4" />
            <div>
              <h4 class="font-medium">Attendance Reports</h4>
              <p class="text-sm text-gray-600">View detailed attendance reports</p>
            </div>
          </div>
        </div>
      </div>
      <div class="card cursor-pointer hover:shadow-md transition-shadow" @click="$router.push('/attendance/student-wise')">
        <div class="card-body">
          <div class="flex items-center">
            <Icon name="mdi:account-search" class="text-3xl text-green-500 mr-4" />
            <div>
              <h4 class="font-medium">Student-wise Report</h4>
              <p class="text-sm text-gray-600">Check individual student attendance</p>
            </div>
          </div>
        </div>
      </div>
      <div class="card cursor-pointer hover:shadow-md transition-shadow" @click="showBulkUpload = true">
        <div class="card-body">
          <div class="flex items-center">
            <Icon name="mdi:upload" class="text-3xl text-purple-500 mr-4" />
            <div>
              <h4 class="font-medium">Bulk Upload</h4>
              <p class="text-sm text-gray-600">Upload attendance from CSV</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Bulk Upload Modal -->
    <Modal v-model="showBulkUpload" title="Upload Attendance" size="lg">
      <div class="space-y-4">
        <div class="bg-blue-50 p-4 rounded-lg">
          <p class="text-sm text-blue-800">
            Upload attendance data from a CSV file. The file should contain columns for:
            Date, Class, Student ID/Roll Number, Status
          </p>
        </div>
        
        <div>
          <label class="label">Select CSV File</label>
          <input type="file" accept=".csv" class="input" @change="handleFileSelect" />
        </div>
        
        <div v-if="uploadPreview.length > 0">
          <h4 class="font-medium mb-2">Preview (First 5 records)</h4>
          <div class="overflow-x-auto">
            <table class="min-w-full text-sm">
              <thead class="bg-gray-50">
                <tr>
                  <th v-for="header in uploadHeaders" :key="header" class="px-3 py-2 text-left">
                    {{ header }}
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y">
                <tr v-for="(row, index) in uploadPreview" :key="index">
                  <td v-for="header in uploadHeaders" :key="header" class="px-3 py-2">
                    {{ row[header] }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showBulkUpload = false" class="btn-secondary">
          Cancel
        </button>
        <button 
          @click="uploadAttendance" 
          class="btn-primary"
          :disabled="!selectedFile"
        >
          Upload Attendance
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Attendance', to: '/attendance' }
]

const loading = ref(false)
const sessions = ref([])
const classes = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  classId: '',
  date: new Date().toISOString().split('T')[0],
  status: ''
})

const summary = ref({
  totalStudents: 0,
  present: 0,
  absent: 0,
  percentage: 0
})

const showBulkUpload = ref(false)
const selectedFile = ref(null)
const uploadHeaders = ref([])
const uploadPreview = ref([])

const todayDate = computed(() => new Date().toISOString().split('T')[0])

const fetchSessions = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...filters.value
    }
    
    const response = await $api.get('/api/attendance/sessions', { params })
    sessions.value = response.data.data
    pagination.value = response.data.pagination
    
    updateSummary()
  } catch (error) {
    showError('Failed to load attendance sessions')
  } finally {
    loading.value = false
  }
}

const fetchClasses = async () => {
  try {
    const response = await $api.get('/api/classes')
    classes.value = response.data
  } catch (error) {
    console.error('Failed to load classes:', error)
  }
}

const updateSummary = () => {
  // Calculate today's summary from sessions
  const todaySessions = sessions.value.filter(s => 
    new Date(s.date).toDateString() === new Date().toDateString()
  )
  
  if (todaySessions.length > 0) {
    const totals = todaySessions.reduce((acc, session) => ({
      total: acc.total + session._count.attendanceRecords,
      present: acc.present + session.totalPresent,
      absent: acc.absent + session.totalAbsent
    }), { total: 0, present: 0, absent: 0 })
    
    summary.value = {
      totalStudents: totals.total,
      present: totals.present,
      absent: totals.absent,
      percentage: totals.total > 0 ? Math.round((totals.present / totals.total) * 100) : 0
    }
  }
}

const changePage = (page) => {
  pagination.value.page = page
  fetchSessions()
}

const resetFilters = () => {
  filters.value = {
    classId: '',
    date: new Date().toISOString().split('T')[0],
    status: ''
  }
  pagination.value.page = 1
  fetchSessions()
}

const viewReport = (session) => {
  router.push(`/attendance/reports?classId=${session.classId}&date=${session.date}`)
}

const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    selectedFile.value = file
    // Parse CSV preview
    const reader = new FileReader()
    reader.onload = (e) => {
      const lines = e.target.result.split('\n').filter(line => line.trim())
      if (lines.length > 0) {
        uploadHeaders.value = lines[0].split(',').map(h => h.trim())
        uploadPreview.value = lines.slice(1, 6).map(line => {
          const values = line.split(',').map(v => v.trim())
          return uploadHeaders.value.reduce((obj, header, index) => {
            obj[header] = values[index] || ''
            return obj
          }, {})
        })
      }
    }
    reader.readAsText(file)
  }
}

const uploadAttendance = async () => {
  if (!selectedFile.value) return
  
  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)
    
    await $api.post('/api/attendance/bulk-upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    showSuccess('Attendance uploaded successfully')
    showBulkUpload.value = false
    selectedFile.value = null
    uploadHeaders.value = []
    uploadPreview.value = []
    fetchSessions()
  } catch (error) {
    showError('Failed to upload attendance')
  }
}

onMounted(() => {
  fetchSessions()
  fetchClasses()
})
</script>