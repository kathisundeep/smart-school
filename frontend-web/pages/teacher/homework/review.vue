<template>
  <div>
    <PageHeader title="Review Homework Submissions" :breadcrumbs="breadcrumbs" />

    <!-- Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Select
          v-model="filters.class"
          placeholder="All Classes"
          :options="classOptions"
          @change="fetchSubmissions"
        />
        <Select
          v-model="filters.subject"
          placeholder="All Subjects"
          :options="subjectOptions"
          @change="fetchSubmissions"
        />
        <Select
          v-model="filters.status"
          placeholder="All Status"
          :options="[
            { value: 'pending', label: 'Pending Review' },
            { value: 'reviewed', label: 'Reviewed' },
            { value: 'late', label: 'Late Submissions' }
          ]"
          @change="fetchSubmissions"
        />
        <Input
          v-model="filters.dateFrom"
          type="date"
          placeholder="From Date"
          @change="fetchSubmissions"
        />
        <Input
          v-model="filters.dateTo"
          type="date"
          placeholder="To Date"
          @change="fetchSubmissions"
        />
      </div>
    </Card>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Total Submissions</p>
          <p class="text-2xl font-bold">{{ stats.total }}</p>
        </div>
      </Card>
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Pending Review</p>
          <p class="text-2xl font-bold text-orange-600">{{ stats.pending }}</p>
        </div>
      </Card>
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Reviewed</p>
          <p class="text-2xl font-bold text-green-600">{{ stats.reviewed }}</p>
        </div>
      </Card>
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Average Grade</p>
          <p class="text-2xl font-bold text-blue-600">{{ stats.averageGrade }}%</p>
        </div>
      </Card>
    </div>

    <!-- Homework List -->
    <div class="space-y-6">
      <Card v-for="homework in homeworkList" :key="homework.id">
        <div class="flex items-start justify-between mb-4">
          <div>
            <h3 class="text-lg font-semibold">{{ homework.title }}</h3>
            <div class="flex items-center space-x-4 mt-1 text-sm text-gray-600">
              <span>{{ homework.class }} - {{ homework.section }}</span>
              <span>{{ homework.subject }}</span>
              <span>Due: {{ formatDate(homework.dueDate) }}</span>
            </div>
          </div>
          <Badge :variant="homework.allReviewed ? 'success' : 'warning'">
            {{ homework.reviewedCount }}/{{ homework.totalSubmissions }} Reviewed
          </Badge>
        </div>

        <!-- Submissions Table -->
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted On</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grade</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Files</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="submission in homework.submissions" :key="submission.id" class="hover:bg-gray-50">
                <td class="px-4 py-3">
                  <div class="flex items-center">
                    <img
                      :src="submission.student.avatar || '/default-profile.png'"
                      :alt="submission.student.name"
                      class="h-8 w-8 rounded-full mr-3"
                    />
                    <div>
                      <p class="font-medium">{{ submission.student.name }}</p>
                      <p class="text-xs text-gray-500">{{ submission.student.rollNumber }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-3 text-sm">
                  {{ formatDate(submission.submittedAt) }}
                  <span v-if="submission.isLate" class="text-red-600 text-xs block">
                    ({{ submission.lateDays }} days late)
                  </span>
                </td>
                <td class="px-4 py-3">
                  <Badge :variant="getStatusVariant(submission.status)">
                    {{ submission.status }}
                  </Badge>
                </td>
                <td class="px-4 py-3">
                  <div v-if="submission.grade !== null">
                    <span class="font-medium">{{ submission.grade }}/100</span>
                    <span class="text-xs text-gray-500 block">{{ getGradeLabel(submission.grade) }}</span>
                  </div>
                  <span v-else class="text-gray-400">-</span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex items-center space-x-1">
                    <button
                      v-for="(file, index) in submission.files"
                      :key="index"
                      @click="downloadFile(file)"
                      class="text-blue-600 hover:text-blue-800"
                      :title="file.name"
                    >
                      <Icon :name="getFileIcon(file.type)" />
                    </button>
                  </div>
                </td>
                <td class="px-4 py-3">
                  <div class="flex space-x-2">
                    <button
                      @click="reviewSubmission(submission)"
                      class="text-blue-600 hover:text-blue-800"
                      title="Review"
                    >
                      <Icon name="mdi:eye" />
                    </button>
                    <button
                      v-if="!submission.grade"
                      @click="quickGrade(submission)"
                      class="text-green-600 hover:text-green-800"
                      title="Quick Grade"
                    >
                      <Icon name="mdi:check-circle" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Bulk Actions -->
        <div v-if="homework.submissions.some(s => !s.grade)" class="mt-4 pt-4 border-t flex justify-end">
          <Button variant="outline" size="sm" @click="gradeAll(homework)">
            Grade All Pending
          </Button>
        </div>
      </Card>
    </div>

    <!-- Review Modal -->
    <Modal v-model:show="showReviewModal" title="Review Submission" size="xl">
      <div v-if="selectedSubmission" class="space-y-6">
        <!-- Student Info -->
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <img
              :src="selectedSubmission.student.avatar || '/default-profile.png'"
              :alt="selectedSubmission.student.name"
              class="h-12 w-12 rounded-full mr-4"
            />
            <div>
              <p class="font-semibold">{{ selectedSubmission.student.name }}</p>
              <p class="text-sm text-gray-600">Roll No: {{ selectedSubmission.student.rollNumber }}</p>
            </div>
          </div>
          <div class="text-right">
            <p class="text-sm text-gray-600">Submitted on</p>
            <p class="font-medium">{{ formatDate(selectedSubmission.submittedAt) }}</p>
          </div>
        </div>

        <!-- Submission Content -->
        <div>
          <h4 class="font-medium mb-2">Submission</h4>
          <div class="bg-gray-50 rounded-lg p-4">
            <p class="text-sm whitespace-pre-wrap">{{ selectedSubmission.content }}</p>
          </div>
        </div>

        <!-- Attachments -->
        <div v-if="selectedSubmission.files.length > 0">
          <h4 class="font-medium mb-2">Attachments</h4>
          <div class="grid grid-cols-2 gap-3">
            <div
              v-for="(file, index) in selectedSubmission.files"
              :key="index"
              class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
              @click="downloadFile(file)"
            >
              <Icon :name="getFileIcon(file.type)" class="h-8 w-8 text-gray-400 mr-3" />
              <div class="flex-1">
                <p class="text-sm font-medium">{{ file.name }}</p>
                <p class="text-xs text-gray-500">{{ formatFileSize(file.size) }}</p>
              </div>
              <Icon name="mdi:download" class="text-gray-400" />
            </div>
          </div>
        </div>

        <!-- Grading Section -->
        <div>
          <h4 class="font-medium mb-3">Grade & Feedback</h4>
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <Input
                v-model.number="reviewForm.grade"
                type="number"
                label="Grade (out of 100)"
                min="0"
                max="100"
                required
              />
              <Select
                v-model="reviewForm.status"
                label="Status"
                :options="[
                  { value: 'excellent', label: 'Excellent' },
                  { value: 'good', label: 'Good' },
                  { value: 'satisfactory', label: 'Satisfactory' },
                  { value: 'needs_improvement', label: 'Needs Improvement' }
                ]"
              />
            </div>
            <Textarea
              v-model="reviewForm.feedback"
              label="Feedback"
              placeholder="Provide constructive feedback..."
              rows="4"
            />
          </div>
        </div>

        <!-- Actions -->
        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeReviewModal">Cancel</Button>
          <Button variant="primary" @click="submitReview" :loading="submittingReview">
            Submit Review
          </Button>
        </div>
      </div>
    </Modal>

    <!-- Quick Grade Modal -->
    <Modal v-model:show="showQuickGradeModal" title="Quick Grade" size="sm">
      <form @submit.prevent="submitQuickGrade" class="space-y-4">
        <Input
          v-model.number="quickGradeForm.grade"
          type="number"
          label="Grade (out of 100)"
          min="0"
          max="100"
          required
          autofocus
        />
        <div class="flex justify-end space-x-3">
          <Button variant="ghost" @click="showQuickGradeModal = false">Cancel</Button>
          <Button type="submit" variant="primary">Save Grade</Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Homework', to: '/teacher/homework' },
  { label: 'Review Submissions', to: '/teacher/homework/review' }
]

const showReviewModal = ref(false)
const showQuickGradeModal = ref(false)
const selectedSubmission = ref<any>(null)
const submittingReview = ref(false)

const filters = reactive({
  class: '',
  subject: '',
  status: '',
  dateFrom: '',
  dateTo: ''
})

const reviewForm = reactive({
  grade: null as number | null,
  status: '',
  feedback: ''
})

const quickGradeForm = reactive({
  grade: null as number | null
})

const stats = ref({
  total: 145,
  pending: 32,
  reviewed: 113,
  averageGrade: 78
})

// Mock data
const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const subjectOptions = [
  { value: '1', label: 'Mathematics' },
  { value: '2', label: 'Science' },
  { value: '3', label: 'English' }
]

const homeworkList = ref([
  {
    id: 1,
    title: 'Chapter 5 - Quadratic Equations',
    class: 'Grade 10',
    section: 'A',
    subject: 'Mathematics',
    dueDate: new Date('2024-01-20'),
    totalSubmissions: 38,
    reviewedCount: 32,
    allReviewed: false,
    submissions: [
      {
        id: 1,
        student: { id: 1, name: 'John Doe', rollNumber: 'R001' },
        submittedAt: new Date('2024-01-19T20:30:00'),
        isLate: false,
        status: 'reviewed',
        grade: 85,
        files: [
          { name: 'homework_john.pdf', type: 'application/pdf', size: 1024000 }
        ],
        content: 'My homework submission for Chapter 5...'
      },
      {
        id: 2,
        student: { id: 2, name: 'Jane Smith', rollNumber: 'R002' },
        submittedAt: new Date('2024-01-21T10:15:00'),
        isLate: true,
        lateDays: 1,
        status: 'pending',
        grade: null,
        files: [
          { name: 'solution.docx', type: 'application/word', size: 2048000 }
        ],
        content: 'Solutions to all problems...'
      }
    ]
  }
])

const fetchSubmissions = () => {
  showInfo('Fetching submissions...')
}

const reviewSubmission = (submission: any) => {
  selectedSubmission.value = submission
  if (submission.grade) {
    reviewForm.grade = submission.grade
    reviewForm.status = submission.status
    reviewForm.feedback = submission.feedback || ''
  } else {
    reviewForm.grade = null
    reviewForm.status = ''
    reviewForm.feedback = ''
  }
  showReviewModal.value = true
}

const quickGrade = (submission: any) => {
  selectedSubmission.value = submission
  quickGradeForm.grade = null
  showQuickGradeModal.value = true
}

const submitReview = async () => {
  if (!reviewForm.grade) {
    showError('Please enter a grade')
    return
  }

  submittingReview.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    selectedSubmission.value.grade = reviewForm.grade
    selectedSubmission.value.status = 'reviewed'
    
    showSuccess('Review submitted successfully')
    closeReviewModal()
  } catch (error) {
    showError('Failed to submit review')
  } finally {
    submittingReview.value = false
  }
}

const submitQuickGrade = async () => {
  if (!quickGradeForm.grade) return

  try {
    await new Promise(resolve => setTimeout(resolve, 500))
    
    selectedSubmission.value.grade = quickGradeForm.grade
    selectedSubmission.value.status = 'reviewed'
    
    showSuccess('Grade saved successfully')
    showQuickGradeModal.value = false
  } catch (error) {
    showError('Failed to save grade')
  }
}

const gradeAll = (homework: any) => {
  showInfo('Bulk grading feature coming soon')
}

const downloadFile = (file: any) => {
  showInfo(`Downloading ${file.name}...`)
}

const closeReviewModal = () => {
  showReviewModal.value = false
  selectedSubmission.value = null
  reviewForm.grade = null
  reviewForm.status = ''
  reviewForm.feedback = ''
}

const getStatusVariant = (status: string) => {
  const variants: Record<string, string> = {
    pending: 'warning',
    reviewed: 'success',
    late: 'danger'
  }
  return variants[status] || 'secondary'
}

const getGradeLabel = (grade: number) => {
  if (grade >= 90) return 'Excellent'
  if (grade >= 80) return 'Very Good'
  if (grade >= 70) return 'Good'
  if (grade >= 60) return 'Satisfactory'
  return 'Needs Improvement'
}

const getFileIcon = (type: string) => {
  if (type.includes('pdf')) return 'mdi:file-pdf'
  if (type.includes('word') || type.includes('doc')) return 'mdi:file-word'
  if (type.includes('excel') || type.includes('sheet')) return 'mdi:file-excel'
  if (type.includes('powerpoint') || type.includes('presentation')) return 'mdi:file-powerpoint'
  if (type.includes('image')) return 'mdi:file-image'
  return 'mdi:file'
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
</script>