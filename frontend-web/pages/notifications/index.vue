<template>
  <div class="container mx-auto px-4 py-8">
    <div class="bg-white rounded-lg shadow-lg p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-800">
          <Icon name="ic:baseline-notifications" class="mr-2 text-blue-600" />
          Notifications
        </h1>
        <div class="flex space-x-2">
          <button
            @click="markAllAsRead"
            class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
          >
            Mark All Read
          </button>
          <NuxtLink
            to="/notifications/send"
            class="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600"
          >
            Send Notification
          </NuxtLink>
        </div>
      </div>

      <!-- Filters -->
      <div class="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <select
          v-model="filters.type"
          @change="fetchNotifications"
          class="border border-gray-300 rounded-lg px-3 py-2"
        >
          <option value="">All Types</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
          <option value="success">Success</option>
        </select>
        <select
          v-model="filters.channel"
          @change="fetchNotifications"
          class="border border-gray-300 rounded-lg px-3 py-2"
        >
          <option value="">All Channels</option>
          <option value="in-app">In-App</option>
          <option value="email">Email</option>
          <option value="sms">SMS</option>
        </select>
        <select
          v-model="filters.isRead"
          @change="fetchNotifications"
          class="border border-gray-300 rounded-lg px-3 py-2"
        >
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
        <input
          v-model="searchQuery"
          @input="debouncedSearch"
          placeholder="Search notifications..."
          class="border border-gray-300 rounded-lg px-3 py-2"
        />
      </div>

      <!-- Notifications List -->
      <div v-if="loading" class="flex justify-center py-8">
        <Icon name="eos-icons:loading" class="text-4xl text-blue-500" />
      </div>

      <div v-else-if="notifications.length === 0" class="text-center py-8 text-gray-500">
        <Icon name="ic:baseline-notifications-none" class="text-6xl mb-4" />
        <p>No notifications found</p>
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
          :class="{
            'border-l-4 border-l-blue-500 bg-blue-50': notification.type === 'info' && !notification.isRead,
            'border-l-4 border-l-yellow-500 bg-yellow-50': notification.type === 'warning' && !notification.isRead,
            'border-l-4 border-l-red-500 bg-red-50': notification.type === 'error' && !notification.isRead,
            'border-l-4 border-l-green-500 bg-green-50': notification.type === 'success' && !notification.isRead,
            'border-gray-200 bg-gray-50': notification.isRead
          }"
          @click="markAsRead(notification)"
        >
          <div class="flex justify-between items-start">
            <div class="flex-1">
              <div class="flex items-center mb-2">
                <Icon
                  :name="getNotificationIcon(notification.type)"
                  :class="`mr-2 text-${getNotificationColor(notification.type)}-500`"
                />
                <h3 v-if="notification.title" class="font-semibold text-gray-800">
                  {{ notification.title }}
                </h3>
                <span
                  v-if="!notification.isRead"
                  class="ml-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full"
                >
                  NEW
                </span>
              </div>
              <p class="text-gray-600 mb-2">{{ notification.message }}</p>
              <div class="flex items-center text-sm text-gray-500 space-x-4">
                <span>
                  <Icon name="ic:baseline-schedule" class="mr-1" />
                  {{ formatDate(notification.createdAt) }}
                </span>
                <span>
                  <Icon name="ic:baseline-send" class="mr-1" />
                  {{ notification.channel }}
                </span>
                <span v-if="notification.scheduledFor">
                  <Icon name="ic:baseline-event" class="mr-1" />
                  Scheduled: {{ formatDate(notification.scheduledFor) }}
                </span>
              </div>
            </div>
            <div class="ml-4 flex items-center space-x-2">
              <button
                @click.stop="markAsRead(notification)"
                v-if="!notification.isRead"
                class="text-blue-500 hover:text-blue-700"
              >
                <Icon name="ic:baseline-mark-email-read" />
              </button>
              <button
                @click.stop="deleteNotification(notification.id)"
                class="text-red-500 hover:text-red-700"
              >
                <Icon name="ic:baseline-delete" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="mt-6 flex justify-center space-x-2">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="bg-gray-200 text-gray-600 px-3 py-1 rounded disabled:opacity-50"
        >
          Previous
        </button>
        <span class="px-3 py-1">{{ currentPage }} / {{ totalPages }}</span>
        <button
          @click="changePage(currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="bg-gray-200 text-gray-600 px-3 py-1 rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import { debounce } from 'lodash'

definePageMeta({
  middleware: 'auth'
})

const router = useRouter()
const authStore = useAuthStore()

const notifications = ref([])
const loading = ref(false)
const currentPage = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')

const filters = reactive({
  type: '',
  channel: '',
  isRead: ''
})

const fetchNotifications = async () => {
  try {
    loading.value = true
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: '20'
    })

    if (filters.type) params.append('type', filters.type)
    if (filters.channel) params.append('channel', filters.channel)
    if (filters.isRead !== '') params.append('isRead', filters.isRead)
    if (searchQuery.value) params.append('search', searchQuery.value)

    const { data } = await $fetch(`/api/notifications?${params}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    notifications.value = data.notifications
    totalPages.value = data.pagination?.totalPages || 1
  } catch (error) {
    console.error('Failed to fetch notifications:', error)
    useNuxtApp().$toast.error('Failed to load notifications')
  } finally {
    loading.value = false
  }
}

const markAsRead = async (notification) => {
  if (notification.isRead) return

  try {
    await $fetch(`/api/notifications/${notification.id}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    notification.isRead = true
    notification.readAt = new Date()
  } catch (error) {
    console.error('Failed to mark notification as read:', error)
  }
}

const markAllAsRead = async () => {
  try {
    await $fetch('/api/notifications/mark-all-read', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    notifications.value.forEach(n => {
      n.isRead = true
      n.readAt = new Date()
    })
    useNuxtApp().$toast.success('All notifications marked as read')
  } catch (error) {
    console.error('Failed to mark all as read:', error)
    useNuxtApp().$toast.error('Failed to mark all as read')
  }
}

const deleteNotification = async (id) => {
  if (!confirm('Are you sure you want to delete this notification?')) return

  try {
    await $fetch(`/api/notifications/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    notifications.value = notifications.value.filter(n => n.id !== id)
    useNuxtApp().$toast.success('Notification deleted')
  } catch (error) {
    console.error('Failed to delete notification:', error)
    useNuxtApp().$toast.error('Failed to delete notification')
  }
}

const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchNotifications()
  }
}

const debouncedSearch = debounce(() => {
  currentPage.value = 1
  fetchNotifications()
}, 300)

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

const formatDate = (date) => {
  return new Date(date).toLocaleString()
}

onMounted(() => {
  fetchNotifications()
})
</script>