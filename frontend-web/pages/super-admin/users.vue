<template>
  <div>
    <PageHeader title="Global Users Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="outline" @click="exportUsers">
          <Icon name="mdi:download" class="mr-2" />
          Export
        </Button>
      </template>
    </PageHeader>

    <Card>
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            v-model="filters.search"
            placeholder="Search by name, email, or phone..."
            @input="debouncedSearch"
          >
            <template #prefix>
              <Icon name="mdi:magnify" class="text-gray-400" />
            </template>
          </Input>
          <Select
            v-model="filters.school"
            label=""
            placeholder="All Schools"
            :options="schools"
            @change="fetchUsers"
          />
          <Select
            v-model="filters.role"
            label=""
            placeholder="All Roles"
            :options="roles"
            @change="fetchUsers"
          />
          <Select
            v-model="filters.status"
            label=""
            placeholder="All Status"
            :options="[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'suspended', label: 'Suspended' }
            ]"
            @change="fetchUsers"
          />
        </div>
      </div>

      <!-- Users Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">School</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Login</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="user in users" :key="user.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <img
                    :src="user.avatar || '/default-profile.png'"
                    :alt="user.name"
                    class="h-10 w-10 rounded-full mr-3"
                  />
                  <div>
                    <div class="font-medium text-gray-900">{{ user.name }}</div>
                    <div class="text-sm text-gray-500">{{ user.email }}</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="text-sm">
                  <div class="font-medium">{{ user.school?.name }}</div>
                  <div class="text-gray-500">{{ user.school?.code }}</div>
                </div>
              </td>
              <td class="px-4 py-3">
                <Badge :variant="getRoleBadgeVariant(user.role)">
                  {{ user.role }}
                </Badge>
              </td>
              <td class="px-4 py-3">
                <Badge :variant="getStatusBadgeVariant(user.status)">
                  {{ user.status }}
                </Badge>
              </td>
              <td class="px-4 py-3 text-sm text-gray-500">
                {{ user.lastLogin ? formatDate(user.lastLogin) : 'Never' }}
              </td>
              <td class="px-4 py-3 text-sm text-gray-500">
                {{ formatDate(user.createdAt) }}
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button
                    @click="viewUser(user)"
                    class="text-gray-600 hover:text-gray-800"
                    title="View Details"
                  >
                    <Icon name="mdi:eye" />
                  </button>
                  <button
                    @click="resetPassword(user)"
                    class="text-blue-600 hover:text-blue-800"
                    title="Reset Password"
                  >
                    <Icon name="mdi:lock-reset" />
                  </button>
                  <button
                    v-if="user.status === 'active'"
                    @click="suspendUser(user)"
                    class="text-orange-600 hover:text-orange-800"
                    title="Suspend User"
                  >
                    <Icon name="mdi:account-off" />
                  </button>
                  <button
                    v-else
                    @click="activateUser(user)"
                    class="text-green-600 hover:text-green-800"
                    title="Activate User"
                  >
                    <Icon name="mdi:account-check" />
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
    </Card>

    <!-- User Details Modal -->
    <Modal v-model:show="showUserModal" title="User Details" size="lg">
      <div v-if="selectedUser" class="space-y-6">
        <div class="flex items-center">
          <img
            :src="selectedUser.avatar || '/default-profile.png'"
            :alt="selectedUser.name"
            class="h-20 w-20 rounded-full mr-4"
          />
          <div>
            <h3 class="text-lg font-semibold">{{ selectedUser.name }}</h3>
            <p class="text-gray-600">{{ selectedUser.email }}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="text-sm font-medium text-gray-500">Phone</label>
            <p class="mt-1">{{ selectedUser.phone || 'N/A' }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">Role</label>
            <p class="mt-1">{{ selectedUser.role }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">School</label>
            <p class="mt-1">{{ selectedUser.school?.name || 'N/A' }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">Status</label>
            <p class="mt-1">
              <Badge :variant="getStatusBadgeVariant(selectedUser.status)">
                {{ selectedUser.status }}
              </Badge>
            </p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">Created</label>
            <p class="mt-1">{{ formatDate(selectedUser.createdAt) }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">Last Login</label>
            <p class="mt-1">{{ selectedUser.lastLogin ? formatDate(selectedUser.lastLogin) : 'Never' }}</p>
          </div>
        </div>

        <div>
          <h4 class="font-medium mb-2">Login History</h4>
          <div class="space-y-2">
            <div v-for="login in selectedUser.loginHistory" :key="login.id" class="text-sm">
              <div class="flex justify-between">
                <span>{{ formatDate(login.timestamp) }}</span>
                <span class="text-gray-500">{{ login.ipAddress }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="showUserModal = false">Close</Button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'Users', to: '/super-admin/users' }
]

const loading = ref(false)
const users = ref<any[]>([])
const schools = ref<any[]>([])
const selectedUser = ref<any>(null)
const showUserModal = ref(false)

const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  search: '',
  school: '',
  role: '',
  status: ''
})

const roles = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'School Admin' },
  { value: 'management', label: 'Management' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'parent', label: 'Parent' },
  { value: 'student', label: 'Student' },
  { value: 'staff', label: 'Staff' }
]

// Mock data
const mockUsers = [
  {
    id: 1,
    name: 'John Admin',
    email: 'admin@school1.com',
    phone: '+1234567890',
    role: 'admin',
    status: 'active',
    school: { id: 1, name: 'Smart International School', code: 'SIS001' },
    lastLogin: new Date('2024-01-15T10:30:00'),
    createdAt: new Date('2023-06-01'),
    loginHistory: [
      { id: 1, timestamp: new Date('2024-01-15T10:30:00'), ipAddress: '192.168.1.100' },
      { id: 2, timestamp: new Date('2024-01-14T15:20:00'), ipAddress: '192.168.1.100' }
    ]
  },
  {
    id: 2,
    name: 'Sarah Teacher',
    email: 'teacher@school1.com',
    phone: '+1234567891',
    role: 'teacher',
    status: 'active',
    school: { id: 1, name: 'Smart International School', code: 'SIS001' },
    lastLogin: new Date('2024-01-15T09:00:00'),
    createdAt: new Date('2023-08-15')
  },
  {
    id: 3,
    name: 'Mike Parent',
    email: 'parent@email.com',
    phone: '+1234567892',
    role: 'parent',
    status: 'suspended',
    school: { id: 2, name: 'Green Valley School', code: 'GVS002' },
    lastLogin: null,
    createdAt: new Date('2023-09-01')
  }
]

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchUsers()
}, 300)

const fetchUsers = async () => {
  loading.value = true
  try {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500))
    
    let filteredUsers = [...mockUsers]
    
    // Apply filters
    if (filters.value.search) {
      const search = filters.value.search.toLowerCase()
      filteredUsers = filteredUsers.filter(u => 
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.phone?.includes(search)
      )
    }
    
    if (filters.value.role) {
      filteredUsers = filteredUsers.filter(u => u.role === filters.value.role)
    }
    
    if (filters.value.status) {
      filteredUsers = filteredUsers.filter(u => u.status === filters.value.status)
    }
    
    users.value = filteredUsers
    pagination.value.total = filteredUsers.length
    pagination.value.totalPages = Math.ceil(filteredUsers.length / pagination.value.limit)
  } catch (error) {
    showError('Failed to load users')
  } finally {
    loading.value = false
  }
}

const fetchSchools = async () => {
  try {
    // Mock schools data
    schools.value = [
      { value: '1', label: 'Smart International School' },
      { value: '2', label: 'Green Valley School' },
      { value: '3', label: 'Sunshine Academy' }
    ]
  } catch (error) {
    console.error('Failed to load schools')
  }
}

const viewUser = (user: any) => {
  selectedUser.value = user
  showUserModal.value = true
}

const resetPassword = async (user: any) => {
  if (confirm(`Reset password for ${user.name}?`)) {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      showSuccess('Password reset email sent successfully')
    } catch (error) {
      showError('Failed to reset password')
    }
  }
}

const suspendUser = async (user: any) => {
  if (confirm(`Suspend user ${user.name}?`)) {
    try {
      user.status = 'suspended'
      showSuccess('User suspended successfully')
    } catch (error) {
      showError('Failed to suspend user')
    }
  }
}

const activateUser = async (user: any) => {
  try {
    user.status = 'active'
    showSuccess('User activated successfully')
  } catch (error) {
    showError('Failed to activate user')
  }
}

const exportUsers = () => {
  showInfo('Exporting users to CSV...')
  // Implement export functionality
}

const changePage = (page: number) => {
  pagination.value.page = page
  fetchUsers()
}

const getRoleBadgeVariant = (role: string) => {
  const variants: Record<string, string> = {
    super_admin: 'danger',
    admin: 'primary',
    management: 'warning',
    teacher: 'info',
    parent: 'success',
    student: 'secondary',
    staff: 'secondary'
  }
  return variants[role] || 'secondary'
}

const getStatusBadgeVariant = (status: string) => {
  const variants: Record<string, string> = {
    active: 'success',
    inactive: 'secondary',
    suspended: 'danger'
  }
  return variants[status] || 'secondary'
}

onMounted(() => {
  fetchUsers()
  fetchSchools()
})
</script>