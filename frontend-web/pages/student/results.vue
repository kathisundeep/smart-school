<template>
  <div>
    <PageHeader title="My Results" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="selectedTerm" class="input">
            <option v-for="term in terms" :key="term.value" :value="term.value">
              {{ term.label }}
            </option>
          </select>
          <button @click="downloadReport" class="btn-secondary">
            <Icon name="mdi:download" class="mr-2" />
            Download Report
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Overall Performance -->
    <div class="card mb-6">
      <div class="card-body">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="text-center">
            <p class="text-3xl font-bold text-blue-600">{{ overallGrade }}</p>
            <p class="text-sm text-gray-600">Overall Grade</p>
          </div>
          <div class="text-center">
            <p class="text-3xl font-bold text-green-600">{{ overallPercentage }}%</p>
            <p class="text-sm text-gray-600">Overall %</p>
          </div>
          <div class="text-center">
            <p class="text-3xl font-bold text-orange-600">#{{ classRank }}</p>
            <p class="text-sm text-gray-600">Class Rank</p>
          </div>
          <div class="text-center">
            <p class="text-3xl font-bold text-purple-600">{{ attendancePercent }}%</p>
            <p class="text-sm text-gray-600">Attendance</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Subject Results -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Subject-wise Results</h3>
      </div>
      <div class="card-body">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Theory</th>
                <th>Practical</th>
                <th>Total</th>
                <th>Grade</th>
                <th>Rank</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="result in subjectResults" :key="result.subject">
                <td class="font-medium">{{ result.subject }}</td>
                <td>{{ result.theory }}/{{ result.theoryMax }}</td>
                <td>{{ result.practical || '-' }}/{{ result.practicalMax || '-' }}</td>
                <td class="font-medium">{{ result.total }}/{{ result.totalMax }}</td>
                <td>
                  <span class="text-lg font-bold" :class="getGradeColor(result.grade)">
                    {{ result.grade }}
                  </span>
                </td>
                <td>#{{ result.rank }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Performance Chart -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Performance Trend</h3>
        </div>
        <div class="card-body">
          <canvas ref="trendChart"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Subject Comparison</h3>
        </div>
        <div class="card-body">
          <canvas ref="subjectChart"></canvas>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import Chart from 'chart.js/auto'

const { $api } = useApi()
const { showSuccess } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'My Results', to: '/student/results' }
]

const selectedTerm = ref('current')
const terms = [
  { value: 'current', label: 'Current Term' },
  { value: 'previous', label: 'Previous Term' },
  { value: 'annual', label: 'Annual Results' }
]

const overallGrade = ref('A-')
const overallPercentage = ref(85)
const classRank = ref(8)
const attendancePercent = ref(92)

const subjectResults = ref([
  { subject: 'Mathematics', theory: 88, theoryMax: 100, practical: null, practicalMax: null, total: 88, totalMax: 100, grade: 'A', rank: 5 },
  { subject: 'Science', theory: 75, theoryMax: 80, practical: 18, practicalMax: 20, total: 93, totalMax: 100, grade: 'A+', rank: 3 },
  { subject: 'English', theory: 82, theoryMax: 100, practical: null, practicalMax: null, total: 82, totalMax: 100, grade: 'A-', rank: 7 },
  { subject: 'History', theory: 78, theoryMax: 100, practical: null, practicalMax: null, total: 78, totalMax: 100, grade: 'B+', rank: 12 }
])

const trendChart = ref(null)
const subjectChart = ref(null)

const getGradeColor = (grade) => {
  const gradeValue = grade?.charAt(0)
  if (gradeValue === 'A') return 'text-green-600'
  if (gradeValue === 'B') return 'text-blue-600'
  if (gradeValue === 'C') return 'text-yellow-600'
  return 'text-red-600'
}

const downloadReport = () => {
  showSuccess('Downloading report card...')
}

const initCharts = async () => {
  await nextTick()
  
  if (trendChart.value) {
    new Chart(trendChart.value, {
      type: 'line',
      data: {
        labels: ['Term 1', 'Term 2', 'Term 3', 'Mid-year', 'Term 4'],
        datasets: [{
          label: 'Percentage',
          data: [78, 82, 85, 88, 85],
          borderColor: '#3B82F6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: false, min: 70, max: 100 } }
      }
    })
  }
  
  if (subjectChart.value) {
    new Chart(subjectChart.value, {
      type: 'radar',
      data: {
        labels: ['Mathematics', 'Science', 'English', 'History'],
        datasets: [{
          label: 'My Scores',
          data: [88, 93, 82, 78],
          borderColor: '#10B981',
          backgroundColor: 'rgba(16, 185, 129, 0.1)'
        }, {
          label: 'Class Average',
          data: [75, 80, 78, 72],
          borderColor: '#F59E0B',
          backgroundColor: 'rgba(245, 158, 11, 0.1)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { r: { beginAtZero: true, max: 100 } }
      }
    })
  }
}

onMounted(() => {
  initCharts()
})
</script>