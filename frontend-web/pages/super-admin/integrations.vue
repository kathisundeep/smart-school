<template>
  <div>
    <PageHeader title="Third-party Integrations" :breadcrumbs="breadcrumbs" />

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card 
        v-for="integration in integrations" 
        :key="integration.id"
        :class="{ 'ring-2 ring-primary-500': integration.isConnected }"
      >
        <div class="flex items-start justify-between mb-4">
          <div class="flex items-center">
            <div :class="[
              'p-3 rounded-lg mr-3',
              integration.isConnected ? integration.bgClass : 'bg-gray-100'
            ]">
              <Icon 
                :name="integration.icon" 
                :class="[
                  'h-6 w-6',
                  integration.isConnected ? 'text-white' : 'text-gray-400'
                ]"
              />
            </div>
            <div>
              <h3 class="font-semibold text-gray-900">{{ integration.name }}</h3>
              <p class="text-sm text-gray-500">{{ integration.category }}</p>
            </div>
          </div>
          <Badge 
            :variant="integration.isConnected ? 'success' : 'secondary'"
            size="sm"
          >
            {{ integration.isConnected ? 'Connected' : 'Not Connected' }}
          </Badge>
        </div>

        <p class="text-sm text-gray-600 mb-4">{{ integration.description }}</p>

        <div v-if="integration.isConnected" class="mb-4">
          <div class="text-sm space-y-1">
            <div class="flex justify-between">
              <span class="text-gray-500">Last Sync:</span>
              <span class="font-medium">{{ formatDate(integration.lastSync) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-500">Status:</span>
              <span class="font-medium text-green-600">Active</span>
            </div>
          </div>
        </div>

        <div class="flex space-x-2">
          <Button 
            v-if="!integration.isConnected"
            variant="primary"
            @click="connectIntegration(integration)"
            class="flex-1"
          >
            <Icon name="mdi:link" class="mr-2" />
            Connect
          </Button>
          <template v-else>
            <Button 
              variant="outline"
              @click="configureIntegration(integration)"
              class="flex-1"
            >
              <Icon name="mdi:cog" class="mr-2" />
              Configure
            </Button>
            <Button 
              variant="ghost"
              @click="disconnectIntegration(integration)"
              class="text-red-600 hover:bg-red-50"
            >
              <Icon name="mdi:link-off" />
            </Button>
          </template>
        </div>
      </Card>
    </div>

    <!-- Configuration Modal -->
    <Modal v-model:show="showConfigModal" :title="`Configure ${selectedIntegration?.name}`" size="lg">
      <div v-if="selectedIntegration">
        <!-- Google Workspace Configuration -->
        <form v-if="selectedIntegration.id === 'google-workspace'" @submit.prevent="saveConfiguration" class="space-y-4">
          <Input
            v-model="configForm.googleWorkspace.domain"
            label="Google Workspace Domain"
            placeholder="school.edu"
            required
          />
          <Input
            v-model="configForm.googleWorkspace.adminEmail"
            type="email"
            label="Admin Email"
            placeholder="admin@school.edu"
            required
          />
          <Textarea
            v-model="configForm.googleWorkspace.serviceAccountKey"
            label="Service Account Key (JSON)"
            placeholder="Paste your service account JSON key here"
            rows="4"
            required
          />
          <div class="space-y-2">
            <label class="text-sm font-medium text-gray-700">Sync Options</label>
            <label class="flex items-center">
              <input
                v-model="configForm.googleWorkspace.syncUsers"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">Sync users with Google Workspace</span>
            </label>
            <label class="flex items-center">
              <input
                v-model="configForm.googleWorkspace.createClassrooms"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">Create Google Classrooms for classes</span>
            </label>
          </div>
        </form>

        <!-- Microsoft 365 Configuration -->
        <form v-else-if="selectedIntegration.id === 'microsoft-365'" @submit.prevent="saveConfiguration" class="space-y-4">
          <Input
            v-model="configForm.microsoft365.tenantId"
            label="Tenant ID"
            required
          />
          <Input
            v-model="configForm.microsoft365.clientId"
            label="Client ID"
            required
          />
          <Input
            v-model="configForm.microsoft365.clientSecret"
            type="password"
            label="Client Secret"
            required
          />
          <div class="space-y-2">
            <label class="text-sm font-medium text-gray-700">Sync Options</label>
            <label class="flex items-center">
              <input
                v-model="configForm.microsoft365.syncUsers"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">Sync users with Azure AD</span>
            </label>
            <label class="flex items-center">
              <input
                v-model="configForm.microsoft365.createTeams"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600"
              />
              <span class="ml-2 text-sm">Create Teams for classes</span>
            </label>
          </div>
        </form>

        <!-- Zoom Configuration -->
        <form v-else-if="selectedIntegration.id === 'zoom'" @submit.prevent="saveConfiguration" class="space-y-4">
          <Input
            v-model="configForm.zoom.apiKey"
            label="API Key"
            required
          />
          <Input
            v-model="configForm.zoom.apiSecret"
            type="password"
            label="API Secret"
            required
          />
          <Select
            v-model="configForm.zoom.defaultMeetingType"
            label="Default Meeting Type"
            :options="[
              { value: 'instant', label: 'Instant Meeting' },
              { value: 'scheduled', label: 'Scheduled Meeting' },
              { value: 'recurring', label: 'Recurring Meeting' }
            ]"
          />
        </form>

        <!-- Payment Gateway Configuration -->
        <form v-else-if="selectedIntegration.category === 'Payment Gateway'" @submit.prevent="saveConfiguration" class="space-y-4">
          <Input
            v-model="configForm.payment.apiKey"
            label="API Key"
            required
          />
          <Input
            v-model="configForm.payment.secretKey"
            type="password"
            label="Secret Key"
            required
          />
          <Select
            v-model="configForm.payment.mode"
            label="Mode"
            :options="[
              { value: 'test', label: 'Test Mode' },
              { value: 'live', label: 'Live Mode' }
            ]"
          />
          <Input
            v-model="configForm.payment.webhookUrl"
            label="Webhook URL"
            placeholder="https://yourschool.com/webhooks/payment"
          />
        </form>

        <!-- SMS Gateway Configuration -->
        <form v-else-if="selectedIntegration.category === 'SMS Gateway'" @submit.prevent="saveConfiguration" class="space-y-4">
          <Input
            v-model="configForm.sms.apiKey"
            label="API Key"
            required
          />
          <Input
            v-model="configForm.sms.senderId"
            label="Sender ID"
            placeholder="SCHOOL"
            required
          />
          <Select
            v-model="configForm.sms.defaultCountryCode"
            label="Default Country Code"
            :options="[
              { value: '+1', label: '+1 (US)' },
              { value: '+44', label: '+44 (UK)' },
              { value: '+91', label: '+91 (India)' }
            ]"
          />
        </form>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="showConfigModal = false">Cancel</Button>
          <Button type="submit" variant="primary" @click="saveConfiguration" :loading="saving">
            Save Configuration
          </Button>
        </div>
      </div>
    </Modal>

    <!-- Connect Modal -->
    <Modal v-model:show="showConnectModal" :title="`Connect ${selectedIntegration?.name}`" size="md">
      <div v-if="selectedIntegration" class="space-y-4">
        <p class="text-gray-600">
          Follow these steps to connect {{ selectedIntegration.name }}:
        </p>
        
        <ol class="space-y-2 list-decimal list-inside text-sm">
          <li v-for="step in selectedIntegration.setupSteps" :key="step">
            {{ step }}
          </li>
        </ol>

        <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div class="flex">
            <Icon name="mdi:information" class="h-5 w-5 text-blue-400 mr-2" />
            <div class="text-sm text-blue-800">
              <p class="font-medium">Need help?</p>
              <p class="mt-1">
                Check our 
                <a href="#" class="underline">integration guide</a> 
                or contact support.
              </p>
            </div>
          </div>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="showConnectModal = false">Cancel</Button>
          <Button variant="primary" @click="proceedToConnect">
            Proceed to Connect
          </Button>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'Integrations', to: '/super-admin/integrations' }
]

const showConfigModal = ref(false)
const showConnectModal = ref(false)
const selectedIntegration = ref<any>(null)
const saving = ref(false)

const integrations = ref([
  {
    id: 'google-workspace',
    name: 'Google Workspace',
    category: 'Productivity',
    description: 'Sync users, create classrooms, and integrate with Google services',
    icon: 'mdi:google',
    bgClass: 'bg-blue-500',
    isConnected: true,
    lastSync: new Date('2024-01-15T10:30:00'),
    setupSteps: [
      'Create a service account in Google Cloud Console',
      'Enable necessary APIs (Admin SDK, Classroom, etc.)',
      'Download service account key',
      'Configure domain-wide delegation'
    ]
  },
  {
    id: 'microsoft-365',
    name: 'Microsoft 365',
    category: 'Productivity',
    description: 'Integrate with Azure AD, Teams, and Office applications',
    icon: 'mdi:microsoft',
    bgClass: 'bg-blue-600',
    isConnected: false,
    setupSteps: [
      'Register app in Azure Portal',
      'Configure API permissions',
      'Create client secret',
      'Grant admin consent'
    ]
  },
  {
    id: 'zoom',
    name: 'Zoom',
    category: 'Video Conferencing',
    description: 'Create and manage virtual classrooms and meetings',
    icon: 'mdi:video',
    bgClass: 'bg-blue-500',
    isConnected: true,
    lastSync: new Date('2024-01-14T15:00:00')
  },
  {
    id: 'stripe',
    name: 'Stripe',
    category: 'Payment Gateway',
    description: 'Accept online payments for fees and other charges',
    icon: 'mdi:credit-card',
    bgClass: 'bg-purple-600',
    isConnected: true,
    lastSync: new Date('2024-01-15T09:00:00')
  },
  {
    id: 'razorpay',
    name: 'Razorpay',
    category: 'Payment Gateway',
    description: 'Popular payment gateway for Indian schools',
    icon: 'mdi:cash',
    bgClass: 'bg-blue-700',
    isConnected: false
  },
  {
    id: 'twilio',
    name: 'Twilio',
    category: 'SMS Gateway',
    description: 'Send SMS notifications to parents and students',
    icon: 'mdi:message-text',
    bgClass: 'bg-red-500',
    isConnected: false
  },
  {
    id: 'sendgrid',
    name: 'SendGrid',
    category: 'Email Service',
    description: 'Reliable email delivery for notifications',
    icon: 'mdi:email',
    bgClass: 'bg-blue-600',
    isConnected: true,
    lastSync: new Date('2024-01-15T11:00:00')
  },
  {
    id: 'clever',
    name: 'Clever',
    category: 'Single Sign-On',
    description: 'Simplify login with Clever SSO integration',
    icon: 'mdi:account-key',
    bgClass: 'bg-blue-500',
    isConnected: false
  },
  {
    id: 'canvas',
    name: 'Canvas LMS',
    category: 'Learning Management',
    description: 'Sync courses and grades with Canvas',
    icon: 'mdi:school',
    bgClass: 'bg-red-600',
    isConnected: false
  }
])

const configForm = reactive({
  googleWorkspace: {
    domain: '',
    adminEmail: '',
    serviceAccountKey: '',
    syncUsers: true,
    createClassrooms: true
  },
  microsoft365: {
    tenantId: '',
    clientId: '',
    clientSecret: '',
    syncUsers: true,
    createTeams: true
  },
  zoom: {
    apiKey: '',
    apiSecret: '',
    defaultMeetingType: 'scheduled'
  },
  payment: {
    apiKey: '',
    secretKey: '',
    mode: 'test',
    webhookUrl: ''
  },
  sms: {
    apiKey: '',
    senderId: '',
    defaultCountryCode: '+1'
  }
})

const connectIntegration = (integration: any) => {
  selectedIntegration.value = integration
  showConnectModal.value = true
}

const configureIntegration = (integration: any) => {
  selectedIntegration.value = integration
  showConfigModal.value = true
}

const disconnectIntegration = async (integration: any) => {
  if (confirm(`Disconnect ${integration.name}? This will stop all syncing and integrations.`)) {
    integration.isConnected = false
    showSuccess(`${integration.name} disconnected successfully`)
  }
}

const proceedToConnect = () => {
  showConnectModal.value = false
  showConfigModal.value = true
}

const saveConfiguration = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    if (selectedIntegration.value) {
      selectedIntegration.value.isConnected = true
      selectedIntegration.value.lastSync = new Date()
    }
    
    showSuccess('Integration configured successfully')
    showConfigModal.value = false
  } catch (error) {
    showError('Failed to save configuration')
  } finally {
    saving.value = false
  }
}
</script>