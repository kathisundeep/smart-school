<template>
  <div>
    <PageHeader title="Backup Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="createBackup" :loading="creatingBackup">
          <Icon name="mdi:backup-restore" class="mr-2" />
          Create Backup
        </Button>
      </template>
    </PageHeader>

    <!-- Backup Status -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">Last Backup</p>
            <p class="text-lg font-semibold">{{ lastBackupTime }}</p>
          </div>
          <Icon name="mdi:clock-outline" class="h-8 w-8 text-gray-400" />
        </div>
      </Card>
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">Total Backups</p>
            <p class="text-2xl font-bold">{{ backups.length }}</p>
          </div>
          <Icon name="mdi:database" class="h-8 w-8 text-gray-400" />
        </div>
      </Card>
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">Storage Used</p>
            <p class="text-lg font-semibold">{{ totalStorageUsed }}</p>
          </div>
          <Icon name="mdi:harddisk" class="h-8 w-8 text-gray-400" />
        </div>
      </Card>
    </div>

    <!-- Backup Settings -->
    <Card class="mb-6">
      <template #header>
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold">Automatic Backup Settings</h3>
          <Switch v-model="autoBackupEnabled" @change="updateAutoBackupSettings" />
        </div>
      </template>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select
          v-model="backupSettings.frequency"
          label="Backup Frequency"
          :options="backupFrequencies"
          :disabled="!autoBackupEnabled"
        />
        <Input
          v-model="backupSettings.time"
          type="time"
          label="Backup Time"
          :disabled="!autoBackupEnabled"
        />
        <Input
          v-model.number="backupSettings.retention"
          type="number"
          label="Retention Days"
          placeholder="30"
          :disabled="!autoBackupEnabled"
        />
      </div>
      <div class="mt-4">
        <label class="block text-sm font-medium text-gray-700 mb-2">Backup Includes</label>
        <div class="space-y-2">
          <label class="flex items-center">
            <input
              v-model="backupSettings.includeDatabase"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              :disabled="!autoBackupEnabled"
            />
            <span class="ml-2 text-sm">Database</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="backupSettings.includeFiles"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              :disabled="!autoBackupEnabled"
            />
            <span class="ml-2 text-sm">Uploaded Files</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="backupSettings.includeLogs"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              :disabled="!autoBackupEnabled"
            />
            <span class="ml-2 text-sm">System Logs</span>
          </label>
        </div>
      </div>
      <div class="mt-4 flex justify-end">
        <Button 
          variant="primary" 
          @click="saveBackupSettings" 
          :disabled="!autoBackupEnabled"
          :loading="savingSettings"
        >
          Save Settings
        </Button>
      </div>
    </Card>

    <!-- Backups List -->
    <Card>
      <template #header>
        <h3 class="text-lg font-semibold">Backup History</h3>
      </template>
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Backup Name</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="backup in backups" :key="backup.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <Icon name="mdi:database" class="mr-2 text-gray-400" />
                  <span class="font-medium">{{ backup.name }}</span>
                </div>
              </td>
              <td class="px-4 py-3">
                <Badge :variant="backup.type === 'manual' ? 'secondary' : 'primary'">
                  {{ backup.type }}
                </Badge>
              </td>
              <td class="px-4 py-3">
                <Badge :variant="getStatusVariant(backup.status)">
                  {{ backup.status }}
                </Badge>
              </td>
              <td class="px-4 py-3 text-sm">{{ backup.size }}</td>
              <td class="px-4 py-3 text-sm">{{ formatDate(backup.createdAt) }}</td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button
                    @click="downloadBackup(backup)"
                    class="text-blue-600 hover:text-blue-800"
                    title="Download"
                    :disabled="backup.status !== 'completed'"
                  >
                    <Icon name="mdi:download" />
                  </button>
                  <button
                    @click="restoreBackup(backup)"
                    class="text-green-600 hover:text-green-800"
                    title="Restore"
                    :disabled="backup.status !== 'completed'"
                  >
                    <Icon name="mdi:restore" />
                  </button>
                  <button
                    @click="deleteBackup(backup)"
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

    <!-- Restore Confirmation Modal -->
    <Modal v-model:show="showRestoreModal" title="Restore Backup" size="md">
      <div class="space-y-4">
        <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div class="flex">
            <Icon name="mdi:alert" class="h-5 w-5 text-yellow-400 mr-2" />
            <div>
              <h4 class="text-sm font-medium text-yellow-800">Warning</h4>
              <p class="mt-1 text-sm text-yellow-700">
                Restoring this backup will replace all current data. This action cannot be undone.
              </p>
            </div>
          </div>
        </div>
        
        <div v-if="backupToRestore">
          <p class="text-sm text-gray-600">You are about to restore:</p>
          <p class="font-medium">{{ backupToRestore.name }}</p>
          <p class="text-sm text-gray-500">Created: {{ formatDate(backupToRestore.createdAt) }}</p>
        </div>

        <div>
          <label class="flex items-center">
            <input
              v-model="confirmRestore"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span class="ml-2 text-sm">I understand the consequences and want to proceed</span>
          </label>
        </div>
      </div>
      
      <div class="flex justify-end space-x-3 mt-6">
        <Button variant="ghost" @click="showRestoreModal = false">Cancel</Button>
        <Button 
          variant="danger" 
          @click="confirmRestoreBackup" 
          :disabled="!confirmRestore"
          :loading="restoring"
        >
          Restore Backup
        </Button>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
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
  { label: 'Backups', to: '/super-admin/backups' }
]

const backups = ref<any[]>([])
const autoBackupEnabled = ref(true)
const creatingBackup = ref(false)
const savingSettings = ref(false)
const restoring = ref(false)
const showRestoreModal = ref(false)
const backupToRestore = ref<any>(null)
const confirmRestore = ref(false)

const backupSettings = ref({
  frequency: 'daily',
  time: '02:00',
  retention: 30,
  includeDatabase: true,
  includeFiles: true,
  includeLogs: false
})

const backupFrequencies = [
  { value: 'hourly', label: 'Hourly' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' }
]

// Mock data
const mockBackups = [
  {
    id: 1,
    name: 'backup_20240115_0200',
    type: 'automatic',
    status: 'completed',
    size: '2.4 GB',
    createdAt: new Date('2024-01-15T02:00:00'),
    includes: ['database', 'files']
  },
  {
    id: 2,
    name: 'backup_20240114_1430',
    type: 'manual',
    status: 'completed',
    size: '2.3 GB',
    createdAt: new Date('2024-01-14T14:30:00'),
    includes: ['database', 'files', 'logs']
  },
  {
    id: 3,
    name: 'backup_20240114_0200',
    type: 'automatic',
    status: 'completed',
    size: '2.3 GB',
    createdAt: new Date('2024-01-14T02:00:00'),
    includes: ['database', 'files']
  },
  {
    id: 4,
    name: 'backup_20240113_0200',
    type: 'automatic',
    status: 'failed',
    size: '0 KB',
    createdAt: new Date('2024-01-13T02:00:00'),
    includes: ['database', 'files']
  }
]

const lastBackupTime = computed(() => {
  const completed = backups.value.filter(b => b.status === 'completed')
  if (completed.length === 0) return 'Never'
  
  const lastBackup = completed[0]
  const now = new Date()
  const diff = now.getTime() - lastBackup.createdAt.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  
  if (hours < 1) return 'Less than 1 hour ago'
  if (hours < 24) return `${hours} hours ago`
  const days = Math.floor(hours / 24)
  return `${days} days ago`
})

const totalStorageUsed = computed(() => {
  const totalBytes = backups.value
    .filter(b => b.status === 'completed')
    .reduce((sum, backup) => {
      const size = parseFloat(backup.size.split(' ')[0])
      const unit = backup.size.split(' ')[1]
      let bytes = size
      if (unit === 'KB') bytes *= 1024
      if (unit === 'MB') bytes *= 1024 * 1024
      if (unit === 'GB') bytes *= 1024 * 1024 * 1024
      return sum + bytes
    }, 0)
  
  if (totalBytes < 1024) return `${totalBytes} B`
  if (totalBytes < 1024 * 1024) return `${(totalBytes / 1024).toFixed(1)} KB`
  if (totalBytes < 1024 * 1024 * 1024) return `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(totalBytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
})

const createBackup = async () => {
  creatingBackup.value = true
  try {
    // Simulate backup creation
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    const newBackup = {
      id: Date.now(),
      name: `backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${new Date().toISOString().slice(11, 16).replace(/:/g, '')}`,
      type: 'manual',
      status: 'completed',
      size: '2.5 GB',
      createdAt: new Date(),
      includes: ['database', 'files']
    }
    
    backups.value.unshift(newBackup)
    showSuccess('Backup created successfully')
  } catch (error) {
    showError('Failed to create backup')
  } finally {
    creatingBackup.value = false
  }
}

const updateAutoBackupSettings = async () => {
  try {
    showInfo(autoBackupEnabled.value ? 'Automatic backup enabled' : 'Automatic backup disabled')
  } catch (error) {
    showError('Failed to update backup settings')
  }
}

const saveBackupSettings = async () => {
  savingSettings.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Backup settings saved successfully')
  } catch (error) {
    showError('Failed to save backup settings')
  } finally {
    savingSettings.value = false
  }
}

const downloadBackup = (backup: any) => {
  showInfo(`Downloading ${backup.name}...`)
  // Implement download functionality
}

const restoreBackup = (backup: any) => {
  backupToRestore.value = backup
  confirmRestore.value = false
  showRestoreModal.value = true
}

const confirmRestoreBackup = async () => {
  restoring.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 3000))
    showSuccess('Backup restored successfully')
    showRestoreModal.value = false
  } catch (error) {
    showError('Failed to restore backup')
  } finally {
    restoring.value = false
  }
}

const deleteBackup = async (backup: any) => {
  if (confirm(`Delete backup ${backup.name}?`)) {
    try {
      backups.value = backups.value.filter(b => b.id !== backup.id)
      showSuccess('Backup deleted successfully')
    } catch (error) {
      showError('Failed to delete backup')
    }
  }
}

const getStatusVariant = (status: string) => {
  const variants: Record<string, string> = {
    completed: 'success',
    in_progress: 'warning',
    failed: 'danger'
  }
  return variants[status] || 'secondary'
}

onMounted(() => {
  backups.value = mockBackups
})
</script>