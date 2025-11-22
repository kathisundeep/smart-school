<template>
  <div>
    <PageHeader title="Create New School" :breadcrumbs="breadcrumbs" />

    <div class="max-w-4xl mx-auto">
      <Card>
        <form @submit.prevent="createSchool" class="space-y-6">
          <!-- School Information -->
          <div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">School Information</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                v-model="form.code"
                label="School Code"
                placeholder="SCH001"
                required
                hint="Unique identifier (uppercase, no spaces)"
                :error="errors.code"
              />
              <Input
                v-model="form.name"
                label="School Name"
                placeholder="Smart International School"
                required
                :error="errors.name"
              />
              <Input
                v-model="form.email"
                type="email"
                label="Contact Email"
                placeholder="info@school.com"
                required
                :error="errors.email"
              />
              <Input
                v-model="form.phone"
                type="tel"
                label="Phone Number"
                placeholder="+1234567890"
                required
                :error="errors.phone"
              />
              <Textarea
                v-model="form.address"
                label="Address"
                placeholder="123 Education Street"
                required
                :error="errors.address"
                class="md:col-span-2"
              />
              <Input
                v-model="form.city"
                label="City"
                placeholder="New York"
                required
                :error="errors.city"
              />
              <Input
                v-model="form.state"
                label="State/Province"
                placeholder="NY"
                required
                :error="errors.state"
              />
              <Input
                v-model="form.country"
                label="Country"
                placeholder="USA"
                required
                :error="errors.country"
              />
              <Input
                v-model="form.zipCode"
                label="ZIP/Postal Code"
                placeholder="10001"
                required
                :error="errors.zipCode"
              />
            </div>
          </div>

          <!-- Subscription Plan -->
          <div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Subscription Plan</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                v-model="form.subscriptionPlan"
                label="Subscription Plan"
                :options="subscriptionPlans"
                required
                :error="errors.subscriptionPlan"
              />
              <Input
                v-model.number="form.maxStudents"
                type="number"
                label="Max Students"
                placeholder="500"
                required
                :error="errors.maxStudents"
              />
              <Input
                v-model.number="form.maxTeachers"
                type="number"
                label="Max Teachers"
                placeholder="50"
                required
                :error="errors.maxTeachers"
              />
              <Input
                v-model="form.subscriptionEndDate"
                type="date"
                label="Subscription End Date"
                required
                :error="errors.subscriptionEndDate"
              />
            </div>
          </div>

          <!-- School Settings -->
          <div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">School Settings</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                v-model="form.academicYearStart"
                label="Academic Year Start"
                :options="months"
                required
                :error="errors.academicYearStart"
              />
              <Select
                v-model="form.timeZone"
                label="Time Zone"
                :options="timeZones"
                required
                :error="errors.timeZone"
              />
              <Select
                v-model="form.dateFormat"
                label="Date Format"
                :options="dateFormats"
                required
                :error="errors.dateFormat"
              />
              <Select
                v-model="form.currency"
                label="Currency"
                :options="currencies"
                required
                :error="errors.currency"
              />
            </div>
          </div>

          <!-- Admin Account -->
          <div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">School Admin Account</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                v-model="form.adminName"
                label="Admin Name"
                placeholder="John Doe"
                required
                :error="errors.adminName"
              />
              <Input
                v-model="form.adminEmail"
                type="email"
                label="Admin Email"
                placeholder="admin@school.com"
                required
                :error="errors.adminEmail"
              />
              <Input
                v-model="form.adminPhone"
                type="tel"
                label="Admin Phone"
                placeholder="+1234567890"
                required
                :error="errors.adminPhone"
              />
              <Input
                v-model="form.adminPassword"
                type="password"
                label="Admin Password"
                placeholder="Min 8 characters"
                required
                :error="errors.adminPassword"
              />
            </div>
          </div>

          <!-- Additional Options -->
          <div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Additional Options</h3>
            <div class="space-y-3">
              <label class="flex items-center">
                <input
                  v-model="form.enableOnlineAdmissions"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Online Admissions</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="form.enableParentPortal"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Parent Portal</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="form.enableStudentPortal"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Enable Student Portal</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="form.sendWelcomeEmail"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">Send Welcome Email to Admin</span>
              </label>
            </div>
          </div>

          <!-- Form Actions -->
          <div class="flex justify-end space-x-3 pt-6 border-t">
            <Button variant="ghost" @click="handleCancel">Cancel</Button>
            <Button type="submit" variant="primary" :loading="creating">
              Create School
            </Button>
          </div>
        </form>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'Schools', to: '/super-admin/schools' },
  { label: 'Create New', to: '/super-admin/schools/new' }
]

const creating = ref(false)
const errors = ref<any>({})

const form = reactive({
  code: '',
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  country: '',
  zipCode: '',
  subscriptionPlan: 'basic',
  maxStudents: 500,
  maxTeachers: 50,
  subscriptionEndDate: '',
  academicYearStart: 'september',
  timeZone: 'UTC',
  dateFormat: 'MM/DD/YYYY',
  currency: 'USD',
  adminName: '',
  adminEmail: '',
  adminPhone: '',
  adminPassword: '',
  enableOnlineAdmissions: true,
  enableParentPortal: true,
  enableStudentPortal: true,
  sendWelcomeEmail: true
})

const subscriptionPlans = [
  { value: 'basic', label: 'Basic - Up to 500 students' },
  { value: 'premium', label: 'Premium - Up to 2000 students' },
  { value: 'enterprise', label: 'Enterprise - Unlimited students' }
]

const months = [
  { value: 'january', label: 'January' },
  { value: 'february', label: 'February' },
  { value: 'march', label: 'March' },
  { value: 'april', label: 'April' },
  { value: 'may', label: 'May' },
  { value: 'june', label: 'June' },
  { value: 'july', label: 'July' },
  { value: 'august', label: 'August' },
  { value: 'september', label: 'September' },
  { value: 'october', label: 'October' },
  { value: 'november', label: 'November' },
  { value: 'december', label: 'December' }
]

const timeZones = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (US)' },
  { value: 'America/Chicago', label: 'Central Time (US)' },
  { value: 'America/Denver', label: 'Mountain Time (US)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (US)' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
  { value: 'Asia/Shanghai', label: 'Shanghai' },
  { value: 'Asia/Kolkata', label: 'India' }
]

const dateFormats = [
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
]

const currencies = [
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'INR', label: 'INR - Indian Rupee' },
  { value: 'CAD', label: 'CAD - Canadian Dollar' },
  { value: 'AUD', label: 'AUD - Australian Dollar' }
]

const validateForm = () => {
  errors.value = {}
  
  if (!form.code) errors.value.code = 'School code is required'
  if (!form.name) errors.value.name = 'School name is required'
  if (!form.email) errors.value.email = 'Email is required'
  if (!form.phone) errors.value.phone = 'Phone is required'
  if (!form.address) errors.value.address = 'Address is required'
  if (!form.city) errors.value.city = 'City is required'
  if (!form.state) errors.value.state = 'State is required'
  if (!form.country) errors.value.country = 'Country is required'
  if (!form.zipCode) errors.value.zipCode = 'ZIP code is required'
  if (!form.adminName) errors.value.adminName = 'Admin name is required'
  if (!form.adminEmail) errors.value.adminEmail = 'Admin email is required'
  if (!form.adminPassword) errors.value.adminPassword = 'Admin password is required'
  
  if (form.adminPassword && form.adminPassword.length < 8) {
    errors.value.adminPassword = 'Password must be at least 8 characters'
  }
  
  return Object.keys(errors.value).length === 0
}

const createSchool = async () => {
  if (!validateForm()) return

  creating.value = true
  try {
    const response = await $api.post('/api/super-admin/schools', form)
    showSuccess('School created successfully')
    router.push(`/super-admin/schools/${response.data.id}`)
  } catch (error: any) {
    showError(error.response?.data?.message || 'Failed to create school')
  } finally {
    creating.value = false
  }
}

const handleCancel = () => {
  router.push('/super-admin/dashboard')
}
</script>