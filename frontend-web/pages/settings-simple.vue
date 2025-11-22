<template>
  <div class="p-6">
    <h1 class="text-2xl font-bold mb-6">Settings</h1>
    
    <!-- Basic Profile Form -->
    <div class="max-w-2xl">
      <h2 class="text-lg font-semibold mb-4">Profile Information</h2>
      
      <form @submit.prevent="saveProfile" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-1">First Name</label>
          <input v-model="profile.firstName" class="w-full p-2 border rounded" />
        </div>
        
        <div>
          <label class="block text-sm font-medium mb-1">Last Name</label>
          <input v-model="profile.lastName" class="w-full p-2 border rounded" />
        </div>
        
        <div>
          <label class="block text-sm font-medium mb-1">Email</label>
          <input v-model="profile.email" type="email" class="w-full p-2 border rounded" disabled />
        </div>
        
        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
          Save Profile
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'

const profile = reactive({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com'
})

const saveProfile = () => {
  console.log('Saving profile:', profile)
  alert('Profile saved!')
}

onMounted(() => {
  console.log('Simple settings page mounted')
})
</script>