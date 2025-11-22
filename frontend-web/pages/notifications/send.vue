<template>
  <div class="container mx-auto px-4 py-8">
    <div class="bg-white rounded-lg shadow-lg p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-800">
          <Icon name="ic:baseline-send" class="mr-2 text-blue-600" />
          Send Notification
        </h1>
        <NuxtLink
          to="/notifications"
          class="text-gray-600 hover:text-gray-800"
        >
          <Icon name="ic:baseline-arrow-back" class="mr-1" />
          Back to Notifications
        </NuxtLink>
      </div>

      <form @submit.prevent="sendNotification" class="space-y-6">
        <!-- Notification Type -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Notification Type
            </label>
            <select
              v-model="form.type"
              required
              class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
              <option value="success">Success</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Channel
            </label>
            <div class="flex space-x-4">
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="form.channels"
                  value="in-app"
                  class="mr-2"
                />
                In-App
              </label>
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="form.channels"
                  value="email"
                  class="mr-2"
                />
                Email
              </label>
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="form.channels"
                  value="sms"
                  class="mr-2"
                />
                SMS
              </label>
            </div>
          </div>
        </div>

        <!-- Recipients -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Send To
          </label>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <select
                v-model="form.recipientType"
                @change="onRecipientTypeChange"
                class="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="">Select recipient type</option>
                <option value="all">All Users</option>
                <option value="role">By Role</option>
                <option value="class">By Class</option>
                <option value="individual">Individual Users</option>
              </select>
            </div>

            <div v-if="form.recipientType === 'role'">
              <select
                v-model="form.roleId"
                class="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="">Select Role</option>
                <option v-for="role in roles" :key="role.id" :value="role.id">
                  {{ role.name }}
                </option>
              </select>
            </div>

            <div v-if="form.recipientType === 'class'">
              <select
                v-model="form.classId"
                class="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="">Select Class</option>
                <option v-for="cls in classes" :key="cls.id" :value="cls.id">
                  {{ cls.name }} {{ cls.section }}
                </option>
              </select>
            </div>
          </div>

          <!-- Individual Users Selection -->
          <div v-if="form.recipientType === 'individual'" class="mt-4">
            <input
              v-model="userSearchQuery"
              @input="searchUsers"
              placeholder="Search users..."
              class="w-full border border-gray-300 rounded-lg px-3 py-2 mb-2"
            />
            <div class="max-h-48 overflow-y-auto border border-gray-200 rounded-lg">
              <label
                v-for="user in searchResults"
                :key="user.id"
                class="flex items-center p-2 hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  v-model="form.userIds"
                  :value="user.id"
                  class="mr-2"
                />
                {{ user.name }} ({{ user.email }})
              </label>
            </div>
          </div>
        </div>

        <!-- Title -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Title (Optional)
          </label>
          <input
            type="text"
            v-model="form.title"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            placeholder="Notification title"
          />
        </div>

        <!-- Message -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Message *
          </label>
          <textarea
            v-model="form.message"
            required
            rows="4"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            placeholder="Enter your notification message here..."
          ></textarea>
        </div>

        <!-- Template Selection -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Use Template (Optional)
          </label>
          <div class="flex space-x-2">
            <select
              v-model="selectedTemplate"
              @change="loadTemplate"
              class="flex-1 border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="">Select a template</option>
              <option v-for="template in templates" :key="template.id" :value="template">
                {{ template.name }}
              </option>
            </select>
            <button
              type="button"
              @click="showTemplateModal = true"
              class="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
            >
              Manage Templates
            </button>
          </div>
        </div>

        <!-- Schedule -->
        <div>
          <label class="flex items-center space-x-2">
            <input
              type="checkbox"
              v-model="form.isScheduled"
              class="rounded"
            />
            <span class="text-sm font-medium text-gray-700">Schedule for later</span>
          </label>
          <div v-if="form.isScheduled" class="mt-2">
            <input
              type="datetime-local"
              v-model="form.scheduledFor"
              class="border border-gray-300 rounded-lg px-3 py-2"
              :min="minDateTime"
              required
            />
          </div>
        </div>

        <!-- Actions -->
        <div class="flex justify-end space-x-4 pt-6">
          <button
            type="button"
            @click="previewNotification"
            class="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600"
          >
            Preview
          </button>
          <button
            type="submit"
            :disabled="loading"
            class="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            <Icon v-if="loading" name="eos-icons:loading" class="mr-2" />
            {{ form.isScheduled ? 'Schedule Notification' : 'Send Now' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Preview Modal -->
    <div v-if="showPreview" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">Notification Preview</h3>
        <div class="border rounded-lg p-4 mb-4">
          <div class="flex items-center mb-2">
            <Icon :name="getNotificationIcon(form.type)" :class="`mr-2 text-${getNotificationColor(form.type)}-500`" />
            <span class="font-semibold">{{ form.title || 'No Title' }}</span>
          </div>
          <p class="text-gray-600">{{ form.message }}</p>
          <div class="text-sm text-gray-500 mt-2">
            Channels: {{ form.channels.join(', ') }}
          </div>
        </div>
        <div class="flex justify-end space-x-2">
          <button
            @click="showPreview = false"
            class="bg-gray-300 text-gray-700 px-4 py-2 rounded"
          >
            Close
          </button>
        </div>
      </div>
    </div>

    <!-- Template Management Modal -->
    <div v-if="showTemplateModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <h3 class="text-lg font-semibold mb-4">Manage Templates</h3>
        
        <!-- Template List -->
        <div class="space-y-2 mb-4">
          <div
            v-for="template in templates"
            :key="template.id"
            class="border rounded p-3 flex justify-between items-center"
          >
            <div>
              <h4 class="font-medium">{{ template.name }}</h4>
              <p class="text-sm text-gray-600 truncate">{{ template.message }}</p>
            </div>
            <div class="flex space-x-2">
              <button
                @click="editTemplate(template)"
                class="text-blue-500 hover:text-blue-700"
              >
                Edit
              </button>
              <button
                @click="deleteTemplate(template.id)"
                class="text-red-500 hover:text-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>

        <div class="flex justify-end space-x-2">
          <button
            @click="showTemplateModal = false"
            class="bg-gray-300 text-gray-700 px-4 py-2 rounded"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import { debounce } from 'lodash'

definePageMeta({
  middleware: 'auth'
})

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const roles = ref([])
const classes = ref([])
const templates = ref([])
const searchResults = ref([])
const userSearchQuery = ref('')
const selectedTemplate = ref('')
const showPreview = ref(false)
const showTemplateModal = ref(false)

const form = reactive({
  type: 'info',
  channels: ['in-app'],
  recipientType: '',
  roleId: '',
  classId: '',
  userIds: [],
  title: '',
  message: '',
  isScheduled: false,
  scheduledFor: '',
  templateId: null
})

const minDateTime = computed(() => {
  const now = new Date()
  now.setMinutes(now.getMinutes() + 5) // Minimum 5 minutes from now
  return now.toISOString().slice(0, 16)
})

const sendNotification = async () => {
  if (form.channels.length === 0) {
    useNuxtApp().$toast.error('Please select at least one channel')
    return
  }

  try {
    loading.value = true

    const payload = {
      title: form.title || null,
      message: form.message,
      type: form.type,
      channels: form.channels,
      recipientType: form.recipientType,
      roleId: form.roleId || null,
      classId: form.classId || null,
      userIds: form.userIds,
      scheduledFor: form.isScheduled ? form.scheduledFor : null,
      templateId: form.templateId
    }

    await $fetch('/api/notifications/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authStore.token}` },
      body: payload
    })

    useNuxtApp().$toast.success(
      form.isScheduled ? 'Notification scheduled successfully' : 'Notification sent successfully'
    )
    
    router.push('/notifications')
  } catch (error) {
    console.error('Failed to send notification:', error)
    useNuxtApp().$toast.error('Failed to send notification')
  } finally {
    loading.value = false
  }
}

const onRecipientTypeChange = () => {
  // Reset dependent fields
  form.roleId = ''
  form.classId = ''
  form.userIds = []
}

const searchUsers = debounce(async () => {
  if (!userSearchQuery.value || userSearchQuery.value.length < 2) {
    searchResults.value = []
    return
  }

  try {
    const { data } = await $fetch(`/api/users/search?q=${userSearchQuery.value}`, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    searchResults.value = data
  } catch (error) {
    console.error('Failed to search users:', error)
  }
}, 300)

const loadTemplate = () => {
  if (selectedTemplate.value) {
    form.title = selectedTemplate.value.title || ''
    form.message = selectedTemplate.value.message || ''
    form.type = selectedTemplate.value.type || 'info'
    form.templateId = selectedTemplate.value.id
  }
}

const previewNotification = () => {
  if (!form.message) {
    useNuxtApp().$toast.error('Please enter a message')
    return
  }
  showPreview.value = true
}

const fetchRoles = async () => {
  try {
    const { data } = await $fetch('/api/roles', {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    roles.value = data
  } catch (error) {
    console.error('Failed to fetch roles:', error)
  }
}

const fetchClasses = async () => {
  try {
    const { data } = await $fetch('/api/classes', {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    classes.value = data
  } catch (error) {
    console.error('Failed to fetch classes:', error)
  }
}

const fetchTemplates = async () => {
  try {
    const { data } = await $fetch('/api/notifications/templates', {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    templates.value = data
  } catch (error) {
    console.error('Failed to fetch templates:', error)
  }
}

const editTemplate = (template) => {
  // Implementation for template editing
  console.log('Edit template:', template)
}

const deleteTemplate = async (templateId) => {
  if (!confirm('Are you sure you want to delete this template?')) return

  try {
    await $fetch(`/api/notifications/templates/${templateId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    templates.value = templates.value.filter(t => t.id !== templateId)
    useNuxtApp().$toast.success('Template deleted')
  } catch (error) {
    console.error('Failed to delete template:', error)
    useNuxtApp().$toast.error('Failed to delete template')
  }
}

const getNotificationIcon = (type) => {
  const icons = {
    info: 'ic:baseline-info',
    warning: 'ic:baseline-warning',
    error: 'ic:baseline-error',
    success: 'ic:baseline-check-circle'
  }
  return icons[type] || 'ic:baseline-notifications'
}

const getNotificationColor = (type) => {
  const colors = {
    info: 'blue',
    warning: 'yellow',
    error: 'red',
    success: 'green'
  }
  return colors[type] || 'blue'
}

onMounted(() => {
  fetchRoles()
  fetchClasses()
  fetchTemplates()
})
</script>