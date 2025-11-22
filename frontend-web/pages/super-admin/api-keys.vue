<template>
  <div>
    <PageHeader title="API Key Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:key-plus" class="mr-2" />
          Generate API Key
        </Button>
      </template>
    </PageHeader>

    <!-- API Usage Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card v-for="stat in apiStats" :key="stat.label">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">{{ stat.label }}</p>
            <p class="text-2xl font-bold">{{ stat.value }}</p>
            <p v-if="stat.change" :class="[
              'text-xs mt-1',
              stat.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
            ]">
              <Icon :name="stat.changeType === 'increase' ? 'mdi:trending-up' : 'mdi:trending-down'" class="inline" />
              {{ stat.change }} from last month
            </p>
          </div>
          <div :class="['p-3 rounded-full', stat.bgClass]">
            <Icon :name="stat.icon" :class="['h-6 w-6', stat.iconClass]" />
          </div>
        </div>
      </Card>
    </div>

    <!-- API Keys List -->
    <Card>
      <template #header>
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold">API Keys</h3>
          <div class="flex items-center space-x-4">
            <Input
              v-model="searchQuery"
              placeholder="Search keys..."
              class="w-64"
            >
              <template #prefix>
                <Icon name="mdi:magnify" class="text-gray-400" />
              </template>
            </Input>
          </div>
        </div>
      </template>

      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Key</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Permissions</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usage</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Used</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="apiKey in filteredKeys" :key="apiKey.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div>
                  <div class="font-medium">{{ apiKey.name }}</div>
                  <div class="text-sm text-gray-500">{{ apiKey.description }}</div>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center space-x-2">
                  <code class="text-sm bg-gray-100 px-2 py-1 rounded">
                    {{ apiKey.showKey ? apiKey.key : maskApiKey(apiKey.key) }}
                  </code>
                  <button
                    @click="toggleKeyVisibility(apiKey)"
                    class="text-gray-500 hover:text-gray-700"
                  >
                    <Icon :name="apiKey.showKey ? 'mdi:eye-off' : 'mdi:eye'" />
                  </button>
                  <button
                    @click="copyApiKey(apiKey.key)"
                    class="text-gray-500 hover:text-gray-700"
                  >
                    <Icon name="mdi:content-copy" />
                  </button>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap gap-1">
                  <Badge 
                    v-for="permission in apiKey.permissions" 
                    :key="permission"
                    variant="secondary"
                    size="sm"
                  >
                    {{ permission }}
                  </Badge>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="text-sm">
                  <div>{{ apiKey.usage.toLocaleString() }} calls</div>
                  <div class="text-gray-500">{{ apiKey.rateLimit }} req/hour</div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm text-gray-500">
                {{ apiKey.lastUsed ? formatDate(apiKey.lastUsed) : 'Never' }}
              </td>
              <td class="px-4 py-3">
                <Switch
                  :modelValue="apiKey.isActive"
                  @update:modelValue="toggleKeyStatus(apiKey)"
                />
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button
                    @click="editApiKey(apiKey)"
                    class="text-blue-600 hover:text-blue-800"
                    title="Edit"
                  >
                    <Icon name="mdi:pencil" />
                  </button>
                  <button
                    @click="viewUsageDetails(apiKey)"
                    class="text-gray-600 hover:text-gray-800"
                    title="View Usage"
                  >
                    <Icon name="mdi:chart-line" />
                  </button>
                  <button
                    @click="regenerateKey(apiKey)"
                    class="text-orange-600 hover:text-orange-800"
                    title="Regenerate"
                  >
                    <Icon name="mdi:refresh" />
                  </button>
                  <button
                    @click="deleteApiKey(apiKey)"
                    class="text-red-600 hover:text-red-800"
                    title="Delete"
                  >
                    <Icon name="mdi:delete" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <!-- Create API Key Modal -->
    <Modal v-model:show="showCreateModal" title="Generate New API Key" size="lg">
      <form @submit.prevent="createApiKey" class="space-y-4">
        <Input
          v-model="keyForm.name"
          label="Key Name"
          placeholder="Production API Key"
          required
          :error="errors.name"
        />

        <Textarea
          v-model="keyForm.description"
          label="Description"
          placeholder="Used for production environment integration"
          rows="2"
        />

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
          <div class="space-y-2">
            <label v-for="permission in availablePermissions" :key="permission.value" class="flex items-center">
              <input
                v-model="keyForm.permissions"
                :value="permission.value"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span class="ml-2 text-sm">
                <span class="font-medium">{{ permission.label }}</span>
                <span class="text-gray-500 ml-1">{{ permission.description }}</span>
              </span>
            </label>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <Input
            v-model.number="keyForm.rateLimit"
            type="number"
            label="Rate Limit (requests/hour)"
            placeholder="1000"
            min="1"
          />
          <Input
            v-model="keyForm.expiresAt"
            type="datetime-local"
            label="Expires At (optional)"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">IP Whitelist (optional)</label>
          <div class="space-y-2">
            <div v-for="(ip, index) in keyForm.ipWhitelist" :key="index" class="flex gap-2">
              <Input
                v-model="keyForm.ipWhitelist[index]"
                placeholder="192.168.1.1"
                class="flex-1"
              />
              <Button variant="ghost" @click="removeIpAddress(index)">
                <Icon name="mdi:close" />
              </Button>
            </div>
            <Button variant="outline" @click="addIpAddress" class="w-full">
              <Icon name="mdi:plus" class="mr-2" />
              Add IP Address
            </Button>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="creating">Generate Key</Button>
        </div>
      </form>
    </Modal>

    <!-- Generated Key Modal -->
    <Modal v-model:show="showGeneratedKeyModal" title="API Key Generated" size="md">
      <div class="space-y-4">
        <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div class="flex">
            <Icon name="mdi:alert" class="h-5 w-5 text-yellow-400 mr-2" />
            <div>
              <h4 class="text-sm font-medium text-yellow-800">Important</h4>
              <p class="mt-1 text-sm text-yellow-700">
                Copy this API key now. You won't be able to see it again!
              </p>
            </div>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Your API Key</label>
          <div class="flex items-center space-x-2">
            <code class="flex-1 p-3 bg-gray-100 rounded text-sm break-all">{{ generatedKey }}</code>
            <Button variant="outline" @click="copyApiKey(generatedKey)">
              <Icon name="mdi:content-copy" />
            </Button>
          </div>
        </div>

        <div class="flex justify-end">
          <Button variant="primary" @click="showGeneratedKeyModal = false">Done</Button>
        </div>
      </div>
    </Modal>

    <!-- Usage Details Modal -->
    <Modal v-model:show="showUsageModal" title="API Key Usage Details" size="lg">
      <div v-if="selectedKey" class="space-y-6">
        <div class="grid grid-cols-2 gap-4">
          <Card>
            <p class="text-sm text-gray-600">Total Requests</p>
            <p class="text-2xl font-bold">{{ selectedKey.usage.toLocaleString() }}</p>
          </Card>
          <Card>
            <p class="text-sm text-gray-600">Average Response Time</p>
            <p class="text-2xl font-bold">{{ selectedKey.avgResponseTime }}ms</p>
          </Card>
        </div>

        <div>
          <h4 class="font-medium mb-3">Requests by Endpoint</h4>
          <div class="space-y-2">
            <div v-for="endpoint in selectedKey.endpointUsage" :key="endpoint.path" class="flex justify-between">
              <span class="text-sm">{{ endpoint.path }}</span>
              <span class="text-sm font-medium">{{ endpoint.count.toLocaleString() }} calls</span>
            </div>
          </div>
        </div>

        <div>
          <h4 class="font-medium mb-3">Recent Activity</h4>
          <div class="space-y-2">
            <div v-for="activity in selectedKey.recentActivity" :key="activity.id" class="text-sm">
              <div class="flex justify-between">
                <span>{{ activity.endpoint }}</span>
                <span class="text-gray-500">{{ formatDate(activity.timestamp) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end border-t pt-4">
          <Button variant="ghost" @click="showUsageModal = false">Close</Button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'API Keys', to: '/super-admin/api-keys' }
]

const apiKeys = ref<any[]>([])
const searchQuery = ref('')
const showCreateModal = ref(false)
const showGeneratedKeyModal = ref(false)
const showUsageModal = ref(false)
const creating = ref(false)
const generatedKey = ref('')
const selectedKey = ref<any>(null)
const errors = ref<any>({})

const keyForm = reactive({
  name: '',
  description: '',
  permissions: [] as string[],
  rateLimit: 1000,
  expiresAt: '',
  ipWhitelist: [] as string[]
})

const apiStats = ref([
  {
    label: 'Active Keys',
    value: 8,
    icon: 'mdi:key',
    bgClass: 'bg-blue-100',
    iconClass: 'text-blue-600'
  },
  {
    label: 'Total Requests',
    value: '1.2M',
    icon: 'mdi:api',
    bgClass: 'bg-green-100',
    iconClass: 'text-green-600',
    change: '+15%',
    changeType: 'increase'
  },
  {
    label: 'Avg Response Time',
    value: '45ms',
    icon: 'mdi:speedometer',
    bgClass: 'bg-purple-100',
    iconClass: 'text-purple-600',
    change: '-10%',
    changeType: 'decrease'
  },
  {
    label: 'Error Rate',
    value: '0.02%',
    icon: 'mdi:alert-circle',
    bgClass: 'bg-orange-100',
    iconClass: 'text-orange-600'
  }
])

const availablePermissions = [
  { value: 'read:schools', label: 'Read Schools', description: 'View school information' },
  { value: 'write:schools', label: 'Write Schools', description: 'Create and update schools' },
  { value: 'read:users', label: 'Read Users', description: 'View user information' },
  { value: 'write:users', label: 'Write Users', description: 'Create and update users' },
  { value: 'read:students', label: 'Read Students', description: 'View student information' },
  { value: 'write:students', label: 'Write Students', description: 'Create and update students' },
  { value: 'read:analytics', label: 'Read Analytics', description: 'Access analytics data' },
  { value: 'webhooks', label: 'Webhooks', description: 'Manage webhook subscriptions' }
]

// Mock data
const mockApiKeys = [
  {
    id: 1,
    name: 'Production API',
    description: 'Main production environment key',
    key: 'sch_live_••••••••••••••••••••••••••••••••••••••••',
    permissions: ['read:schools', 'write:schools', 'read:users'],
    usage: 523420,
    rateLimit: 10000,
    lastUsed: new Date('2024-01-15T10:30:00'),
    isActive: true,
    showKey: false,
    avgResponseTime: 42,
    endpointUsage: [
      { path: '/api/schools', count: 234520 },
      { path: '/api/users', count: 189230 },
      { path: '/api/students', count: 99670 }
    ],
    recentActivity: [
      { id: 1, endpoint: 'GET /api/schools', timestamp: new Date('2024-01-15T10:30:00') },
      { id: 2, endpoint: 'POST /api/users', timestamp: new Date('2024-01-15T10:25:00') }
    ]
  },
  {
    id: 2,
    name: 'Development API',
    description: 'Development environment testing',
    key: 'sch_test_••••••••••••••••••••••••••••••••••••••••',
    permissions: ['read:schools', 'read:users', 'read:students'],
    usage: 12340,
    rateLimit: 1000,
    lastUsed: new Date('2024-01-14T15:20:00'),
    isActive: true,
    showKey: false,
    avgResponseTime: 38
  },
  {
    id: 3,
    name: 'Mobile App Key',
    description: 'iOS and Android app integration',
    key: 'sch_mobile_••••••••••••••••••••••••••••••••••••••',
    permissions: ['read:schools', 'read:students'],
    usage: 89230,
    rateLimit: 5000,
    lastUsed: new Date('2024-01-15T09:00:00'),
    isActive: false,
    showKey: false,
    avgResponseTime: 52
  }
]

const filteredKeys = computed(() => {
  if (!searchQuery.value) return apiKeys.value
  return apiKeys.value.filter(key =>
    key.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
    key.description?.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const maskApiKey = (key: string) => {
  return key.substring(0, 7) + '...' + key.substring(key.length - 4)
}

const toggleKeyVisibility = (apiKey: any) => {
  apiKey.showKey = !apiKey.showKey
}

const copyApiKey = (key: string) => {
  navigator.clipboard.writeText(key)
  showSuccess('API key copied to clipboard')
}

const toggleKeyStatus = async (apiKey: any) => {
  apiKey.isActive = !apiKey.isActive
  showSuccess(`API key ${apiKey.isActive ? 'enabled' : 'disabled'}`)
}

const createApiKey = async () => {
  errors.value = {}
  if (!keyForm.name) {
    errors.value.name = 'Name is required'
    return
  }

  creating.value = true
  try {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    generatedKey.value = 'sk_live_' + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2)
    
    const newKey = {
      id: Date.now(),
      name: keyForm.name,
      description: keyForm.description,
      key: generatedKey.value,
      permissions: keyForm.permissions,
      usage: 0,
      rateLimit: keyForm.rateLimit,
      lastUsed: null,
      isActive: true,
      showKey: false,
      avgResponseTime: 0
    }
    
    apiKeys.value.unshift(newKey)
    showCreateModal.value = false
    showGeneratedKeyModal.value = true
    
    // Reset form
    resetKeyForm()
  } catch (error) {
    showError('Failed to create API key')
  } finally {
    creating.value = false
  }
}

const editApiKey = (apiKey: any) => {
  // Implement edit functionality
  showInfo('Edit functionality coming soon')
}

const viewUsageDetails = (apiKey: any) => {
  selectedKey.value = apiKey
  showUsageModal.value = true
}

const regenerateKey = async (apiKey: any) => {
  if (confirm('Regenerate this API key? The old key will stop working immediately.')) {
    apiKey.key = 'sk_live_' + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2)
    showSuccess('API key regenerated successfully')
  }
}

const deleteApiKey = async (apiKey: any) => {
  if (confirm(`Delete API key "${apiKey.name}"? This action cannot be undone.`)) {
    apiKeys.value = apiKeys.value.filter(k => k.id !== apiKey.id)
    showSuccess('API key deleted successfully')
  }
}

const addIpAddress = () => {
  keyForm.ipWhitelist.push('')
}

const removeIpAddress = (index: number) => {
  keyForm.ipWhitelist.splice(index, 1)
}

const closeCreateModal = () => {
  showCreateModal.value = false
  resetKeyForm()
}

const resetKeyForm = () => {
  Object.assign(keyForm, {
    name: '',
    description: '',
    permissions: [],
    rateLimit: 1000,
    expiresAt: '',
    ipWhitelist: []
  })
  errors.value = {}
}

onMounted(() => {
  apiKeys.value = mockApiKeys
})
</script>