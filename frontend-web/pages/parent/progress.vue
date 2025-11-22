<template>
  <div>
    <PageHeader title="Academic Progress" :breadcrumbs="breadcrumbs">
      <template #actions>
        <select v-model="selectedChildId" class="input" @change="fetchProgress">
          <option v-for="child in children" :key="child.studentId" :value="child.studentId">
            {{ child.student.user.name }}
          </option>
        </select>
      </template>
    </PageHeader>

    <div v-if="selectedChild">
      <!-- Overall Performance -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Overall Grade</p>
                <p class="text-2xl font-bold">{{ overallGrade }}</p>
              </div>
              <Icon name="mdi:trophy" class="text-3xl text-yellow-500" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Class Rank</p>
                <p class="text-2xl font-bold">#{{ classRank }}</p>
              </div>
              <Icon name="mdi:medal" class="text-3xl text-orange-500" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Subjects</p>
                <p class="text-2xl font-bold">{{ subjects.length }}</p>
              </div>
              <Icon name="mdi:book-open" class="text-3xl text-blue-500" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600">Avg Score</p>
                <p class="text-2xl font-bold">{{ averageScore }}%</p>
              </div>
              <Icon name="mdi:chart-line" class="text-3xl text-green-500" />
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Subject Performance -->
        <div class="lg:col-span-2">
          <div class="card">
            <div class="card-header flex justify-between items-center">
              <h3 class="text-lg font-semibold">Subject Performance</h3>
              <select v-model="selectedTerm" class="input input-sm">
                <option value="all">All Terms</option>
                <option value="term1">Term 1</option>
                <option value="term2">Term 2</option>
                <option value="term3">Term 3</option>
              </select>
            </div>
            <div class="card-body">
              <div class="space-y-4">
                <div v-for="subject in subjects" :key="subject.id" class="border-b pb-4 last:border-0">
                  <div class="flex justify-between items-start mb-2">
                    <div>
                      <h4 class="font-medium">{{ subject.name }}</h4>
                      <p class="text-sm text-gray-600">Teacher: {{ subject.teacher }}</p>
                    </div>
                    <div class="text-right">
                      <p class="text-2xl font-bold" :class="getGradeColor(subject.grade)">
                        {{ subject.grade }}
                      </p>
                      <p class="text-sm text-gray-600">{{ subject.percentage }}%</p>
                    </div>
                  </div>
                  
                  <!-- Progress Bar -->
                  <div class="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      class="h-2 rounded-full transition-all"
                      :class="getProgressBarColor(subject.percentage)"
                      :style="{ width: `${subject.percentage}%` }"
                    ></div>
                  </div>
                  
                  <!-- Recent Assessments -->
                  <div class="mt-3 flex flex-wrap gap-2">
                    <div 
                      v-for="assessment in subject.recentAssessments" 
                      :key="assessment.id"
                      class="text-xs bg-gray-100 px-2 py-1 rounded"
                    >
                      {{ assessment.type }}: {{ assessment.score }}/{{ assessment.maxScore }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Exam Results -->
          <div class="card mt-6">
            <div class="card-header">
              <h3 class="text-lg font-semibold">Exam Results</h3>
            </div>
            <div class="card-body">
              <div class="overflow-x-auto">
                <table class="table">
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Date</th>
                      <th>Total Marks</th>
                      <th>Obtained</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="exam in examResults" :key="exam.id">
                      <td>{{ exam.name }}</td>
                      <td>{{ formatDate(exam.date) }}</td>
                      <td>{{ exam.totalMarks }}</td>
                      <td>{{ exam.obtainedMarks }}</td>
                      <td>{{ exam.percentage }}%</td>
                      <td>
                        <span :class="getGradeColor(exam.grade)">{{ exam.grade }}</span>
                      </td>
                      <td>
                        <button @click="viewExamDetails(exam)" class="text-blue-600 hover:text-blue-800">
                          View Details
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Sidebar -->
        <div class="space-y-6">
          <!-- Performance Trend -->
          <div class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">Performance Trend</h3>
            </div>
            <div class="card-body">
              <div class="h-48 flex items-center justify-center text-gray-500">
                <canvas ref="trendChart"></canvas>
              </div>
            </div>
          </div>

          <!-- Strengths & Improvements -->
          <div class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">Analysis</h3>
            </div>
            <div class="card-body space-y-4">
              <div>
                <h4 class="font-medium text-green-600 mb-2">Strengths</h4>
                <ul class="space-y-1">
                  <li v-for="strength in strengths" :key="strength" class="text-sm flex items-start">
                    <Icon name="mdi:check" class="text-green-500 mr-2 mt-0.5" />
                    {{ strength }}
                  </li>
                </ul>
              </div>
              
              <div>
                <h4 class="font-medium text-red-600 mb-2">Areas for Improvement</h4>
                <ul class="space-y-1">
                  <li v-for="improvement in improvements" :key="improvement" class="text-sm flex items-start">
                    <Icon name="mdi:alert" class="text-red-500 mr-2 mt-0.5" />
                    {{ improvement }}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <!-- Teacher Comments -->
          <div class="card">
            <div class="card-header">
              <h3 class="text-lg font-semibold">Recent Comments</h3>
            </div>
            <div class="card-body">
              <div v-if="teacherComments.length > 0" class="space-y-3">
                <div v-for="comment in teacherComments" :key="comment.id" class="border-b pb-3 last:border-0">
                  <div class="flex justify-between items-start mb-1">
                    <p class="font-medium text-sm">{{ comment.subject }}</p>
                    <p class="text-xs text-gray-500">{{ formatDate(comment.date) }}</p>
                  </div>
                  <p class="text-sm text-gray-600">{{ comment.comment }}</p>
                  <p class="text-xs text-gray-500 mt-1">- {{ comment.teacher }}</p>
                </div>
              </div>
              <div v-else class="text-center py-8 text-gray-500 text-sm">
                No comments available
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Progress Comparison -->
      <div class="card mt-6">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Progress Comparison</h3>
        </div>
        <div class="card-body">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="text-center">
              <h4 class="font-medium mb-2">Previous Term</h4>
              <div class="relative inline-flex items-center justify-center">
                <svg class="w-32 h-32">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    stroke-width="8"
                    fill="none"
                    class="text-gray-200"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    stroke-width="8"
                    fill="none"
                    :stroke-dasharray="`${previousTermScore * 3.51} 351.86`"
                    class="text-blue-500 transform -rotate-90 origin-center"
                  />
                </svg>
                <span class="absolute text-2xl font-bold">{{ previousTermScore }}%</span>
              </div>
            </div>
            
            <div class="text-center">
              <h4 class="font-medium mb-2">Current Term</h4>
              <div class="relative inline-flex items-center justify-center">
                <svg class="w-32 h-32">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    stroke-width="8"
                    fill="none"
                    class="text-gray-200"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    stroke-width="8"
                    fill="none"
                    :stroke-dasharray="`${currentTermScore * 3.51} 351.86`"
                    class="text-green-500 transform -rotate-90 origin-center"
                  />
                </svg>
                <span class="absolute text-2xl font-bold">{{ currentTermScore }}%</span>
              </div>
            </div>
            
            <div class="text-center">
              <h4 class="font-medium mb-2">Improvement</h4>
              <div class="flex items-center justify-center h-32">
                <div>
                  <p class="text-4xl font-bold" :class="improvement >= 0 ? 'text-green-600' : 'text-red-600'">
                    {{ improvement > 0 ? '+' : '' }}{{ improvement }}%
                  </p>
                  <p class="text-sm text-gray-600 mt-2">
                    {{ improvement >= 0 ? 'Great Progress!' : 'Needs Attention' }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else-if="!loading && children.length === 0" class="card">
      <div class="card-body text-center py-12">
        <Icon name="mdi:chart-line" class="text-6xl text-gray-400 mb-4" />
        <p class="text-gray-600">No children linked to your account</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import Chart from 'chart.js/auto'

const route = useRoute()
const { $api } = useApi()
const { showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: 'Academic Progress', to: '/parent/progress' }
]

const loading = ref(false)
const children = ref([])
const selectedChildId = ref('')
const selectedChild = ref(null)
const selectedTerm = ref('all')
const trendChart = ref(null)
let chartInstance = null

// Progress data
const overallGrade = ref('A')
const classRank = ref(5)
const averageScore = ref(85)
const subjects = ref([])
const examResults = ref([])
const teacherComments = ref([])
const strengths = ref([])
const improvements = ref([])

// Comparison data
const previousTermScore = ref(78)
const currentTermScore = ref(85)
const improvement = computed(() => currentTermScore.value - previousTermScore.value)

// Fetch children
const fetchChildren = async () => {
  try {
    const response = await $api.get('/api/parent/children')
    children.value = response.data
    
    if (children.value.length > 0) {
      selectedChildId.value = route.query.childId || children.value[0].studentId
      selectedChild.value = children.value.find(c => c.studentId === selectedChildId.value)
    }
  } catch (error) {
    showError('Failed to load children data')
  }
}

// Fetch progress data
const fetchProgress = async () => {
  if (!selectedChildId.value) return
  
  loading.value = true
  try {
    const response = await $api.get(`/api/parent/children/${selectedChildId.value}/progress`)
    
    // Update data
    overallGrade.value = response.data.overallGrade
    classRank.value = response.data.classRank
    averageScore.value = response.data.averageScore
    subjects.value = response.data.subjects
    examResults.value = response.data.examResults
    teacherComments.value = response.data.comments
    strengths.value = response.data.strengths
    improvements.value = response.data.improvements
    
    // Update chart
    await nextTick()
    updateTrendChart(response.data.trendData)
  } catch (error) {
    showError('Failed to load progress data')
  } finally {
    loading.value = false
  }
}

// Update trend chart
const updateTrendChart = (trendData) => {
  if (!trendChart.value) return
  
  if (chartInstance) {
    chartInstance.destroy()
  }
  
  chartInstance = new Chart(trendChart.value, {
    type: 'line',
    data: {
      labels: trendData.labels,
      datasets: [{
        label: 'Overall Score',
        data: trendData.scores,
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100
        }
      }
    }
  })
}

// Get grade color
const getGradeColor = (grade) => {
  const colors = {
    'A+': 'text-green-600',
    'A': 'text-green-600',
    'B+': 'text-blue-600',
    'B': 'text-blue-600',
    'C+': 'text-yellow-600',
    'C': 'text-yellow-600',
    'D': 'text-orange-600',
    'F': 'text-red-600'
  }
  return colors[grade] || 'text-gray-600'
}

// Get progress bar color
const getProgressBarColor = (percentage) => {
  if (percentage >= 80) return 'bg-green-500'
  if (percentage >= 60) return 'bg-blue-500'
  if (percentage >= 40) return 'bg-yellow-500'
  return 'bg-red-500'
}

// View exam details
const viewExamDetails = (exam) => {
  // Navigate to exam details or show modal
  console.log('View exam details:', exam)
}

// Watch for child selection change
watch(selectedChildId, () => {
  selectedChild.value = children.value.find(c => c.studentId === selectedChildId.value)
  fetchProgress()
})

// Watch for term selection change
watch(selectedTerm, () => {
  fetchProgress()
})

onMounted(() => {
  fetchChildren()
})
</script>