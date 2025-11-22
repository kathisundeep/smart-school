<template>
  <div>
    <PageHeader title="Class & Section Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:plus" class="mr-2" />
          Add Class
        </Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Classes List -->
      <div class="lg:col-span-2">
        <Card>
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold">Classes</h3>
              <Input
                v-model="searchQuery"
                placeholder="Search classes..."
                class="w-64"
              >
                <template #prefix>
                  <Icon name="mdi:magnify" class="text-gray-400" />
                </template>
              </Input>
            </div>
          </template>

          <div class="space-y-4">
            <div
              v-for="classItem in filteredClasses"
              :key="classItem.id"
              class="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <h4 class="text-lg font-semibold text-gray-900">{{ classItem.name }}</h4>
                  <p class="text-sm text-gray-600 mt-1">Class Teacher: {{ classItem.classTeacher?.name || 'Not Assigned' }}</p>
                  
                  <div class="mt-3 flex flex-wrap gap-2">
                    <div
                      v-for="section in classItem.sections"
                      :key="section.id"
                      class="bg-gray-100 rounded-lg px-3 py-2 text-sm"
                    >
                      <div class="flex items-center justify-between space-x-4">
                        <span class="font-medium">Section {{ section.name }}</span>
                        <span class="text-gray-600">{{ section.studentCount }} students</span>
                      </div>
                    </div>
                  </div>

                  <div class="mt-3 flex items-center space-x-4 text-sm text-gray-600">
                    <span><strong>{{ classItem.totalStudents }}</strong> Total Students</span>
                    <span><strong>{{ classItem.subjects?.length || 0 }}</strong> Subjects</span>
                    <span><strong>{{ classItem.teachers?.length || 0 }}</strong> Teachers</span>
                  </div>
                </div>

                <div class="flex space-x-2">
                  <button
                    @click="viewClass(classItem)"
                    class="text-gray-600 hover:text-gray-800"
                    title="View Details"
                  >
                    <Icon name="mdi:eye" />
                  </button>
                  <button
                    @click="editClass(classItem)"
                    class="text-blue-600 hover:text-blue-800"
                    title="Edit"
                  >
                    <Icon name="mdi:pencil" />
                  </button>
                  <button
                    @click="deleteClass(classItem)"
                    class="text-red-600 hover:text-red-800"
                    title="Delete"
                  >
                    <Icon name="mdi:delete" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <!-- Quick Stats -->
      <div class="space-y-4">
        <Card>
          <template #header>
            <h3 class="text-lg font-semibold">Overview</h3>
          </template>
          <div class="space-y-4">
            <div>
              <p class="text-sm text-gray-600">Total Classes</p>
              <p class="text-2xl font-bold">{{ classes.length }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-600">Total Sections</p>
              <p class="text-2xl font-bold">{{ totalSections }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-600">Total Students</p>
              <p class="text-2xl font-bold">{{ totalStudents }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-600">Average Class Size</p>
              <p class="text-2xl font-bold">{{ averageClassSize }}</p>
            </div>
          </div>
        </Card>

        <Card>
          <template #header>
            <h3 class="text-lg font-semibold">Subject Distribution</h3>
          </template>
          <div class="space-y-2">
            <div v-for="subject in subjectStats" :key="subject.name" class="flex justify-between">
              <span class="text-sm">{{ subject.name }}</span>
              <span class="text-sm font-medium">{{ subject.count }} classes</span>
            </div>
          </div>
        </Card>
      </div>
    </div>

    <!-- Create/Edit Class Modal -->
    <Modal v-model:show="showCreateModal" :title="editingClass ? 'Edit Class' : 'Create Class'" size="lg">
      <form @submit.prevent="saveClass" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <Input
            v-model="classForm.name"
            label="Class Name"
            placeholder="Grade 10"
            required
          />
          <Select
            v-model="classForm.classTeacherId"
            label="Class Teacher"
            :options="teacherOptions"
            placeholder="Select a teacher"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Sections</label>
          <div class="space-y-2">
            <div v-for="(section, index) in classForm.sections" :key="index" class="flex gap-2">
              <Input
                v-model="section.name"
                placeholder="Section name (e.g., A, B, C)"
                class="flex-1"
              />
              <Input
                v-model.number="section.capacity"
                type="number"
                placeholder="Capacity"
                class="w-32"
              />
              <Button variant="ghost" @click="removeSection(index)">
                <Icon name="mdi:close" />
              </Button>
            </div>
            <Button variant="outline" @click="addSection" class="w-full">
              <Icon name="mdi:plus" class="mr-2" />
              Add Section
            </Button>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Subjects</label>
          <div class="grid grid-cols-2 gap-2">
            <label v-for="subject in availableSubjects" :key="subject.id" class="flex items-center">
              <input
                v-model="classForm.subjects"
                :value="subject.id"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">{{ subject.name }}</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ editingClass ? 'Update' : 'Create' }} Class
          </Button>
        </div>
      </form>
    </Modal>

    <!-- View Class Details Modal -->
    <Modal v-model:show="showDetailsModal" title="Class Details" size="lg">
      <div v-if="selectedClass" class="space-y-6">
        <div>
          <h3 class="font-semibold mb-3">Basic Information</h3>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="text-sm text-gray-500">Class Name</label>
              <p class="font-medium">{{ selectedClass.name }}</p>
            </div>
            <div>
              <label class="text-sm text-gray-500">Class Teacher</label>
              <p class="font-medium">{{ selectedClass.classTeacher?.name || 'Not Assigned' }}</p>
            </div>
          </div>
        </div>

        <div>
          <h3 class="font-semibold mb-3">Sections</h3>
          <div class="grid grid-cols-2 gap-3">
            <div v-for="section in selectedClass.sections" :key="section.id" class="border rounded-lg p-3">
              <div class="flex justify-between items-center">
                <span class="font-medium">Section {{ section.name }}</span>
                <Badge variant="secondary">{{ section.studentCount }}/{{ section.capacity }}</Badge>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h3 class="font-semibold mb-3">Subject Teachers</h3>
          <div class="space-y-2">
            <div v-for="subject in selectedClass.subjectTeachers" :key="subject.id" class="flex justify-between">
              <span class="text-sm">{{ subject.subject }}</span>
              <span class="text-sm font-medium">{{ subject.teacher }}</span>
            </div>
          </div>
        </div>

        <div class="flex justify-end pt-4 border-t">
          <Button variant="ghost" @click="showDetailsModal = false">Close</Button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Classes', to: '/classes' }
]

const classes = ref<any[]>([])
const teachers = ref<any[]>([])
const searchQuery = ref('')
const showCreateModal = ref(false)
const showDetailsModal = ref(false)
const editingClass = ref<any>(null)
const selectedClass = ref<any>(null)
const saving = ref(false)

const classForm = reactive({
  name: '',
  classTeacherId: '',
  sections: [{ name: 'A', capacity: 40 }],
  subjects: [] as string[]
})

const availableSubjects = [
  { id: 'math', name: 'Mathematics' },
  { id: 'science', name: 'Science' },
  { id: 'english', name: 'English' },
  { id: 'history', name: 'History' },
  { id: 'geography', name: 'Geography' },
  { id: 'physics', name: 'Physics' },
  { id: 'chemistry', name: 'Chemistry' },
  { id: 'biology', name: 'Biology' },
  { id: 'computer', name: 'Computer Science' },
  { id: 'pe', name: 'Physical Education' }
]

// Mock data
const mockClasses = [
  {
    id: 1,
    name: 'Grade 10',
    classTeacher: { id: 1, name: 'Mr. John Smith' },
    sections: [
      { id: 1, name: 'A', capacity: 40, studentCount: 38 },
      { id: 2, name: 'B', capacity: 40, studentCount: 37 },
      { id: 3, name: 'C', capacity: 40, studentCount: 35 }
    ],
    subjects: ['math', 'science', 'english', 'history'],
    teachers: [
      { id: 1, name: 'Mr. John Smith' },
      { id: 2, name: 'Ms. Sarah Johnson' }
    ],
    totalStudents: 110,
    subjectTeachers: [
      { id: 1, subject: 'Mathematics', teacher: 'Mr. John Smith' },
      { id: 2, subject: 'Science', teacher: 'Ms. Sarah Johnson' },
      { id: 3, subject: 'English', teacher: 'Ms. Emily Brown' }
    ]
  },
  {
    id: 2,
    name: 'Grade 9',
    classTeacher: { id: 2, name: 'Ms. Sarah Johnson' },
    sections: [
      { id: 4, name: 'A', capacity: 40, studentCount: 40 },
      { id: 5, name: 'B', capacity: 40, studentCount: 39 }
    ],
    subjects: ['math', 'science', 'english', 'geography'],
    teachers: [
      { id: 2, name: 'Ms. Sarah Johnson' },
      { id: 3, name: 'Mr. David Wilson' }
    ],
    totalStudents: 79
  }
]

const mockTeachers = [
  { value: '1', label: 'Mr. John Smith' },
  { value: '2', label: 'Ms. Sarah Johnson' },
  { value: '3', label: 'Mr. David Wilson' },
  { value: '4', label: 'Ms. Emily Brown' }
]

const filteredClasses = computed(() => {
  if (!searchQuery.value) return classes.value
  return classes.value.filter(c =>
    c.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    c.classTeacher?.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const totalSections = computed(() => {
  return classes.value.reduce((sum, c) => sum + c.sections.length, 0)
})

const totalStudents = computed(() => {
  return classes.value.reduce((sum, c) => sum + c.totalStudents, 0)
})

const averageClassSize = computed(() => {
  if (totalSections.value === 0) return 0
  return Math.round(totalStudents.value / totalSections.value)
})

const subjectStats = computed(() => {
  const stats: Record<string, number> = {}
  classes.value.forEach(c => {
    c.subjects?.forEach((subjectId: string) => {
      const subject = availableSubjects.find(s => s.id === subjectId)
      if (subject) {
        stats[subject.name] = (stats[subject.name] || 0) + 1
      }
    })
  })
  return Object.entries(stats).map(([name, count]) => ({ name, count }))
})

const teacherOptions = computed(() => teachers.value)

const addSection = () => {
  classForm.sections.push({ name: '', capacity: 40 })
}

const removeSection = (index: number) => {
  if (classForm.sections.length > 1) {
    classForm.sections.splice(index, 1)
  }
}

const viewClass = (classItem: any) => {
  selectedClass.value = classItem
  showDetailsModal.value = true
}

const editClass = (classItem: any) => {
  editingClass.value = classItem
  classForm.name = classItem.name
  classForm.classTeacherId = classItem.classTeacher?.id || ''
  classForm.sections = classItem.sections.map((s: any) => ({
    name: s.name,
    capacity: s.capacity
  }))
  classForm.subjects = classItem.subjects || []
  showCreateModal.value = true
}

const deleteClass = async (classItem: any) => {
  if (confirm(`Delete ${classItem.name}? This action cannot be undone.`)) {
    try {
      classes.value = classes.value.filter(c => c.id !== classItem.id)
      showSuccess('Class deleted successfully')
    } catch (error) {
      showError('Failed to delete class')
    }
  }
}

const saveClass = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingClass.value) {
      // Update existing class
      const index = classes.value.findIndex(c => c.id === editingClass.value.id)
      if (index !== -1) {
        classes.value[index] = {
          ...classes.value[index],
          ...classForm,
          classTeacher: teachers.value.find(t => t.value === classForm.classTeacherId)
        }
      }
      showSuccess('Class updated successfully')
    } else {
      // Create new class
      const newClass = {
        id: Date.now(),
        ...classForm,
        classTeacher: teachers.value.find(t => t.value === classForm.classTeacherId),
        totalStudents: 0
      }
      classes.value.unshift(newClass)
      showSuccess('Class created successfully')
    }
    
    closeCreateModal()
  } catch (error) {
    showError('Failed to save class')
  } finally {
    saving.value = false
  }
}

const closeCreateModal = () => {
  showCreateModal.value = false
  editingClass.value = null
  // Reset form
  classForm.name = ''
  classForm.classTeacherId = ''
  classForm.sections = [{ name: 'A', capacity: 40 }]
  classForm.subjects = []
}

onMounted(() => {
  classes.value = mockClasses
  teachers.value = mockTeachers
})
</script>