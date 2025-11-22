<template>
  <div>
    <PageHeader title="System Logs" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <Button variant="outline" @click="clearFilters">
            <Icon name="mdi:filter-off" class="mr-2" />
            Clear Filters
          </Button>
          <Button variant="outline" @click="exportLogs">
            <Icon name="mdi:download" class="mr-2" />
            Export
          </Button>
        </div>
      </template>
    </PageHeader>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card v-for="stat in logStats" :key="stat.label">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">{{ stat.label }}</p>
            <p class="text-2xl font-bold">{{ stat.value }}</p>
          </div>
          <div :class="['p-3 rounded-full', stat.bgClass]">
            <Icon :name="stat.icon" :class="['h-6 w-6', stat.iconClass]" />
          </div>
        </div>
      </Card>
    </div>

    <Card>
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Input
            v-model="filters.search"
            placeholder="Search logs..."
            @input="debouncedSearch"
          >
            <template #prefix>
              <Icon name="mdi:magnify" class="text-gray-400" />
            </template>
          </Input>
          <Select
            v-model="filters.level"
            placeholder="All Levels"
            :options="logLevels"
            @change="fetchLogs"
          />
          <Select
            v-model="filters.category"
            placeholder="All Categories"
            :options="logCategories"
            @change="fetchLogs"
          />
          <Input
            v-model="filters.startDate"
            type="datetime-local"
            placeholder="Start Date"
            @change="fetchLogs"
          />
          <Input
            v-model="filters.endDate"
            type="datetime-local"
            placeholder="End Date"
            @change="fetchLogs"
          />
        </div>
      </div>

      <!-- Logs Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Level</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP Address</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="log in logs" :key="log.id" class="hover:bg-gray-50">
              <td class="px-4 py-3 text-sm">
                {{ formatTimestamp(log.timestamp) }}
              </td>
              <td class="px-4 py-3">
                <Badge :variant="getLogLevelVariant(log.level)" size="sm">
                  {{ log.level }}
                </Badge>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ log.category }}
              </td>
              <td class="px-4 py-3 text-sm">
                <div class="max-w-md truncate">
                  {{ log.message }}
                </div>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ log.user || 'System' }}
              </td>
              <td class="px-4 py-3 text-sm text-gray-500">
                {{ log.ipAddress }}
              </td>
              <td class="px-4 py-3">
                <button
                  @click="viewLogDetails(log)"
                  class="text-blue-600 hover:text-blue-800"
                  title="View Details"
                >
                  <Icon name="mdi:eye" />
                </button>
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

    <!-- Log Details Modal -->
    <Modal v-model:show="showDetailsModal" title="Log Details" size="lg">
      <div v-if="selectedLog" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="text-sm font-medium text-gray-500">Timestamp</label>
            <p class="mt-1">{{ formatTimestamp(selectedLog.timestamp) }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">Level</label>
            <p class="mt-1">
              <Badge :variant="getLogLevelVariant(selectedLog.level)">
                {{ selectedLog.level }}
              </Badge>
            </p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">Category</label>
            <p class="mt-1">{{ selectedLog.category }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">User</label>
            <p class="mt-1">{{ selectedLog.user || 'System' }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">IP Address</label>
            <p class="mt-1">{{ selectedLog.ipAddress }}</p>
          </div>
          <div>
            <label class="text-sm font-medium text-gray-500">User Agent</label>
            <p class="mt-1 text-sm">{{ selectedLog.userAgent }}</p>
          </div>
        </div>
        
        <div>
          <label class="text-sm font-medium text-gray-500">Message</label>
          <p class="mt-1 whitespace-pre-wrap">{{ selectedLog.message }}</p>
        </div>

        <div v-if="selectedLog.metadata">
          <label class="text-sm font-medium text-gray-500">Additional Data</label>
          <pre class="mt-1 p-3 bg-gray-100 rounded text-sm overflow-x-auto">{{ JSON.stringify(selectedLog.metadata, null, 2) }}</pre>
        </div>

        <div v-if="selectedLog.stackTrace">
          <label class="text-sm font-medium text-gray-500">Stack Trace</label>
          <pre class="mt-1 p-3 bg-gray-100 rounded text-xs overflow-x-auto">{{ selectedLog.stackTrace }}</pre>
        </div>

        <div class="flex justify-end pt-4 border-t">
          <Button variant="ghost" @click="showDetailsModal = false">Close</Button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const { $api } = useApi()
const { showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'System Logs', to: '/super-admin/logs' }
]

const loading = ref(false)
const logs = ref<any[]>([])
const selectedLog = ref<any>(null)
const showDetailsModal = ref(false)

const pagination = ref({
  page: 1,
  limit: 50,
  total: 0,
  totalPages: 0
})

const filters = ref({
  search: '',
  level: '',
  category: '',
  startDate: '',
  endDate: ''
})

const logLevels = [
  { value: 'debug', label: 'Debug' },
  { value: 'info', label: 'Info' },
  { value: 'warning', label: 'Warning' },
  { value: 'error', label: 'Error' },
  { value: 'critical', label: 'Critical' }
]

const logCategories = [
  { value: 'auth', label: 'Authentication' },
  { value: 'api', label: 'API' },
  { value: 'database', label: 'Database' },
  { value: 'payment', label: 'Payment' },
  { value: 'email', label: 'Email' },
  { value: 'system', label: 'System' },
  { value: 'user', label: 'User Activity' }
]

// Mock data
const mockLogs = [
  {
    id: 1,
    timestamp: new Date('2024-01-15T10:30:00'),
    level: 'info',
    category: 'auth',
    message: 'User login successful',
    user: 'admin@school1.com',
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    metadata: { schoolId: 1, role: 'admin' }
  },
  {
    id: 2,
    timestamp: new Date('2024-01-15T10:25:00'),
    level: 'error',
    category: 'api',
    message: 'Failed to process payment: Invalid card number',
    user: 'parent@email.com',
    ipAddress: '192.168.1.101',
    stackTrace: 'Error: Invalid card number\n    at processPayment (payment.js:45)\n    at handleSubmit (form.js:123)'
  },
  {
    id: 3,
    timestamp: new Date('2024-01-15T10:20:00'),
    level: 'warning',
    category: 'database',
    message: 'Slow query detected: SELECT * FROM students took 2.5s',
    user: null,
    ipAddress: '127.0.0.1',
    metadata: { query: 'SELECT * FROM students WHERE school_id = 1', duration: 2500 }
  },
  {
    id: 4,
    timestamp: new Date('2024-01-15T10:15:00'),
    level: 'critical',
    category: 'system',
    message: 'Disk space low: Only 5GB remaining',
    user: null,
    ipAddress: '127.0.0.1',
    metadata: { diskUsage: '95%', freeSpace: '5GB' }
  }
]

const logStats = computed(() => {
  const stats = {
    total: logs.value.length,
    errors: logs.value.filter(l => l.level === 'error').length,
    warnings: logs.value.filter(l => l.level === 'warning').length,
    critical: logs.value.filter(l => l.level === 'critical').length
  }
  
  return [
    {
      label: 'Total Logs',
      value: stats.total,
      icon: 'mdi:file-document-multiple',
      bgClass: 'bg-blue-100',
      iconClass: 'text-blue-600'
    },
    {
      label: 'Errors',
      value: stats.errors,
      icon: 'mdi:alert-circle',
      bgClass: 'bg-red-100',
      iconClass: 'text-red-600'
    },
    {
      label: 'Warnings',
      value: stats.warnings,
      icon: 'mdi:alert',
      bgClass: 'bg-yellow-100',
      iconClass: 'text-yellow-600'
    },
    {
      label: 'Critical',
      value: stats.critical,
      icon: 'mdi:alert-octagon',
      bgClass: 'bg-purple-100',
      iconClass: 'text-purple-600'
    }
  ]
})

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchLogs()
}, 300)

const fetchLogs = async () => {
  loading.value = true
  try {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500))
    
    let filteredLogs = [...mockLogs]
    
    // Apply filters
    if (filters.value.search) {
      const search = filters.value.search.toLowerCase()
      filteredLogs = filteredLogs.filter(l => 
        l.message.toLowerCase().includes(search) ||
        l.user?.toLowerCase().includes(search) ||
        l.category.toLowerCase().includes(search)
      )
    }
    
    if (filters.value.level) {
      filteredLogs = filteredLogs.filter(l => l.level === filters.value.level)
    }
    
    if (filters.value.category) {
      filteredLogs = filteredLogs.filter(l => l.category === filters.value.category)
    }
    
    logs.value = filteredLogs
    pagination.value.total = filteredLogs.length
    pagination.value.totalPages = Math.ceil(filteredLogs.length / pagination.value.limit)
  } catch (error) {
    console.error('Failed to fetch logs:', error)
  } finally {
    loading.value = false
  }
}

const viewLogDetails = (log: any) => {
  selectedLog.value = log
  showDetailsModal.value = true
}

const clearFilters = () => {
  filters.value = {
    search: '',
    level: '',
    category: '',
    startDate: '',
    endDate: ''
  }
  fetchLogs()
}

const exportLogs = () => {
  showInfo('Exporting logs to CSV...')
  // Implement export functionality
}

const changePage = (page: number) => {
  pagination.value.page = page
  fetchLogs()
}

const formatTimestamp = (timestamp: Date) => {
  return new Date(timestamp).toLocaleString()
}

const getLogLevelVariant = (level: string) => {
  const variants: Record<string, string> = {
    debug: 'secondary',
    info: 'info',
    warning: 'warning',
    error: 'danger',
    critical: 'danger'
  }
  return variants[level] || 'secondary'
}

onMounted(() => {
  fetchLogs()
})
</script>