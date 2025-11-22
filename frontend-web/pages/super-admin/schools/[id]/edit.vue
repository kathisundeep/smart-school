<template>
  <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="mb-8">
      <div class="flex items-center space-x-4 mb-4">
        <Button variant="ghost" @click="router.back()">
          <Icon name="heroicons:arrow-left" class="h-4 w-4" />
        </Button>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Edit School Information</h1>
      </div>
      <p class="text-gray-600 dark:text-gray-400">
        Update basic information and configuration for {{ school?.name }}
      </p>
    </div>

    <!-- Edit Form -->
    <Card>
      <form @submit.prevent="saveSchool" class="space-y-6">
        <!-- Basic Information -->
        <div>
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-4">Basic Information</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              v-model="form.code"
              label="School Code"
              hint="Unique identifier (cannot be changed)"
              disabled
            />
            <Input
              v-model="form.name"
              label="School Name"
              placeholder="Smart International School"
              required
            />
            <Input
              v-model="form.email"
              type="email"
              label="Contact Email"
              required
            />
            <Input
              v-model="form.phone"
              type="tel"
              label="Phone Number"
              required
            />
          </div>
        </div>

        <!-- Address Information -->
        <div class="border-t pt-6">
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-4">Address Information</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="md:col-span-2">
              <Input
                v-model="form.address"
                label="Street Address"
                placeholder="123 Education Street"
                required
              />
            </div>
            <Input
              v-model="form.city"
              label="City"
              required
            />
            <Input
              v-model="form.state"
              label="State/Province"
              required
            />
            <Input
              v-model="form.zipCode"
              label="ZIP/Postal Code"
              required
            />
            <Select
              v-model="form.country"
              label="Country"
              :options="countryOptions"
            />
          </div>
        </div>

        <!-- Subscription Information -->
        <div class="border-t pt-6">
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-4">Subscription & Limits</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              v-model="form.subscriptionPlan"
              label="Subscription Plan"
              :options="[
                { value: 'basic', label: 'Basic - $99/month' },
                { value: 'premium', label: 'Premium - $299/month' },
                { value: 'enterprise', label: 'Enterprise - $999/month' }
              ]"
            />
            <Input
              v-model.number="form.maxStudents"
              type="number"
              label="Maximum Students"
              placeholder="500"
              min="1"
              required
            />
            <Input
              v-model.number="form.maxTeachers"
              type="number"
              label="Maximum Teachers"
              placeholder="50"
              min="1"
            />
            <Input
              v-model.number="form.maxClasses"
              type="number"
              label="Maximum Classes"
              placeholder="20"
              min="1"
            />
          </div>
        </div>

        <!-- Additional Settings -->
        <div class="border-t pt-6">
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-4">Additional Settings</h3>
          <div class="space-y-4">
            <div>
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="form.isActive"
                  class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  School is active (users can login)
                </span>
              </label>
            </div>
            <div>
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="form.autoRenew"
                  class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  Auto-renew subscription
                </span>
              </label>
            </div>
            <div>
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="form.allowRegistration"
                  class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <span class="ml-2 text-sm text-gray-700 dark:text-gray-300">
                  Allow new user registration
                </span>
              </label>
            </div>
          </div>
        </div>

        <!-- Form Actions -->
        <div class="flex justify-end space-x-3 pt-6 border-t">
          <Button variant="ghost" @click="router.back()">
            Cancel
          </Button>
          <Button type="submit" variant="primary" :loading="saving">
            Save Changes
          </Button>
        </div>
      </form>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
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
const saving = ref(false)

// Form
const form = reactive({
  code: '',
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'US',
  subscriptionPlan: 'basic',
  maxStudents: 500,
  maxTeachers: 50,
  maxClasses: 20,
  isActive: true,
  autoRenew: true,
  allowRegistration: true
})

// Options
const countryOptions = [
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'AU', label: 'Australia' },
  { value: 'IN', label: 'India' },
  { value: 'OTHER', label: 'Other' }
]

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
    
    // Update form with school data
    Object.assign(form, {
      code: school.value.code,
      name: school.value.name,
      email: school.value.email,
      phone: school.value.phone,
      address: school.value.address || '',
      city: school.value.city || '',
      state: school.value.state || '',
      zipCode: school.value.zipCode || '',
      country: school.value.country || 'US',
      subscriptionPlan: school.value.subscriptionPlan,
      maxStudents: school.value.maxStudents || 500,
      maxTeachers: school.value.maxTeachers || 50,
      maxClasses: school.value.maxClasses || 20,
      isActive: school.value.isActive,
      autoRenew: school.value.autoRenew !== false,
      allowRegistration: school.value.allowRegistration !== false
    })
  } catch (error) {
    console.error('Failed to fetch school:', error)
  }
}

const saveSchool = async () => {
  saving.value = true
  try {
    await axios.put(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}`,
      form,
      { headers: getAuthHeader() }
    )
    router.push(`/super-admin/schools/${route.params.id}`)
  } catch (error: any) {
    alert(error.response?.data?.message || 'Failed to save school')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchSchool()
})
</script>