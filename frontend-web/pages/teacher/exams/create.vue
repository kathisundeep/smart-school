<template>
  <div>
    <PageHeader title="Create Exam" :breadcrumbs="breadcrumbs" />

    <div class="max-w-4xl mx-auto">
      <Card>
        <form @submit.prevent="createExam" class="space-y-6">
          <!-- Basic Information -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Basic Information</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                v-model="examForm.name"
                label="Exam Name"
                placeholder="Mid-term Examination"
                required
              />
              <Select
                v-model="examForm.type"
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
          </div>

          <!-- Class Selection -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Select Classes</h3>
            <div class="space-y-3">
              <div v-for="classItem in availableClasses" :key="classItem.id" class="border rounded-lg p-4">
                <label class="flex items-start">
                  <input
                    v-model="examForm.classes"
                    :value="classItem.id"
                    type="checkbox"
                    class="rounded border-gray-300 text-primary-600 mt-1"
                  />
                  <div class="ml-3 flex-1">
                    <p class="font-medium">{{ classItem.name }}</p>
                    <div class="flex flex-wrap gap-2 mt-2">
                      <label
                        v-for="section in classItem.sections"
                        :key="section.id"
                        class="flex items-center text-sm"
                        v-show="examForm.classes.includes(classItem.id)"
                      >
                        <input
                          v-model="examForm.sections[classItem.id]"
                          :value="section.id"
                          type="checkbox"
                          class="rounded border-gray-300 text-primary-600 mr-1"
                        />
                        <span>{{ section.name }}</span>
                      </label>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          <!-- Subject Schedule -->
          <div v-if="examForm.classes.length > 0">
            <h3 class="text-lg font-semibold mb-4">Subject Schedule</h3>
            <div class="space-y-4">
              <div
                v-for="(subject, index) in examForm.subjects"
                :key="index"
                class="border rounded-lg p-4"
              >
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    v-model="subject.id"
                    label="Subject"
                    :options="subjectOptions"
                    required
                  />
                  <Input
                    v-model="subject.date"
                    type="date"
                    label="Exam Date"
                    :min="examForm.startDate"
                    :max="examForm.endDate"
                    required
                  />
                  <div class="grid grid-cols-2 gap-2">
                    <Input
                      v-model="subject.startTime"
                      type="time"
                      label="Start Time"
                      required
                    />
                    <Input
                      v-model="subject.endTime"
                      type="time"
                      label="End Time"
                      required
                    />
                  </div>
                  <Input
                    v-model.number="subject.maxMarks"
                    type="number"
                    label="Max Marks"
                    min="1"
                    required
                  />
                  <Input
                    v-model.number="subject.passingMarks"
                    type="number"
                    label="Passing Marks"
                    min="0"
                    :max="subject.maxMarks"
                    required
                  />
                  <Input
                    v-model="subject.room"
                    label="Room/Venue"
                    placeholder="Room 101"
                  />
                </div>
                <div class="mt-4 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    @click="removeSubject(index)"
                    class="text-red-600"
                  >
                    <Icon name="mdi:delete" class="mr-2" />
                    Remove Subject
                  </Button>
                </div>
              </div>
              <Button type="button" variant="outline" @click="addSubject" class="w-full">
                <Icon name="mdi:plus" class="mr-2" />
                Add Subject
              </Button>
            </div>
          </div>

          <!-- Exam Settings -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Exam Settings</h3>
            <div class="space-y-3">
              <Select
                v-model="examForm.gradingSystem"
                label="Grading System"
                :options="[
                  { value: 'percentage', label: 'Percentage Based' },
                  { value: 'gpa', label: 'GPA (4.0 Scale)' },
                  { value: 'letter', label: 'Letter Grades (A-F)' }
                ]"
              />
              <Textarea
                v-model="examForm.instructions"
                label="General Instructions"
                placeholder="Enter general exam instructions for students..."
                rows="4"
              />
              <div class="space-y-2">
                <label class="flex items-center">
                  <input
                    v-model="examForm.publishResults"
                    type="checkbox"
                    class="rounded border-gray-300 text-primary-600"
                  />
                  <span class="ml-2 text-sm">Automatically publish results when grading is complete</span>
                </label>
                <label class="flex items-center">
                  <input
                    v-model="examForm.notifyParents"
                    type="checkbox"
                    class="rounded border-gray-300 text-primary-600"
                  />
                  <span class="ml-2 text-sm">Notify parents about exam schedule</span>
                </label>
                <label class="flex items-center">
                  <input
                    v-model="examForm.allowReExam"
                    type="checkbox"
                    class="rounded border-gray-300 text-primary-600"
                  />
                  <span class="ml-2 text-sm">Allow re-examination for failed students</span>
                </label>
              </div>
            </div>
          </div>

          <!-- Form Actions -->
          <div class="flex justify-end space-x-3 pt-6 border-t">
            <Button type="button" variant="ghost" @click="handleCancel">Cancel</Button>
            <Button type="button" variant="outline" @click="saveAsDraft">Save as Draft</Button>
            <Button type="submit" variant="primary" :loading="submitting">
              Create Exam
            </Button>
          </div>
        </form>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Exams', to: '/teacher/exams' },
  { label: 'Create Exam', to: '/teacher/exams/create' }
]

const submitting = ref(false)

const examForm = reactive({
  name: '',
  type: '',
  startDate: '',
  endDate: '',
  classes: [] as string[],
  sections: {} as Record<string, string[]>,
  subjects: [] as any[],
  gradingSystem: 'percentage',
  instructions: '',
  publishResults: false,
  notifyParents: true,
  allowReExam: false
})

const examTypes = [
  { value: 'midterm', label: 'Mid-term Exam' },
  { value: 'final', label: 'Final Exam' },
  { value: 'unit', label: 'Unit Test' },
  { value: 'mock', label: 'Mock Exam' },
  { value: 'practical', label: 'Practical Exam' }
]

const availableClasses = ref([
  {
    id: '1',
    name: 'Grade 10',
    sections: [
      { id: '1a', name: 'Section A' },
      { id: '1b', name: 'Section B' },
      { id: '1c', name: 'Section C' }
    ]
  },
  {
    id: '2',
    name: 'Grade 9',
    sections: [
      { id: '2a', name: 'Section A' },
      { id: '2b', name: 'Section B' }
    ]
  },
  {
    id: '3',
    name: 'Grade 8',
    sections: [
      { id: '3a', name: 'Section A' },
      { id: '3b', name: 'Section B' }
    ]
  }
])

const subjectOptions = [
  { value: 'math', label: 'Mathematics' },
  { value: 'science', label: 'Science' },
  { value: 'english', label: 'English' },
  { value: 'history', label: 'History' },
  { value: 'geography', label: 'Geography' },
  { value: 'physics', label: 'Physics' },
  { value: 'chemistry', label: 'Chemistry' },
  { value: 'biology', label: 'Biology' }
]

// Initialize sections object when classes are selected
watch(() => examForm.classes, (newClasses) => {
  newClasses.forEach(classId => {
    if (!examForm.sections[classId]) {
      examForm.sections[classId] = []
    }
  })
  
  // Remove sections for unselected classes
  Object.keys(examForm.sections).forEach(classId => {
    if (!newClasses.includes(classId)) {
      delete examForm.sections[classId]
    }
  })
})

const addSubject = () => {
  examForm.subjects.push({
    id: '',
    date: '',
    startTime: '',
    endTime: '',
    maxMarks: 100,
    passingMarks: 40,
    room: ''
  })
}

const removeSubject = (index: number) => {
  examForm.subjects.splice(index, 1)
}

const validateForm = () => {
  if (!examForm.name || !examForm.type || !examForm.startDate || !examForm.endDate) {
    showError('Please fill in all required fields')
    return false
  }

  if (new Date(examForm.startDate) > new Date(examForm.endDate)) {
    showError('End date must be after start date')
    return false
  }

  if (examForm.classes.length === 0) {
    showError('Please select at least one class')
    return false
  }

  // Check if at least one section is selected for each class
  for (const classId of examForm.classes) {
    if (!examForm.sections[classId] || examForm.sections[classId].length === 0) {
      showError('Please select at least one section for each class')
      return false
    }
  }

  if (examForm.subjects.length === 0) {
    showError('Please add at least one subject')
    return false
  }

  // Validate subjects
  for (const subject of examForm.subjects) {
    if (!subject.id || !subject.date || !subject.startTime || !subject.endTime) {
      showError('Please fill in all subject details')
      return false
    }

    if (subject.passingMarks > subject.maxMarks) {
      showError('Passing marks cannot be greater than max marks')
      return false
    }
  }

  return true
}

const createExam = async () => {
  if (!validateForm()) return

  submitting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    showSuccess('Exam created successfully')
    router.push('/teacher/exams')
  } catch (error) {
    showError('Failed to create exam')
  } finally {
    submitting.value = false
  }
}

const saveAsDraft = async () => {
  if (!examForm.name) {
    showError('Please enter exam name to save as draft')
    return
  }

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Exam saved as draft')
  } catch (error) {
    showError('Failed to save draft')
  }
}

const handleCancel = () => {
  if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
    router.push('/teacher/exams')
  }
}

// Add default subject when component mounts
addSubject()
</script>