<template>
  <div>
    <PageHeader title="My Children" :breadcrumbs="breadcrumbs" />

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div 
        v-for="child in children" 
        :key="child.studentId"
        class="card hover:shadow-lg transition-shadow cursor-pointer"
        @click="viewChildDetails(child)"
      >
        <div class="card-body">
          <!-- Child Info -->
          <div class="flex items-start space-x-4">
            <div class="h-20 w-20 flex-shrink-0">
              <img
                v-if="child.student.user.profilePicture"
                :src="child.student.user.profilePicture"
                :alt="child.student.user.name"
                class="h-20 w-20 rounded-full object-cover"
              />
              <div v-else class="h-20 w-20 rounded-full bg-gray-300 flex items-center justify-center">
                <Icon name="mdi:account" class="text-gray-600 text-2xl" />
              </div>
            </div>
            <div class="flex-1">
              <h3 class="font-semibold text-lg">{{ child.student.user.name }}</h3>
              <p class="text-gray-600">Student ID: {{ child.student.studentId }}</p>
              <div class="mt-2 space-y-1">
                <p class="text-sm">
                  <span class="text-gray-500">Class:</span>
                  <span class="font-medium ml-1">{{ child.student.class.name }}{{ child.student.class.section ? ` - ${child.student.class.section}` : '' }}</span>
                </p>
                <p class="text-sm">
                  <span class="text-gray-500">Roll No:</span>
                  <span class="font-medium ml-1">{{ child.student.rollNumber }}</span>
                </p>
              </div>
            </div>
          </div>

          <!-- Quick Stats -->
          <div class="mt-6 grid grid-cols-2 gap-4">
            <div class="text-center p-3 bg-green-50 rounded-lg">
              <p class="text-2xl font-bold text-green-600">{{ child.attendance?.percentage || 0 }}%</p>
              <p class="text-xs text-gray-600">Attendance</p>
            </div>
            <div class="text-center p-3 bg-blue-50 rounded-lg">
              <p class="text-2xl font-bold text-blue-600">{{ child.performance?.grade || '-' }}</p>
              <p class="text-xs text-gray-600">Current Grade</p>
            </div>
          </div>

          <!-- Quick Actions -->
          <div class="mt-4 grid grid-cols-3 gap-2">
            <button 
              @click.stop="navigateTo('attendance', child)"
              class="flex flex-col items-center p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <Icon name="mdi:calendar-check" class="text-xl mb-1" />
              <span class="text-xs">Attendance</span>
            </button>
            <button 
              @click.stop="navigateTo('progress', child)"
              class="flex flex-col items-center p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <Icon name="mdi:chart-line" class="text-xl mb-1" />
              <span class="text-xs">Progress</span>
            </button>
            <button 
              @click.stop="navigateTo('fees', child)"
              class="flex flex-col items-center p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <Icon name="mdi:currency-inr" class="text-xl mb-1" />
              <span class="text-xs">Fees</span>
            </button>
          </div>

          <!-- Additional Info -->
          <div class="mt-4 pt-4 border-t space-y-2">
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Class Teacher:</span>
              <span class="font-medium">{{ child.classTeacher?.name || '-' }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Bus Route:</span>
              <span class="font-medium">{{ child.transport?.routeName || 'Not Using Bus' }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">House:</span>
              <span class="font-medium">{{ child.student.house || '-' }}</span>
            </div>
          </div>

          <!-- Status Indicators -->
          <div class="mt-4 flex flex-wrap gap-2">
            <span v-if="child.feeDue > 0" class="badge badge-red text-xs">
              Fee Due: ₹{{ formatCurrency(child.feeDue) }}
            </span>
            <span v-if="child.pendingHomework > 0" class="badge badge-yellow text-xs">
              {{ child.pendingHomework }} Pending Homework
            </span>
            <span v-if="child.unreadMessages > 0" class="badge badge-blue text-xs">
              {{ child.unreadMessages }} New Messages
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-if="!loading && children.length === 0" class="card">
      <div class="card-body text-center py-12">
        <Icon name="mdi:account-child" class="text-6xl text-gray-400 mb-4" />
        <p class="text-gray-600 text-lg">No children linked to your account</p>
        <p class="text-gray-500 mt-2">Please contact the school administration for assistance.</p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="i in 3" :key="i" class="card">
        <div class="card-body animate-pulse">
          <div class="flex items-start space-x-4">
            <div class="h-20 w-20 bg-gray-300 rounded-full"></div>
            <div class="flex-1 space-y-2">
              <div class="h-5 bg-gray-300 rounded w-3/4"></div>
              <div class="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          </div>
          <div class="mt-6 grid grid-cols-2 gap-4">
            <div class="h-16 bg-gray-300 rounded"></div>
            <div class="h-16 bg-gray-300 rounded"></div>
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
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: 'My Children', to: '/parent/children' }
]

const loading = ref(false)
const children = ref([])

// Fetch children with extended information
const fetchChildren = async () => {
  loading.value = true
  try {
    const response = await $api.get('/api/parent/children/detailed')
    children.value = response.data
  } catch (error) {
    showError('Failed to load children information')
  } finally {
    loading.value = false
  }
}

// View child details
const viewChildDetails = (child) => {
  router.push(`/parent/children/${child.studentId}`)
}

// Navigate to specific section
const navigateTo = (section, child) => {
  const routes = {
    attendance: `/parent/attendance?childId=${child.studentId}`,
    progress: `/parent/progress?childId=${child.studentId}`,
    fees: `/parent/fees?childId=${child.studentId}`
  }
  router.push(routes[section])
}

// Format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN').format(amount || 0)
}

onMounted(() => {
  fetchChildren()
})
</script>