<template>
  <div>
    <PageHeader title="Exam Results" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="publishResults">
          <Icon name="mdi:publish" class="mr-2" />
          Publish Results
        </Button>
      </template>
    </PageHeader>

    <!-- Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="filters.exam"
          label="Select Exam"
          :options="examOptions"
          @change="fetchResults"
        />
        <Select
          v-model="filters.class"
          label="Select Class"
          :options="classOptions"
          @change="onClassChange"
        />
        <Select
          v-model="filters.section"
          label="Select Section"
          :options="sectionOptions"
          :disabled="!filters.class"
          @change="fetchResults"
        />
        <div class="flex items-end">
          <Button variant="outline" @click="exportResults" class="w-full">
            <Icon name="mdi:download" class="mr-2" />
            Export
          </Button>
        </div>
      </div>
    </Card>

    <!-- Results Overview -->
    <div v-if="resultsData.length > 0">
      <!-- Statistics Cards -->
      <div class="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <Card>
          <div class="text-center">
            <p class="text-sm text-gray-600">Total Students</p>
            <p class="text-2xl font-bold">{{ stats.totalStudents }}</p>
          </div>
        </Card>
        <Card>
          <div class="text-center">
            <p class="text-sm text-gray-600">Passed</p>
            <p class="text-2xl font-bold text-green-600">{{ stats.passed }}</p>
            <p class="text-xs text-gray-500">{{ stats.passPercentage }}%</p>
          </div>
        </Card>
        <Card>
          <div class="text-center">
            <p class="text-sm text-gray-600">Failed</p>
            <p class="text-2xl font-bold text-red-600">{{ stats.failed }}</p>
            <p class="text-xs text-gray-500">{{ stats.failPercentage }}%</p>
          </div>
        </Card>
        <Card>
          <div class="text-center">
            <p class="text-sm text-gray-600">Class Average</p>
            <p class="text-2xl font-bold">{{ stats.average }}%</p>
          </div>
        </Card>
        <Card>
          <div class="text-center">
            <p class="text-sm text-gray-600">Highest Score</p>
            <p class="text-2xl font-bold text-blue-600">{{ stats.highest }}%</p>
          </div>
        </Card>
      </div>

      <!-- Results Table -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold">Student Results</h3>
            <div class="flex items-center space-x-2">
              <Button variant="outline" size="sm" @click="showAnalytics = !showAnalytics">
                <Icon name="mdi:chart-bar" class="mr-2" />
                {{ showAnalytics ? 'Hide' : 'Show' }} Analytics
              </Button>
            </div>
          </div>
        </template>

        <!-- Analytics Section -->
        <div v-if="showAnalytics" class="p-4 bg-gray-50 border-b">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h4 class="font-medium mb-3">Subject-wise Performance</h4>
              <div class="space-y-2">
                <div v-for="subject in subjectPerformance" :key="subject.name" class="flex items-center">
                  <span class="w-24 text-sm">{{ subject.name }}</span>
                  <div class="flex-1 mx-3">
                    <div class="w-full bg-gray-200 rounded-full h-4">
                      <div 
                        class="bg-blue-500 h-4 rounded-full"
                        :style="{ width: `${subject.average}%` }"
                      ></div>
                    </div>
                  </div>
                  <span class="text-sm font-medium">{{ subject.average }}%</span>
                </div>
              </div>
            </div>
            <div>
              <h4 class="font-medium mb-3">Grade Distribution</h4>
              <div class="h-48 flex items-end justify-between">
                <div v-for="grade in gradeDistribution" :key="grade.label" class="flex-1 mx-1">
                  <div class="text-center mb-2">
                    <span class="text-xs font-medium">{{ grade.count }}</span>
                  </div>
                  <div 
                    :class="['w-full rounded-t', grade.color]"
                    :style="{ height: `${(grade.count / stats.totalStudents) * 100}%` }"
                  ></div>
                  <div class="text-center mt-1">
                    <span class="text-xs">{{ grade.label }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Results Table -->
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th 
                  v-for="subject in subjects" 
                  :key="subject.id"
                  class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase"
                >
                  {{ subject.name }}
                </th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase bg-blue-50">Total</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase bg-blue-50">Percentage</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase bg-blue-50">Grade</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Result</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="result in resultsData" :key="result.id" class="hover:bg-gray-50">
                <td class="px-4 py-3 text-center">
                  <div 
                    v-if="result.rank <= 3" 
                    :class="[
                      'inline-flex items-center justify-center w-8 h-8 rounded-full text-white font-medium text-sm',
                      result.rank === 1 ? 'bg-yellow-500' : result.rank === 2 ? 'bg-gray-400' : 'bg-orange-600'
                    ]"
                  >
                    {{ result.rank }}
                  </div>
                  <span v-else class="font-medium">{{ result.rank }}</span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex items-center">
                    <img
                      :src="result.student.avatar || '/default-profile.png'"
                      :alt="result.student.name"
                      class="h-8 w-8 rounded-full mr-3"
                    />
                    <div>
                      <p class="font-medium">{{ result.student.name }}</p>
                      <p class="text-xs text-gray-500">{{ result.student.rollNumber }}</p>
                    </div>
                  </div>
                </td>
                <td 
                  v-for="subject in subjects" 
                  :key="subject.id"
                  class="px-4 py-3 text-center text-sm"
                >
                  <span :class="result.marks[subject.id] < subject.passingMarks ? 'text-red-600' : ''">
                    {{ result.marks[subject.id] || '-' }}
                  </span>
                  <span class="text-xs text-gray-500">/{{ subject.maxMarks }}</span>
                </td>
                <td class="px-4 py-3 text-center font-medium bg-blue-50">
                  {{ result.total }}
                </td>
                <td class="px-4 py-3 text-center font-medium bg-blue-50">
                  {{ result.percentage }}%
                </td>
                <td class="px-4 py-3 text-center bg-blue-50">
                  <Badge :variant="getGradeVariant(result.grade)">
                    {{ result.grade }}
                  </Badge>
                </td>
                <td class="px-4 py-3 text-center">
                  <Badge :variant="result.result === 'PASS' ? 'success' : 'danger'">
                    {{ result.result }}
                  </Badge>
                </td>
                <td class="px-4 py-3 text-center">
                  <div class="flex justify-center space-x-2">
                    <button
                      @click="viewDetails(result)"
                      class="text-blue-600 hover:text-blue-800"
                      title="View Details"
                    >
                      <Icon name="mdi:eye" />
                    </button>
                    <button
                      @click="printReportCard(result)"
                      class="text-gray-600 hover:text-gray-800"
                      title="Print Report Card"
                    >
                      <Icon name="mdi:printer" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Publish Status -->
        <div class="p-4 border-t bg-gray-50">
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <Icon 
                :name="resultsPublished ? 'mdi:check-circle' : 'mdi:alert-circle'" 
                :class="resultsPublished ? 'text-green-600' : 'text-yellow-600'"
                class="mr-2"
              />
              <span class="text-sm">
                {{ resultsPublished ? 'Results published on ' + publishDate : 'Results not yet published' }}
              </span>
            </div>
            <Button 
              v-if="!resultsPublished"
              variant="primary" 
              size="sm"
              @click="publishResults"
            >
              Publish Now
            </Button>
          </div>
        </div>
      </Card>
    </div>

    <!-- Empty State -->
    <div v-else-if="filters.exam && filters.class && filters.section" class="text-center py-12">
      <Icon name="mdi:file-document-outline" class="text-6xl text-gray-400 mb-4" />
      <p class="text-gray-500">No results found for selected criteria</p>
    </div>

    <!-- Result Details Modal -->
    <Modal v-model:show="showDetailsModal" title="Student Result Details" size="lg">
      <div v-if="selectedResult" class="space-y-6">
        <!-- Student Info -->
        <div class="flex items-center justify-between border-b pb-4">
          <div class="flex items-center">
            <img
              :src="selectedResult.student.avatar || '/default-profile.png'"
              :alt="selectedResult.student.name"
              class="h-16 w-16 rounded-full mr-4"
            />
            <div>
              <h3 class="text-lg font-semibold">{{ selectedResult.student.name }}</h3>
              <p class="text-sm text-gray-600">Roll No: {{ selectedResult.student.rollNumber }}</p>
              <p class="text-sm text-gray-600">Class: {{ filters.class }} - Section {{ filters.section }}</p>
            </div>
          </div>
          <div class="text-right">
            <p class="text-sm text-gray-600">Overall Rank</p>
            <p class="text-2xl font-bold">#{{ selectedResult.rank }}</p>
          </div>
        </div>

        <!-- Subject-wise Details -->
        <div>
          <h4 class="font-medium mb-3">Subject-wise Performance</h4>
          <div class="space-y-2">
            <div v-for="subject in subjects" :key="subject.id" class="border rounded-lg p-3">
              <div class="flex items-center justify-between">
                <div>
                  <p class="font-medium">{{ subject.name }}</p>
                  <p class="text-sm text-gray-600">Teacher: {{ subject.teacher }}</p>
                </div>
                <div class="text-right">
                  <p class="text-lg font-medium">
                    {{ selectedResult.marks[subject.id] || 0 }}/{{ subject.maxMarks }}
                  </p>
                  <p class="text-sm" :class="selectedResult.marks[subject.id] >= subject.passingMarks ? 'text-green-600' : 'text-red-600'">
                    {{ Math.round((selectedResult.marks[subject.id] / subject.maxMarks) * 100) }}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Summary -->
        <div class="bg-gray-50 rounded-lg p-4">
          <div class="grid grid-cols-4 gap-4 text-center">
            <div>
              <p class="text-sm text-gray-600">Total Marks</p>
              <p class="text-lg font-bold">{{ selectedResult.total }}/{{ totalMaxMarks }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-600">Percentage</p>
              <p class="text-lg font-bold">{{ selectedResult.percentage }}%</p>
            </div>
            <div>
              <p class="text-sm text-gray-600">Grade</p>
              <Badge :variant="getGradeVariant(selectedResult.grade)" size="lg">
                {{ selectedResult.grade }}
              </Badge>
            </div>
            <div>
              <p class="text-sm text-gray-600">Result</p>
              <Badge :variant="selectedResult.result === 'PASS' ? 'success' : 'danger'" size="lg">
                {{ selectedResult.result }}
              </Badge>
            </div>
          </div>
        </div>

        <!-- Teacher's Remarks -->
        <div>
          <h4 class="font-medium mb-2">Teacher's Remarks</h4>
          <p class="text-sm text-gray-600">{{ selectedResult.remarks || 'No remarks available' }}</p>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Exams', to: '/teacher/exams' },
  { label: 'Results', to: '/teacher/exams/results' }
]

const showAnalytics = ref(false)
const showDetailsModal = ref(false)
const selectedResult = ref<any>(null)
const resultsPublished = ref(false)
const publishDate = ref('')

const filters = reactive({
  exam: '',
  class: '',
  section: ''
})

// Mock data
const examOptions = [
  { value: '1', label: 'Mid-term Examination 2024' },
  { value: '2', label: 'Unit Test 3' },
  { value: '3', label: 'Final Examination 2023' }
]

const classOptions = [
  { value: 'Grade 10', label: 'Grade 10' },
  { value: 'Grade 9', label: 'Grade 9' },
  { value: 'Grade 8', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!filters.class) return []
  return [
    { value: 'A', label: 'Section A' },
    { value: 'B', label: 'Section B' },
    { value: 'C', label: 'Section C' }
  ]
})

const subjects = ref([
  { id: 1, name: 'Mathematics', maxMarks: 100, passingMarks: 40, teacher: 'Mr. John Smith' },
  { id: 2, name: 'Science', maxMarks: 100, passingMarks: 40, teacher: 'Ms. Sarah Johnson' },
  { id: 3, name: 'English', maxMarks: 100, passingMarks: 40, teacher: 'Ms. Emily Brown' },
  { id: 4, name: 'History', maxMarks: 50, passingMarks: 20, teacher: 'Mr. David Wilson' },
  { id: 5, name: 'Geography', maxMarks: 50, passingMarks: 20, teacher: 'Ms. Lisa Anderson' }
])

const resultsData = ref([
  {
    id: 1,
    rank: 1,
    student: { id: 1, name: 'Jane Smith', rollNumber: 'R002' },
    marks: { 1: 95, 2: 92, 3: 88, 4: 45, 5: 48 },
    total: 368,
    percentage: 92,
    grade: 'A+',
    result: 'PASS',
    remarks: 'Excellent performance. Keep it up!'
  },
  {
    id: 2,
    rank: 2,
    student: { id: 2, name: 'John Doe', rollNumber: 'R001' },
    marks: { 1: 88, 2: 85, 3: 82, 4: 42, 5: 44 },
    total: 341,
    percentage: 85,
    grade: 'A',
    result: 'PASS',
    remarks: 'Very good performance.'
  },
  {
    id: 3,
    rank: 3,
    student: { id: 3, name: 'Mike Johnson', rollNumber: 'R003' },
    marks: { 1: 75, 2: 72, 3: 78, 4: 38, 5: 40 },
    total: 303,
    percentage: 76,
    grade: 'B',
    result: 'PASS',
    remarks: 'Good effort. Can improve in History.'
  }
])

const totalMaxMarks = computed(() => {
  return subjects.value.reduce((sum, subject) => sum + subject.maxMarks, 0)
})

const stats = computed(() => {
  const total = resultsData.value.length
  const passed = resultsData.value.filter(r => r.result === 'PASS').length
  const failed = total - passed
  const average = total > 0 ? Math.round(resultsData.value.reduce((sum, r) => sum + r.percentage, 0) / total) : 0
  const highest = total > 0 ? Math.max(...resultsData.value.map(r => r.percentage)) : 0

  return {
    totalStudents: total,
    passed,
    failed,
    passPercentage: total > 0 ? Math.round((passed / total) * 100) : 0,
    failPercentage: total > 0 ? Math.round((failed / total) * 100) : 0,
    average,
    highest
  }
})

const subjectPerformance = computed(() => {
  return subjects.value.map(subject => {
    const totalMarks = resultsData.value.reduce((sum, result) => sum + (result.marks[subject.id] || 0), 0)
    const average = resultsData.value.length > 0 ? Math.round((totalMarks / resultsData.value.length / subject.maxMarks) * 100) : 0
    return {
      name: subject.name,
      average
    }
  })
})

const gradeDistribution = computed(() => {
  const distribution = [
    { label: 'A+', count: 0, color: 'bg-green-600' },
    { label: 'A', count: 0, color: 'bg-green-500' },
    { label: 'B', count: 0, color: 'bg-blue-500' },
    { label: 'C', count: 0, color: 'bg-yellow-500' },
    { label: 'D', count: 0, color: 'bg-orange-500' },
    { label: 'F', count: 0, color: 'bg-red-500' }
  ]

  resultsData.value.forEach(result => {
    const grade = distribution.find(g => g.label === result.grade)
    if (grade) grade.count++
  })

  return distribution
})

const onClassChange = () => {
  filters.section = ''
  resultsData.value = []
}

const fetchResults = () => {
  // Fetch results based on filters
  showInfo('Fetching results...')
}

const viewDetails = (result: any) => {
  selectedResult.value = result
  showDetailsModal.value = true
}

const printReportCard = (result: any) => {
  showInfo(`Printing report card for ${result.student.name}...`)
}

const exportResults = () => {
  showInfo('Exporting results to Excel...')
}

const publishResults = () => {
  if (confirm('Are you sure you want to publish these results? Students and parents will be notified.')) {
    resultsPublished.value = true
    publishDate.value = formatDate(new Date())
    showSuccess('Results published successfully')
  }
}

const getGradeVariant = (grade: string) => {
  const variants: Record<string, string> = {
    'A+': 'success',
    'A': 'success',
    'B': 'info',
    'C': 'primary',
    'D': 'warning',
    'F': 'danger'
  }
  return variants[grade] || 'secondary'
}
</script>