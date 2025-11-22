<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- School Header -->
    <div class="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
      <div class="flex items-start justify-between">
        <div class="flex items-center space-x-6">
          <img
            :src="school?.logo || '/default-school-logo.png'"
            :alt="school?.name"
            class="h-20 w-20 rounded-lg object-cover shadow-md"
          />
          <div>
            <h1 class="text-2xl font-bold text-gray-900 dark:text-white">{{ school?.name }}</h1>
            <p class="text-gray-600 dark:text-gray-400 mt-1">School Code: {{ school?.code }}</p>
            <div class="flex items-center space-x-4 mt-2">
              <Badge :variant="school?.isActive ? 'success' : 'danger'">
                {{ school?.isActive ? 'Active' : 'Inactive' }}
              </Badge>
              <Badge :variant="getPlanVariant(school?.subscriptionPlan)">
                {{ school?.subscriptionPlan }} Plan
              </Badge>
              <span class="text-sm text-gray-600 dark:text-gray-400">
                Created {{ formatDate(school?.createdAt) }}
              </span>
            </div>
          </div>
        </div>
        <div class="flex items-center space-x-3">
          <Button variant="secondary" @click="router.push('/super-admin/dashboard')">
            <Icon name="heroicons:arrow-left" class="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <Button variant="primary" @click="editSchool">
            <Icon name="heroicons:pencil" class="h-4 w-4 mr-2" />
            Edit School
          </Button>
        </div>
      </div>
    </div>

    <!-- Tabs -->
    <div class="mb-6">
      <nav class="flex space-x-8 border-b border-gray-200 dark:border-gray-700">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="[
            'py-2 px-1 border-b-2 font-medium text-sm transition-colors',
            activeTab === tab.id
              ? 'border-primary-500 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
          ]"
        >
          <Icon :name="tab.icon" class="h-4 w-4 inline mr-2" />
          {{ tab.label }}
        </button>
      </nav>
    </div>

    <!-- Tab Content -->
    <div>
      <!-- Overview Tab -->
      <div v-if="activeTab === 'overview'" class="space-y-6">
        <!-- Stats Grid -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card v-for="stat in schoolStats" :key="stat.label">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-600 dark:text-gray-400">{{ stat.label }}</p>
                <p class="text-2xl font-bold text-gray-900 dark:text-white mt-1">{{ stat.value }}</p>
              </div>
              <div :class="['p-3 rounded-full', stat.bgClass]">
                <Icon :name="stat.icon" :class="['h-6 w-6', stat.iconClass]" />
              </div>
            </div>
          </Card>
        </div>

        <!-- School Information -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <template #header>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">School Information</h3>
            </template>
            <dl class="space-y-4">
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Contact Email</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-white">{{ school?.email }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Phone Number</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-white">{{ school?.phone }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Address</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-white">
                  {{ school?.address }}<br>
                  {{ school?.city }}, {{ school?.state }} {{ school?.zipCode }}
                </dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Max Students Allowed</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-white">{{ school?.maxStudents }}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <template #header>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Subscription Details</h3>
            </template>
            <dl class="space-y-4">
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Current Plan</dt>
                <dd class="mt-1">
                  <Badge :variant="getPlanVariant(school?.subscriptionPlan)" size="lg">
                    {{ school?.subscriptionPlan }}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Billing Cycle</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-white">Monthly</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Next Billing Date</dt>
                <dd class="mt-1 text-sm text-gray-900 dark:text-white">{{ formatDate(nextBillingDate) }}</dd>
              </div>
              <div>
                <dt class="text-sm font-medium text-gray-500 dark:text-gray-400">Monthly Cost</dt>
                <dd class="mt-1 text-2xl font-bold text-gray-900 dark:text-white">${{ getPlanPrice(school?.subscriptionPlan) }}</dd>
              </div>
            </dl>
            <div class="mt-6">
              <Button variant="primary" @click="showUpgradeModal = true">
                <Icon name="heroicons:arrow-up-circle" class="h-4 w-4 mr-2" />
                Upgrade Plan
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <!-- Branding Tab -->
      <div v-if="activeTab === 'branding'" class="space-y-6">
        <Card>
          <template #header>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">School Branding</h3>
          </template>
          
          <form @submit.prevent="saveBranding" class="space-y-6">
            <!-- Logo Section -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                School Logo
              </label>
              <div class="flex items-center space-x-6">
                <div class="relative">
                  <img
                    :src="brandingForm.logo || school?.logo || '/default-school-logo.png'"
                    alt="School Logo"
                    class="h-32 w-32 rounded-lg object-cover shadow-md"
                  />
                  <label class="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700 shadow-lg">
                    <Icon name="heroicons:camera" class="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      @change="handleLogoUpload"
                    />
                  </label>
                </div>
                <div class="flex-1">
                  <p class="text-sm text-gray-600 dark:text-gray-400">
                    Upload a square logo for best results. Recommended size: 512x512px
                  </p>
                  <div class="mt-2 space-x-2">
                    <Button type="button" variant="secondary" size="sm" @click="removeLogo">
                      Remove Logo
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Colors Section -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Primary Color
                </label>
                <div class="flex items-center space-x-3">
                  <input
                    type="color"
                    v-model="brandingForm.primaryColor"
                    class="h-10 w-20"
                  />
                  <Input
                    v-model="brandingForm.primaryColor"
                    placeholder="#3B82F6"
                    class="flex-1"
                  />
                </div>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Secondary Color
                </label>
                <div class="flex items-center space-x-3">
                  <input
                    type="color"
                    v-model="brandingForm.secondaryColor"
                    class="h-10 w-20"
                  />
                  <Input
                    v-model="brandingForm.secondaryColor"
                    placeholder="#1E40AF"
                    class="flex-1"
                  />
                </div>
              </div>
            </div>

            <!-- Theme and Tagline -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Select
                v-model="brandingForm.theme"
                label="Default Theme"
                :options="[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                  { value: 'auto', label: 'Auto (System)' }
                ]"
              />
              <Input
                v-model="brandingForm.tagline"
                label="School Tagline"
                placeholder="Excellence in Education"
              />
            </div>

            <!-- Custom CSS -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Custom CSS (Advanced)
              </label>
              <textarea
                v-model="brandingForm.customCss"
                rows="6"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                placeholder="/* Custom CSS for this school */"
              ></textarea>
            </div>

            <div class="flex justify-end space-x-3">
              <Button type="button" variant="secondary" @click="resetBranding">
                Reset to Default
              </Button>
              <Button type="submit" variant="primary" :loading="savingBranding">
                Save Branding
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <!-- Users Tab -->
      <div v-if="activeTab === 'users'" class="space-y-6">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">School Users</h3>
          <Button variant="primary" @click="showAddUserModal = true">
            <Icon name="heroicons:user-plus" class="h-4 w-4 mr-2" />
            Add User
          </Button>
        </div>

        <Card>
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                <tr>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    User
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Role
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Last Login
                  </th>
                  <th class="relative px-6 py-3">
                    <span class="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody class="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                <tr v-for="user in users" :key="user.id">
                  <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                      <img
                        :src="user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}`"
                        :alt="user.name"
                        class="h-10 w-10 rounded-full"
                      />
                      <div class="ml-4">
                        <div class="text-sm font-medium text-gray-900 dark:text-white">
                          {{ user.name }}
                        </div>
                        <div class="text-sm text-gray-500 dark:text-gray-400">
                          {{ user.email }}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <Badge :variant="getRoleVariant(user.role)">
                      {{ user.role }}
                    </Badge>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap">
                    <Badge :variant="user.isActive ? 'success' : 'danger'" size="sm">
                      {{ user.isActive ? 'Active' : 'Inactive' }}
                    </Badge>
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {{ user.lastLogin ? formatDate(user.lastLogin) : 'Never' }}
                  </td>
                  <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button variant="ghost" size="sm" @click="editUser(user)">
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" @click="resetUserPassword(user)" class="text-orange-600">
                      Reset Password
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <!-- Activity Tab -->
      <div v-if="activeTab === 'activity'" class="space-y-6">
        <Card>
          <template #header>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Recent Activity</h3>
          </template>
          
          <div class="space-y-4">
            <div v-for="activity in activities" :key="activity.id" class="flex items-start space-x-3">
              <div :class="[
                'flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center',
                getActivityColor(activity.type)
              ]">
                <Icon :name="getActivityIcon(activity.type)" class="h-4 w-4" />
              </div>
              <div class="flex-1">
                <p class="text-sm text-gray-900 dark:text-white">
                  <span class="font-medium">{{ activity.user }}</span>
                  {{ activity.action }}
                </p>
                <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {{ activity.timestamp }}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <!-- Settings Tab -->
      <div v-if="activeTab === 'settings'" class="space-y-6">
        <Card>
          <template #header>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">School Settings</h3>
          </template>
          
          <form @submit.prevent="saveSettings" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                v-model="settingsForm.academicYearStart"
                type="date"
                label="Academic Year Start"
              />
              <Input
                v-model="settingsForm.academicYearEnd"
                type="date"
                label="Academic Year End"
              />
              <Select
                v-model="settingsForm.timezone"
                label="Timezone"
                :options="timezoneOptions"
              />
              <Select
                v-model="settingsForm.dateFormat"
                label="Date Format"
                :options="[
                  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
                  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
                ]"
              />
            </div>

            <div class="border-t pt-6">
              <h4 class="font-medium text-gray-900 dark:text-white mb-4">Features</h4>
              <div class="space-y-3">
                <label class="flex items-center">
                  <input
                    type="checkbox"
                    v-model="settingsForm.features.attendance"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Attendance Module</span>
                </label>
                <label class="flex items-center">
                  <input
                    type="checkbox"
                    v-model="settingsForm.features.homework"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Homework Module</span>
                </label>
                <label class="flex items-center">
                  <input
                    type="checkbox"
                    v-model="settingsForm.features.fees"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Fee Management</span>
                </label>
                <label class="flex items-center">
                  <input
                    type="checkbox"
                    v-model="settingsForm.features.transport"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                  <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Transport Module</span>
                </label>
              </div>
            </div>

            <div class="flex justify-end space-x-3">
              <Button type="submit" variant="primary" :loading="savingSettings">
                Save Settings
              </Button>
            </div>
          </form>
        </Card>

        <!-- Danger Zone -->
        <Card class="border-red-200 dark:border-red-800">
          <template #header>
            <h3 class="text-lg font-semibold text-red-600 dark:text-red-400">Danger Zone</h3>
          </template>
          
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h4 class="font-medium text-gray-900 dark:text-white">Disable School</h4>
                <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Temporarily disable access to this school
                </p>
              </div>
              <Button
                variant="secondary"
                @click="toggleSchoolStatus"
                :class="school?.isActive ? 'text-red-600' : 'text-green-600'"
              >
                {{ school?.isActive ? 'Disable School' : 'Enable School' }}
              </Button>
            </div>
            <div class="flex items-center justify-between">
              <div>
                <h4 class="font-medium text-gray-900 dark:text-white">Delete School</h4>
                <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Permanently delete this school and all its data
                </p>
              </div>
              <Button variant="danger" @click="showDeleteModal = true">
                Delete School
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>

    <!-- Modals -->
    <!-- Add User Modal -->
    <Modal v-model:show="showAddUserModal" title="Add New User" size="lg">
      <form @submit.prevent="addUser" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <Input v-model="newUser.name" label="Full Name" required />
          <Input v-model="newUser.email" type="email" label="Email" required />
          <Select
            v-model="newUser.role"
            label="Role"
            :options="[
              { value: 'ADMIN', label: 'Admin' },
              { value: 'TEACHER', label: 'Teacher' },
              { value: 'STUDENT', label: 'Student' },
              { value: 'PARENT', label: 'Parent' },
              { value: 'STAFF', label: 'Staff' }
            ]"
          />
          <Input v-model="newUser.password" type="password" label="Password" required />
        </div>
        <div class="flex justify-end space-x-3">
          <Button variant="ghost" @click="showAddUserModal = false">Cancel</Button>
          <Button type="submit" variant="primary" :loading="addingUser">Add User</Button>
        </div>
      </form>
    </Modal>

    <!-- Delete Confirmation Modal -->
    <Modal v-model:show="showDeleteModal" title="Delete School" size="md">
      <div class="text-center">
        <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
          <Icon name="heroicons:exclamation-triangle" class="h-6 w-6 text-red-600" />
        </div>
        <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">
          Are you absolutely sure?
        </h3>
        <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">
          This action cannot be undone. This will permanently delete the school
          <strong>{{ school?.name }}</strong> and all of its data.
        </p>
        <Input
          v-model="deleteConfirmation"
          placeholder="Type the school name to confirm"
          class="mb-4"
        />
        <div class="flex justify-center space-x-3">
          <Button variant="ghost" @click="showDeleteModal = false">Cancel</Button>
          <Button
            variant="danger"
            @click="deleteSchool"
            :disabled="deleteConfirmation !== school?.name"
          >
            Delete School
          </Button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'

// Use super-admin-dashboard layout
definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

// State
const school = ref<any>(null)
const users = ref<any[]>([])
const activities = ref<any[]>([])
const activeTab = ref('overview')
const loading = ref(true)

// Modals
const showAddUserModal = ref(false)
const showDeleteModal = ref(false)
const showUpgradeModal = ref(false)

// Loading states
const savingBranding = ref(false)
const savingSettings = ref(false)
const addingUser = ref(false)

// Delete confirmation
const deleteConfirmation = ref('')

// Tabs
const tabs = [
  { id: 'overview', label: 'Overview', icon: 'heroicons:chart-bar' },
  { id: 'branding', label: 'Branding', icon: 'heroicons:photo' },
  { id: 'users', label: 'Users', icon: 'heroicons:users' },
  { id: 'activity', label: 'Activity', icon: 'heroicons:clock' },
  { id: 'settings', label: 'Settings', icon: 'heroicons:cog-6-tooth' }
]

// School stats
const schoolStats = computed(() => [
  { label: 'Total Users', value: school.value?._count?.users || 0, icon: 'heroicons:users', bgClass: 'bg-blue-100 dark:bg-blue-900/20', iconClass: 'text-blue-600' },
  { label: 'Students', value: school.value?._count?.students || 0, icon: 'heroicons:academic-cap', bgClass: 'bg-green-100 dark:bg-green-900/20', iconClass: 'text-green-600' },
  { label: 'Teachers', value: school.value?._count?.teachers || 0, icon: 'heroicons:user-group', bgClass: 'bg-purple-100 dark:bg-purple-900/20', iconClass: 'text-purple-600' },
  { label: 'Classes', value: school.value?._count?.classes || 0, icon: 'heroicons:building-library', bgClass: 'bg-orange-100 dark:bg-orange-900/20', iconClass: 'text-orange-600' }
])

// Forms
const brandingForm = reactive({
  logo: '',
  primaryColor: '#3B82F6',
  secondaryColor: '#1E40AF',
  theme: 'light',
  tagline: '',
  customCss: ''
})

const settingsForm = reactive({
  academicYearStart: '',
  academicYearEnd: '',
  timezone: 'UTC',
  dateFormat: 'MM/DD/YYYY',
  features: {
    attendance: true,
    homework: true,
    fees: true,
    transport: true
  }
})

const newUser = reactive({
  name: '',
  email: '',
  role: 'TEACHER',
  password: ''
})

// Mock data
const timezoneOptions = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time' },
  { value: 'America/Chicago', label: 'Central Time' },
  { value: 'America/Denver', label: 'Mountain Time' },
  { value: 'America/Los_Angeles', label: 'Pacific Time' }
]

// Mock activities
activities.value = [
  { id: 1, type: 'user', user: 'John Admin', action: 'added new teacher Sarah Johnson', timestamp: '2 hours ago' },
  { id: 2, type: 'settings', user: 'System', action: 'updated school settings', timestamp: '5 hours ago' },
  { id: 3, type: 'branding', user: 'John Admin', action: 'updated school logo', timestamp: 'Yesterday' },
  { id: 4, type: 'user', user: 'Jane Manager', action: 'disabled user account for Tom Wilson', timestamp: '2 days ago' }
]

// Mock users
users.value = [
  { id: 1, name: 'John Admin', email: 'admin@school.com', role: 'ADMIN', isActive: true, lastLogin: new Date() },
  { id: 2, name: 'Sarah Johnson', email: 'sarah@school.com', role: 'TEACHER', isActive: true, lastLogin: new Date() },
  { id: 3, name: 'Mike Student', email: 'mike@school.com', role: 'STUDENT', isActive: true, lastLogin: null },
  { id: 4, name: 'Parent User', email: 'parent@school.com', role: 'PARENT', isActive: true, lastLogin: new Date() }
]

// Computed
const nextBillingDate = computed(() => {
  const date = new Date()
  date.setMonth(date.getMonth() + 1)
  return date
})

// Methods
const getAuthHeader = () => {
  const token = localStorage.getItem('auth-token')
  return { Authorization: `Bearer ${token}` }
}

const fetchSchool = async () => {
  try {
    const response = await axios.get(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}`,
      { headers: getAuthHeader() }
    )
    school.value = response.data
    
    // Update forms with school data
    brandingForm.logo = school.value.logo || ''
    brandingForm.primaryColor = school.value.primaryColor || '#3B82F6'
    brandingForm.secondaryColor = school.value.secondaryColor || '#1E40AF'
    brandingForm.theme = school.value.theme || 'light'
    brandingForm.tagline = school.value.tagline || ''
  } catch (error) {
    console.error('Failed to fetch school:', error)
  } finally {
    loading.value = false
  }
}

const saveBranding = async () => {
  savingBranding.value = true
  try {
    await axios.put(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}/branding`,
      brandingForm,
      { headers: getAuthHeader() }
    )
    await fetchSchool()
  } catch (error) {
    console.error('Failed to save branding:', error)
  } finally {
    savingBranding.value = false
  }
}

const saveSettings = async () => {
  savingSettings.value = true
  try {
    await axios.put(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}/settings`,
      settingsForm,
      { headers: getAuthHeader() }
    )
  } catch (error) {
    console.error('Failed to save settings:', error)
  } finally {
    savingSettings.value = false
  }
}

const handleLogoUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    brandingForm.logo = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

const removeLogo = () => {
  brandingForm.logo = ''
}

const resetBranding = () => {
  brandingForm.logo = ''
  brandingForm.primaryColor = '#3B82F6'
  brandingForm.secondaryColor = '#1E40AF'
  brandingForm.theme = 'light'
  brandingForm.tagline = ''
  brandingForm.customCss = ''
}

const editSchool = () => {
  router.push(`/super-admin/schools/${route.params.id}/edit`)
}

const toggleSchoolStatus = async () => {
  try {
    await axios.put(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}/toggle-status`,
      {},
      { headers: getAuthHeader() }
    )
    await fetchSchool()
  } catch (error) {
    console.error('Failed to toggle school status:', error)
  }
}

const deleteSchool = async () => {
  if (deleteConfirmation.value !== school.value?.name) return
  
  try {
    await axios.delete(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}`,
      { headers: getAuthHeader() }
    )
    router.push('/super-admin/dashboard')
  } catch (error) {
    console.error('Failed to delete school:', error)
  }
}

const addUser = async () => {
  addingUser.value = true
  try {
    // API call to add user
    showAddUserModal.value = false
    // Reset form
    Object.assign(newUser, {
      name: '',
      email: '',
      role: 'TEACHER',
      password: ''
    })
  } catch (error) {
    console.error('Failed to add user:', error)
  } finally {
    addingUser.value = false
  }
}

const editUser = (user: any) => {
  // Open edit user modal
  console.log('Edit user:', user)
}

const resetUserPassword = (user: any) => {
  // Reset user password
  console.log('Reset password for:', user)
}

// Helper functions
const getPlanVariant = (plan: string) => {
  const variants: Record<string, string> = {
    basic: 'secondary',
    premium: 'primary',
    enterprise: 'success'
  }
  return variants[plan] || 'secondary'
}

const getPlanPrice = (plan: string) => {
  const prices: Record<string, number> = {
    basic: 99,
    premium: 299,
    enterprise: 999
  }
  return prices[plan] || 0
}

const getRoleVariant = (role: string) => {
  const variants: Record<string, string> = {
    ADMIN: 'danger',
    TEACHER: 'primary',
    STUDENT: 'secondary',
    PARENT: 'warning',
    STAFF: 'info'
  }
  return variants[role] || 'secondary'
}

const getActivityIcon = (type: string) => {
  const icons: Record<string, string> = {
    user: 'heroicons:user',
    settings: 'heroicons:cog-6-tooth',
    branding: 'heroicons:photo',
    payment: 'heroicons:credit-card'
  }
  return icons[type] || 'heroicons:information-circle'
}

const getActivityColor = (type: string) => {
  const colors: Record<string, string> = {
    user: 'bg-blue-100 text-blue-600 dark:bg-blue-900/20',
    settings: 'bg-gray-100 text-gray-600 dark:bg-gray-900/20',
    branding: 'bg-purple-100 text-purple-600 dark:bg-purple-900/20',
    payment: 'bg-green-100 text-green-600 dark:bg-green-900/20'
  }
  return colors[type] || 'bg-gray-100 text-gray-600'
}

const formatDate = (date: string | Date) => {
  return new Date(date).toLocaleDateString()
}

onMounted(() => {
  fetchSchool()
})
</script>