<template>
  <div>
    <PageHeader title="Homework Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:plus" class="mr-2" />
          Assign Homework
        </Button>
      </template>
    </PageHeader>

    <!-- Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Select
          v-model="filters.class"
          placeholder="All Classes"
          :options="classOptions"
          @change="fetchHomework"
        />
        <Select
          v-model="filters.subject"
          placeholder="All Subjects"
          :options="subjectOptions"
          @change="fetchHomework"
        />
        <Select
          v-model="filters.status"
          placeholder="All Status"
          :options="[
            { value: 'active', label: 'Active' },
            { value: 'past_due', label: 'Past Due' },
            { value: 'completed', label: 'Completed' }
          ]"
          @change="fetchHomework"
        />
        <Input
          v-model="filters.dateFrom"
          type="date"
          placeholder="From Date"
          @change="fetchHomework"
        />
        <Input
          v-model="filters.dateTo"
          type="date"
          placeholder="To Date"
          @change="fetchHomework"
        />
      </div>
    </Card>

    <!-- Homework List -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card
        v-for="homework in homeworkList"
        :key="homework.id"
        :class="{ 'ring-2 ring-red-500': homework.isPastDue }"
      >
        <div class="flex items-start justify-between mb-4">
          <div>
            <h3 class="text-lg font-semibold text-gray-900">{{ homework.title }}</h3>
            <div class="flex items-center space-x-4 mt-1 text-sm text-gray-600">
              <span>{{ homework.class }} - {{ homework.section }}</span>
              <span>{{ homework.subject }}</span>
              <Badge :variant="homework.isPastDue ? 'danger' : 'secondary'">
                Due: {{ formatDate(homework.dueDate) }}
              </Badge>
            </div>
          </div>
          <div class="flex space-x-2">
            <button
              @click="viewHomework(homework)"
              class="text-gray-600 hover:text-gray-800"
              title="View Details"
            >
              <Icon name="mdi:eye" />
            </button>
            <button
              @click="editHomework(homework)"
              class="text-blue-600 hover:text-blue-800"
              title="Edit"
            >
              <Icon name="mdi:pencil" />
            </button>
            <button
              @click="deleteHomework(homework)"
              class="text-red-600 hover:text-red-800"
              title="Delete"
            >
              <Icon name="mdi:delete" />
            </button>
          </div>
        </div>

        <p class="text-sm text-gray-600 mb-4">{{ homework.description }}</p>

        <div class="grid grid-cols-3 gap-4 mb-4">
          <div class="text-center">
            <p class="text-2xl font-bold text-gray-900">{{ homework.totalStudents }}</p>
            <p class="text-xs text-gray-600">Total Students</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-green-600">{{ homework.submitted }}</p>
            <p class="text-xs text-gray-600">Submitted</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold text-red-600">{{ homework.pending }}</p>
            <p class="text-xs text-gray-600">Pending</p>
          </div>
        </div>

        <div class="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div 
            class="bg-green-500 h-2 rounded-full transition-all" 
            :style="{ width: `${homework.completionPercentage}%` }"
          ></div>
        </div>

        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2 text-sm text-gray-600">
            <Icon name="mdi:account" />
            <span>{{ homework.assignedBy }}</span>
          </div>
          <Button variant="outline" size="sm" @click="viewSubmissions(homework)">
            View Submissions
          </Button>
        </div>
      </Card>
    </div>

    <!-- Create/Edit Homework Modal -->
    <Modal v-model:show="showCreateModal" :title="editingHomework ? 'Edit Homework' : 'Assign Homework'" size="lg">
      <form @submit.prevent="saveHomework" class="space-y-4">
        <Input
          v-model="homeworkForm.title"
          label="Title"
          placeholder="Chapter 5 - Exercise Problems"
          required
        />

        <Textarea
          v-model="homeworkForm.description"
          label="Description"
          placeholder="Complete all problems from page 45-48"
          rows="3"
          required
        />

        <div class="grid grid-cols-2 gap-4">
          <Select
            v-model="homeworkForm.classId"
            label="Class"
            :options="classOptions"
            required
            @change="onClassChange"
          />
          <Select
            v-model="homeworkForm.sectionId"
            label="Section"
            :options="sectionOptions"
            :disabled="!homeworkForm.classId"
            required
          />
          <Select
            v-model="homeworkForm.subjectId"
            label="Subject"
            :options="subjectOptions"
            required
          />
          <Input
            v-model="homeworkForm.dueDate"
            type="datetime-local"
            label="Due Date & Time"
            required
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Attachments</label>
          <div class="border-2 border-dashed border-gray-300 rounded-lg p-4">
            <input
              type="file"
              multiple
              @change="handleFileUpload"
              class="hidden"
              ref="fileInput"
            />
            <button
              type="button"
              @click="$refs.fileInput.click()"
              class="w-full text-center"
            >
              <Icon name="mdi:cloud-upload" class="text-3xl text-gray-400 mb-2" />
              <p class="text-sm text-gray-600">Click to upload files</p>
            </button>
          </div>
          <div v-if="homeworkForm.attachments.length > 0" class="mt-2 space-y-1">
            <div v-for="(file, index) in homeworkForm.attachments" :key="index" class="flex items-center justify-between text-sm">
              <span>{{ file.name }}</span>
              <button type="button" @click="removeAttachment(index)" class="text-red-600">
                <Icon name="mdi:close" />
              </button>
            </div>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Additional Options</label>
          <div class="space-y-2">
            <label class="flex items-center">
              <input
                v-model="homeworkForm.allowLateSubmission"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">Allow late submission</span>
            </label>
            <label class="flex items-center">
              <input
                v-model="homeworkForm.notifyParents"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">Notify parents</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ editingHomework ? 'Update' : 'Assign' }} Homework
          </Button>
        </div>
      </form>
    </Modal>

    <!-- View Submissions Modal -->
    <Modal v-model:show="showSubmissionsModal" title="Homework Submissions" size="xl">
      <div v-if="selectedHomework">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <h3 class="font-semibold">{{ selectedHomework.title }}</h3>
            <p class="text-sm text-gray-600">{{ selectedHomework.class }} - {{ selectedHomework.section }}</p>
          </div>
          <Button variant="outline" size="sm" @click="downloadAllSubmissions">
            <Icon name="mdi:download" class="mr-2" />
            Download All
          </Button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted On</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grade</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="submission in submissions" :key="submission.id" class="hover:bg-gray-50">
                <td class="px-4 py-3">
                  <div class="flex items-center">
                    <img
                      :src="submission.student.avatar || '/default-profile.png'"
                      :alt="submission.student.name"
                      class="h-8 w-8 rounded-full mr-3"
                    />
                    <div>
                      <p class="text-sm font-medium">{{ submission.student.name }}</p>
                      <p class="text-xs text-gray-500">{{ submission.student.rollNumber }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-3">
                  <Badge 
                    :variant="submission.status === 'submitted' ? 'success' : submission.status === 'late' ? 'warning' : 'danger'"
                  >
                    {{ submission.status }}
                  </Badge>
                </td>
                <td class="px-4 py-3 text-sm">
                  {{ submission.submittedAt ? formatDate(submission.submittedAt) : '-' }}
                </td>
                <td class="px-4 py-3">
                  <div v-if="submission.grade" class="flex items-center">
                    <span class="font-medium">{{ submission.grade }}</span>
                    <span class="text-gray-500 ml-1">/100</span>
                  </div>
                  <span v-else class="text-gray-400">-</span>
                </td>
                <td class="px-4 py-3">
                  <div class="flex space-x-2">
                    <button
                      v-if="submission.status !== 'pending'"
                      @click="viewSubmission(submission)"
                      class="text-blue-600 hover:text-blue-800"
                      title="View Submission"
                    >
                      <Icon name="mdi:eye" />
                    </button>
                    <button
                      v-if="submission.status !== 'pending'"
                      @click="gradeSubmission(submission)"
                      class="text-green-600 hover:text-green-800"
                      title="Grade"
                    >
                      <Icon name="mdi:check-circle" />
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

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Homework', to: '/homework' }
]

const homeworkList = ref<any[]>([])
const submissions = ref<any[]>([])
const showCreateModal = ref(false)
const showSubmissionsModal = ref(false)
const editingHomework = ref<any>(null)
const selectedHomework = ref<any>(null)
const saving = ref(false)

const filters = reactive({
  class: '',
  subject: '',
  status: '',
  dateFrom: '',
  dateTo: ''
})

const homeworkForm = reactive({
  title: '',
  description: '',
  classId: '',
  sectionId: '',
  subjectId: '',
  dueDate: '',
  attachments: [] as any[],
  allowLateSubmission: false,
  notifyParents: true
})

// Mock data
const mockHomework = [
  {
    id: 1,
    title: 'Chapter 5 - Quadratic Equations',
    description: 'Solve all problems from Exercise 5.3 (Page 112-115)',
    class: 'Grade 10',
    section: 'A',
    subject: 'Mathematics',
    dueDate: new Date('2024-01-20T23:59:00'),
    assignedBy: 'Mr. John Smith',
    totalStudents: 38,
    submitted: 32,
    pending: 6,
    completionPercentage: 84,
    isPastDue: false
  },
  {
    id: 2,
    title: 'Essay on Environmental Conservation',
    description: 'Write a 500-word essay on the importance of environmental conservation',
    class: 'Grade 9',
    section: 'B',
    subject: 'English',
    dueDate: new Date('2024-01-18T23:59:00'),
    assignedBy: 'Ms. Sarah Johnson',
    totalStudents: 40,
    submitted: 35,
    pending: 5,
    completionPercentage: 87.5,
    isPastDue: false
  },
  {
    id: 3,
    title: 'Science Lab Report',
    description: 'Complete the lab report for the photosynthesis experiment',
    class: 'Grade 8',
    section: 'A',
    subject: 'Biology',
    dueDate: new Date('2024-01-10T23:59:00'),
    assignedBy: 'Dr. Emily Brown',
    totalStudents: 35,
    submitted: 20,
    pending: 15,
    completionPercentage: 57,
    isPastDue: true
  }
]

const mockSubmissions = [
  {
    id: 1,
    student: { id: 1, name: 'John Doe', rollNumber: 'R001', avatar: null },
    status: 'submitted',
    submittedAt: new Date('2024-01-19T20:30:00'),
    grade: 85
  },
  {
    id: 2,
    student: { id: 2, name: 'Jane Smith', rollNumber: 'R002', avatar: null },
    status: 'late',
    submittedAt: new Date('2024-01-21T10:15:00'),
    grade: 75
  },
  {
    id: 3,
    student: { id: 3, name: 'Mike Johnson', rollNumber: 'R003', avatar: null },
    status: 'pending',
    submittedAt: null,
    grade: null
  }
]

const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!homeworkForm.classId) return []
  // In real app, fetch sections based on selected class
  return [
    { value: '1', label: 'Section A' },
    { value: '2', label: 'Section B' },
    { value: '3', label: 'Section C' }
  ]
})

const subjectOptions = [
  { value: '1', label: 'Mathematics' },
  { value: '2', label: 'Science' },
  { value: '3', label: 'English' },
  { value: '4', label: 'History' },
  { value: '5', label: 'Geography' }
]

const fetchHomework = async () => {
  // Simulate API call
  homeworkList.value = mockHomework
}

const viewHomework = (homework: any) => {
  // Navigate to homework details
  console.log('View homework:', homework)
}

const editHomework = (homework: any) => {
  editingHomework.value = homework
  // Populate form with homework data
  homeworkForm.title = homework.title
  homeworkForm.description = homework.description
  // ... populate other fields
  showCreateModal.value = true
}

const deleteHomework = async (homework: any) => {
  if (confirm(`Delete homework "${homework.title}"?`)) {
    try {
      homeworkList.value = homeworkList.value.filter(h => h.id !== homework.id)
      showSuccess('Homework deleted successfully')
    } catch (error) {
      showError('Failed to delete homework')
    }
  }
}

const saveHomework = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingHomework.value) {
      showSuccess('Homework updated successfully')
    } else {
      showSuccess('Homework assigned successfully')
    }
    
    closeCreateModal()
    fetchHomework()
  } catch (error) {
    showError('Failed to save homework')
  } finally {
    saving.value = false
  }
}

const viewSubmissions = (homework: any) => {
  selectedHomework.value = homework
  submissions.value = mockSubmissions
  showSubmissionsModal.value = true
}

const viewSubmission = (submission: any) => {
  // View submission details
  console.log('View submission:', submission)
}

const gradeSubmission = (submission: any) => {
  // Grade submission
  console.log('Grade submission:', submission)
}

const downloadAllSubmissions = () => {
  showSuccess('Downloading all submissions...')
}

const handleFileUpload = (event: Event) => {
  const files = (event.target as HTMLInputElement).files
  if (files) {
    homeworkForm.attachments = Array.from(files)
  }
}

const removeAttachment = (index: number) => {
  homeworkForm.attachments.splice(index, 1)
}

const onClassChange = () => {
  homeworkForm.sectionId = ''
}

const closeCreateModal = () => {
  showCreateModal.value = false
  editingHomework.value = null
  // Reset form
  Object.assign(homeworkForm, {
    title: '',
    description: '',
    classId: '',
    sectionId: '',
    subjectId: '',
    dueDate: '',
    attachments: [],
    allowLateSubmission: false,
    notifyParents: true
  })
}

onMounted(() => {
  fetchHomework()
})
</script>