<template>
  <div>
    <PageHeader title="Staff Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <NuxtLink to="/staff/new">
          <button class="btn-primary">
            <Icon name="mdi:plus" class="mr-2" />
            Add Staff Member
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
              placeholder="Search by name, email, employee ID..."
              class="input"
              @input="debouncedSearch"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <select v-model="filters.department" class="input" @change="fetchStaff">
              <option value="">All Departments</option>
              <option value="Administration">Administration</option>
              <option value="Academics">Academics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="English">English</option>
              <option value="Social Studies">Social Studies</option>
              <option value="Physical Education">Physical Education</option>
              <option value="Library">Library</option>
              <option value="Finance">Finance</option>
              <option value="IT">IT</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Designation</label>
            <select v-model="filters.designation" class="input" @change="fetchStaff">
              <option value="">All Designations</option>
              <option value="Principal">Principal</option>
              <option value="Vice Principal">Vice Principal</option>
              <option value="Senior Teacher">Senior Teacher</option>
              <option value="Teacher">Teacher</option>
              <option value="Assistant Teacher">Assistant Teacher</option>
              <option value="Librarian">Librarian</option>
              <option value="Accountant">Accountant</option>
              <option value="Front Desk Executive">Front Desk Executive</option>
              <option value="Administrative Staff">Administrative Staff</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select v-model="filters.isActive" class="input" @change="fetchStaff">
              <option value="true">Active</option>
              <option value="false">Inactive</option>
              <option value="">All</option>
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
                Employee
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Contact
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Department
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Designation
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Joining Date
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="staff in staffList" :key="staff.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <div class="h-10 w-10 flex-shrink-0">
                    <img
                      v-if="staff.user.profilePicture"
                      :src="staff.user.profilePicture"
                      :alt="staff.user.name"
                      class="h-10 w-10 rounded-full"
                    />
                    <div v-else class="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <Icon name="mdi:account" class="text-gray-600" />
                    </div>
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">
                      {{ staff.user.name }}
                    </div>
                    <div class="text-sm text-gray-500">
                      {{ staff.employeeId }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="text-sm">
                  <div>{{ staff.user.email }}</div>
                  <div class="text-gray-500">{{ staff.user.phone }}</div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ staff.department || '-' }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ staff.designation }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ formatDate(staff.dateOfJoining) }}
              </td>
              <td class="px-4 py-3">
                <span :class="staff.isActive ? 'badge badge-green' : 'badge badge-red'">
                  {{ staff.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <NuxtLink :to="`/staff/${staff.id}`">
                    <button class="text-gray-600 hover:text-gray-800" title="View">
                      <Icon name="mdi:eye" />
                    </button>
                  </NuxtLink>
                  <NuxtLink :to="`/staff/${staff.id}/edit`">
                    <button class="text-blue-600 hover:text-blue-800" title="Edit">
                      <Icon name="mdi:pencil" />
                    </button>
                  </NuxtLink>
                  <button 
                    @click="toggleStatus(staff)"
                    :class="staff.isActive ? 'text-red-600 hover:text-red-800' : 'text-green-600 hover:text-green-800'"
                    :title="staff.isActive ? 'Deactivate' : 'Activate'"
                  >
                    <Icon :name="staff.isActive ? 'mdi:account-off' : 'mdi:account-check'" />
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
      <div v-if="staffList.length === 0 && !loading" class="p-8 text-center">
        <Icon name="mdi:account-group" class="text-4xl text-gray-400 mb-2" />
        <p class="text-gray-500">No staff members found</p>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Staff</p>
              <p class="text-2xl font-bold">{{ stats.total }}</p>
            </div>
            <Icon name="mdi:account-group" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Teaching Staff</p>
              <p class="text-2xl font-bold">{{ stats.teaching }}</p>
            </div>
            <Icon name="mdi:school" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Non-Teaching</p>
              <p class="text-2xl font-bold">{{ stats.nonTeaching }}</p>
            </div>
            <Icon name="mdi:briefcase" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">On Leave Today</p>
              <p class="text-2xl font-bold">{{ stats.onLeave }}</p>
            </div>
            <Icon name="mdi:calendar-remove" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const { $api } = useApi()
const { showSuccess, showError, confirm } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Staff Management', to: '/staff' }
]

const loading = ref(false)
const staffList = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  search: '',
  department: '',
  designation: '',
  isActive: 'true'
})

const stats = ref({
  total: 0,
  teaching: 0,
  nonTeaching: 0,
  onLeave: 0
})

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchStaff()
}, 300)

const fetchStaff = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...filters.value
    }
    
    const response = await $api.get('/api/staff', { params })
    staffList.value = response.data.data
    pagination.value = response.data.pagination
    
    // Update stats
    updateStats()
  } catch (error) {
    showError('Failed to load staff members')
  } finally {
    loading.value = false
  }
}

const updateStats = () => {
  // These would typically come from a separate API endpoint
  stats.value.total = pagination.value.total
  
  const teachingDesignations = ['Principal', 'Vice Principal', 'Senior Teacher', 'Teacher', 'Assistant Teacher']
  stats.value.teaching = staffList.value.filter(s => 
    teachingDesignations.includes(s.designation)
  ).length
  
  stats.value.nonTeaching = stats.value.total - stats.value.teaching
  
  // This would come from attendance API
  stats.value.onLeave = 0
}

const changePage = (page) => {
  pagination.value.page = page
  fetchStaff()
}

const toggleStatus = async (staff) => {
  const action = staff.isActive ? 'deactivate' : 'activate'
  const confirmed = await confirm(
    `${action.charAt(0).toUpperCase() + action.slice(1)} Staff Member`,
    `Are you sure you want to ${action} ${staff.user.name}?`
  )
  
  if (confirmed) {
    try {
      await $api.post(`/api/staff/${staff.id}/${action}`)
      showSuccess(`Staff member ${action}d successfully`)
      fetchStaff()
    } catch (error) {
      showError(`Failed to ${action} staff member`)
    }
  }
}

onMounted(() => {
  fetchStaff()
})
</script>