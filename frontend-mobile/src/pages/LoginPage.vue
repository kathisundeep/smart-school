<template>
  <q-page class="flex flex-center">
    <q-card style="min-width: 350px">
      <q-card-section class="text-center q-pa-lg">
        <q-avatar size="80px" v-if="branding?.logo" class="q-mb-md">
          <img :src="branding.logo" />
        </q-avatar>
        <div class="text-h5 q-mb-sm">{{ branding?.name || 'Smart School' }}</div>
        <div class="text-caption text-grey">School Management System</div>
      </q-card-section>

      <q-card-section>
        <q-form @submit="onLogin" class="q-gutter-md">
          <q-input
            v-model="credentials.username"
            label="Username"
            filled
            lazy-rules
            :rules="[val => !!val || 'Username is required']"
            autocomplete="username"
          >
            <template v-slot:prepend>
              <q-icon name="person" />
            </template>
          </q-input>

          <q-input
            v-model="credentials.password"
            label="Password"
            type="password"
            filled
            lazy-rules
            :rules="[val => !!val || 'Password is required']"
            autocomplete="current-password"
          >
            <template v-slot:prepend>
              <q-icon name="lock" />
            </template>
          </q-input>

          <div class="q-mt-lg">
            <q-btn
              type="submit"
              color="primary"
              class="full-width"
              label="Login"
              :loading="loading"
              :disable="loading"
            />
          </div>
        </q-form>
      </q-card-section>

      <q-card-section class="text-center q-pt-none">
        <q-btn flat color="primary" label="Forgot Password?" />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { AuthService, UserService } from '@shared/api'
import { storage, STORAGE_KEYS } from '@shared/utils'

const router = useRouter()
const $q = useQuasar()

const branding = ref({})
const loading = ref(false)
const credentials = ref({
  username: '',
  password: ''
})

onMounted(async () => {
  // Check if already logged in
  const token = await storage.getItem(STORAGE_KEYS.AUTH_TOKEN)
  if (token) {
    router.push('/dashboard')
    return
  }
  
  // Load branding
  try {
    const cachedBranding = await storage.getItem(STORAGE_KEYS.SCHOOL_BRANDING)
    if (cachedBranding) {
      branding.value = JSON.parse(cachedBranding)
    }
  } catch (error) {
    console.error('Failed to load cached branding:', error)
  }
})

async function onLogin() {
  try {
    loading.value = true
    
    const response = await AuthService.login(credentials.value)
    
    // Store token and user data
    await storage.setItem(STORAGE_KEYS.AUTH_TOKEN, response.token)
    await storage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(response.user))
    
    $q.notify({
      type: 'positive',
      message: 'Login successful!'
    })
    
    // Navigate based on user role
    switch (response.user.role) {
      case 'PARENT':
        router.push('/parent/dashboard')
        break
      case 'STUDENT':
        router.push('/student/dashboard')
        break
      case 'TEACHER':
        router.push('/teacher/dashboard')
        break
      case 'ADMIN':
      case 'SCHOOL_ADMIN':
        router.push('/admin/dashboard')
        break
      default:
        router.push('/dashboard')
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.message || 'Login failed'
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
:deep(.q-card) {
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.1);
}
</style>