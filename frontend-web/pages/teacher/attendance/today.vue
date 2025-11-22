<template>
  <div>
    <PageHeader title="Mark Attendance" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex items-center space-x-4">
          <div class="text-sm text-gray-600">
            Date: <span class="font-medium">{{ formatDate(selectedDate) }}</span>
          </div>
          <Input
            v-model="selectedDate"
            type="date"
            :max="today"
          />
        </div>
      </template>
    </PageHeader>

    <!-- Class Selection -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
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
          @change="fetchStudents"
        />
        <Select
          v-model="selectedPeriod"
          label="Select Period"
          :options="periodOptions"
          :disabled="!selectedSection"
          @change="fetchAttendance"
        />
      </div>
    </Card>

    <!-- Attendance Marking -->
    <Card v-if="students.length > 0">
      <template #header>
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold">
            {{ selectedClassData?.name }} - Section {{ selectedSectionData?.name }}
          </h3>
          <div class="flex items-center space-x-4">
            <div class="text-sm">
              <span class="text-gray-600">Present:</span>
              <span class="font-medium text-green-600 ml-1">{{ presentCount }}</span>
            </div>
            <div class="text-sm">
              <span class="text-gray-600">Absent:</span>
              <span class="font-medium text-red-600 ml-1">{{ absentCount }}</span>
            </div>
            <div class="text-sm">
              <span class="text-gray-600">Late:</span>
              <span class="font-medium text-yellow-600 ml-1">{{ lateCount }}</span>
            </div>
          </div>
        </div>
      </template>

      <!-- Quick Actions -->
      <div class="p-4 border-b flex items-center justify-between">
        <div class="flex space-x-2">
          <Button variant="outline" size="sm" @click="markAllPresent">
            Mark All Present
          </Button>
          <Button variant="outline" size="sm" @click="markAllAbsent">
            Mark All Absent
          </Button>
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

      <!-- Students List -->
      <div class="divide-y divide-gray-200">
        <div
          v-for="student in filteredStudents"
          :key="student.id"
          class="p-4 hover:bg-gray-50"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-4">
              <img
                :src="student.avatar || '/default-profile.png'"
                :alt="student.name"
                class="h-10 w-10 rounded-full"
              />
              <div>
                <p class="font-medium">{{ student.name }}</p>
                <p class="text-sm text-gray-500">Roll No: {{ student.rollNumber }}</p>
              </div>
            </div>

            <div class="flex items-center space-x-2">
              <button
                @click="setAttendance(student, 'present')"
                :class="[
                  'px-4 py-2 rounded-lg font-medium transition-colors',
                  student.attendance === 'present'
                    ? 'bg-green-100 text-green-700 border-2 border-green-500'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                ]"
              >
                Present
              </button>
              <button
                @click="setAttendance(student, 'absent')"
                :class="[
                  'px-4 py-2 rounded-lg font-medium transition-colors',
                  student.attendance === 'absent'
                    ? 'bg-red-100 text-red-700 border-2 border-red-500'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                ]"
              >
                Absent
              </button>
              <button
                @click="setAttendance(student, 'late')"
                :class="[
                  'px-4 py-2 rounded-lg font-medium transition-colors',
                  student.attendance === 'late'
                    ? 'bg-yellow-100 text-yellow-700 border-2 border-yellow-500'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                ]"
              >
                Late
              </button>
              <button
                @click="showRemarkModal(student)"
                class="text-gray-600 hover:text-gray-800"
                title="Add Remark"
              >
                <Icon name="mdi:comment-text" />
              </button>
            </div>
          </div>
          <div v-if="student.remark" class="mt-2 text-sm text-gray-600 italic">
            Note: {{ student.remark }}
          </div>
        </div>
      </div>

      <!-- Submit Button -->
      <div class="p-4 border-t flex justify-between">
        <div class="text-sm text-gray-600">
          <Icon name="mdi:information" class="inline mr-1" />
          Attendance will be automatically saved
        </div>
        <Button variant="primary" @click="submitAttendance" :loading="submitting">
          Submit Attendance
        </Button>
      </div>
    </Card>

    <!-- Empty State -->
    <div v-else-if="selectedSection" class="text-center py-12">
      <Icon name="mdi:account-group" class="text-6xl text-gray-400 mb-4" />
      <p class="text-gray-500">No students found for this class</p>
    </div>

    <!-- Remark Modal -->
    <Modal v-model:show="showRemark" title="Add Remark" size="sm">
      <form @submit.prevent="saveRemark" class="space-y-4">
        <Textarea
          v-model="remarkForm.text"
          label="Remark"
          placeholder="Add any notes about the student's attendance..."
          rows="3"
        />
        <div class="flex justify-end space-x-3">
          <Button variant="ghost" @click="showRemark = false">Cancel</Button>
          <Button type="submit" variant="primary">Save</Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const route = useRoute()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Attendance', to: '/teacher/attendance' },
  { label: 'Mark Attendance', to: '/teacher/attendance/today' }
]

const today = new Date().toISOString().split('T')[0]
const selectedDate = ref(today)
const selectedClass = ref('')
const selectedSection = ref('')
const selectedPeriod = ref('')
const searchQuery = ref('')
const students = ref<any[]>([])
const submitting = ref(false)
const showRemark = ref(false)
const selectedStudent = ref<any>(null)

const remarkForm = ref({
  text: ''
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

const periodOptions = [
  { value: '1', label: 'Period 1 (9:00 - 9:45)' },
  { value: '2', label: 'Period 2 (9:45 - 10:30)' },
  { value: '3', label: 'Period 3 (10:45 - 11:30)' },
  { value: '4', label: 'Period 4 (11:30 - 12:15)' },
  { value: '5', label: 'Period 5 (13:00 - 13:45)' },
  { value: '6', label: 'Period 6 (13:45 - 14:30)' }
]

const mockStudents = [
  { id: 1, name: 'John Doe', rollNumber: 'R001', attendance: null, remark: '' },
  { id: 2, name: 'Jane Smith', rollNumber: 'R002', attendance: null, remark: '' },
  { id: 3, name: 'Mike Johnson', rollNumber: 'R003', attendance: null, remark: '' },
  { id: 4, name: 'Sarah Williams', rollNumber: 'R004', attendance: null, remark: '' },
  { id: 5, name: 'Tom Brown', rollNumber: 'R005', attendance: null, remark: '' }
]

const selectedClassData = computed(() => {
  return classOptions.find(c => c.value === selectedClass.value)
})

const selectedSectionData = computed(() => {
  return sectionOptions.value.find(s => s.value === selectedSection.value)
})

const filteredStudents = computed(() => {
  if (!searchQuery.value) return students.value
  
  const search = searchQuery.value.toLowerCase()
  return students.value.filter(student => 
    student.name.toLowerCase().includes(search) ||
    student.rollNumber.toLowerCase().includes(search)
  )
})

const presentCount = computed(() => {
  return students.value.filter(s => s.attendance === 'present').length
})

const absentCount = computed(() => {
  return students.value.filter(s => s.attendance === 'absent').length
})

const lateCount = computed(() => {
  return students.value.filter(s => s.attendance === 'late').length
})

const onClassChange = () => {
  selectedSection.value = ''
  selectedPeriod.value = ''
  students.value = []
}

const fetchStudents = () => {
  if (!selectedClass.value || !selectedSection.value) return
  
  // Simulate fetching students
  students.value = mockStudents.map(s => ({ ...s, attendance: null, remark: '' }))
}

const fetchAttendance = async () => {
  if (!selectedPeriod.value) return
  
  // Check if attendance already marked
  // Simulate API call
  const hasAttendance = Math.random() > 0.7
  if (hasAttendance) {
    // Load existing attendance
    students.value = students.value.map(s => ({
      ...s,
      attendance: Math.random() > 0.1 ? 'present' : 'absent'
    }))
  }
}

const setAttendance = (student: any, status: string) => {
  student.attendance = student.attendance === status ? null : status
}

const markAllPresent = () => {
  students.value.forEach(student => {
    student.attendance = 'present'
  })
}

const markAllAbsent = () => {
  students.value.forEach(student => {
    student.attendance = 'absent'
  })
}

const showRemarkModal = (student: any) => {
  selectedStudent.value = student
  remarkForm.value.text = student.remark || ''
  showRemark.value = true
}

const saveRemark = () => {
  if (selectedStudent.value) {
    selectedStudent.value.remark = remarkForm.value.text
  }
  showRemark.value = false
}

const submitAttendance = async () => {
  // Validate all students have attendance marked
  const unmarked = students.value.filter(s => !s.attendance)
  if (unmarked.length > 0) {
    showError(`Please mark attendance for all students. ${unmarked.length} remaining.`)
    return
  }

  submitting.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    showSuccess('Attendance submitted successfully')
    
    // Reset form
    students.value = []
    selectedPeriod.value = ''
  } catch (error) {
    showError('Failed to submit attendance')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  // Check if class was passed in query
  if (route.query.class) {
    selectedClass.value = route.query.class as string
  }
})
</script>