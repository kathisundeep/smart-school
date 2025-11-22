<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-100 dark:from-secondary-900 dark:to-secondary-800 flex items-center justify-center px-4">
    <div class="max-w-md w-full">
      <!-- Back Button -->
      <NuxtLink 
        to="/login" 
        class="inline-flex items-center text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white mb-6"
      >
        <Icon name="heroicons:arrow-left" class="h-4 w-4 mr-2" />
        Back to portal selection
      </NuxtLink>

      <!-- Login Card -->
      <div class="bg-white dark:bg-secondary-800 rounded-2xl shadow-soft overflow-hidden">
        <!-- Header -->
        <div :class="[
          'px-8 py-6 text-center',
          portal.headerClass
        ]">
          <div class="inline-flex items-center justify-center h-16 w-16 bg-white/20 rounded-full mb-4">
            <Icon :name="portal.icon" class="h-8 w-8 text-white" />
          </div>
          <h2 class="text-2xl font-bold text-white">{{ portal.title }}</h2>
          <p class="mt-1 text-white/80">{{ portal.subtitle }}</p>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleLogin" class="px-8 py-8 space-y-6">
          <!-- Tenant Code -->
          <div>
            <label class="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
              School Code
            </label>
            <Input
              v-model="form.tenantCode"
              placeholder="Enter your school code"
              required
              :error="errors.tenantCode"
            />
            <p class="mt-1 text-xs text-secondary-500 dark:text-secondary-400">
              {{ portal.tenantHint }}
            </p>
          </div>

          <!-- Identifier (varies by role) -->
          <div>
            <label class="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
              {{ portal.identifierLabel }}
            </label>
            <Input
              v-model="form.identifier"
              :type="portal.identifierType"
              :placeholder="portal.identifierPlaceholder"
              required
              :error="errors.identifier"
            />
          </div>

          <!-- Password -->
          <div>
            <label class="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2">
              Password
            </label>
            <Input
              v-model="form.password"
              type="password"
              placeholder="Enter your password"
              required
              :error="errors.password"
            />
          </div>

          <!-- Remember Me & Forgot Password -->
          <div class="flex items-center justify-between">
            <label class="flex items-center">
              <input
                v-model="form.rememberMe"
                type="checkbox"
                class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-secondary-300 rounded"
              />
              <span class="ml-2 text-sm text-secondary-600 dark:text-secondary-400">
                Remember me
              </span>
            </label>
            <NuxtLink 
              :to="`/forgot-password?role=${role}`"
              class="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              Forgot password?
            </NuxtLink>
          </div>

          <!-- Error Message -->
          <div v-if="errorMessage" class="p-4 bg-danger-50 dark:bg-danger-900/20 rounded-lg">
            <p class="text-sm text-danger-800 dark:text-danger-300">{{ errorMessage }}</p>
          </div>

          <!-- Submit Button -->
          <Button
            type="submit"
            variant="primary"
            class="w-full"
            :loading="loading"
          >
            Sign in as {{ portal.name }}
          </Button>

          <!-- Additional Links -->
          <div v-if="portal.additionalLinks" class="pt-4 border-t border-secondary-200 dark:border-secondary-700">
            <p 
              v-for="link in portal.additionalLinks" 
              :key="link.text"
              class="text-sm text-center text-secondary-600 dark:text-secondary-400"
            >
              {{ link.text }}
              <NuxtLink :to="link.to" class="text-primary-600 hover:text-primary-700 font-medium">
                {{ link.label }}
              </NuxtLink>
            </p>
          </div>
        </form>
      </div>

      <!-- Demo Credentials (for development) -->
      <div v-if="isDevelopment" class="mt-6 p-4 bg-white/50 dark:bg-secondary-800/50 rounded-lg">
        <p class="text-xs font-medium text-secondary-700 dark:text-secondary-300 mb-2">Demo Credentials:</p>
        <div class="space-y-1 text-xs text-secondary-600 dark:text-secondary-400">
          <p>School Code: <code class="bg-secondary-200 dark:bg-secondary-700 px-1 rounded">SCH001</code></p>
          <p>{{ portal.identifierLabel }}: <code class="bg-secondary-200 dark:bg-secondary-700 px-1 rounded">{{ portal.demoIdentifier }}</code></p>
          <p>Password: <code class="bg-secondary-200 dark:bg-secondary-700 px-1 rounded">password123</code></p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '~/stores/useApp'
import axios from 'axios'

const route = useRoute()
const app = useAppStore()
const config = useRuntimeConfig()

const role = computed(() => route.params.role as string)
const loading = ref(false)
const errorMessage = ref('')
const isDevelopment = process.env.NODE_ENV === 'development'

const form = reactive({
  tenantCode: '',
  identifier: '',
  password: '',
  rememberMe: false
})

const errors = reactive({
  tenantCode: '',
  identifier: '',
  password: ''
})

// Role-specific configuration
const portalConfigs: Record<string, any> = {
  student: {
    name: 'Student',
    title: 'Student Login',
    subtitle: 'Access your academic portal',
    icon: 'heroicons:user-circle',
    headerClass: 'bg-gradient-to-br from-blue-500 to-blue-600',
    identifierLabel: 'Admission Number / Email',
    identifierType: 'text',
    identifierPlaceholder: 'Enter admission number or email',
    tenantHint: 'Ask your school administrator for the code',
    demoIdentifier: 'STU001',
    additionalLinks: [
      { text: "First time?", label: "Activate your account", to: "/activate-account?role=student" }
    ]
  },
  teacher: {
    name: 'Teacher',
    title: 'Teacher Login',
    subtitle: 'Access your teaching portal',
    icon: 'heroicons:academic-cap',
    headerClass: 'bg-gradient-to-br from-green-500 to-green-600',
    identifierLabel: 'Employee ID / Email',
    identifierType: 'text',
    identifierPlaceholder: 'Enter employee ID or email',
    tenantHint: 'Use your school\'s official code',
    demoIdentifier: 'TCH001',
    additionalLinks: []
  },
  parent: {
    name: 'Parent',
    title: 'Parent Login',
    subtitle: 'Monitor your child\'s progress',
    icon: 'heroicons:user-group',
    headerClass: 'bg-gradient-to-br from-purple-500 to-purple-600',
    identifierLabel: 'Email / Phone',
    identifierType: 'text',
    identifierPlaceholder: 'Enter registered email or phone',
    tenantHint: 'Same as your child\'s school code',
    demoIdentifier: 'parent@example.com',
    additionalLinks: [
      { text: "New parent?", label: "Request access", to: "/parent-registration" }
    ]
  },
  management: {
    name: 'Management',
    title: 'Management Login',
    subtitle: 'School administration portal',
    icon: 'heroicons:building-office',
    headerClass: 'bg-gradient-to-br from-orange-500 to-orange-600',
    identifierLabel: 'Email',
    identifierType: 'email',
    identifierPlaceholder: 'Enter your email',
    tenantHint: 'Use your institution code',
    demoIdentifier: 'admin@school.edu',
    additionalLinks: []
  },
  staff: {
    name: 'Staff',
    title: 'Staff Login',
    subtitle: 'Non-teaching staff portal',
    icon: 'heroicons:identification',
    headerClass: 'bg-gradient-to-br from-cyan-500 to-cyan-600',
    identifierLabel: 'Employee ID / Email',
    identifierType: 'text',
    identifierPlaceholder: 'Enter employee ID or email',
    tenantHint: 'Use your school\'s official code',
    demoIdentifier: 'STF001',
    additionalLinks: []
  },
  vendor: {
    name: 'Vendor',
    title: 'Vendor Login',
    subtitle: 'Supplier portal',
    icon: 'heroicons:truck',
    headerClass: 'bg-gradient-to-br from-pink-500 to-pink-600',
    identifierLabel: 'Email / Vendor ID',
    identifierType: 'text',
    identifierPlaceholder: 'Enter email or vendor ID',
    tenantHint: 'Provided by the school',
    demoIdentifier: 'vendor@company.com',
    additionalLinks: [
      { text: "Want to become a vendor?", label: "Register here", to: "/vendor-registration" }
    ]
  }
}

const portal = computed(() => portalConfigs[role.value] || portalConfigs.student)

const validateForm = () => {
  let isValid = true
  errors.tenantCode = ''
  errors.identifier = ''
  errors.password = ''

  if (!form.tenantCode) {
    errors.tenantCode = 'School code is required'
    isValid = false
  }

  if (!form.identifier) {
    errors.identifier = `${portal.value.identifierLabel} is required`
    isValid = false
  }

  if (!form.password) {
    errors.password = 'Password is required'
    isValid = false
  }

  return isValid
}

const handleLogin = async () => {
  if (!validateForm()) return

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await axios.post(`${config.public.apiBase}/auth/login/${role.value}`, {
      tenantCode: form.tenantCode,
      identifier: form.identifier,
      password: form.password
    })

    const { token, refreshToken, user, tenant } = response.data

    // Store auth data
    app.setToken(token)
    app.setProfile({ name: user.name, email: user.email, role: user.role })
    app.setBranding({
      name: tenant.name,
      logo: tenant.logo,
      logoBase64: tenant.logo
    })

    // Store in localStorage if remember me
    if (form.rememberMe && typeof window !== 'undefined') {
      localStorage.setItem('auth-token', token)
      localStorage.setItem('refresh-token', refreshToken)
      localStorage.setItem('tenant-code', form.tenantCode)
    }

    // Role-based redirection
    const redirects: Record<string, string> = {
      student: '/student/dashboard',
      teacher: '/teacher/dashboard',
      parent: '/parent/dashboard',
      management: '/admin/dashboard',
      admin: '/admin/dashboard',
      staff: '/staff/dashboard',
      vendor: '/vendor/dashboard'
    }

    await navigateTo(redirects[user.role] || '/dashboard')
  } catch (error: any) {
    console.error('Login error:', error)
    
    if (error.response?.data?.message) {
      errorMessage.value = error.response.data.message
    } else if (error.response?.status === 404) {
      errorMessage.value = 'Invalid school code'
    } else if (error.response?.status === 401) {
      errorMessage.value = 'Invalid credentials'
    } else {
      errorMessage.value = 'An error occurred. Please try again.'
    }
  } finally {
    loading.value = false
  }
}

// Auto-fill tenant code if stored
onMounted(() => {
  if (typeof window !== 'undefined') {
    const storedTenantCode = localStorage.getItem('tenant-code')
    if (storedTenantCode) {
      form.tenantCode = storedTenantCode
    }
  }
})
</script>