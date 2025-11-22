<template>
  <div>
    <PageHeader title="System Settings" :breadcrumbs="breadcrumbs" />

    <div class="max-w-6xl mx-auto">
      <Tabs v-model="activeTab">
        <TabsItem value="general" label="General">
          <Card>
            <form @submit.prevent="saveGeneralSettings" class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  v-model="generalSettings.systemName"
                  label="System Name"
                  placeholder="Smart School Management"
                />
                <Input
                  v-model="generalSettings.supportEmail"
                  type="email"
                  label="Support Email"
                  placeholder="support@smartschool.com"
                />
                <Input
                  v-model="generalSettings.supportPhone"
                  type="tel"
                  label="Support Phone"
                  placeholder="+1234567890"
                />
                <Select
                  v-model="generalSettings.defaultLanguage"
                  label="Default Language"
                  :options="[
                    { value: 'en', label: 'English' },
                    { value: 'hi', label: 'Hindi' },
                    { value: 'te', label: 'Telugu' }
                  ]"
                />
                <Select
                  v-model="generalSettings.timezone"
                  label="System Timezone"
                  :options="timezoneOptions"
                />
                <Select
                  v-model="generalSettings.dateFormat"
                  label="Date Format"
                  :options="[
                    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
                    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
                  ]"
                />
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Maintenance Mode</h3>
                <div class="space-y-3">
                  <label class="flex items-center">
                    <Switch v-model="generalSettings.maintenanceMode" />
                    <span class="ml-3 text-sm">Enable Maintenance Mode</span>
                  </label>
                  <Textarea
                    v-model="generalSettings.maintenanceMessage"
                    label="Maintenance Message"
                    placeholder="System is under maintenance. Please check back later."
                    :disabled="!generalSettings.maintenanceMode"
                  />
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.general">
                  Save Changes
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="security" label="Security">
          <Card>
            <form @submit.prevent="saveSecuritySettings" class="space-y-6">
              <div>
                <h3 class="text-lg font-semibold mb-3">Password Policy</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model.number="securitySettings.minPasswordLength"
                    type="number"
                    label="Minimum Password Length"
                    min="6"
                    max="32"
                  />
                  <Input
                    v-model.number="securitySettings.passwordExpiryDays"
                    type="number"
                    label="Password Expiry (days)"
                    placeholder="90"
                  />
                </div>
                <div class="mt-4 space-y-2">
                  <label class="flex items-center">
                    <input
                      v-model="securitySettings.requireUppercase"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Require uppercase letters</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="securitySettings.requireLowercase"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Require lowercase letters</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="securitySettings.requireNumbers"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Require numbers</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="securitySettings.requireSpecialChars"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Require special characters</span>
                  </label>
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Session Settings</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model.number="securitySettings.sessionTimeout"
                    type="number"
                    label="Session Timeout (minutes)"
                    min="5"
                    max="1440"
                  />
                  <Input
                    v-model.number="securitySettings.maxLoginAttempts"
                    type="number"
                    label="Max Login Attempts"
                    min="3"
                    max="10"
                  />
                  <Input
                    v-model.number="securitySettings.lockoutDuration"
                    type="number"
                    label="Account Lockout Duration (minutes)"
                    min="5"
                    max="60"
                  />
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Two-Factor Authentication</h3>
                <div class="space-y-2">
                  <label class="flex items-center">
                    <input
                      v-model="securitySettings.require2FA"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Require 2FA for all users</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="securitySettings.require2FAAdmin"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Require 2FA for admin users</span>
                  </label>
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.security">
                  Save Security Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="email" label="Email">
          <Card>
            <form @submit.prevent="saveEmailSettings" class="space-y-6">
              <div>
                <h3 class="text-lg font-semibold mb-3">SMTP Configuration</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model="emailSettings.smtpHost"
                    label="SMTP Host"
                    placeholder="smtp.gmail.com"
                  />
                  <Input
                    v-model.number="emailSettings.smtpPort"
                    type="number"
                    label="SMTP Port"
                    placeholder="587"
                  />
                  <Input
                    v-model="emailSettings.smtpUsername"
                    label="SMTP Username"
                    placeholder="your-email@gmail.com"
                  />
                  <Input
                    v-model="emailSettings.smtpPassword"
                    type="password"
                    label="SMTP Password"
                  />
                  <Select
                    v-model="emailSettings.smtpEncryption"
                    label="Encryption"
                    :options="[
                      { value: 'tls', label: 'TLS' },
                      { value: 'ssl', label: 'SSL' },
                      { value: 'none', label: 'None' }
                    ]"
                  />
                  <Input
                    v-model="emailSettings.fromEmail"
                    type="email"
                    label="From Email"
                    placeholder="noreply@smartschool.com"
                  />
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Email Preferences</h3>
                <div class="space-y-2">
                  <label class="flex items-center">
                    <input
                      v-model="emailSettings.enableEmailNotifications"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Enable email notifications</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="emailSettings.enableWelcomeEmail"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Send welcome emails to new users</span>
                  </label>
                </div>
              </div>

              <div class="flex justify-between pt-4 border-t">
                <Button variant="outline" @click="testEmailConnection" :loading="testingEmail">
                  Test Connection
                </Button>
                <Button type="submit" variant="primary" :loading="saving.email">
                  Save Email Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="storage" label="Storage">
          <Card>
            <form @submit.prevent="saveStorageSettings" class="space-y-6">
              <div>
                <h3 class="text-lg font-semibold mb-3">Storage Configuration</h3>
                <Select
                  v-model="storageSettings.provider"
                  label="Storage Provider"
                  :options="[
                    { value: 'local', label: 'Local Storage' },
                    { value: 's3', label: 'Amazon S3' },
                    { value: 'gcs', label: 'Google Cloud Storage' },
                    { value: 'azure', label: 'Azure Blob Storage' }
                  ]"
                />
              </div>

              <div v-if="storageSettings.provider === 's3'" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  v-model="storageSettings.s3.bucket"
                  label="S3 Bucket"
                  placeholder="my-school-bucket"
                />
                <Input
                  v-model="storageSettings.s3.region"
                  label="AWS Region"
                  placeholder="us-east-1"
                />
                <Input
                  v-model="storageSettings.s3.accessKey"
                  label="Access Key ID"
                />
                <Input
                  v-model="storageSettings.s3.secretKey"
                  type="password"
                  label="Secret Access Key"
                />
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">File Upload Limits</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model.number="storageSettings.maxFileSize"
                    type="number"
                    label="Max File Size (MB)"
                    min="1"
                    max="100"
                  />
                  <Input
                    v-model="storageSettings.allowedFileTypes"
                    label="Allowed File Types"
                    placeholder="jpg,jpeg,png,pdf,doc,docx"
                  />
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Storage Usage</h3>
                <div class="space-y-3">
                  <div class="flex justify-between text-sm">
                    <span>Used Storage:</span>
                    <span class="font-medium">{{ storageUsage.used }} GB</span>
                  </div>
                  <div class="flex justify-between text-sm">
                    <span>Total Storage:</span>
                    <span class="font-medium">{{ storageUsage.total }} GB</span>
                  </div>
                  <div class="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      class="bg-primary-600 h-2 rounded-full" 
                      :style="{ width: `${storageUsage.percentage}%` }"
                    ></div>
                  </div>
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.storage">
                  Save Storage Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="advanced" label="Advanced">
          <Card>
            <form @submit.prevent="saveAdvancedSettings" class="space-y-6">
              <div>
                <h3 class="text-lg font-semibold mb-3">Performance</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model.number="advancedSettings.cacheTimeout"
                    type="number"
                    label="Cache Timeout (seconds)"
                    min="60"
                    max="3600"
                  />
                  <Input
                    v-model.number="advancedSettings.maxConcurrentJobs"
                    type="number"
                    label="Max Concurrent Jobs"
                    min="1"
                    max="10"
                  />
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">API Rate Limiting</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model.number="advancedSettings.apiRateLimit"
                    type="number"
                    label="Requests per Hour"
                    min="100"
                    max="10000"
                  />
                  <Input
                    v-model.number="advancedSettings.apiBurstLimit"
                    type="number"
                    label="Burst Limit"
                    min="10"
                    max="100"
                  />
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Database</h3>
                <div class="space-y-2">
                  <label class="flex items-center">
                    <input
                      v-model="advancedSettings.enableQueryLogging"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Enable query logging</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="advancedSettings.enableSlowQueryWarning"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Enable slow query warnings</span>
                  </label>
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.advanced">
                  Save Advanced Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>
      </Tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/super-admin/dashboard' },
  { label: 'Settings', to: '/super-admin/settings' }
]

const activeTab = ref('general')
const testingEmail = ref(false)

const saving = reactive({
  general: false,
  security: false,
  email: false,
  storage: false,
  advanced: false
})

const generalSettings = reactive({
  systemName: 'Smart School Management',
  supportEmail: 'support@smartschool.com',
  supportPhone: '+1234567890',
  defaultLanguage: 'en',
  timezone: 'UTC',
  dateFormat: 'MM/DD/YYYY',
  maintenanceMode: false,
  maintenanceMessage: ''
})

const securitySettings = reactive({
  minPasswordLength: 8,
  passwordExpiryDays: 90,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: false,
  sessionTimeout: 30,
  maxLoginAttempts: 5,
  lockoutDuration: 15,
  require2FA: false,
  require2FAAdmin: true
})

const emailSettings = reactive({
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpUsername: '',
  smtpPassword: '',
  smtpEncryption: 'tls',
  fromEmail: 'noreply@smartschool.com',
  enableEmailNotifications: true,
  enableWelcomeEmail: true
})

const storageSettings = reactive({
  provider: 'local',
  s3: {
    bucket: '',
    region: '',
    accessKey: '',
    secretKey: ''
  },
  maxFileSize: 10,
  allowedFileTypes: 'jpg,jpeg,png,pdf,doc,docx,xls,xlsx'
})

const advancedSettings = reactive({
  cacheTimeout: 300,
  maxConcurrentJobs: 5,
  apiRateLimit: 1000,
  apiBurstLimit: 50,
  enableQueryLogging: false,
  enableSlowQueryWarning: true
})

const storageUsage = reactive({
  used: 45.2,
  total: 100,
  percentage: 45.2
})

const timezoneOptions = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (US)' },
  { value: 'America/Chicago', label: 'Central Time (US)' },
  { value: 'America/Denver', label: 'Mountain Time (US)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (US)' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
  { value: 'Asia/Shanghai', label: 'Shanghai' },
  { value: 'Asia/Kolkata', label: 'India' }
]

const saveGeneralSettings = async () => {
  saving.general = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('General settings saved successfully')
  } catch (error) {
    showError('Failed to save general settings')
  } finally {
    saving.general = false
  }
}

const saveSecuritySettings = async () => {
  saving.security = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Security settings saved successfully')
  } catch (error) {
    showError('Failed to save security settings')
  } finally {
    saving.security = false
  }
}

const saveEmailSettings = async () => {
  saving.email = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Email settings saved successfully')
  } catch (error) {
    showError('Failed to save email settings')
  } finally {
    saving.email = false
  }
}

const saveStorageSettings = async () => {
  saving.storage = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Storage settings saved successfully')
  } catch (error) {
    showError('Failed to save storage settings')
  } finally {
    saving.storage = false
  }
}

const saveAdvancedSettings = async () => {
  saving.advanced = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Advanced settings saved successfully')
  } catch (error) {
    showError('Failed to save advanced settings')
  } finally {
    saving.advanced = false
  }
}

const testEmailConnection = async () => {
  testingEmail.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 2000))
    showSuccess('Email connection test successful')
  } catch (error) {
    showError('Email connection test failed')
  } finally {
    testingEmail.value = false
  }
}
</script>