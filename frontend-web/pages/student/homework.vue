<template>
  <div>
    <PageHeader title="My Homework" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="filterSubject" class="input">
            <option value="">All Subjects</option>
            <option v-for="subject in subjects" :key="subject" :value="subject">
              {{ subject }}
            </option>
          </select>
          <select v-model="filterStatus" class="input">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="submitted">Submitted</option>
            <option value="graded">Graded</option>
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
              <p class="text-sm text-gray-600">Total Assignments</p>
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
              <p class="text-sm text-gray-600">Due Today</p>
              <p class="text-2xl font-bold text-orange-600">{{ homeworkStats.dueToday }}</p>
            </div>
            <Icon name="mdi:clock-alert" class="text-3xl text-orange-500" />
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

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Homework List -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Assignments</h3>
          </div>
          <div class="card-body">
            <div v-if="filteredHomework.length > 0" class="space-y-4">
              <div 
                v-for="homework in filteredHomework" 
                :key="homework.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow"
                :class="getHomeworkCardClass(homework)"
              >
                <div class="flex justify-between items-start mb-3">
                  <div>
                    <div class="flex items-center space-x-2 mb-1">
                      <h4 class="font-semibold text-lg">{{ homework.title }}</h4>
                      <span :class="getStatusBadgeClass(homework.status)">
                        {{ homework.status }}
                      </span>
                    </div>
                    <p class="text-gray-600">{{ homework.subject }} • {{ homework.teacher }}</p>
                  </div>
                  <div class="text-right">
                    <p class="text-sm text-gray-500">Due Date</p>
                    <p class="font-medium" :class="homework.isOverdue ? 'text-red-600' : ''">
                      {{ formatDate(homework.dueDate) }}
                    </p>
                    <p class="text-xs text-gray-500">{{ getTimeRemaining(homework.dueDate) }}</p>
                  </div>
                </div>

                <div class="mb-3">
                  <p class="text-gray-700">{{ homework.description }}</p>
                </div>

                <!-- Instructions -->
                <div v-if="homework.instructions" class="mb-3 p-3 bg-blue-50 rounded">
                  <p class="text-sm font-medium text-blue-900 mb-1">Instructions:</p>
                  <p class="text-sm text-blue-800">{{ homework.instructions }}</p>
                </div>

                <!-- Resources -->
                <div v-if="homework.resources && homework.resources.length > 0" class="mb-3">
                  <p class="text-sm font-medium text-gray-600 mb-2">Resources:</p>
                  <div class="flex flex-wrap gap-2">
                    <a 
                      v-for="resource in homework.resources" 
                      :key="resource.id"
                      :href="resource.url"
                      target="_blank"
                      class="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm bg-blue-50 px-2 py-1 rounded"
                    >
                      <Icon name="mdi:paperclip" />
                      <span>{{ resource.name }}</span>
                    </a>
                  </div>
                </div>

                <!-- Submission -->
                <div v-if="homework.submission" class="bg-gray-50 rounded p-3 mb-3">
                  <div class="flex justify-between items-center mb-2">
                    <p class="text-sm font-medium text-gray-600">My Submission</p>
                    <p class="text-xs text-gray-500">
                      Submitted: {{ formatDate(homework.submission.submittedAt) }}
                    </p>
                  </div>
                  
                  <div v-if="homework.submission.files && homework.submission.files.length > 0" class="mb-2">
                    <div class="flex flex-wrap gap-2">
                      <a 
                        v-for="file in homework.submission.files" 
                        :key="file.id"
                        :href="file.url"
                        target="_blank"
                        class="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm"
                      >
                        <Icon name="mdi:file" />
                        <span>{{ file.name }}</span>
                      </a>
                    </div>
                  </div>

                  <div v-if="homework.submission.comments" class="text-sm text-gray-700">
                    <p class="font-medium">Comments:</p>
                    <p>{{ homework.submission.comments }}</p>
                  </div>

                  <!-- Grade and Feedback -->
                  <div v-if="homework.submission.grade" class="mt-3 pt-3 border-t flex justify-between items-start">
                    <div>
                      <p class="text-sm font-medium text-gray-600">Teacher Feedback:</p>
                      <p class="text-sm text-gray-700">{{ homework.submission.feedback }}</p>
                    </div>
                    <div class="text-right">
                      <p class="text-sm text-gray-600">Grade</p>
                      <p class="text-xl font-bold" :class="getGradeColor(homework.submission.grade)">
                        {{ homework.submission.grade }}
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Actions -->
                <div class="flex justify-between items-center">
                  <button @click="viewHomeworkDetails(homework)" class="btn-secondary btn-sm">
                    <Icon name="mdi:eye" class="mr-2" />
                    View Details
                  </button>
                  <div class="flex space-x-2">
                    <button 
                      v-if="homework.status === 'pending'"
                      @click="submitHomework(homework)"
                      class="btn-primary btn-sm"
                    >
                      <Icon name="mdi:upload" class="mr-2" />
                      Submit
                    </button>
                    <button 
                      v-if="homework.status === 'submitted' && homework.canResubmit"
                      @click="resubmitHomework(homework)"
                      class="btn-secondary btn-sm"
                    >
                      <Icon name="mdi:refresh" class="mr-2" />
                      Resubmit
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="text-center py-12">
              <Icon name="mdi:book-open-blank-variant" class="text-6xl text-gray-400 mb-4" />
              <p class="text-gray-600">No homework found</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Upcoming Deadlines -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Upcoming Deadlines</h3>
          </div>
          <div class="card-body">
            <div v-if="upcomingDeadlines.length > 0" class="space-y-3">
              <div 
                v-for="deadline in upcomingDeadlines" 
                :key="deadline.id"
                class="p-3 rounded"
                :class="deadline.priority === 'high' ? 'bg-red-50' : 'bg-yellow-50'"
              >
                <div class="flex justify-between items-start">
                  <div>
                    <p class="font-medium text-sm">{{ deadline.title }}</p>
                    <p class="text-xs text-gray-600">{{ deadline.subject }}</p>
                  </div>
                  <p class="text-xs" :class="deadline.priority === 'high' ? 'text-red-600' : 'text-yellow-600'">
                    {{ getTimeRemaining(deadline.dueDate) }}
                  </p>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-8 text-gray-500 text-sm">
              All caught up!
            </div>
          </div>
        </div>

        <!-- Performance Overview -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Performance Overview</h3>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span>On-time Submission</span>
                  <span class="font-medium">{{ performance.onTimeRate }}%</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    class="bg-blue-500 h-2 rounded-full"
                    :style="{ width: `${performance.onTimeRate}%` }"
                  ></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span>Completion Rate</span>
                  <span class="font-medium">{{ performance.completionRate }}%</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    class="bg-green-500 h-2 rounded-full"
                    :style="{ width: `${performance.completionRate}%` }"
                  ></div>
                </div>
              </div>

              <div>
                <div class="flex justify-between text-sm mb-1">
                  <span>Average Grade</span>
                  <span class="font-medium text-lg">{{ performance.averageGrade }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Subject Performance -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Subject Performance</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="subject in subjectPerformance" :key="subject.name" class="flex justify-between items-center">
                <div>
                  <p class="font-medium text-sm">{{ subject.name }}</p>
                  <p class="text-xs text-gray-600">{{ subject.submitted }}/{{ subject.total }} submitted</p>
                </div>
                <div class="text-right">
                  <p class="font-medium" :class="getGradeColor(subject.averageGrade)">
                    {{ subject.averageGrade }}
                  </p>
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
            <button @click="viewCalendar" class="btn-secondary w-full justify-start">
              <Icon name="mdi:calendar" class="mr-2" />
              View Assignment Calendar
            </button>
            <button @click="downloadHomeworkGuide" class="btn-secondary w-full justify-start">
              <Icon name="mdi:download" class="mr-2" />
              Download Study Guide
            </button>
            <button @click="requestExtension" class="btn-secondary w-full justify-start">
              <Icon name="mdi:clock-plus" class="mr-2" />
              Request Extension
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Submit Homework Modal -->
    <Modal v-model="showSubmissionModal" title="Submit Homework" size="lg">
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

        <div v-if="submissionFiles.length > 0">
          <label class="label">Selected Files</label>
          <div class="space-y-2">
            <div 
              v-for="(file, index) in submissionFiles" 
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
        <button @click="showSubmissionModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="confirmSubmission" class="btn-primary" :disabled="submissionFiles.length === 0">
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
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'My Homework', to: '/student/homework' }
]

const homework = ref([])
const subjects = ref([])
const filterSubject = ref('')
const filterStatus = ref('')
const upcomingDeadlines = ref([])

const showSubmissionModal = ref(false)
const selectedHomework = ref(null)
const submissionFiles = ref([])
const submissionComments = ref('')

const homeworkStats = ref({
  total: 24,
  dueToday: 3,
  completed: 18,
  overdue: 1
})

const performance = ref({
  onTimeRate: 85,
  completionRate: 92,
  averageGrade: 'B+'
})

const subjectPerformance = ref([
  { name: 'Mathematics', submitted: 8, total: 9, averageGrade: 'A-' },
  { name: 'Science', submitted: 7, total: 8, averageGrade: 'B+' },
  { name: 'English', submitted: 6, total: 6, averageGrade: 'A' },
  { name: 'History', submitted: 5, total: 6, averageGrade: 'B' }
])

// Filtered homework
const filteredHomework = computed(() => {
  return homework.value.filter(h => {
    const matchesSubject = !filterSubject.value || h.subject === filterSubject.value
    const matchesStatus = !filterStatus.value || h.status === filterStatus.value
    return matchesSubject && matchesStatus
  })
})

// Get homework card class
const getHomeworkCardClass = (homework) => {
  if (homework.status === 'overdue') return 'border-red-300 bg-red-50'
  if (homework.isUrgent) return 'border-orange-300 bg-orange-50'
  return ''
}

// Get status badge class
const getStatusBadgeClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    submitted: 'badge badge-blue',
    graded: 'badge badge-green',
    overdue: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

// Get grade color
const getGradeColor = (grade) => {
  if (!grade) return 'text-gray-400'
  const gradeValue = grade.charAt(0)
  if (gradeValue === 'A') return 'text-green-600'
  if (gradeValue === 'B') return 'text-blue-600'
  if (gradeValue === 'C') return 'text-yellow-600'
  return 'text-red-600'
}

// Get time remaining
const getTimeRemaining = (dueDate) => {
  const due = new Date(dueDate)
  const now = new Date()
  const diff = due - now
  
  if (diff < 0) return 'Overdue'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  
  if (days > 0) {
    return `${days} day${days > 1 ? 's' : ''} left`
  } else if (hours > 0) {
    return `${hours} hour${hours > 1 ? 's' : ''} left`
  } else {
    return 'Due soon'
  }
}

// View homework details
const viewHomeworkDetails = (homework) => {
  router.push(`/student/homework/${homework.id}`)
}

// Submit homework
const submitHomework = (homework) => {
  selectedHomework.value = homework
  submissionFiles.value = []
  submissionComments.value = ''
  showSubmissionModal.value = true
}

// Resubmit homework
const resubmitHomework = (homework) => {
  selectedHomework.value = homework
  submissionFiles.value = []
  submissionComments.value = homework.submission?.comments || ''
  showSubmissionModal.value = true
}

// Handle file upload
const handleFileUpload = (event) => {
  const files = Array.from(event.target.files)
  submissionFiles.value = [...submissionFiles.value, ...files]
}

// Remove file
const removeFile = (index) => {
  submissionFiles.value.splice(index, 1)
}

// Confirm submission
const confirmSubmission = async () => {
  if (submissionFiles.value.length === 0) {
    showError('Please select at least one file to submit')
    return
  }
  
  try {
    const formData = new FormData()
    formData.append('homeworkId', selectedHomework.value.id)
    formData.append('comments', submissionComments.value)
    
    submissionFiles.value.forEach(file => {
      formData.append('files', file)
    })
    
    await $api.post('/api/student/homework/submit', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    showSuccess('Homework submitted successfully')
    showSubmissionModal.value = false
    fetchHomework()
  } catch (error) {
    showError('Failed to submit homework')
  }
}

// Quick actions
const viewCalendar = () => {
  router.push('/student/timetable?view=homework')
}

const downloadHomeworkGuide = () => {
  showSuccess('Downloading study guide...')
}

const requestExtension = () => {
  router.push('/student/requests/extension')
}

// Fetch homework data
const fetchHomework = async () => {
  try {
    const response = await $api.get('/api/student/homework')
    homework.value = response.data.homework || []
    upcomingDeadlines.value = response.data.upcomingDeadlines || []
    
    // Extract unique subjects
    subjects.value = [...new Set(homework.value.map(h => h.subject))]
  } catch (error) {
    showError('Failed to load homework')
  }
}

onMounted(() => {
  // Mock data
  homework.value = [
    {
      id: 1,
      title: 'Algebra Problem Set 5',
      subject: 'Mathematics',
      teacher: 'Mr. John Smith',
      dueDate: '2024-12-25',
      status: 'pending',
      description: 'Complete problems 1-20 from chapter 5 of the textbook.',
      instructions: 'Show all work clearly. Use proper mathematical notation.',
      isOverdue: false,
      isUrgent: true,
      resources: [
        { id: 1, name: 'Chapter 5 Examples', url: '#' },
        { id: 2, name: 'Formula Sheet', url: '#' }
      ]
    },
    {
      id: 2,
      title: 'Essay on Photosynthesis',
      subject: 'Science',
      teacher: 'Dr. Emily Brown',
      dueDate: '2024-12-26',
      status: 'submitted',
      description: 'Write a 500-word essay explaining the process of photosynthesis.',
      instructions: 'Include diagrams and cite at least 3 sources.',
      isOverdue: false,
      isUrgent: false,
      submission: {
        submittedAt: '2024-12-22',
        files: [
          { id: 1, name: 'photosynthesis_essay.pdf', url: '#' }
        ],
        comments: 'Included additional research on light-dependent reactions.'
      },
      resources: []
    },
    {
      id: 3,
      title: 'Shakespeare Analysis',
      subject: 'English',
      teacher: 'Ms. Lisa Davis',
      dueDate: '2024-12-28',
      status: 'graded',
      description: 'Analyze the themes in Act 1 of Macbeth.',
      instructions: 'Focus on the themes of ambition and supernatural elements.',
      isOverdue: false,
      isUrgent: false,
      submission: {
        submittedAt: '2024-12-18',
        files: [
          { id: 1, name: 'macbeth_analysis.docx', url: '#' }
        ],
        comments: 'Excellent analysis of the supernatural themes.',
        grade: 'A-',
        feedback: 'Great work! Your analysis of the witches\' influence was particularly insightful.'
      },
      resources: [
        { id: 1, name: 'Macbeth Act 1 Text', url: '#' }
      ]
    }
  ]
  
  upcomingDeadlines.value = [
    {
      id: 1,
      title: 'Algebra Problem Set 5',
      subject: 'Mathematics',
      dueDate: '2024-12-25',
      priority: 'high'
    },
    {
      id: 2,
      title: 'History Timeline Project',
      subject: 'History',
      dueDate: '2024-12-27',
      priority: 'medium'
    }
  ]
  
  subjects.value = ['Mathematics', 'Science', 'English', 'History']
  
  fetchHomework()
})
</script>