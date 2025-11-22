<template>
  <div>
    <PageHeader title="Gradebook" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="outline" @click="exportGrades">
          <Icon name="mdi:download" class="mr-2" />
          Export
        </Button>
      </template>
    </PageHeader>

    <!-- Class Selection -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="selectedClass"
          label="Select Class"
          :options="classOptions"
          @change="onClassChange"
        />
        <Select
          v-model="selectedSection"
          label="Select Section"
          :options="sectionOptions"
          :disabled="!selectedClass"
          @change="onSectionChange"
        />
        <Select
          v-model="selectedSubject"
          label="Select Subject"
          :options="subjectOptions"
          :disabled="!selectedSection"
          @change="fetchGrades"
        />
        <Select
          v-model="selectedTerm"
          label="Select Term"
          :options="[
            { value: 'term1', label: 'Term 1' },
            { value: 'term2', label: 'Term 2' },
            { value: 'term3', label: 'Term 3' }
          ]"
          @change="fetchGrades"
        />
      </div>
    </Card>

    <!-- Gradebook Table -->
    <Card v-if="students.length > 0">
      <div class="overflow-x-auto">
        <table class="w-full gradebook-table">
          <thead class="bg-gray-50">
            <tr>
              <th class="sticky left-0 z-20 bg-gray-50 px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Student
              </th>
              <th 
                v-for="assessment in assessments" 
                :key="assessment.id"
                class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase min-w-[100px]"
              >
                <div>{{ assessment.name }}</div>
                <div class="text-gray-400 font-normal">{{ assessment.weight }}%</div>
              </th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase bg-blue-50">
                Total
              </th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase bg-blue-50">
                Grade
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="student in students" :key="student.id" class="hover:bg-gray-50">
              <td class="sticky left-0 z-10 bg-white px-4 py-3">
                <div class="flex items-center">
                  <img
                    :src="student.avatar || '/default-profile.png'"
                    :alt="student.name"
                    class="h-8 w-8 rounded-full mr-3"
                  />
                  <div>
                    <p class="font-medium">{{ student.name }}</p>
                    <p class="text-xs text-gray-500">{{ student.rollNumber }}</p>
                  </div>
                </div>
              </td>
              <td 
                v-for="assessment in assessments" 
                :key="assessment.id"
                class="px-4 py-3 text-center"
              >
                <div class="relative group">
                  <input
                    v-model.number="student.grades[assessment.id]"
                    type="number"
                    min="0"
                    :max="assessment.maxScore"
                    class="w-16 text-center border-gray-300 rounded focus:ring-primary-500 focus:border-primary-500"
                    @change="updateGrade(student, assessment)"
                  />
                  <span class="text-xs text-gray-500 ml-1">/{{ assessment.maxScore }}</span>
                  <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {{ getPercentage(student.grades[assessment.id], assessment.maxScore) }}%
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-center bg-blue-50 font-medium">
                {{ calculateTotal(student) }}%
              </td>
              <td class="px-4 py-3 text-center bg-blue-50">
                <Badge :variant="getGradeVariant(calculateTotal(student))">
                  {{ getLetterGrade(calculateTotal(student)) }}
                </Badge>
              </td>
            </tr>
          </tbody>
          <tfoot class="bg-gray-50">
            <tr>
              <td class="sticky left-0 z-10 bg-gray-50 px-4 py-3 font-medium">
                Class Average
              </td>
              <td 
                v-for="assessment in assessments" 
                :key="assessment.id"
                class="px-4 py-3 text-center font-medium"
              >
                {{ calculateAssessmentAverage(assessment.id) }}%
              </td>
              <td class="px-4 py-3 text-center bg-blue-50 font-bold">
                {{ calculateClassAverage() }}%
              </td>
              <td class="px-4 py-3 text-center bg-blue-50">
                <Badge :variant="getGradeVariant(calculateClassAverage())">
                  {{ getLetterGrade(calculateClassAverage()) }}
                </Badge>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Quick Actions -->
      <div class="mt-4 pt-4 border-t flex justify-between">
        <div class="space-x-2">
          <Button variant="outline" size="sm" @click="showAddAssessmentModal = true">
            <Icon name="mdi:plus" class="mr-2" />
            Add Assessment
          </Button>
          <Button variant="outline" size="sm" @click="showImportModal = true">
            <Icon name="mdi:upload" class="mr-2" />
            Import Grades
          </Button>
        </div>
        <Button variant="primary" @click="saveGrades" :loading="saving">
          Save All Changes
        </Button>
      </div>
    </Card>

    <!-- Grade Statistics -->
    <div v-if="students.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Grade Distribution</h3>
        </template>
        <div class="space-y-3">
          <div v-for="grade in gradeDistribution" :key="grade.label" class="flex items-center">
            <span class="w-12 text-sm font-medium">{{ grade.label }}</span>
            <div class="flex-1 mx-4">
              <div class="w-full bg-gray-200 rounded-full h-6">
                <div 
                  :class="['h-6 rounded-full flex items-center justify-center text-xs text-white', grade.color]"
                  :style="{ width: `${grade.percentage}%` }"
                >
                  {{ grade.count }} ({{ grade.percentage }}%)
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Top Performers</h3>
        </template>
        <div class="space-y-3">
          <div v-for="(student, index) in topPerformers" :key="student.id" class="flex items-center">
            <div class="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-medium text-sm">
              {{ index + 1 }}
            </div>
            <div class="ml-3 flex-1">
              <p class="font-medium">{{ student.name }}</p>
              <p class="text-sm text-gray-600">{{ student.rollNumber }}</p>
            </div>
            <div class="text-right">
              <p class="font-medium">{{ student.average }}%</p>
              <Badge :variant="getGradeVariant(student.average)" size="sm">
                {{ getLetterGrade(student.average) }}
              </Badge>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- Add Assessment Modal -->
    <Modal v-model:show="showAddAssessmentModal" title="Add Assessment" size="md">
      <form @submit.prevent="addAssessment" class="space-y-4">
        <Input
          v-model="assessmentForm.name"
          label="Assessment Name"
          placeholder="Mid-term Exam"
          required
        />
        <div class="grid grid-cols-2 gap-4">
          <Input
            v-model.number="assessmentForm.maxScore"
            type="number"
            label="Max Score"
            placeholder="100"
            min="1"
            required
          />
          <Input
            v-model.number="assessmentForm.weight"
            type="number"
            label="Weight (%)"
            placeholder="30"
            min="1"
            max="100"
            required
          />
        </div>
        <Input
          v-model="assessmentForm.date"
          type="date"
          label="Date"
          required
        />
        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="showAddAssessmentModal = false">Cancel</Button>
          <Button type="submit" variant="primary">Add Assessment</Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Gradebook', to: '/teacher/gradebook' }
]

const selectedClass = ref('')
const selectedSection = ref('')
const selectedSubject = ref('')
const selectedTerm = ref('term1')
const saving = ref(false)
const showAddAssessmentModal = ref(false)
const showImportModal = ref(false)

const assessmentForm = reactive({
  name: '',
  maxScore: 100,
  weight: 0,
  date: ''
})

// Mock data
const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!selectedClass.value) return []
  return [
    { value: '1', label: 'Section A' },
    { value: '2', label: 'Section B' },
    { value: '3', label: 'Section C' }
  ]
})

const subjectOptions = computed(() => {
  if (!selectedSection.value) return []
  return [
    { value: '1', label: 'Mathematics' },
    { value: '2', label: 'Science' },
    { value: '3', label: 'English' }
  ]
})

const assessments = ref([
  { id: 1, name: 'Homework', weight: 10, maxScore: 100 },
  { id: 2, name: 'Quiz 1', weight: 10, maxScore: 50 },
  { id: 3, name: 'Mid-term', weight: 30, maxScore: 100 },
  { id: 4, name: 'Quiz 2', weight: 10, maxScore: 50 },
  { id: 5, name: 'Final Exam', weight: 40, maxScore: 100 }
])

const students = ref([
  {
    id: 1,
    name: 'John Doe',
    rollNumber: 'R001',
    grades: { 1: 90, 2: 45, 3: 85, 4: 42, 5: 88 }
  },
  {
    id: 2,
    name: 'Jane Smith',
    rollNumber: 'R002',
    grades: { 1: 95, 2: 48, 3: 92, 4: 46, 5: 94 }
  },
  {
    id: 3,
    name: 'Mike Johnson',
    rollNumber: 'R003',
    grades: { 1: 78, 2: 38, 3: 75, 4: 35, 5: 72 }
  }
])

const gradeDistribution = computed(() => {
  const distribution = [
    { label: 'A+', min: 90, max: 100, count: 0, color: 'bg-green-600' },
    { label: 'A', min: 80, max: 89, count: 0, color: 'bg-green-500' },
    { label: 'B', min: 70, max: 79, count: 0, color: 'bg-blue-500' },
    { label: 'C', min: 60, max: 69, count: 0, color: 'bg-yellow-500' },
    { label: 'D', min: 50, max: 59, count: 0, color: 'bg-orange-500' },
    { label: 'F', min: 0, max: 49, count: 0, color: 'bg-red-500' }
  ]

  students.value.forEach(student => {
    const total = calculateTotal(student)
    const grade = distribution.find(g => total >= g.min && total <= g.max)
    if (grade) grade.count++
  })

  const total = students.value.length
  return distribution.map(g => ({
    ...g,
    percentage: total > 0 ? Math.round((g.count / total) * 100) : 0
  }))
})

const topPerformers = computed(() => {
  return students.value
    .map(student => ({
      ...student,
      average: calculateTotal(student)
    }))
    .sort((a, b) => b.average - a.average)
    .slice(0, 5)
})

const onClassChange = () => {
  selectedSection.value = ''
  selectedSubject.value = ''
  students.value = []
}

const onSectionChange = () => {
  selectedSubject.value = ''
  students.value = []
}

const fetchGrades = () => {
  if (!selectedClass.value || !selectedSection.value || !selectedSubject.value) return
  // Fetch grades from API
}

const getPercentage = (score: number, maxScore: number) => {
  if (!score) return 0
  return Math.round((score / maxScore) * 100)
}

const calculateTotal = (student: any) => {
  let totalWeightedScore = 0
  let totalWeight = 0

  assessments.value.forEach(assessment => {
    const score = student.grades[assessment.id] || 0
    const percentage = getPercentage(score, assessment.maxScore)
    totalWeightedScore += (percentage * assessment.weight) / 100
    totalWeight += assessment.weight
  })

  return totalWeight > 0 ? Math.round(totalWeightedScore) : 0
}

const calculateAssessmentAverage = (assessmentId: number) => {
  const assessment = assessments.value.find(a => a.id === assessmentId)
  if (!assessment) return 0

  let total = 0
  let count = 0

  students.value.forEach(student => {
    if (student.grades[assessmentId]) {
      total += getPercentage(student.grades[assessmentId], assessment.maxScore)
      count++
    }
  })

  return count > 0 ? Math.round(total / count) : 0
}

const calculateClassAverage = () => {
  if (students.value.length === 0) return 0
  
  const total = students.value.reduce((sum, student) => sum + calculateTotal(student), 0)
  return Math.round(total / students.value.length)
}

const getLetterGrade = (percentage: number) => {
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B'
  if (percentage >= 60) return 'C'
  if (percentage >= 50) return 'D'
  return 'F'
}

const getGradeVariant = (percentage: number) => {
  if (percentage >= 90) return 'success'
  if (percentage >= 80) return 'info'
  if (percentage >= 70) return 'primary'
  if (percentage >= 60) return 'warning'
  return 'danger'
}

const updateGrade = (student: any, assessment: any) => {
  // Auto-save or mark as changed
  console.log('Grade updated', student, assessment)
}

const saveGrades = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    showSuccess('Grades saved successfully')
  } catch (error) {
    showError('Failed to save grades')
  } finally {
    saving.value = false
  }
}

const addAssessment = async () => {
  try {
    const newAssessment = {
      id: Date.now(),
      ...assessmentForm
    }
    assessments.value.push(newAssessment)
    
    // Initialize grades for all students
    students.value.forEach(student => {
      student.grades[newAssessment.id] = 0
    })
    
    showSuccess('Assessment added successfully')
    showAddAssessmentModal.value = false
    
    // Reset form
    Object.assign(assessmentForm, {
      name: '',
      maxScore: 100,
      weight: 0,
      date: ''
    })
  } catch (error) {
    showError('Failed to add assessment')
  }
}

const exportGrades = () => {
  showInfo('Exporting gradebook to Excel...')
}
</script>

<style scoped>
.gradebook-table {
  min-width: 800px;
}

.gradebook-table th:first-child,
.gradebook-table td:first-child {
  min-width: 200px;
}
</style>