<template>
  <div>
    <PageHeader title="My Exams" :breadcrumbs="breadcrumbs" />

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Upcoming Exams</p>
              <p class="text-2xl font-bold">{{ examStats.upcoming }}</p>
            </div>
            <Icon name="mdi:calendar-clock" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Completed</p>
              <p class="text-2xl font-bold text-green-600">{{ examStats.completed }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Average Score</p>
              <p class="text-2xl font-bold">{{ examStats.averageScore }}%</p>
            </div>
            <Icon name="mdi:chart-line" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Class Rank</p>
              <p class="text-2xl font-bold">#{{ examStats.classRank }}</p>
            </div>
            <Icon name="mdi:trophy" class="text-3xl text-yellow-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Exams List -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Exam Schedule</h3>
            <select v-model="filterType" class="input input-sm">
              <option value="all">All Exams</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <div 
                v-for="exam in filteredExams" 
                :key="exam.id"
                class="border rounded-lg p-4"
                :class="getExamCardClass(exam)"
              >
                <div class="flex justify-between items-start mb-3">
                  <div>
                    <h4 class="font-semibold text-lg">{{ exam.title }}</h4>
                    <p class="text-gray-600">{{ exam.subject }} • {{ exam.type }}</p>
                  </div>
                  <span :class="getExamStatusClass(exam.status)">
                    {{ exam.status }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-4 text-sm mb-3">
                  <div>
                    <p class="text-gray-500">Date & Time</p>
                    <p class="font-medium">{{ formatDateTime(exam.dateTime) }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Duration</p>
                    <p class="font-medium">{{ exam.duration }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Total Marks</p>
                    <p class="font-medium">{{ exam.totalMarks }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Room</p>
                    <p class="font-medium">{{ exam.room }}</p>
                  </div>
                </div>

                <div v-if="exam.syllabus" class="mb-3">
                  <p class="text-sm font-medium text-gray-600 mb-1">Syllabus:</p>
                  <p class="text-sm text-gray-700">{{ exam.syllabus }}</p>
                </div>

                <div v-if="exam.result" class="bg-green-50 rounded p-3 mb-3">
                  <div class="flex justify-between items-center">
                    <div>
                      <p class="text-sm font-medium text-green-800">Result Published</p>
                      <p class="text-sm text-green-700">Marks: {{ exam.result.marks }}/{{ exam.totalMarks }}</p>
                    </div>
                    <div class="text-right">
                      <p class="text-2xl font-bold text-green-600">{{ exam.result.grade }}</p>
                      <p class="text-sm text-green-600">{{ exam.result.percentage }}%</p>
                    </div>
                  </div>
                </div>

                <div class="flex justify-between items-center">
                  <button @click="viewExamDetails(exam)" class="btn-secondary btn-sm">
                    View Details
                  </button>
                  <div class="flex space-x-2">
                    <button v-if="exam.status === 'upcoming'" @click="downloadAdmitCard(exam)" class="btn-primary btn-sm">
                      Admit Card
                    </button>
                    <button v-if="exam.result" @click="downloadResult(exam)" class="btn-secondary btn-sm">
                      Download Result
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Next Exam -->
        <div v-if="nextExam" class="card bg-orange-50">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Next Exam</h3>
          </div>
          <div class="card-body">
            <h4 class="font-semibold mb-2">{{ nextExam.subject }}</h4>
            <div class="space-y-2 text-sm">
              <div class="flex items-center space-x-2">
                <Icon name="mdi:calendar" class="text-gray-500" />
                <span>{{ formatDate(nextExam.dateTime) }}</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:clock" class="text-gray-500" />
                <span>{{ formatTime(nextExam.dateTime) }}</span>
              </div>
              <div class="flex items-center space-x-2">
                <Icon name="mdi:map-marker" class="text-gray-500" />
                <span>Room {{ nextExam.room }}</span>
              </div>
            </div>
            <div class="mt-3">
              <p class="text-xs text-gray-600">Time remaining:</p>
              <p class="text-lg font-bold text-orange-600">{{ getTimeUntil(nextExam.dateTime) }}</p>
            </div>
          </div>
        </div>

        <!-- Exam Calendar -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Exam Calendar</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div v-for="exam in upcomingExams" :key="exam.id" class="flex justify-between items-center p-2 bg-gray-50 rounded">
                <div>
                  <p class="font-medium text-sm">{{ exam.subject }}</p>
                  <p class="text-xs text-gray-600">{{ exam.type }}</p>
                </div>
                <p class="text-sm">{{ formatDate(exam.dateTime) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Performance Chart -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Performance Trend</h3>
          </div>
          <div class="card-body">
            <canvas ref="performanceChart" height="200"></canvas>
          </div>
        </div>

        <!-- Study Tips -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Study Tips</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2 text-sm">
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5" />
                <span>Create a study schedule and stick to it</span>
              </div>
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5" />
                <span>Practice past exam papers</span>
              </div>
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5" />
                <span>Get adequate sleep before exams</span>
              </div>
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5" />
                <span>Review notes regularly</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import Chart from 'chart.js/auto'

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'My Exams', to: '/student/exams' }
]

const exams = ref([])
const filterType = ref('all')
const nextExam = ref(null)
const performanceChart = ref(null)

const examStats = ref({
  upcoming: 5,
  completed: 12,
  averageScore: 85,
  classRank: 8
})

const filteredExams = computed(() => {
  if (filterType.value === 'all') return exams.value
  return exams.value.filter(exam => exam.status === filterType.value)
})

const upcomingExams = computed(() => {
  return exams.value.filter(exam => exam.status === 'upcoming').slice(0, 5)
})

const getExamCardClass = (exam) => {
  if (exam.status === 'upcoming' && getTimeUntil(exam.dateTime).includes('day')) {
    return 'border-orange-300 bg-orange-50'
  }
  return ''
}

const getExamStatusClass = (status) => {
  const classes = {
    upcoming: 'badge badge-orange',
    completed: 'badge badge-green',
    ongoing: 'badge badge-blue'
  }
  return classes[status] || 'badge badge-gray'
}

const formatDateTime = (dateTime) => {
  const date = new Date(dateTime)
  return date.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatTime = (dateTime) => {
  return new Date(dateTime).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getTimeUntil = (dateTime) => {
  const now = new Date()
  const exam = new Date(dateTime)
  const diff = exam - now
  
  if (diff < 0) return 'Past'
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  
  if (days > 0) return `${days} days`
  return `${hours} hours`
}

const viewExamDetails = (exam) => {
  console.log('View exam details:', exam)
}

const downloadAdmitCard = (exam) => {
  showSuccess('Downloading admit card...')
}

const downloadResult = (exam) => {
  showSuccess('Downloading result...')
}

const initChart = async () => {
  await nextTick()
  
  if (!performanceChart.value) return
  
  new Chart(performanceChart.value, {
    type: 'line',
    data: {
      labels: ['Term 1', 'Term 2', 'Term 3', 'Mid-year', 'Term 4'],
      datasets: [{
        label: 'Average Score',
        data: [78, 82, 85, 88, 85],
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: false, min: 70, max: 100 }
      }
    }
  })
}

onMounted(() => {
  // Mock data
  exams.value = [
    {
      id: 1,
      title: 'Mid-term Mathematics',
      subject: 'Mathematics',
      type: 'Mid-term',
      dateTime: '2024-12-28T09:00:00',
      duration: '3 hours',
      totalMarks: 100,
      room: '201',
      status: 'upcoming',
      syllabus: 'Chapters 1-5: Algebra, Geometry, Trigonometry'
    },
    {
      id: 2,
      title: 'Science Unit Test',
      subject: 'Science',
      type: 'Unit Test',
      dateTime: '2024-12-30T10:00:00',
      duration: '2 hours',
      totalMarks: 75,
      room: '301',
      status: 'upcoming',
      syllabus: 'Physics: Light and Sound, Chemistry: Acids and Bases'
    },
    {
      id: 3,
      title: 'English Literature Exam',
      subject: 'English',
      type: 'Term Exam',
      dateTime: '2024-12-15T09:00:00',
      duration: '3 hours',
      totalMarks: 100,
      room: '101',
      status: 'completed',
      result: {
        marks: 88,
        grade: 'A',
        percentage: 88
      }
    }
  ]
  
  nextExam.value = exams.value.find(e => e.status === 'upcoming')
  
  initChart()
})
</script>