<template>
  <div>
    <PageHeader title="User Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:account-plus" class="mr-2" />
          Add User
        </Button>
      </template>
    </PageHeader>

    <Card>
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            v-model="filters.search"
            placeholder="Search by name, email..."
            @input="debouncedSearch"
          >
            <template #prefix>
              <Icon name="mdi:magnify" class="text-gray-400" />
            </template>
          </Input>
          <Select
            v-model="filters.role"
            placeholder="All Roles"
            :options="roleOptions"
            @change="fetchUsers"
          />
          <Select
            v-model="filters.status"
            placeholder="All Status"
            :options="[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'suspended', label: 'Suspended' }
            ]"
            @change="fetchUsers"
          />
          <Button variant="outline" @click="exportUsers">
            <Icon name="mdi:download" class="mr-2" />
            Export
          </Button>
        </div>
      </div>

      <!-- Users Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Login</th>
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
                <Badge :variant="getRoleBadgeVariant(user.role)">
                  {{ user.role }}
                </Badge>
              </td>
              <td class="px-4 py-3 text-sm">{{ user.department || '-' }}</td>
              <td class="px-4 py-3">
                <Badge :variant="getStatusBadgeVariant(user.status)">
                  {{ user.status }}
                </Badge>
              </td>
              <td class="px-4 py-3 text-sm text-gray-500">
                {{ user.lastLogin ? formatDate(user.lastLogin) : 'Never' }}
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button
                    @click="editUser(user)"
                    class="text-blue-600 hover:text-blue-800"
                    title="Edit"
                  >
                    <Icon name="mdi:pencil" />
                  </button>
                  <button
                    @click="resetPassword(user)"
                    class="text-orange-600 hover:text-orange-800"
                    title="Reset Password"
                  >
                    <Icon name="mdi:lock-reset" />
                  </button>
                  <button
                    v-if="user.status === 'active'"
                    @click="toggleUserStatus(user)"
                    class="text-red-600 hover:text-red-800"
                    title="Suspend"
                  >
                    <Icon name="mdi:account-off" />
                  </button>
                  <button
                    v-else
                    @click="toggleUserStatus(user)"
                    class="text-green-600 hover:text-green-800"
                    title="Activate"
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

    <!-- Create/Edit User Modal -->
    <Modal v-model:show="showCreateModal" :title="editingUser ? 'Edit User' : 'Create User'" size="lg">
      <form @submit.prevent="saveUser" class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            v-model="userForm.firstName"
            label="First Name"
            required
          />
          <Input
            v-model="userForm.lastName"
            label="Last Name"
            required
          />
          <Input
            v-model="userForm.email"
            type="email"
            label="Email"
            required
          />
          <Input
            v-model="userForm.phone"
            type="tel"
            label="Phone"
          />
          <Select
            v-model="userForm.role"
            label="Role"
            :options="roleOptions"
            required
          />
          <Select
            v-model="userForm.department"
            label="Department"
            :options="departmentOptions"
          />
        </div>

        <div v-if="!editingUser">
          <label class="block text-sm font-medium text-gray-700 mb-2">Login Credentials</label>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              v-model="userForm.username"
              label="Username"
              required
            />
            <Input
              v-model="userForm.password"
              type="password"
              label="Password"
              required
            />
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
          <div class="grid grid-cols-2 md:grid-cols-3 gap-2">
            <label v-for="permission in permissions" :key="permission.value" class="flex items-center">
              <input
                v-model="userForm.permissions"
                :value="permission.value"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">{{ permission.label }}</span>
            </label>
          </div>
        </div>

        <div class="space-y-2">
          <label class="flex items-center">
            <input
              v-model="userForm.sendWelcomeEmail"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600"
            />
            <span class="ml-2 text-sm">Send welcome email with login credentials</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="userForm.requirePasswordChange"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600"
            />
            <span class="ml-2 text-sm">Require password change on first login</span>
          </label>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ editingUser ? 'Update' : 'Create' }} User
          </Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Settings', to: '/settings' },
  { label: 'User Management', to: '/settings/users' }
]

const users = ref<any[]>([])
const showCreateModal = ref(false)
const editingUser = ref<any>(null)
const saving = ref(false)

const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = reactive({
  search: '',
  role: '',
  status: ''
})

const userForm = reactive({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  role: '',
  department: '',
  username: '',
  password: '',
  permissions: [] as string[],
  sendWelcomeEmail: true,
  requirePasswordChange: true
})

// Mock data
const mockUsers = [
  {
    id: 1,
    name: 'John Smith',
    email: 'john.smith@school.com',
    phone: '+1234567890',
    role: 'admin',
    department: 'Administration',
    status: 'active',
    lastLogin: new Date('2024-01-15T10:30:00'),
    permissions: ['manage_users', 'manage_students', 'manage_fees']
  },
  {
    id: 2,
    name: 'Sarah Johnson',
    email: 'sarah.johnson@school.com',
    phone: '+1234567891',
    role: 'teacher',
    department: 'Mathematics',
    status: 'active',
    lastLogin: new Date('2024-01-15T09:00:00'),
    permissions: ['view_students', 'manage_homework', 'manage_attendance']
  },
  {
    id: 3,
    name: 'Mike Wilson',
    email: 'mike.wilson@school.com',
    phone: '+1234567892',
    role: 'accountant',
    department: 'Finance',
    status: 'inactive',
    lastLogin: null,
    permissions: ['manage_fees', 'view_reports']
  }
]

const roleOptions = [
  { value: 'admin', label: 'Administrator' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'staff', label: 'Staff' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'receptionist', label: 'Receptionist' }
]

const departmentOptions = [
  { value: 'administration', label: 'Administration' },
  { value: 'academics', label: 'Academics' },
  { value: 'finance', label: 'Finance' },
  { value: 'hr', label: 'Human Resources' },
  { value: 'it', label: 'IT Support' },
  { value: 'library', label: 'Library' },
  { value: 'maintenance', label: 'Maintenance' }
]

const permissions = [
  { value: 'manage_users', label: 'Manage Users' },
  { value: 'manage_students', label: 'Manage Students' },
  { value: 'manage_teachers', label: 'Manage Teachers' },
  { value: 'manage_fees', label: 'Manage Fees' },
  { value: 'manage_attendance', label: 'Manage Attendance' },
  { value: 'manage_homework', label: 'Manage Homework' },
  { value: 'manage_exams', label: 'Manage Exams' },
  { value: 'view_reports', label: 'View Reports' },
  { value: 'send_notifications', label: 'Send Notifications' }
]

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchUsers()
}, 300)

const fetchUsers = async () => {
  // Simulate API call
  users.value = mockUsers
  pagination.value.total = mockUsers.length
  pagination.value.totalPages = Math.ceil(mockUsers.length / pagination.value.limit)
}

const editUser = (user: any) => {
  editingUser.value = user
  userForm.firstName = user.name.split(' ')[0]
  userForm.lastName = user.name.split(' ')[1]
  userForm.email = user.email
  userForm.phone = user.phone
  userForm.role = user.role
  userForm.department = user.department
  userForm.permissions = user.permissions
  showCreateModal.value = true
}

const resetPassword = async (user: any) => {
  if (confirm(`Reset password for ${user.name}?`)) {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      showSuccess('Password reset email sent successfully')
    } catch (error) {
      showError('Failed to reset password')
    }
  }
}

const toggleUserStatus = async (user: any) => {
  const action = user.status === 'active' ? 'suspend' : 'activate'
  if (confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} user ${user.name}?`)) {
    try {
      user.status = user.status === 'active' ? 'suspended' : 'active'
      showSuccess(`User ${action}d successfully`)
    } catch (error) {
      showError(`Failed to ${action} user`)
    }
  }
}

const saveUser = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingUser.value) {
      showSuccess('User updated successfully')
    } else {
      showSuccess('User created successfully')
    }
    
    closeCreateModal()
    fetchUsers()
  } catch (error) {
    showError('Failed to save user')
  } finally {
    saving.value = false
  }
}

const exportUsers = () => {
  showInfo('Exporting users to CSV...')
}

const changePage = (page: number) => {
  pagination.value.page = page
  fetchUsers()
}

const getRoleBadgeVariant = (role: string) => {
  const variants: Record<string, string> = {
    admin: 'primary',
    teacher: 'info',
    accountant: 'warning',
    staff: 'secondary',
    librarian: 'secondary',
    receptionist: 'secondary'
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

const closeCreateModal = () => {
  showCreateModal.value = false
  editingUser.value = null
  // Reset form
  Object.assign(userForm, {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: '',
    department: '',
    username: '',
    password: '',
    permissions: [],
    sendWelcomeEmail: true,
    requirePasswordChange: true
  })
}

onMounted(() => {
  fetchUsers()
})
</script>