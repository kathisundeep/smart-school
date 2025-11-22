<template>
  <div class="p-6">
    <h1 class="text-2xl font-bold mb-4">Settings Debug Page</h1>
    <p>If you can see this, the page is rendering correctly.</p>
    
    <div class="mt-4 p-4 bg-gray-100 rounded">
      <p>Color Mode: {{ colorMode.preference }}</p>
      <p>App Store Token: {{ app.token || 'No token' }}</p>
    </div>
    
    <div class="mt-4">
      <button @click="testClick" class="px-4 py-2 bg-blue-500 text-white rounded">
        Test Button
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from '~/stores/useApp'

const colorMode = useColorMode()
const app = useAppStore()

const testClick = () => {
  console.log('Button clicked!')
  console.log('Color mode:', colorMode.preference)
  console.log('App store:', app)
}

onMounted(() => {
  console.log('Settings debug page mounted')
})
</script>