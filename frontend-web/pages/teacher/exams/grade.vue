<template>
  <div>
    <PageHeader title="Grade Exams" :breadcrumbs="breadcrumbs" />

    <!-- Exam Selection -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="selectedExam"
          label="Select Exam"
          :options="examOptions"
          @change="onExamChange"
        />
        <Select
          v-model="selectedClass"
          label="Select Class"
          :options="classOptions"
          :disabled="!selectedExam"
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
          @change="fetchStudents"
        />
      </div>
    </Card>

    <!-- Grading Interface -->
    <Card v-if="students.length > 0">
      <template #header>
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-semibold">{{ selectedExamData?.label }}</h3>
            <p class="text-sm text-gray-600">
              {{ selectedClassData?.label }} - {{ selectedSectionData?.label }} | {{ selectedSubjectData?.label }}
            </p>
          </div>
          <div class="flex items-center space-x-4">
            <div class="text-sm">
              <span class="text-gray-600">Max Marks:</span>
              <span class="font-medium ml-1">{{ examInfo.maxMarks }}</span>
            </div>
            <div class="text-sm">
              <span class="text-gray-600">Passing Marks:</span>
              <span class="font-medium ml-1">{{ examInfo.passingMarks }}</span>
            </div>
          </div>
        </div>
      </template>

      <!-- Quick Stats -->
      <div class="grid grid-cols-5 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
        <div class="text-center">
          <p class="text-sm text-gray-600">Total Students</p>
          <p class="text-xl font-bold">{{ students.length }}</p>
        </div>
        <div class="text-center">
          <p class="text-sm text-gray-600">Graded</p>
          <p class="text-xl font-bold text-green-600">{{ gradedCount }}</p>
        </div>
        <div class="text-center">
          <p class="text-sm text-gray-600">Pending</p>
          <p class="text-xl font-bold text-orange-600">{{ pendingCount }}</p>
        </div>
        <div class="text-center">
          <p class="text-sm text-gray-600">Pass %</p>
          <p class="text-xl font-bold text-blue-600">{{ passPercentage }}%</p>
        </div>
        <div class="text-center">
          <p class="text-sm text-gray-600">Average</p>
          <p class="text-xl font-bold">{{ averageMarks }}</p>
        </div>
      </div>

      <!-- Grading Options -->
      <div class="mb-4 flex items-center justify-between">
        <div class="flex items-center space-x-4">
          <label class="flex items-center">
            <input
              v-model="gradingMode"
              value="individual"
              type="radio"
              class="text-primary-600"
            />
            <span class="ml-2 text-sm">Individual Entry</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="gradingMode"
              value="bulk"
              type="radio"
              class="text-primary-600"
            />
            <span class="ml-2 text-sm">Bulk Upload</span>
          </label>
        </div>
        <Input
          v-model="searchQuery"
          placeholder="Search student..."
          class="w-64"
        >
          <template #prefix>
            <Icon name="mdi:magnify" class="text-gray-400" />
          </template>
        </Input>
      </div>

      <!-- Individual Entry Mode -->
      <div v-if="gradingMode === 'individual'" class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Theory</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Practical</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Total</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Grade</th>
              <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Remarks</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="student in filteredStudents" :key="student.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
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
              <td class="px-4 py-3 text-center">
                <input
                  v-model.number="student.theoryMarks"
                  type="number"
                  min="0"
                  :max="examInfo.theoryMaxMarks"
                  class="w-20 text-center border-gray-300 rounded focus:ring-primary-500"
                  @input="calculateTotal(student)"
                />
                <span class="text-xs text-gray-500 ml-1">/{{ examInfo.theoryMaxMarks }}</span>
              </td>
              <td class="px-4 py-3 text-center">
                <input
                  v-model.number="student.practicalMarks"
                  type="number"
                  min="0"
                  :max="examInfo.practicalMaxMarks"
                  class="w-20 text-center border-gray-300 rounded focus:ring-primary-500"
                  @input="calculateTotal(student)"
                  :disabled="!examInfo.hasPractical"
                />
                <span class="text-xs text-gray-500 ml-1">/{{ examInfo.practicalMaxMarks }}</span>
              </td>
              <td class="px-4 py-3 text-center font-medium">
                {{ student.totalMarks || 0 }}
              </td>
              <td class="px-4 py-3 text-center">
                <Badge :variant="getGradeVariant(student.grade)">
                  {{ student.grade || '-' }}
                </Badge>
              </td>
              <td class="px-4 py-3 text-center">
                <Badge :variant="student.status === 'pass' ? 'success' : 'danger'">
                  {{ student.status || '-' }}
                </Badge>
              </td>
              <td class="px-4 py-3">
                <input
                  v-model="student.remarks"
                  type="text"
                  placeholder="Optional"
                  class="w-full border-gray-300 rounded text-sm"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Bulk Upload Mode -->
      <div v-else class="p-8">
        <div class="max-w-2xl mx-auto">
          <div class="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <Icon name="mdi:file-excel" class="mx-auto h-12 w-12 text-gray-400" />
            <p class="mt-2 text-sm text-gray-600">
              Upload Excel file with student marks
            </p>
            <div class="mt-4">
              <input
                type="file"
                accept=".xls,.xlsx"
                @change="handleFileUpload"
                class="hidden"
                ref="fileInput"
              />
              <Button @click="$refs.fileInput.click()">
                <Icon name="mdi:upload" class="mr-2" />
                Choose File
              </Button>
            </div>
            <p class="mt-2 text-xs text-gray-500">
              <button @click="downloadTemplate" class="text-primary-600 hover:text-primary-700">
                Download template
              </button>
            </p>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="mt-6 pt-6 border-t flex justify-between">
        <div class="flex items-center space-x-2">
          <Button variant="outline" size="sm" @click="autoFillMarks">
            Auto Fill (Demo)
          </Button>
          <Button variant="outline" size="sm" @click="clearAllMarks">
            Clear All
          </Button>
        </div>
        <div class="flex items-center space-x-3">
          <Button variant="outline" @click="saveDraft" :loading="savingDraft">
            Save as Draft
          </Button>
          <Button variant="primary" @click="submitGrades" :loading="submitting">
            Submit Grades
          </Button>
        </div>
      </div>
    </Card>

    <!-- Empty State -->
    <div v-else-if="selectedSubject" class="text-center py-12">
      <Icon name="mdi:account-group" class="text-6xl text-gray-400 mb-4" />
      <p class="text-gray-500">No students found for grading</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Exams', to: '/teacher/exams' },
  { label: 'Grade Exams', to: '/teacher/exams/grade' }
]

const selectedExam = ref('')
const selectedClass = ref('')
const selectedSection = ref('')
const selectedSubject = ref('')
const gradingMode = ref('individual')
const searchQuery = ref('')
const students = ref<any[]>([])
const submitting = ref(false)
const savingDraft = ref(false)

const examInfo = ref({
  maxMarks: 100,
  passingMarks: 40,
  theoryMaxMarks: 80,
  practicalMaxMarks: 20,
  hasPractical: true
})

// Mock data
const examOptions = [
  { value: '1', label: 'Mid-term Examination 2024' },
  { value: '2', label: 'Unit Test 3' },
  { value: '3', label: 'Final Examination 2023' }
]

const classOptions = computed(() => {
  if (!selectedExam.value) return []
  return [
    { value: '1', label: 'Grade 10' },
    { value: '2', label: 'Grade 9' },
    { value: '3', label: 'Grade 8' }
  ]
})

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

const selectedExamData = computed(() => examOptions.find(e => e.value === selectedExam.value))
const selectedClassData = computed(() => classOptions.value.find(c => c.value === selectedClass.value))
const selectedSectionData = computed(() => sectionOptions.value.find(s => s.value === selectedSection.value))
const selectedSubjectData = computed(() => subjectOptions.value.find(s => s.value === selectedSubject.value))

const filteredStudents = computed(() => {
  if (!searchQuery.value) return students.value
  
  const search = searchQuery.value.toLowerCase()
  return students.value.filter(student => 
    student.name.toLowerCase().includes(search) ||
    student.rollNumber.toLowerCase().includes(search)
  )
})

const gradedCount = computed(() => students.value.filter(s => s.totalMarks !== null).length)
const pendingCount = computed(() => students.value.filter(s => s.totalMarks === null).length)

const passPercentage = computed(() => {
  const graded = students.value.filter(s => s.totalMarks !== null)
  if (graded.length === 0) return 0
  
  const passed = graded.filter(s => s.status === 'pass').length
  return Math.round((passed / graded.length) * 100)
})

const averageMarks = computed(() => {
  const graded = students.value.filter(s => s.totalMarks !== null)
  if (graded.length === 0) return 0
  
  const total = graded.reduce((sum, s) => sum + (s.totalMarks || 0), 0)
  return Math.round(total / graded.length)
})

const mockStudents = [
  { id: 1, name: 'John Doe', rollNumber: 'R001', theoryMarks: null, practicalMarks: null, totalMarks: null, grade: null, status: null, remarks: '' },
  { id: 2, name: 'Jane Smith', rollNumber: 'R002', theoryMarks: null, practicalMarks: null, totalMarks: null, grade: null, status: null, remarks: '' },
  { id: 3, name: 'Mike Johnson', rollNumber: 'R003', theoryMarks: null, practicalMarks: null, totalMarks: null, grade: null, status: null, remarks: '' }
]

const onExamChange = () => {
  selectedClass.value = ''
  selectedSection.value = ''
  selectedSubject.value = ''
  students.value = []
}

const onClassChange = () => {
  selectedSection.value = ''
  selectedSubject.value = ''
  students.value = []
}

const onSectionChange = () => {
  selectedSubject.value = ''
  students.value = []
}

const fetchStudents = () => {
  if (!selectedExam.value || !selectedClass.value || !selectedSection.value || !selectedSubject.value) return
  
  // Simulate fetching students
  students.value = mockStudents.map(s => ({ ...s }))
}

const calculateTotal = (student: any) => {
  const theory = student.theoryMarks || 0
  const practical = student.practicalMarks || 0
  student.totalMarks = theory + practical
  
  // Calculate grade
  const percentage = (student.totalMarks / examInfo.value.maxMarks) * 100
  if (percentage >= 90) student.grade = 'A+'
  else if (percentage >= 80) student.grade = 'A'
  else if (percentage >= 70) student.grade = 'B'
  else if (percentage >= 60) student.grade = 'C'
  else if (percentage >= 50) student.grade = 'D'
  else if (percentage >= examInfo.value.passingMarks) student.grade = 'E'
  else student.grade = 'F'
  
  // Set pass/fail status
  student.status = student.totalMarks >= examInfo.value.passingMarks ? 'pass' : 'fail'
}

const getGradeVariant = (grade: string) => {
  const variants: Record<string, string> = {
    'A+': 'success',
    'A': 'success',
    'B': 'info',
    'C': 'primary',
    'D': 'warning',
    'E': 'warning',
    'F': 'danger'
  }
  return variants[grade] || 'secondary'
}

const autoFillMarks = () => {
  students.value.forEach(student => {
    student.theoryMarks = Math.floor(Math.random() * (examInfo.value.theoryMaxMarks - 20)) + 20
    student.practicalMarks = Math.floor(Math.random() * (examInfo.value.practicalMaxMarks - 10)) + 10
    calculateTotal(student)
  })
  showInfo('Demo marks filled')
}

const clearAllMarks = () => {
  if (confirm('Clear all entered marks?')) {
    students.value.forEach(student => {
      student.theoryMarks = null
      student.practicalMarks = null
      student.totalMarks = null
      student.grade = null
      student.status = null
      student.remarks = ''
    })
  }
}

const handleFileUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    showInfo('Processing file...')
    // Process Excel file
  }
}

const downloadTemplate = () => {
  showInfo('Downloading template...')
}

const saveDraft = async () => {
  savingDraft.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Draft saved successfully')
  } catch (error) {
    showError('Failed to save draft')
  } finally {
    savingDraft.value = false
  }
}

const submitGrades = async () => {
  // Validate all students have marks
  const incomplete = students.value.filter(s => s.totalMarks === null)
  if (incomplete.length > 0) {
    showError(`Please enter marks for all students. ${incomplete.length} students have no marks.`)
    return
  }

  submitting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    showSuccess('Grades submitted successfully')
    
    // Reset
    students.value = []
    selectedSubject.value = ''
  } catch (error) {
    showError('Failed to submit grades')
  } finally {
    submitting.value = false
  }
}
</script>