<template>
  <Modal
    :show="show"
    @update:show="$emit('update:show', $event)"
    title="Session Expiring Soon"
    size="sm"
    :closable="false"
  >
    <div class="text-center">
      <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-warning-100 dark:bg-warning-900/20 mb-4">
        <Icon name="heroicons:exclamation-triangle" class="h-6 w-6 text-warning-600 dark:text-warning-400" />
      </div>
      
      <p class="text-secondary-600 dark:text-secondary-400 mb-2">
        Your session will expire in
      </p>
      
      <div class="text-3xl font-bold text-secondary-900 dark:text-white mb-4">
        {{ formattedTime }}
      </div>
      
      <p class="text-sm text-secondary-500 dark:text-secondary-400">
        Click "Continue" to extend your session or you will be automatically logged out.
      </p>
    </div>
    
    <template #footer>
      <Button variant="ghost" @click="handleLogout" :disabled="extending">
        Logout Now
      </Button>
      <Button variant="primary" @click="extendSession" :loading="extending">
        Continue Session
      </Button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAppStore } from '~/stores/useApp'
import axios from 'axios'

const props = defineProps<{
  show: boolean
  expiresAt: Date
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  'extend': []
  'logout': []
}>()

const app = useAppStore()
const config = useRuntimeConfig()
const extending = ref(false)
const timeRemaining = ref(300) // 5 minutes in seconds
let countdownInterval: NodeJS.Timeout | null = null

const formattedTime = computed(() => {
  const minutes = Math.floor(timeRemaining.value / 60)
  const seconds = timeRemaining.value % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
})

const startCountdown = () => {
  if (countdownInterval) clearInterval(countdownInterval)
  
  countdownInterval = setInterval(() => {
    const now = new Date()
    const remaining = Math.floor((props.expiresAt.getTime() - now.getTime()) / 1000)
    
    if (remaining <= 0) {
      timeRemaining.value = 0
      if (countdownInterval) clearInterval(countdownInterval)
      handleLogout()
    } else {
      timeRemaining.value = remaining
    }
  }, 1000)
}

const extendSession = async () => {
  extending.value = true
  
  try {
    // Call API to refresh token
    const refreshToken = localStorage.getItem('refresh-token')
    if (refreshToken) {
      const response = await axios.post(`${config.public.apiBase}/auth/refresh`, {
        refreshToken
      })
      
      app.setToken(response.data.token)
      localStorage.setItem('auth-token', response.data.token)
      
      emit('extend')
      emit('update:show', false)
    }
  } catch (error) {
    console.error('Failed to extend session:', error)
    handleLogout()
  } finally {
    extending.value = false
  }
}

const handleLogout = () => {
  emit('logout')
  emit('update:show', false)
  navigateTo('/logout')
}

watch(() => props.show, (newValue) => {
  if (newValue) {
    startCountdown()
  } else {
    if (countdownInterval) clearInterval(countdownInterval)
  }
})

onUnmounted(() => {
  if (countdownInterval) clearInterval(countdownInterval)
})
</script>