<template>
  <div>
    <PageHeader title="Enquiries" :breadcrumbs="breadcrumbs">
      <template #actions>
        <NuxtLink to="/enquiries/new">
          <button class="btn-primary">
            <Icon name="mdi:plus" class="mr-2" />
            New Enquiry
          </button>
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="card">
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              v-model="filters.search"
              type="text"
              placeholder="Search by name, phone, email..."
              class="input"
              @input="debouncedSearch"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select v-model="filters.status" class="input" @change="fetchEnquiries">
              <option value="">All</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="interested">Interested</option>
              <option value="not-interested">Not Interested</option>
              <option value="converted">Converted</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select v-model="filters.priority" class="input" @change="fetchEnquiries">
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Assigned To</label>
            <select v-model="filters.assignedToId" class="input" @change="fetchEnquiries">
              <option value="">All</option>
              <option v-for="user in assignableUsers" :key="user.id" :value="user.id">
                {{ user.name }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Enquiry #
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Student
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Parent
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Grade
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Priority
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Follow-up
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Assigned To
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="enquiry in enquiries" :key="enquiry.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <NuxtLink :to="`/enquiries/${enquiry.id}`" class="text-blue-600 hover:text-blue-800">
                  {{ enquiry.enquiryNumber }}
                </NuxtLink>
              </td>
              <td class="px-4 py-3">{{ enquiry.studentName }}</td>
              <td class="px-4 py-3">
                <div>{{ enquiry.parentName }}</div>
                <div class="text-sm text-gray-500">{{ enquiry.phone }}</div>
              </td>
              <td class="px-4 py-3">{{ enquiry.grade }}</td>
              <td class="px-4 py-3">
                <span :class="getStatusBadgeClass(enquiry.status)">
                  {{ formatStatus(enquiry.status) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span :class="getPriorityBadgeClass(enquiry.priority)">
                  {{ enquiry.priority }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div v-if="enquiry.followUpDate" class="text-sm">
                  {{ formatDate(enquiry.followUpDate) }}
                </div>
                <div v-else class="text-sm text-gray-400">-</div>
              </td>
              <td class="px-4 py-3">
                <div v-if="enquiry.assignedTo" class="text-sm">
                  {{ enquiry.assignedTo.name }}
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <NuxtLink :to="`/enquiries/${enquiry.id}`">
                    <button class="text-gray-600 hover:text-gray-800">
                      <Icon name="mdi:eye" />
                    </button>
                  </NuxtLink>
                  <NuxtLink :to="`/enquiries/${enquiry.id}/edit`">
                    <button class="text-blue-600 hover:text-blue-800">
                      <Icon name="mdi:pencil" />
                    </button>
                  </NuxtLink>
                  <button 
                    v-if="enquiry.status !== 'converted'" 
                    @click="convertToApplication(enquiry)"
                    class="text-green-600 hover:text-green-800"
                    title="Convert to Application"
                  >
                    <Icon name="mdi:arrow-right-bold" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="p-4 border-t" v-if="pagination.totalPages > 1">
        <Pagination 
          :current-page="pagination.page" 
          :total-pages="pagination.totalPages"
          @change="changePage"
        />
      </div>

      <!-- Empty State -->
      <div v-if="enquiries.length === 0 && !loading" class="p-8 text-center">
        <Icon name="mdi:magnify" class="text-4xl text-gray-400 mb-2" />
        <p class="text-gray-500">No enquiries found</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Enquiries', to: '/enquiries' }
]

const loading = ref(false)
const enquiries = ref([])
const assignableUsers = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  search: '',
  status: '',
  priority: '',
  assignedToId: ''
})

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchEnquiries()
}, 300)

const fetchEnquiries = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...filters.value
    }
    
    const response = await $api.get('/api/enquiries', { params })
    enquiries.value = response.data.data
    pagination.value = response.data.pagination
  } catch (error) {
    showError('Failed to load enquiries')
  } finally {
    loading.value = false
  }
}

const fetchAssignableUsers = async () => {
  try {
    const response = await $api.get('/api/staff', { 
      params: { limit: 100, isActive: true } 
    })
    assignableUsers.value = response.data.data.map(staff => staff.user)
  } catch (error) {
    console.error('Failed to load assignable users:', error)
  }
}

const changePage = (page) => {
  pagination.value.page = page
  fetchEnquiries()
}

const convertToApplication = (enquiry) => {
  router.push(`/applications/new?enquiryId=${enquiry.id}`)
}

const formatStatus = (status) => {
  return status.split('-').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ')
}

const getStatusBadgeClass = (status) => {
  const classes = {
    'new': 'badge badge-blue',
    'contacted': 'badge badge-yellow',
    'interested': 'badge badge-green',
    'not-interested': 'badge badge-red',
    'converted': 'badge badge-purple'
  }
  return classes[status] || 'badge badge-gray'
}

const getPriorityBadgeClass = (priority) => {
  const classes = {
    'low': 'badge badge-gray',
    'medium': 'badge badge-yellow',
    'high': 'badge badge-red'
  }
  return classes[priority] || 'badge badge-gray'
}

onMounted(() => {
  fetchEnquiries()
  fetchAssignableUsers()
})
</script>