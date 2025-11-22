<template>
  <div>
    <PageHeader title="Students" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-2">
          <button @click="showImportModal = true" class="btn-secondary">
            <Icon name="mdi:upload" class="mr-2" />
            Import
          </button>
          <NuxtLink to="/students/new">
            <button class="btn-primary">
              <Icon name="mdi:plus" class="mr-2" />
              Add Student
            </button>
          </NuxtLink>
        </div>
      </template>
    </PageHeader>

    <div class="card">
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              v-model="filters.search"
              type="text"
              placeholder="Search by name, email, phone..."
              class="input"
              @input="debouncedSearch"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Class</label>
            <select v-model="filters.classId" class="input" @change="fetchStudents">
              <option value="">All Classes</option>
              <option v-for="cls in classes" :key="cls.id" :value="cls.id">
                {{ cls.name }}{{ cls.section ? ` - ${cls.section}` : '' }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select v-model="filters.status" class="input" @change="fetchStudents">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="">All</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
            <select v-model="filters.academicYear" class="input" @change="fetchStudents">
              <option value="2024-25">2024-25</option>
              <option value="2023-24">2023-24</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Student
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Class
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Parent Contact
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Attendance
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Fee Status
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
            <tr v-for="student in students" :key="student.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <div class="h-10 w-10 flex-shrink-0">
                    <img
                      v-if="student.user.profilePicture"
                      :src="student.user.profilePicture"
                      :alt="student.user.name"
                      class="h-10 w-10 rounded-full"
                    />
                    <div v-else class="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <Icon name="mdi:account" class="text-gray-600" />
                    </div>
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">
                      {{ student.user.name }}
                    </div>
                    <div class="text-sm text-gray-500">
                      ID: {{ student.id }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ student.class.name }}{{ student.class.section ? ` - ${student.class.section}` : '' }}
              </td>
              <td class="px-4 py-3">
                <div class="text-sm">
                  <div>{{ student.user.phone }}</div>
                  <div class="text-gray-500">{{ student.user.email }}</div>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <div class="text-sm">
                    <div class="font-medium">{{ student.attendancePercentage || 0 }}%</div>
                    <div class="text-gray-500">This Month</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <span :class="getFeeStatusBadge(student.feeStatus)">
                  {{ formatFeeStatus(student.feeStatus) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span :class="student.user.isActive ? 'badge badge-green' : 'badge badge-red'">
                  {{ student.user.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <NuxtLink :to="`/students/${student.id}`">
                    <button class="text-gray-600 hover:text-gray-800" title="View">
                      <Icon name="mdi:eye" />
                    </button>
                  </NuxtLink>
                  <NuxtLink :to="`/students/${student.id}/edit`">
                    <button class="text-blue-600 hover:text-blue-800" title="Edit">
                      <Icon name="mdi:pencil" />
                    </button>
                  </NuxtLink>
                  <button 
                    @click="viewAttendance(student)"
                    class="text-green-600 hover:text-green-800"
                    title="Attendance"
                  >
                    <Icon name="mdi:calendar-check" />
                  </button>
                  <button 
                    @click="viewFees(student)"
                    class="text-purple-600 hover:text-purple-800"
                    title="Fees"
                  >
                    <Icon name="mdi:currency-inr" />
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
      <div v-if="students.length === 0 && !loading" class="p-8 text-center">
        <Icon name="mdi:account-school" class="text-4xl text-gray-400 mb-2" />
        <p class="text-gray-500">No students found</p>
      </div>
    </div>

    <!-- Class-wise Summary -->
    <div class="mt-6">
      <h3 class="text-lg font-semibold mb-4">Class-wise Summary</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <div v-for="cls in classStats" :key="cls.id" class="card">
          <div class="card-body">
            <h4 class="font-medium text-gray-900">
              {{ cls.name }}{{ cls.section ? ` - ${cls.section}` : '' }}
            </h4>
            <div class="mt-2 space-y-1 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-600">Total Students:</span>
                <span class="font-medium">{{ cls.totalStudents }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Boys:</span>
                <span>{{ cls.boys }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Girls:</span>
                <span>{{ cls.girls }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Avg. Attendance:</span>
                <span>{{ cls.avgAttendance }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Import Modal -->
    <Modal v-model="showImportModal" title="Import Students" size="lg">
      <div class="space-y-4">
        <div class="bg-blue-50 p-4 rounded-lg">
          <p class="text-sm text-blue-800">
            Upload a CSV file with student information. The file should contain columns for:
            Name, Email, Phone, Class, Roll Number, Parent Name, Parent Phone
          </p>
        </div>
        
        <div>
          <label class="label">Select CSV File</label>
          <input type="file" accept=".csv" class="input" @change="handleFileSelect" />
        </div>
        
        <div v-if="importPreview.length > 0">
          <h4 class="font-medium mb-2">Preview (First 5 records)</h4>
          <div class="overflow-x-auto">
            <table class="min-w-full text-sm">
              <thead class="bg-gray-50">
                <tr>
                  <th v-for="header in importHeaders" :key="header" class="px-3 py-2 text-left">
                    {{ header }}
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y">
                <tr v-for="(row, index) in importPreview" :key="index">
                  <td v-for="header in importHeaders" :key="header" class="px-3 py-2">
                    {{ row[header] }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showImportModal = false" class="btn-secondary">
          Cancel
        </button>
        <button 
          @click="importStudents" 
          class="btn-primary"
          :disabled="!selectedFile"
        >
          Import Students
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
import { debounce } from '~/utils/helpers'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Students', to: '/students' }
]

const loading = ref(false)
const students = ref([])
const classes = ref([])
const classStats = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  search: '',
  classId: '',
  status: 'active',
  academicYear: '2024-25'
})

const showImportModal = ref(false)
const selectedFile = ref(null)
const importHeaders = ref([])
const importPreview = ref([])

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchStudents()
}, 300)

const fetchStudents = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...filters.value
    }
    
    const response = await $api.get('/api/students', { params })
    students.value = response.data.data
    pagination.value = response.data.pagination
    
    // Fetch additional data (attendance, fees) - would be done via separate API
    students.value = students.value.map(student => ({
      ...student,
      attendancePercentage: Math.floor(Math.random() * 30) + 70,
      feeStatus: ['paid', 'pending', 'overdue'][Math.floor(Math.random() * 3)]
    }))
  } catch (error) {
    showError('Failed to load students')
  } finally {
    loading.value = false
  }
}

const fetchClasses = async () => {
  try {
    const response = await $api.get('/api/classes')
    classes.value = response.data
    
    // Generate class stats (would come from API)
    classStats.value = classes.value.map(cls => ({
      ...cls,
      totalStudents: Math.floor(Math.random() * 30) + 20,
      boys: Math.floor(Math.random() * 15) + 10,
      girls: Math.floor(Math.random() * 15) + 10,
      avgAttendance: Math.floor(Math.random() * 15) + 85
    }))
  } catch (error) {
    console.error('Failed to load classes:', error)
  }
}

const changePage = (page) => {
  pagination.value.page = page
  fetchStudents()
}

const viewAttendance = (student) => {
  router.push(`/students/${student.id}/attendance`)
}

const viewFees = (student) => {
  router.push(`/students/${student.id}/fees`)
}

const getFeeStatusBadge = (status) => {
  const badges = {
    'paid': 'badge badge-green',
    'pending': 'badge badge-yellow',
    'overdue': 'badge badge-red'
  }
  return badges[status] || 'badge badge-gray'
}

const formatFeeStatus = (status) => {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (file) {
    selectedFile.value = file
    // Parse CSV preview (simplified - use proper CSV parser in production)
    const reader = new FileReader()
    reader.onload = (e) => {
      const lines = e.target.result.split('\n').filter(line => line.trim())
      if (lines.length > 0) {
        importHeaders.value = lines[0].split(',').map(h => h.trim())
        importPreview.value = lines.slice(1, 6).map(line => {
          const values = line.split(',').map(v => v.trim())
          return importHeaders.value.reduce((obj, header, index) => {
            obj[header] = values[index] || ''
            return obj
          }, {})
        })
      }
    }
    reader.readAsText(file)
  }
}

const importStudents = async () => {
  if (!selectedFile.value) return
  
  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)
    
    await $api.post('/api/students/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    showSuccess('Students imported successfully')
    showImportModal.value = false
    selectedFile.value = null
    importHeaders.value = []
    importPreview.value = []
    fetchStudents()
  } catch (error) {
    showError('Failed to import students')
  }
}

onMounted(() => {
  fetchStudents()
  fetchClasses()
})
</script>