<template>
  <div>
    <!-- Loading State -->
    <div v-if="loading" class="min-h-screen flex items-center justify-center">
      <div class="text-center">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
        <p class="mt-4 text-secondary-600 dark:text-secondary-400">Loading system overview...</p>
      </div>
    </div>

    <!-- Dashboard Content -->
    <div v-else>
      <!-- System Overview -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <!-- Header -->
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-gray-900 dark:text-white">System Management</h1>
          <p class="mt-2 text-lg text-gray-600 dark:text-gray-400">
            Manage all schools, monitor system health, and configure global settings
          </p>
        </div>

        <!-- Quick Stats -->
        <div class="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <Card v-for="stat in stats" :key="stat.label">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-secondary-600 dark:text-secondary-400">{{ stat.label }}</p>
                <p class="text-2xl font-bold text-secondary-900 dark:text-white mt-1">{{ stat.value }}</p>
                <p v-if="stat.change" :class="[
                  'text-xs mt-1',
                  stat.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
                ]">
                  <Icon :name="stat.changeType === 'increase' ? 'heroicons:arrow-up' : 'heroicons:arrow-down'" class="h-3 w-3 inline" />
                  {{ stat.change }}
                </p>
              </div>
              <div :class="['p-3 rounded-full', stat.bgClass]">
                <Icon :name="stat.icon" :class="['h-6 w-6', stat.iconClass]" />
              </div>
            </div>
          </Card>
        </div>

        <!-- Schools Grid View -->
        <div class="mb-8">
          <div class="flex items-center justify-between mb-6">
            <div>
              <h2 class="text-xl font-semibold text-gray-900 dark:text-white">Schools Overview</h2>
              <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Click on any school to manage settings, branding, and configurations
              </p>
            </div>
            <div class="flex items-center space-x-3">
              <Input
                v-model="searchQuery"
                placeholder="Search schools..."
                class="w-64"
              >
                <template #prefix>
                  <Icon name="heroicons:magnifying-glass" class="h-4 w-4 text-gray-400" />
                </template>
              </Input>
              <Button variant="primary" @click="showCreateModal = true">
                <Icon name="heroicons:plus" class="mr-2 h-4 w-4" />
                Add New School
              </Button>
            </div>
          </div>

          <!-- Schools Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div
              v-for="school in filteredSchools"
              :key="school.id"
              class="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer"
              @click="openSchoolDashboard(school)"
            >
              <div class="p-6">
                <!-- School Header -->
                <div class="flex items-start justify-between mb-4">
                  <div class="flex items-center space-x-4">
                    <img
                      :src="school.logo || '/default-school-logo.png'"
                      :alt="school.name"
                      class="h-12 w-12 rounded-lg object-cover"
                    />
                    <div>
                      <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
                        {{ school.name }}
                      </h3>
                      <p class="text-sm text-gray-600 dark:text-gray-400">
                        Code: {{ school.code }}
                      </p>
                    </div>
                  </div>
                  <Badge
                    :variant="school.isActive ? 'success' : 'danger'"
                    size="sm"
                  >
                    {{ school.isActive ? 'Active' : 'Inactive' }}
                  </Badge>
                </div>

                <!-- School Stats -->
                <div class="grid grid-cols-3 gap-4 mb-4">
                  <div class="text-center">
                    <p class="text-2xl font-bold text-gray-900 dark:text-white">
                      {{ school._count?.users || 0 }}
                    </p>
                    <p class="text-xs text-gray-600 dark:text-gray-400">Users</p>
                  </div>
                  <div class="text-center">
                    <p class="text-2xl font-bold text-gray-900 dark:text-white">
                      {{ school._count?.students || 0 }}
                    </p>
                    <p class="text-xs text-gray-600 dark:text-gray-400">Students</p>
                  </div>
                  <div class="text-center">
                    <p class="text-2xl font-bold text-gray-900 dark:text-white">
                      {{ school._count?.teachers || 0 }}
                    </p>
                    <p class="text-xs text-gray-600 dark:text-gray-400">Teachers</p>
                  </div>
                </div>

                <!-- School Info -->
                <div class="space-y-2 text-sm">
                  <div class="flex items-center justify-between">
                    <span class="text-gray-600 dark:text-gray-400">Plan:</span>
                    <Badge :variant="getPlanVariant(school.subscriptionPlan)">
                      {{ school.subscriptionPlan }}
                    </Badge>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-gray-600 dark:text-gray-400">Created:</span>
                    <span class="text-gray-900 dark:text-white">{{ formatDate(school.createdAt) }}</span>
                  </div>
                </div>

                <!-- Quick Actions -->
                <div class="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                  <div class="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      @click.stop="editSchool(school)"
                      title="Edit School"
                    >
                      <Icon name="heroicons:pencil" class="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      @click.stop="editBranding(school)"
                      title="Edit Branding"
                    >
                      <Icon name="heroicons:photo" class="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      @click.stop="viewReports(school)"
                      title="View Reports"
                    >
                      <Icon name="heroicons:chart-bar" class="h-4 w-4" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    @click.stop="toggleSchoolStatus(school)"
                    :class="school.isActive ? 'text-red-600' : 'text-green-600'"
                  >
                    <Icon :name="school.isActive ? 'heroicons:pause' : 'heroicons:play'" class="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- System Health & Recent Activity -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- System Health -->
          <Card>
            <template #header>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">System Health</h3>
            </template>
            <div class="space-y-4">
              <div v-for="service in systemHealth" :key="service.name" class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                  <div :class="[
                    'h-2 w-2 rounded-full',
                    service.status === 'healthy' ? 'bg-green-500' : 'bg-red-500'
                  ]"></div>
                  <span class="text-sm font-medium text-gray-900 dark:text-white">{{ service.name }}</span>
                </div>
                <span class="text-sm text-gray-600 dark:text-gray-400">{{ service.uptime }}</span>
              </div>
            </div>
          </Card>

          <!-- Recent Activity -->
          <Card>
            <template #header>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Recent Activity</h3>
            </template>
            <div class="space-y-4">
              <div v-for="activity in recentActivities" :key="activity.id" class="flex items-start space-x-3">
                <Icon :name="activity.icon" class="h-5 w-5 text-gray-400 mt-0.5" />
                <div class="flex-1">
                  <p class="text-sm text-gray-900 dark:text-white">{{ activity.description }}</p>
                  <p class="text-xs text-gray-600 dark:text-gray-400 mt-1">{{ activity.time }}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <!-- Create School Modal -->
      <Modal v-model:show="showCreateModal" title="Add New School" size="lg">
        <form @submit.prevent="createSchool" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <Input
              v-model="newSchool.code"
              label="School Code"
              placeholder="SCH001"
              required
              hint="Unique identifier (uppercase, no spaces)"
            />
            <Input
              v-model="newSchool.name"
              label="School Name"
              placeholder="Smart International School"
              required
            />
            <Input
              v-model="newSchool.email"
              type="email"
              label="Contact Email"
              required
            />
            <Input
              v-model="newSchool.phone"
              type="tel"
              label="Phone Number"
              required
            />
            <Input
              v-model="newSchool.address"
              label="Address"
              placeholder="123 Education Street"
              required
            />
            <Input
              v-model="newSchool.city"
              label="City"
              required
            />
            <Select
              v-model="newSchool.subscriptionPlan"
              label="Subscription Plan"
              :options="[
                { value: 'basic', label: 'Basic' },
                { value: 'premium', label: 'Premium' },
                { value: 'enterprise', label: 'Enterprise' }
              ]"
            />
            <Input
              v-model.number="newSchool.maxStudents"
              type="number"
              label="Max Students"
              placeholder="500"
            />
          </div>

          <div class="border-t pt-4">
            <h3 class="font-medium mb-3">School Admin Account</h3>
            <div class="grid grid-cols-2 gap-4">
              <Input
                v-model="newSchool.adminName"
                label="Admin Name"
                required
              />
              <Input
                v-model="newSchool.adminEmail"
                type="email"
                label="Admin Email"
                required
              />
              <Input
                v-model="newSchool.adminPassword"
                type="password"
                label="Admin Password"
                required
                hint="Min 8 characters"
              />
            </div>
          </div>

          <div class="flex justify-end space-x-3 pt-4">
            <Button variant="ghost" @click="showCreateModal = false">Cancel</Button>
            <Button type="submit" variant="primary" :loading="creating">Create School</Button>
          </div>
        </form>
      </Modal>

      <!-- Edit Branding Modal -->
      <Modal v-model:show="showBrandingModal" title="Edit School Branding" size="lg">
        <form @submit.prevent="saveBranding" class="space-y-4">
          <div class="text-center mb-6">
            <div class="inline-block relative">
              <img
                :src="brandingForm.logo || '/default-school-logo.png'"
                alt="School Logo"
                class="h-32 w-32 rounded-lg object-cover"
              />
              <label class="absolute bottom-0 right-0 bg-primary-600 text-white p-2 rounded-full cursor-pointer hover:bg-primary-700">
                <Icon name="heroicons:camera" class="h-4 w-4" />
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="handleLogoUpload"
                />
              </label>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <Input
              v-model="brandingForm.primaryColor"
              label="Primary Color"
              type="color"
            />
            <Input
              v-model="brandingForm.secondaryColor"
              label="Secondary Color"
              type="color"
            />
            <Select
              v-model="brandingForm.theme"
              label="Theme"
              :options="[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'auto', label: 'Auto' }
              ]"
            />
            <Input
              v-model="brandingForm.tagline"
              label="Tagline"
              placeholder="Excellence in Education"
            />
          </div>

          <div class="flex justify-end space-x-3 pt-4">
            <Button variant="ghost" @click="showBrandingModal = false">Cancel</Button>
            <Button type="submit" variant="primary" :loading="savingBranding">Save Branding</Button>
          </div>
        </form>
      </Modal>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import axios from 'axios'

// Use super-admin-dashboard layout
definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const config = useRuntimeConfig()
const router = useRouter()
const superAdmin = ref<any>(null)
const schools = ref<any[]>([])
const showCreateModal = ref(false)
const showBrandingModal = ref(false)
const creating = ref(false)
const savingBranding = ref(false)
const loading = ref(true)
const searchQuery = ref('')
const selectedSchool = ref<any>(null)

const stats = ref([
  { label: 'Total Schools', value: 0, icon: 'heroicons:building-office-2', bgClass: 'bg-blue-100 dark:bg-blue-900/20', iconClass: 'text-blue-600', change: '+12%', changeType: 'increase' },
  { label: 'Active Schools', value: 0, icon: 'heroicons:check-circle', bgClass: 'bg-green-100 dark:bg-green-900/20', iconClass: 'text-green-600' },
  { label: 'Total Students', value: 0, icon: 'heroicons:academic-cap', bgClass: 'bg-purple-100 dark:bg-purple-900/20', iconClass: 'text-purple-600', change: '+8%', changeType: 'increase' },
  { label: 'Total Teachers', value: 0, icon: 'heroicons:user-group', bgClass: 'bg-orange-100 dark:bg-orange-900/20', iconClass: 'text-orange-600' },
  { label: 'Monthly Revenue', value: '$0', icon: 'heroicons:currency-dollar', bgClass: 'bg-green-100 dark:bg-green-900/20', iconClass: 'text-green-600', change: '+15%', changeType: 'increase' }
])

const systemHealth = ref([
  { name: 'Database', status: 'healthy', uptime: '99.9%' },
  { name: 'API Server', status: 'healthy', uptime: '99.8%' },
  { name: 'File Storage', status: 'healthy', uptime: '100%' },
  { name: 'Email Service', status: 'healthy', uptime: '99.5%' }
])

const recentActivities = ref([
  { id: 1, icon: 'heroicons:plus-circle', description: 'New school "St. Mary\'s Academy" added', time: '2 hours ago' },
  { id: 2, icon: 'heroicons:pencil', description: 'Branding updated for "Green Valley School"', time: '5 hours ago' },
  { id: 3, icon: 'heroicons:user-plus', description: 'Admin created for "Sunshine School"', time: '1 day ago' },
  { id: 4, icon: 'heroicons:arrow-up-circle', description: 'Plan upgraded to Enterprise for "Elite Academy"', time: '2 days ago' }
])

const newSchool = reactive({
  code: '',
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  subscriptionPlan: 'basic',
  maxStudents: 500,
  adminName: '',
  adminEmail: '',
  adminPassword: ''
})

const brandingForm = reactive({
  logo: '',
  primaryColor: '#3B82F6',
  secondaryColor: '#1E40AF',
  theme: 'light',
  tagline: ''
})

const filteredSchools = computed(() => {
  if (!searchQuery.value) return schools.value
  return schools.value.filter(school =>
    school.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    school.code.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const getAuthHeader = () => {
  const token = localStorage.getItem('auth-token')
  return { Authorization: `Bearer ${token}` }
}

const fetchSchools = async () => {
  try {
    const response = await axios.get(`${config.public.apiBase}/super-admin/tenants`, {
      headers: getAuthHeader()
    })
    schools.value = response.data
    updateStats()
  } catch (error) {
    console.error('Failed to fetch schools:', error)
  }
}

const updateStats = () => {
  stats.value[0].value = schools.value.length
  stats.value[1].value = schools.value.filter(s => s.isActive).length
  stats.value[2].value = schools.value.reduce((sum, s) => sum + (s._count?.students || 0), 0)
  stats.value[3].value = schools.value.reduce((sum, s) => sum + (s._count?.teachers || 0), 0)
  // Calculate monthly revenue based on plans
  const revenue = schools.value.reduce((sum, s) => {
    const planPrices = { basic: 99, premium: 299, enterprise: 999 }
    return sum + (planPrices[s.subscriptionPlan] || 0)
  }, 0)
  stats.value[4].value = `$${revenue.toLocaleString()}`
}

const createSchool = async () => {
  creating.value = true
  try {
    await axios.post(`${config.public.apiBase}/super-admin/tenants`, newSchool, {
      headers: getAuthHeader()
    })
    showCreateModal.value = false
    await fetchSchools()
    // Reset form
    Object.assign(newSchool, {
      code: '',
      name: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      subscriptionPlan: 'basic',
      maxStudents: 500,
      adminName: '',
      adminEmail: '',
      adminPassword: ''
    })
  } catch (error: any) {
    alert(error.response?.data?.message || 'Failed to create school')
  } finally {
    creating.value = false
  }
}

const openSchoolDashboard = (school: any) => {
  // Navigate to school-specific management page
  router.push(`/super-admin/schools/${school.id}`)
}

const editSchool = (school: any) => {
  // Open edit modal
  router.push(`/super-admin/schools/${school.id}/edit`)
}

const editBranding = (school: any) => {
  selectedSchool.value = school
  brandingForm.logo = school.logo || ''
  brandingForm.primaryColor = school.primaryColor || '#3B82F6'
  brandingForm.secondaryColor = school.secondaryColor || '#1E40AF'
  brandingForm.theme = school.theme || 'light'
  brandingForm.tagline = school.tagline || ''
  showBrandingModal.value = true
}

const saveBranding = async () => {
  savingBranding.value = true
  try {
    await axios.put(
      `${config.public.apiBase}/super-admin/tenants/${selectedSchool.value.id}/branding`,
      brandingForm,
      { headers: getAuthHeader() }
    )
    showBrandingModal.value = false
    await fetchSchools()
  } catch (error) {
    console.error('Failed to save branding:', error)
  } finally {
    savingBranding.value = false
  }
}

const handleLogoUpload = async (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  // Convert to base64
  const reader = new FileReader()
  reader.onload = (e) => {
    brandingForm.logo = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

const viewReports = (school: any) => {
  router.push(`/super-admin/schools/${school.id}/reports`)
}

const toggleSchoolStatus = async (school: any) => {
  try {
    await axios.put(`${config.public.apiBase}/super-admin/tenants/${school.id}/toggle-status`, {}, {
      headers: getAuthHeader()
    })
    await fetchSchools()
  } catch (error) {
    console.error('Failed to toggle school status:', error)
  }
}

const getPlanVariant = (plan: string) => {
  const variants: Record<string, string> = {
    basic: 'secondary',
    premium: 'primary',
    enterprise: 'success'
  }
  return variants[plan] || 'secondary'
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString()
}

const { logout: performLogout } = useLogout()

const logout = async () => {
  await performLogout({
    reason: 'user',
    redirectTo: '/logout'
  })
}

onMounted(async () => {
  try {
    // Check auth
    const token = localStorage.getItem('auth-token')
    const userStr = localStorage.getItem('user-profile')
    const tenantCode = localStorage.getItem('tenant-code')
    
    if (!token || !userStr || tenantCode !== 'SUPERADMIN') {
      await router.push('/super-admin/login')
      return
    }
    
    superAdmin.value = JSON.parse(userStr)
    await fetchSchools()
  } catch (error) {
    console.error('Dashboard initialization error:', error)
    await router.push('/super-admin/login')
  } finally {
    loading.value = false
  }
})
</script>