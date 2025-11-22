<template>
  <div>
    <PageHeader title="My Classes" :breadcrumbs="breadcrumbs" />

    <!-- Current Class Info -->
    <div class="card mb-6">
      <div class="card-body">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-semibold">{{ currentClass.name }}{{ currentClass.section ? ` - Section ${currentClass.section}` : '' }}</h3>
            <p class="text-gray-600 mt-1">Academic Year: {{ currentClass.academicYear }}</p>
          </div>
          <div class="text-right">
            <p class="text-sm text-gray-600">Class Teacher</p>
            <p class="font-medium">{{ currentClass.classTeacher }}</p>
          </div>
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p class="text-sm text-gray-600">Roll Number</p>
            <p class="font-medium">{{ currentClass.rollNumber }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Total Students</p>
            <p class="font-medium">{{ currentClass.totalStudents }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Room Number</p>
            <p class="font-medium">{{ currentClass.roomNumber }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Class Rank</p>
            <p class="font-medium">#{{ currentClass.rank || '-' }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Subjects -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">My Subjects</h3>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <div 
                v-for="subject in subjects" 
                :key="subject.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                @click="viewSubjectDetails(subject)"
              >
                <div class="flex justify-between items-start">
                  <div>
                    <h4 class="font-semibold text-lg">{{ subject.name }}</h4>
                    <p class="text-gray-600">{{ subject.code }}</p>
                    <div class="mt-2 flex items-center space-x-4 text-sm">
                      <div class="flex items-center space-x-1">
                        <Icon name="mdi:account" class="text-gray-500" />
                        <span>{{ subject.teacher }}</span>
                      </div>
                      <div class="flex items-center space-x-1">
                        <Icon name="mdi:clock-outline" class="text-gray-500" />
                        <span>{{ subject.periodsPerWeek }} periods/week</span>
                      </div>
                    </div>
                  </div>
                  <div class="text-right">
                    <p class="text-2xl font-bold" :class="getGradeColor(subject.currentGrade)">
                      {{ subject.currentGrade || '-' }}
                    </p>
                    <p class="text-sm text-gray-600">Current Grade</p>
                  </div>
                </div>
                
                <!-- Progress Bar -->
                <div class="mt-4">
                  <div class="flex justify-between text-sm mb-1">
                    <span>Course Progress</span>
                    <span>{{ subject.progress }}%</span>
                  </div>
                  <div class="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      class="h-2 rounded-full transition-all"
                      :class="getProgressBarColor(subject.progress)"
                      :style="{ width: `${subject.progress}%` }"
                    ></div>
                  </div>
                </div>

                <!-- Quick Stats -->
                <div class="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div class="bg-gray-50 rounded p-2">
                    <p class="text-xs text-gray-600">Attendance</p>
                    <p class="font-medium">{{ subject.attendance }}%</p>
                  </div>
                  <div class="bg-gray-50 rounded p-2">
                    <p class="text-xs text-gray-600">Assignments</p>
                    <p class="font-medium">{{ subject.completedAssignments }}/{{ subject.totalAssignments }}</p>
                  </div>
                  <div class="bg-gray-50 rounded p-2">
                    <p class="text-xs text-gray-600">Next Class</p>
                    <p class="font-medium text-xs">{{ subject.nextClass }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Today's Classes -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Today's Schedule</h3>
          </div>
          <div class="card-body">
            <div v-if="todayClasses.length > 0" class="space-y-3">
              <div 
                v-for="class_ in todayClasses" 
                :key="class_.id"
                class="flex items-center space-x-3 p-2 rounded"
                :class="class_.isActive ? 'bg-blue-50' : ''"
              >
                <div class="text-center">
                  <p class="text-xs text-gray-600">{{ class_.period }}</p>
                  <p class="text-sm font-medium">{{ class_.time }}</p>
                </div>
                <div class="flex-1">
                  <p class="font-medium">{{ class_.subject }}</p>
                  <p class="text-xs text-gray-600">{{ class_.teacher }}</p>
                </div>
                <div v-if="class_.isActive">
                  <span class="badge badge-blue text-xs">Now</span>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-8 text-gray-500">
              <Icon name="mdi:calendar-off" class="text-4xl mb-2" />
              <p class="text-sm">No classes today</p>
            </div>
          </div>
        </div>

        <!-- Class Resources -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Class Resources</h3>
          </div>
          <div class="card-body space-y-3">
            <a 
              v-for="resource in classResources" 
              :key="resource.id"
              :href="resource.url"
              target="_blank"
              class="flex items-center space-x-3 p-2 rounded hover:bg-gray-50"
            >
              <Icon :name="resource.icon" class="text-xl" :class="resource.color" />
              <div class="flex-1">
                <p class="font-medium text-sm">{{ resource.name }}</p>
                <p class="text-xs text-gray-600">{{ resource.description }}</p>
              </div>
              <Icon name="mdi:open-in-new" class="text-gray-400" />
            </a>
          </div>
        </div>

        <!-- Classmates -->
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Classmates</h3>
            <button @click="showAllClassmates" class="text-blue-600 hover:text-blue-800 text-sm">
              View All
            </button>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="classmate in topClassmates" :key="classmate.id" class="flex items-center space-x-3">
                <div class="h-8 w-8 flex-shrink-0">
                  <img
                    v-if="classmate.profilePicture"
                    :src="classmate.profilePicture"
                    :alt="classmate.name"
                    class="h-8 w-8 rounded-full"
                  />
                  <div v-else class="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                    <Icon name="mdi:account" class="text-gray-600 text-sm" />
                  </div>
                </div>
                <div class="flex-1">
                  <p class="font-medium text-sm">{{ classmate.name }}</p>
                  <p class="text-xs text-gray-600">Roll No: {{ classmate.rollNumber }}</p>
                </div>
                <div v-if="classmate.rank <= 3">
                  <Icon 
                    :name="getRankIcon(classmate.rank)" 
                    class="text-xl"
                    :class="getRankColor(classmate.rank)"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const router = useRouter()
const { $api } = useApi()
const { showError } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'My Classes', to: '/student/classes' }
]

const currentClass = ref({
  name: 'Class 10',
  section: 'A',
  academicYear: '2024-2025',
  classTeacher: 'Mrs. Sarah Johnson',
  rollNumber: '15',
  totalStudents: 35,
  roomNumber: '301',
  rank: 5
})

const subjects = ref([])
const todayClasses = ref([])
const topClassmates = ref([])

const classResources = ref([
  {
    id: 1,
    name: 'Class Syllabus',
    description: 'Complete syllabus for all subjects',
    icon: 'mdi:file-document',
    color: 'text-blue-500',
    url: '#'
  },
  {
    id: 2,
    name: 'Study Materials',
    description: 'Notes and reference materials',
    icon: 'mdi:book-open',
    color: 'text-green-500',
    url: '/student/materials'
  },
  {
    id: 3,
    name: 'Online Library',
    description: 'Access digital books and resources',
    icon: 'mdi:library',
    color: 'text-purple-500',
    url: '/student/library'
  },
  {
    id: 4,
    name: 'Class Forum',
    description: 'Discuss with classmates',
    icon: 'mdi:forum',
    color: 'text-orange-500',
    url: '#'
  }
])

// Fetch class data
const fetchClassData = async () => {
  try {
    const response = await $api.get('/api/student/classes')
    subjects.value = response.data.subjects || []
    todayClasses.value = response.data.todayClasses || []
    topClassmates.value = response.data.topClassmates || []
  } catch (error) {
    showError('Failed to load class information')
  }
}

// Get grade color
const getGradeColor = (grade) => {
  if (!grade) return 'text-gray-400'
  const gradeValue = grade.charAt(0)
  if (gradeValue === 'A') return 'text-green-600'
  if (gradeValue === 'B') return 'text-blue-600'
  if (gradeValue === 'C') return 'text-yellow-600'
  return 'text-red-600'
}

// Get progress bar color
const getProgressBarColor = (progress) => {
  if (progress >= 80) return 'bg-green-500'
  if (progress >= 60) return 'bg-blue-500'
  if (progress >= 40) return 'bg-yellow-500'
  return 'bg-red-500'
}

// Get rank icon
const getRankIcon = (rank) => {
  const icons = {
    1: 'mdi:trophy',
    2: 'mdi:medal',
    3: 'mdi:medal-outline'
  }
  return icons[rank] || ''
}

// Get rank color
const getRankColor = (rank) => {
  const colors = {
    1: 'text-yellow-500',
    2: 'text-gray-400',
    3: 'text-orange-500'
  }
  return colors[rank] || ''
}

// View subject details
const viewSubjectDetails = (subject) => {
  router.push(`/student/subjects/${subject.id}`)
}

// Show all classmates
const showAllClassmates = () => {
  router.push('/student/classmates')
}

onMounted(() => {
  // Mock data
  subjects.value = [
    {
      id: 1,
      name: 'Mathematics',
      code: 'MATH101',
      teacher: 'Mr. John Smith',
      periodsPerWeek: 6,
      currentGrade: 'A',
      progress: 75,
      attendance: 92,
      completedAssignments: 12,
      totalAssignments: 15,
      nextClass: 'Tomorrow 9:00 AM'
    },
    {
      id: 2,
      name: 'Science',
      code: 'SCI101',
      teacher: 'Dr. Emily Brown',
      periodsPerWeek: 5,
      currentGrade: 'B+',
      progress: 68,
      attendance: 88,
      completedAssignments: 10,
      totalAssignments: 12,
      nextClass: 'Today 2:00 PM'
    },
    {
      id: 3,
      name: 'English',
      code: 'ENG101',
      teacher: 'Ms. Lisa Davis',
      periodsPerWeek: 5,
      currentGrade: 'A-',
      progress: 80,
      attendance: 95,
      completedAssignments: 14,
      totalAssignments: 14,
      nextClass: 'Tomorrow 11:00 AM'
    },
    {
      id: 4,
      name: 'History',
      code: 'HIST101',
      teacher: 'Mr. Robert Wilson',
      periodsPerWeek: 4,
      currentGrade: 'B',
      progress: 60,
      attendance: 90,
      completedAssignments: 8,
      totalAssignments: 10,
      nextClass: 'Tomorrow 3:00 PM'
    }
  ]
  
  todayClasses.value = [
    {
      id: 1,
      period: '1st',
      time: '9:00 AM',
      subject: 'Mathematics',
      teacher: 'Mr. John Smith',
      isActive: false
    },
    {
      id: 2,
      period: '2nd',
      time: '10:00 AM',
      subject: 'English',
      teacher: 'Ms. Lisa Davis',
      isActive: false
    },
    {
      id: 3,
      period: '3rd',
      time: '11:00 AM',
      subject: 'Science',
      teacher: 'Dr. Emily Brown',
      isActive: true
    },
    {
      id: 4,
      period: '4th',
      time: '12:00 PM',
      subject: 'History',
      teacher: 'Mr. Robert Wilson',
      isActive: false
    }
  ]
  
  topClassmates.value = [
    {
      id: 1,
      name: 'Alice Johnson',
      rollNumber: '01',
      profilePicture: null,
      rank: 1
    },
    {
      id: 2,
      name: 'Bob Smith',
      rollNumber: '02',
      profilePicture: null,
      rank: 2
    },
    {
      id: 3,
      name: 'Carol Williams',
      rollNumber: '03',
      profilePicture: null,
      rank: 3
    }
  ]
  
  fetchClassData()
})
</script>