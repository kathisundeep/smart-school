<template>
  <div>
    <PageHeader title="Homework" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="selectedChildId" class="input">
            <option value="">All Children</option>
            <option v-for="child in children" :key="child.studentId" :value="child.studentId">
              {{ child.student.user.name }}
            </option>
          </select>
          <select v-model="filterStatus" class="input">
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="submitted">Submitted</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </template>
    </PageHeader>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Homework</p>
              <p class="text-2xl font-bold">{{ homeworkStats.total }}</p>
            </div>
            <Icon name="mdi:book-open" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Pending</p>
              <p class="text-2xl font-bold text-yellow-600">{{ homeworkStats.pending }}</p>
            </div>
            <Icon name="mdi:clock-outline" class="text-3xl text-yellow-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Completed</p>
              <p class="text-2xl font-bold text-green-600">{{ homeworkStats.completed }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Overdue</p>
              <p class="text-2xl font-bold text-red-600">{{ homeworkStats.overdue }}</p>
            </div>
            <Icon name="mdi:alert-circle" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
    </div>

    <!-- Homework List -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Homework Assignments</h3>
            <div class="flex items-center space-x-2">
              <button @click="viewMode = 'list'" :class="viewMode === 'list' ? 'btn-primary' : 'btn-secondary'" class="btn-sm">
                <Icon name="mdi:view-list" />
              </button>
              <button @click="viewMode = 'grid'" :class="viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'" class="btn-sm">
                <Icon name="mdi:view-grid" />
              </button>
            </div>
          </div>
          <div class="card-body">
            <!-- List View -->
            <div v-if="viewMode === 'list'" class="space-y-4">
              <div 
                v-for="homework in filteredHomework" 
                :key="homework.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow"
                :class="getHomeworkCardClass(homework)"
              >
                <div class="flex justify-between items-start mb-3">
                  <div class="flex-1">
                    <div class="flex items-center space-x-2 mb-1">
                      <h4 class="font-semibold text-lg">{{ homework.title }}</h4>
                      <span :class="getStatusBadgeClass(homework.status)">
                        {{ homework.status }}
                      </span>
                    </div>
                    <p class="text-sm text-gray-600">
                      {{ homework.subject }} • {{ homework.teacher }} • {{ homework.childName }}
                    </p>
                  </div>
                  <div class="text-right">
                    <p class="text-sm text-gray-500">Due Date</p>
                    <p class="font-medium" :class="homework.isOverdue ? 'text-red-600' : ''">
                      {{ formatDate(homework.dueDate) }}
                    </p>
                  </div>
                </div>

                <div class="mb-3">
                  <p class="text-gray-700">{{ homework.description }}</p>
                </div>

                <!-- Attachments -->
                <div v-if="homework.attachments && homework.attachments.length > 0" class="mb-3">
                  <p class="text-sm font-medium text-gray-600 mb-2">Attachments:</p>
                  <div class="flex flex-wrap gap-2">
                    <a 
                      v-for="attachment in homework.attachments" 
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

                <!-- Submission Status -->
                <div v-if="homework.submission" class="bg-gray-50 rounded-lg p-3 mb-3">
                  <div class="flex justify-between items-center">
                    <div>
                      <p class="text-sm font-medium text-gray-600">Submitted on</p>
                      <p class="text-sm">{{ formatDate(homework.submission.submittedAt) }}</p>
                    </div>
                    <div v-if="homework.submission.grade" class="text-right">
                      <p class="text-sm font-medium text-gray-600">Grade</p>
                      <p class="text-lg font-bold" :class="getGradeColor(homework.submission.grade)">
                        {{ homework.submission.grade }}
                      </p>
                    </div>
                  </div>
                  <div v-if="homework.submission.feedback" class="mt-2">
                    <p class="text-sm font-medium text-gray-600">Teacher Feedback:</p>
                    <p class="text-sm text-gray-700">{{ homework.submission.feedback }}</p>
                  </div>
                </div>

                <!-- Actions -->
                <div class="flex justify-between items-center">
                  <button @click="viewHomeworkDetails(homework)" class="btn-secondary btn-sm">
                    <Icon name="mdi:eye" class="mr-2" />
                    View Details
                  </button>
                  <div v-if="homework.status === 'pending'" class="flex space-x-2">
                    <button @click="uploadSubmission(homework)" class="btn-primary btn-sm">
                      <Icon name="mdi:upload" class="mr-2" />
                      Upload Submission
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Grid View -->
            <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div 
                v-for="homework in filteredHomework" 
                :key="homework.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                :class="getHomeworkCardClass(homework)"
                @click="viewHomeworkDetails(homework)"
              >
                <div class="mb-3">
                  <div class="flex items-center justify-between mb-1">
                    <h4 class="font-semibold">{{ homework.title }}</h4>
                    <span :class="getStatusBadgeClass(homework.status)" class="text-xs">
                      {{ homework.status }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-600">{{ homework.subject }}</p>
                  <p class="text-xs text-gray-500">{{ homework.childName }}</p>
                </div>

                <p class="text-sm text-gray-700 mb-3 line-clamp-2">{{ homework.description }}</p>

                <div class="flex justify-between items-center text-sm">
                  <span class="text-gray-500">Due: {{ formatDate(homework.dueDate) }}</span>
                  <span v-if="homework.submission?.grade" class="font-medium" :class="getGradeColor(homework.submission.grade)">
                    Grade: {{ homework.submission.grade }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Empty State -->
            <div v-if="filteredHomework.length === 0" class="text-center py-12">
              <Icon name="mdi:book-open-blank-variant" class="text-6xl text-gray-400 mb-4" />
              <p class="text-gray-600">No homework found</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Calendar -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Homework Calendar</h3>
          </div>
          <div class="card-body">
            <div class="text-center text-gray-500">
              <p class="text-sm mb-4">Upcoming Due Dates</p>
              <div class="space-y-2">
                <div 
                  v-for="item in upcomingHomework" 
                  :key="item.id"
                  class="flex justify-between items-center p-2 bg-gray-50 rounded"
                >
                  <div class="text-left">
                    <p class="text-sm font-medium">{{ item.title }}</p>
                    <p class="text-xs text-gray-500">{{ item.subject }}</p>
                  </div>
                  <p class="text-sm text-gray-600">{{ formatDate(item.dueDate) }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Submission Tips -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Submission Tips</h3>
          </div>
          <div class="card-body">
            <ul class="space-y-2 text-sm">
              <li class="flex items-start">
                <Icon name="mdi:check" class="text-green-500 mr-2 mt-0.5" />
                <span>Submit homework before the due date</span>
              </li>
              <li class="flex items-start">
                <Icon name="mdi:check" class="text-green-500 mr-2 mt-0.5" />
                <span>Upload clear photos or scanned copies</span>
              </li>
              <li class="flex items-start">
                <Icon name="mdi:check" class="text-green-500 mr-2 mt-0.5" />
                <span>Include all required pages</span>
              </li>
              <li class="flex items-start">
                <Icon name="mdi:check" class="text-green-500 mr-2 mt-0.5" />
                <span>Check file size limits (max 10MB)</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Performance Summary -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Homework Performance</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span>Completion Rate</span>
                  <span class="font-medium">{{ homeworkStats.completionRate }}%</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    class="bg-green-500 h-2 rounded-full"
                    :style="{ width: `${homeworkStats.completionRate}%` }"
                  ></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span>On-Time Submission</span>
                  <span class="font-medium">{{ homeworkStats.onTimeRate }}%</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    class="bg-blue-500 h-2 rounded-full"
                    :style="{ width: `${homeworkStats.onTimeRate}%` }"
                  ></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span>Average Grade</span>
                  <span class="font-medium">{{ homeworkStats.averageGrade }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Upload Submission Modal -->
    <Modal v-model="showUploadModal" title="Upload Homework Submission" size="lg">
      <div v-if="selectedHomework" class="space-y-4">
        <div class="bg-gray-50 rounded-lg p-4">
          <h4 class="font-medium">{{ selectedHomework.title }}</h4>
          <p class="text-sm text-gray-600 mt-1">{{ selectedHomework.subject }} - Due: {{ formatDate(selectedHomework.dueDate) }}</p>
        </div>

        <div>
          <label class="label">Upload Files</label>
          <input 
            type="file" 
            @change="handleFileUpload"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            class="input"
          />
          <p class="text-xs text-gray-500 mt-1">Accepted formats: PDF, JPG, PNG, DOC, DOCX (Max 10MB per file)</p>
        </div>

        <div v-if="uploadedFiles.length > 0">
          <label class="label">Selected Files</label>
          <div class="space-y-2">
            <div 
              v-for="(file, index) in uploadedFiles" 
              :key="index"
              class="flex items-center justify-between p-2 bg-gray-50 rounded"
            >
              <span class="text-sm">{{ file.name }}</span>
              <button @click="removeFile(index)" class="text-red-600 hover:text-red-800">
                <Icon name="mdi:close" />
              </button>
            </div>
          </div>
        </div>

        <div>
          <label class="label">Comments (Optional)</label>
          <textarea 
            v-model="submissionComments"
            rows="3"
            class="input"
            placeholder="Add any comments about your submission..."
          ></textarea>
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showUploadModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="submitHomework" class="btn-primary" :disabled="uploadedFiles.length === 0">
          Submit Homework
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
  { label: 'Homework', to: '/parent/homework' }
]

const loading = ref(false)
const children = ref([])
const homework = ref([])
const selectedChildId = ref('')
const filterStatus = ref('all')
const viewMode = ref('list')

const showUploadModal = ref(false)
const selectedHomework = ref(null)
const uploadedFiles = ref([])
const submissionComments = ref('')

const homeworkStats = ref({
  total: 0,
  pending: 0,
  completed: 0,
  overdue: 0,
  completionRate: 0,
  onTimeRate: 0,
  averageGrade: 'B+'
})

const upcomingHomework = ref([])

// Filtered homework
const filteredHomework = computed(() => {
  return homework.value.filter(h => {
    const matchesChild = !selectedChildId.value || h.studentId === selectedChildId.value
    const matchesStatus = filterStatus.value === 'all' || h.status === filterStatus.value
    return matchesChild && matchesStatus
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

// Fetch homework
const fetchHomework = async () => {
  loading.value = true
  try {
    const params = {}
    if (selectedChildId.value) {
      params.studentId = selectedChildId.value
    }
    
    const response = await $api.get('/api/parent/homework', { params })
    homework.value = response.data.homework
    homeworkStats.value = response.data.stats
    upcomingHomework.value = response.data.upcoming
  } catch (error) {
    showError('Failed to load homework data')
  } finally {
    loading.value = false
  }
}

// Get homework card class
const getHomeworkCardClass = (homework) => {
  if (homework.status === 'overdue') return 'border-red-300 bg-red-50'
  if (homework.status === 'pending' && homework.daysUntilDue <= 2) return 'border-yellow-300 bg-yellow-50'
  return ''
}

// Get status badge class
const getStatusBadgeClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    submitted: 'badge badge-blue',
    completed: 'badge badge-green',
    overdue: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

// Get grade color
const getGradeColor = (grade) => {
  const gradeValue = grade?.charAt(0)
  if (gradeValue === 'A') return 'text-green-600'
  if (gradeValue === 'B') return 'text-blue-600'
  if (gradeValue === 'C') return 'text-yellow-600'
  return 'text-red-600'
}

// View homework details
const viewHomeworkDetails = (homework) => {
  router.push(`/parent/homework/${homework.id}`)
}

// Upload submission
const uploadSubmission = (homework) => {
  selectedHomework.value = homework
  uploadedFiles.value = []
  submissionComments.value = ''
  showUploadModal.value = true
}

// Handle file upload
const handleFileUpload = (event) => {
  const files = Array.from(event.target.files)
  uploadedFiles.value = [...uploadedFiles.value, ...files]
}

// Remove file
const removeFile = (index) => {
  uploadedFiles.value.splice(index, 1)
}

// Submit homework
const submitHomework = async () => {
  try {
    const formData = new FormData()
    formData.append('homeworkId', selectedHomework.value.id)
    formData.append('comments', submissionComments.value)
    
    uploadedFiles.value.forEach(file => {
      formData.append('files', file)
    })
    
    await $api.post('/api/parent/homework/submit', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    showSuccess('Homework submitted successfully')
    showUploadModal.value = false
    fetchHomework()
  } catch (error) {
    showError('Failed to submit homework')
  }
}

onMounted(() => {
  fetchChildren()
  fetchHomework()
})
</script>