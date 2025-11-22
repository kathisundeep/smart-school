<template>
  <div>
    <PageHeader title="Exam Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:plus" class="mr-2" />
          Create Exam
        </Button>
      </template>
    </PageHeader>

    <Tabs v-model="activeTab">
      <TabsItem value="schedule" label="Exam Schedule">
        <!-- Filters -->
        <Card class="mb-6">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Select
              v-model="filters.examType"
              placeholder="All Exam Types"
              :options="examTypes"
              @change="fetchExams"
            />
            <Select
              v-model="filters.class"
              placeholder="All Classes"
              :options="classOptions"
              @change="fetchExams"
            />
            <Select
              v-model="filters.status"
              placeholder="All Status"
              :options="[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'ongoing', label: 'Ongoing' },
                { value: 'completed', label: 'Completed' }
              ]"
              @change="fetchExams"
            />
            <Input
              v-model="searchQuery"
              placeholder="Search exams..."
              @input="debouncedSearch"
            >
              <template #prefix>
                <Icon name="mdi:magnify" class="text-gray-400" />
              </template>
            </Input>
          </div>
        </Card>

        <!-- Exam Cards -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card v-for="exam in filteredExams" :key="exam.id">
            <div class="flex items-start justify-between mb-4">
              <div>
                <h3 class="text-lg font-semibold">{{ exam.name }}</h3>
                <div class="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                  <span>{{ exam.examType }}</span>
                  <span>{{ exam.classes.join(', ') }}</span>
                  <Badge :variant="getStatusVariant(exam.status)">
                    {{ exam.status }}
                  </Badge>
                </div>
              </div>
              <div class="flex space-x-2">
                <button
                  @click="editExam(exam)"
                  class="text-blue-600 hover:text-blue-800"
                  title="Edit"
                >
                  <Icon name="mdi:pencil" />
                </button>
                <button
                  @click="deleteExam(exam)"
                  class="text-red-600 hover:text-red-800"
                  title="Delete"
                >
                  <Icon name="mdi:delete" />
                </button>
              </div>
            </div>

            <div class="space-y-2 text-sm">
              <div class="flex items-center">
                <Icon name="mdi:calendar" class="mr-2 text-gray-400" />
                <span>{{ formatDate(exam.startDate) }} - {{ formatDate(exam.endDate) }}</span>
              </div>
              <div class="flex items-center">
                <Icon name="mdi:book-open-variant" class="mr-2 text-gray-400" />
                <span>{{ exam.subjects.length }} Subjects</span>
              </div>
              <div class="flex items-center">
                <Icon name="mdi:account-group" class="mr-2 text-gray-400" />
                <span>{{ exam.totalStudents }} Students</span>
              </div>
            </div>

            <div class="mt-4 pt-4 border-t flex justify-between">
              <Button variant="outline" size="sm" @click="viewSchedule(exam)">
                View Schedule
              </Button>
              <Button variant="outline" size="sm" @click="manageResults(exam)">
                Manage Results
              </Button>
            </div>
          </Card>
        </div>
      </TabsItem>

      <TabsItem value="results" label="Results">
        <Card>
          <div class="mb-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <Select
              v-model="resultFilters.exam"
              placeholder="Select Exam"
              :options="examOptions"
              @change="fetchResults"
            />
            <Select
              v-model="resultFilters.class"
              placeholder="Select Class"
              :options="classOptions"
              @change="fetchResults"
            />
            <Select
              v-model="resultFilters.section"
              placeholder="Select Section"
              :options="sectionOptions"
              @change="fetchResults"
            />
            <Button variant="outline" @click="exportResults">
              <Icon name="mdi:download" class="mr-2" />
              Export Results
            </Button>
          </div>

          <div v-if="results.length > 0" class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Roll No</th>
                  <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student Name</th>
                  <th v-for="subject in resultSubjects" :key="subject" class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    {{ subject }}
                  </th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Percentage</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Grade</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Rank</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="result in results" :key="result.id" class="hover:bg-gray-50">
                  <td class="px-4 py-3">{{ result.rollNumber }}</td>
                  <td class="px-4 py-3 font-medium">{{ result.studentName }}</td>
                  <td v-for="subject in resultSubjects" :key="subject" class="px-4 py-3 text-center">
                    {{ result.marks[subject] || '-' }}
                  </td>
                  <td class="px-4 py-3 text-center font-medium">{{ result.total }}</td>
                  <td class="px-4 py-3 text-center">{{ result.percentage }}%</td>
                  <td class="px-4 py-3 text-center">
                    <Badge :variant="getGradeVariant(result.grade)">
                      {{ result.grade }}
                    </Badge>
                  </td>
                  <td class="px-4 py-3 text-center font-medium">{{ result.rank }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="text-center py-8 text-gray-500">
            Select exam, class and section to view results
          </div>
        </Card>
      </TabsItem>

      <TabsItem value="report-cards" label="Report Cards">
        <Card>
          <div class="mb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              v-model="reportCardFilters.exam"
              placeholder="Select Exam"
              :options="examOptions"
            />
            <Select
              v-model="reportCardFilters.class"
              placeholder="Select Class"
              :options="classOptions"
            />
            <Button variant="primary" @click="generateReportCards">
              <Icon name="mdi:file-document" class="mr-2" />
              Generate Report Cards
            </Button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              v-for="template in reportCardTemplates"
              :key="template.id"
              class="border rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer"
              @click="selectTemplate(template)"
            >
              <div class="aspect-w-3 aspect-h-4 mb-3">
                <img
                  :src="template.preview"
                  :alt="template.name"
                  class="w-full h-48 object-cover rounded"
                />
              </div>
              <h4 class="font-medium">{{ template.name }}</h4>
              <p class="text-sm text-gray-600 mt-1">{{ template.description }}</p>
            </div>
          </div>
        </Card>
      </TabsItem>
    </Tabs>

    <!-- Create/Edit Exam Modal -->
    <Modal v-model:show="showCreateModal" :title="editingExam ? 'Edit Exam' : 'Create Exam'" size="lg">
      <form @submit.prevent="saveExam" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <Input
            v-model="examForm.name"
            label="Exam Name"
            placeholder="First Term Examination"
            required
          />
          <Select
            v-model="examForm.examType"
            label="Exam Type"
            :options="examTypes"
            required
          />
          <Input
            v-model="examForm.startDate"
            type="date"
            label="Start Date"
            required
          />
          <Input
            v-model="examForm.endDate"
            type="date"
            label="End Date"
            required
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Classes</label>
          <div class="grid grid-cols-3 gap-2">
            <label v-for="cls in classOptions" :key="cls.value" class="flex items-center">
              <input
                v-model="examForm.classes"
                :value="cls.value"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">{{ cls.label }}</span>
            </label>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Grading System</label>
          <Select
            v-model="examForm.gradingSystem"
            :options="[
              { value: 'percentage', label: 'Percentage Based' },
              { value: 'grade_point', label: 'Grade Point (GPA)' },
              { value: 'custom', label: 'Custom Grading' }
            ]"
          />
        </div>

        <Textarea
          v-model="examForm.instructions"
          label="Exam Instructions"
          placeholder="General instructions for students..."
          rows="3"
        />

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ editingExam ? 'Update' : 'Create' }} Exam
          </Button>
        </div>
      </form>
    </Modal>

    <!-- Exam Schedule Modal -->
    <Modal v-model:show="showScheduleModal" title="Exam Schedule" size="xl">
      <div v-if="selectedExam">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <h3 class="font-semibold">{{ selectedExam.name }}</h3>
            <p class="text-sm text-gray-600">{{ formatDate(selectedExam.startDate) }} - {{ formatDate(selectedExam.endDate) }}</p>
          </div>
          <Button variant="primary" @click="addSubjectToSchedule">
            <Icon name="mdi:plus" class="mr-2" />
            Add Subject
          </Button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Max Marks</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="schedule in examSchedule" :key="schedule.id" class="hover:bg-gray-50">
                <td class="px-4 py-3">{{ formatDate(schedule.date) }}</td>
                <td class="px-4 py-3">{{ schedule.startTime }} - {{ schedule.endTime }}</td>
                <td class="px-4 py-3 font-medium">{{ schedule.subject }}</td>
                <td class="px-4 py-3">{{ schedule.duration }} mins</td>
                <td class="px-4 py-3">{{ schedule.maxMarks }}</td>
                <td class="px-4 py-3">
                  <div class="flex space-x-2">
                    <button
                      @click="editScheduleItem(schedule)"
                      class="text-blue-600 hover:text-blue-800"
                    >
                      <Icon name="mdi:pencil" />
                    </button>
                    <button
                      @click="deleteScheduleItem(schedule)"
                      class="text-red-600 hover:text-red-800"
                    >
                      <Icon name="mdi:delete" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Exams', to: '/exams' }
]

const activeTab = ref('schedule')
const exams = ref<any[]>([])
const results = ref<any[]>([])
const examSchedule = ref<any[]>([])
const searchQuery = ref('')
const showCreateModal = ref(false)
const showScheduleModal = ref(false)
const editingExam = ref<any>(null)
const selectedExam = ref<any>(null)
const saving = ref(false)

const filters = reactive({
  examType: '',
  class: '',
  status: ''
})

const resultFilters = reactive({
  exam: '',
  class: '',
  section: ''
})

const reportCardFilters = reactive({
  exam: '',
  class: ''
})

const examForm = reactive({
  name: '',
  examType: '',
  startDate: '',
  endDate: '',
  classes: [] as string[],
  gradingSystem: 'percentage',
  instructions: ''
})

// Mock data
const mockExams = [
  {
    id: 1,
    name: 'First Term Examination',
    examType: 'Term Exam',
    classes: ['Grade 10', 'Grade 9'],
    startDate: new Date('2024-02-01'),
    endDate: new Date('2024-02-15'),
    status: 'upcoming',
    subjects: ['Mathematics', 'Science', 'English', 'History', 'Geography'],
    totalStudents: 245
  },
  {
    id: 2,
    name: 'Mid-Term Test',
    examType: 'Class Test',
    classes: ['Grade 10'],
    startDate: new Date('2024-01-10'),
    endDate: new Date('2024-01-12'),
    status: 'completed',
    subjects: ['Mathematics', 'Science'],
    totalStudents: 120
  }
]

const mockResults = [
  {
    id: 1,
    rollNumber: 'R001',
    studentName: 'John Doe',
    marks: { Mathematics: 85, Science: 78, English: 82, History: 88, Geography: 75 },
    total: 408,
    percentage: 81.6,
    grade: 'A',
    rank: 5
  },
  {
    id: 2,
    rollNumber: 'R002',
    studentName: 'Jane Smith',
    marks: { Mathematics: 92, Science: 88, English: 90, History: 85, Geography: 89 },
    total: 444,
    percentage: 88.8,
    grade: 'A+',
    rank: 2
  }
]

const mockSchedule = [
  {
    id: 1,
    date: new Date('2024-02-01'),
    startTime: '09:00',
    endTime: '12:00',
    subject: 'Mathematics',
    duration: 180,
    maxMarks: 100
  },
  {
    id: 2,
    date: new Date('2024-02-03'),
    startTime: '09:00',
    endTime: '12:00',
    subject: 'Science',
    duration: 180,
    maxMarks: 100
  }
]

const examTypes = [
  { value: 'term', label: 'Term Exam' },
  { value: 'midterm', label: 'Mid-Term' },
  { value: 'unit', label: 'Unit Test' },
  { value: 'class', label: 'Class Test' },
  { value: 'final', label: 'Final Exam' }
]

const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!resultFilters.class) return []
  return [
    { value: '1', label: 'Section A' },
    { value: '2', label: 'Section B' },
    { value: '3', label: 'Section C' }
  ]
})

const examOptions = computed(() => {
  return exams.value.map(e => ({ value: e.id, label: e.name }))
})

const resultSubjects = computed(() => {
  if (results.value.length === 0) return []
  return Object.keys(results.value[0].marks)
})

const reportCardTemplates = [
  {
    id: 1,
    name: 'Classic Template',
    description: 'Traditional report card format',
    preview: '/report-card-classic.png'
  },
  {
    id: 2,
    name: 'Modern Template',
    description: 'Contemporary design with graphs',
    preview: '/report-card-modern.png'
  },
  {
    id: 3,
    name: 'Detailed Template',
    description: 'Comprehensive with comments',
    preview: '/report-card-detailed.png'
  }
]

const filteredExams = computed(() => {
  let filtered = exams.value

  if (filters.examType) {
    filtered = filtered.filter(e => e.examType === filters.examType)
  }

  if (filters.status) {
    filtered = filtered.filter(e => e.status === filters.status)
  }

  if (searchQuery.value) {
    const search = searchQuery.value.toLowerCase()
    filtered = filtered.filter(e => 
      e.name.toLowerCase().includes(search) ||
      e.examType.toLowerCase().includes(search)
    )
  }

  return filtered
})

const debouncedSearch = debounce(() => {
  fetchExams()
}, 300)

const fetchExams = async () => {
  // Simulate API call
  exams.value = mockExams
}

const fetchResults = async () => {
  if (resultFilters.exam && resultFilters.class && resultFilters.section) {
    results.value = mockResults
  }
}

const editExam = (exam: any) => {
  editingExam.value = exam
  examForm.name = exam.name
  examForm.examType = exam.examType
  examForm.startDate = exam.startDate.toISOString().split('T')[0]
  examForm.endDate = exam.endDate.toISOString().split('T')[0]
  // ... populate other fields
  showCreateModal.value = true
}

const deleteExam = async (exam: any) => {
  if (confirm(`Delete exam "${exam.name}"?`)) {
    exams.value = exams.value.filter(e => e.id !== exam.id)
    showSuccess('Exam deleted successfully')
  }
}

const saveExam = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingExam.value) {
      showSuccess('Exam updated successfully')
    } else {
      showSuccess('Exam created successfully')
    }
    
    closeCreateModal()
    fetchExams()
  } catch (error) {
    showError('Failed to save exam')
  } finally {
    saving.value = false
  }
}

const viewSchedule = (exam: any) => {
  selectedExam.value = exam
  examSchedule.value = mockSchedule
  showScheduleModal.value = true
}

const manageResults = (exam: any) => {
  activeTab.value = 'results'
  resultFilters.exam = exam.id
}

const addSubjectToSchedule = () => {
  showInfo('Add subject to schedule')
}

const editScheduleItem = (schedule: any) => {
  showInfo('Edit schedule item')
}

const deleteScheduleItem = (schedule: any) => {
  if (confirm('Delete this schedule item?')) {
    examSchedule.value = examSchedule.value.filter(s => s.id !== schedule.id)
    showSuccess('Schedule item deleted')
  }
}

const exportResults = () => {
  showInfo('Exporting results...')
}

const generateReportCards = () => {
  showInfo('Generating report cards...')
}

const selectTemplate = (template: any) => {
  showInfo(`Selected template: ${template.name}`)
}

const getStatusVariant = (status: string) => {
  const variants: Record<string, string> = {
    upcoming: 'info',
    ongoing: 'warning',
    completed: 'success'
  }
  return variants[status] || 'secondary'
}

const getGradeVariant = (grade: string) => {
  const variants: Record<string, string> = {
    'A+': 'success',
    'A': 'success',
    'B': 'info',
    'C': 'warning',
    'D': 'danger',
    'F': 'danger'
  }
  return variants[grade] || 'secondary'
}

const closeCreateModal = () => {
  showCreateModal.value = false
  editingExam.value = null
  // Reset form
  Object.assign(examForm, {
    name: '',
    examType: '',
    startDate: '',
    endDate: '',
    classes: [],
    gradingSystem: 'percentage',
    instructions: ''
  })
}

onMounted(() => {
  fetchExams()
})
</script>