<template>
  <div>
    <PageHeader title="School Settings" :breadcrumbs="breadcrumbs" />

    <div class="max-w-4xl">
      <Tabs v-model="activeTab">
        <TabsItem value="general" label="General">
          <Card>
            <form @submit.prevent="saveGeneralSettings" class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  v-model="generalSettings.name"
                  label="School Name"
                  required
                />
                <Input
                  v-model="generalSettings.code"
                  label="School Code"
                  required
                  disabled
                />
                <Input
                  v-model="generalSettings.email"
                  type="email"
                  label="Contact Email"
                  required
                />
                <Input
                  v-model="generalSettings.phone"
                  type="tel"
                  label="Contact Phone"
                  required
                />
                <Textarea
                  v-model="generalSettings.address"
                  label="Address"
                  class="md:col-span-2"
                  rows="2"
                  required
                />
                <Input
                  v-model="generalSettings.city"
                  label="City"
                  required
                />
                <Input
                  v-model="generalSettings.state"
                  label="State/Province"
                  required
                />
                <Input
                  v-model="generalSettings.country"
                  label="Country"
                  required
                />
                <Input
                  v-model="generalSettings.zipCode"
                  label="ZIP/Postal Code"
                  required
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">School Logo</label>
                <div class="flex items-center space-x-4">
                  <img
                    :src="generalSettings.logo || '/default-logo.png'"
                    alt="School Logo"
                    class="h-20 w-20 rounded-lg object-cover"
                  />
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      @change="handleLogoUpload"
                      class="hidden"
                      ref="logoInput"
                    />
                    <Button type="button" variant="outline" @click="$refs.logoInput.click()">
                      Change Logo
                    </Button>
                    <p class="text-xs text-gray-500 mt-1">PNG, JPG up to 2MB</p>
                  </div>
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

        <TabsItem value="academic" label="Academic">
          <Card>
            <form @submit.prevent="saveAcademicSettings" class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  v-model="academicSettings.academicYearStart"
                  label="Academic Year Start Month"
                  :options="months"
                />
                <Select
                  v-model="academicSettings.gradingSystem"
                  label="Grading System"
                  :options="[
                    { value: 'percentage', label: 'Percentage' },
                    { value: 'gpa', label: 'GPA (4.0 Scale)' },
                    { value: 'letter', label: 'Letter Grades' }
                  ]"
                />
                <Input
                  v-model.number="academicSettings.passingGrade"
                  type="number"
                  label="Passing Grade/Percentage"
                  min="0"
                  max="100"
                />
                <Select
                  v-model="academicSettings.attendanceType"
                  label="Attendance Type"
                  :options="[
                    { value: 'daily', label: 'Daily' },
                    { value: 'period', label: 'Period-wise' }
                  ]"
                />
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Working Days</h3>
                <div class="flex flex-wrap gap-3">
                  <label v-for="day in weekDays" :key="day.value" class="flex items-center">
                    <input
                      v-model="academicSettings.workingDays"
                      :value="day.value"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">{{ day.label }}</span>
                  </label>
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Class Timings</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    v-model="academicSettings.schoolStartTime"
                    type="time"
                    label="School Start Time"
                  />
                  <Input
                    v-model="academicSettings.schoolEndTime"
                    type="time"
                    label="School End Time"
                  />
                  <Input
                    v-model.number="academicSettings.periodDuration"
                    type="number"
                    label="Period Duration (minutes)"
                    min="30"
                    max="90"
                  />
                  <Input
                    v-model.number="academicSettings.breakDuration"
                    type="number"
                    label="Break Duration (minutes)"
                    min="10"
                    max="60"
                  />
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.academic">
                  Save Academic Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="fees" label="Fees">
          <Card>
            <form @submit.prevent="saveFeeSettings" class="space-y-6">
              <div>
                <h3 class="text-lg font-semibold mb-3">Fee Structure</h3>
                <div class="space-y-3">
                  <div v-for="(fee, index) in feeSettings.feeTypes" :key="index" class="flex gap-3">
                    <Input
                      v-model="fee.name"
                      placeholder="Fee Type Name"
                      class="flex-1"
                    />
                    <Input
                      v-model.number="fee.amount"
                      type="number"
                      placeholder="Amount"
                      class="w-32"
                    />
                    <Select
                      v-model="fee.frequency"
                      class="w-40"
                      :options="[
                        { value: 'once', label: 'One Time' },
                        { value: 'monthly', label: 'Monthly' },
                        { value: 'quarterly', label: 'Quarterly' },
                        { value: 'yearly', label: 'Yearly' }
                      ]"
                    />
                    <Button variant="ghost" @click="removeFeeType(index)">
                      <Icon name="mdi:close" />
                    </Button>
                  </div>
                  <Button variant="outline" @click="addFeeType" class="w-full">
                    <Icon name="mdi:plus" class="mr-2" />
                    Add Fee Type
                  </Button>
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Late Fee Settings</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    v-model="feeSettings.lateFeeType"
                    label="Late Fee Type"
                    :options="[
                      { value: 'fixed', label: 'Fixed Amount' },
                      { value: 'percentage', label: 'Percentage' }
                    ]"
                  />
                  <Input
                    v-model.number="feeSettings.lateFeeAmount"
                    type="number"
                    label="Late Fee Amount/Percentage"
                    min="0"
                  />
                  <Input
                    v-model.number="feeSettings.gracePeriod"
                    type="number"
                    label="Grace Period (days)"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Payment Settings</h3>
                <div class="space-y-2">
                  <label class="flex items-center">
                    <input
                      v-model="feeSettings.allowOnlinePayment"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Allow Online Payment</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="feeSettings.allowPartialPayment"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Allow Partial Payment</span>
                  </label>
                  <label class="flex items-center">
                    <input
                      v-model="feeSettings.sendPaymentReminders"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">Send Payment Reminders</span>
                  </label>
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.fees">
                  Save Fee Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="notifications" label="Notifications">
          <Card>
            <form @submit.prevent="saveNotificationSettings" class="space-y-6">
              <div>
                <h3 class="text-lg font-semibold mb-3">Notification Channels</h3>
                <div class="space-y-3">
                  <div class="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p class="font-medium">Email Notifications</p>
                      <p class="text-sm text-gray-600">Send notifications via email</p>
                    </div>
                    <Switch v-model="notificationSettings.emailEnabled" />
                  </div>
                  <div class="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p class="font-medium">SMS Notifications</p>
                      <p class="text-sm text-gray-600">Send notifications via SMS</p>
                    </div>
                    <Switch v-model="notificationSettings.smsEnabled" />
                  </div>
                  <div class="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p class="font-medium">Push Notifications</p>
                      <p class="text-sm text-gray-600">Send in-app push notifications</p>
                    </div>
                    <Switch v-model="notificationSettings.pushEnabled" />
                  </div>
                </div>
              </div>

              <div>
                <h3 class="text-lg font-semibold mb-3">Notification Types</h3>
                <div class="space-y-2">
                  <label v-for="type in notificationTypes" :key="type.value" class="flex items-center">
                    <input
                      v-model="notificationSettings.enabledTypes"
                      :value="type.value"
                      type="checkbox"
                      class="rounded border-gray-300 text-primary-600"
                    />
                    <span class="ml-2 text-sm">{{ type.label }}</span>
                  </label>
                </div>
              </div>

              <div class="flex justify-end pt-4 border-t">
                <Button type="submit" variant="primary" :loading="saving.notifications">
                  Save Notification Settings
                </Button>
              </div>
            </form>
          </Card>
        </TabsItem>

        <TabsItem value="integrations" label="Integrations">
          <Card>
            <div class="space-y-6">
              <div v-for="integration in integrations" :key="integration.id" class="border rounded-lg p-4">
                <div class="flex items-start justify-between">
                  <div class="flex items-center">
                    <div :class="['p-3 rounded-lg mr-3', integration.bgClass]">
                      <Icon :name="integration.icon" class="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h4 class="font-medium">{{ integration.name }}</h4>
                      <p class="text-sm text-gray-600">{{ integration.description }}</p>
                    </div>
                  </div>
                  <Switch
                    :modelValue="integration.enabled"
                    @update:modelValue="toggleIntegration(integration)"
                  />
                </div>
                <div v-if="integration.enabled" class="mt-4 pl-14">
                  <Button variant="outline" size="sm" @click="configureIntegration(integration)">
                    Configure
                  </Button>
                </div>
              </div>
            </div>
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

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Settings', to: '/settings' },
  { label: 'School Settings', to: '/settings/school' }
]

const activeTab = ref('general')

const saving = reactive({
  general: false,
  academic: false,
  fees: false,
  notifications: false
})

const generalSettings = reactive({
  name: 'Smart International School',
  code: 'SIS001',
  email: 'info@smartschool.com',
  phone: '+1234567890',
  address: '123 Education Street',
  city: 'New York',
  state: 'NY',
  country: 'USA',
  zipCode: '10001',
  logo: null as string | null
})

const academicSettings = reactive({
  academicYearStart: 'september',
  gradingSystem: 'percentage',
  passingGrade: 40,
  attendanceType: 'daily',
  workingDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  schoolStartTime: '08:00',
  schoolEndTime: '15:00',
  periodDuration: 45,
  breakDuration: 15
})

const feeSettings = reactive({
  feeTypes: [
    { name: 'Tuition Fee', amount: 1000, frequency: 'monthly' },
    { name: 'Admission Fee', amount: 500, frequency: 'once' },
    { name: 'Lab Fee', amount: 200, frequency: 'yearly' }
  ],
  lateFeeType: 'fixed',
  lateFeeAmount: 50,
  gracePeriod: 7,
  allowOnlinePayment: true,
  allowPartialPayment: false,
  sendPaymentReminders: true
})

const notificationSettings = reactive({
  emailEnabled: true,
  smsEnabled: false,
  pushEnabled: true,
  enabledTypes: ['attendance', 'fees', 'exams', 'homework']
})

const months = [
  { value: 'january', label: 'January' },
  { value: 'february', label: 'February' },
  { value: 'march', label: 'March' },
  { value: 'april', label: 'April' },
  { value: 'may', label: 'May' },
  { value: 'june', label: 'June' },
  { value: 'july', label: 'July' },
  { value: 'august', label: 'August' },
  { value: 'september', label: 'September' },
  { value: 'october', label: 'October' },
  { value: 'november', label: 'November' },
  { value: 'december', label: 'December' }
]

const weekDays = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' }
]

const notificationTypes = [
  { value: 'attendance', label: 'Attendance Alerts' },
  { value: 'fees', label: 'Fee Reminders' },
  { value: 'exams', label: 'Exam Notifications' },
  { value: 'homework', label: 'Homework Assignments' },
  { value: 'events', label: 'Event Announcements' },
  { value: 'general', label: 'General Announcements' }
]

const integrations = ref([
  {
    id: 1,
    name: 'Google Classroom',
    description: 'Sync with Google Classroom',
    icon: 'mdi:google-classroom',
    bgClass: 'bg-blue-500',
    enabled: false
  },
  {
    id: 2,
    name: 'Zoom',
    description: 'Online classes integration',
    icon: 'mdi:video',
    bgClass: 'bg-blue-600',
    enabled: true
  },
  {
    id: 3,
    name: 'Payment Gateway',
    description: 'Online fee collection',
    icon: 'mdi:credit-card',
    bgClass: 'bg-green-600',
    enabled: true
  }
])

const handleLogoUpload = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      generalSettings.logo = e.target?.result as string
    }
    reader.readAsDataURL(file)
  }
}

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

const saveAcademicSettings = async () => {
  saving.academic = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Academic settings saved successfully')
  } catch (error) {
    showError('Failed to save academic settings')
  } finally {
    saving.academic = false
  }
}

const saveFeeSettings = async () => {
  saving.fees = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Fee settings saved successfully')
  } catch (error) {
    showError('Failed to save fee settings')
  } finally {
    saving.fees = false
  }
}

const saveNotificationSettings = async () => {
  saving.notifications = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Notification settings saved successfully')
  } catch (error) {
    showError('Failed to save notification settings')
  } finally {
    saving.notifications = false
  }
}

const addFeeType = () => {
  feeSettings.feeTypes.push({ name: '', amount: 0, frequency: 'monthly' })
}

const removeFeeType = (index: number) => {
  feeSettings.feeTypes.splice(index, 1)
}

const toggleIntegration = (integration: any) => {
  integration.enabled = !integration.enabled
}

const configureIntegration = (integration: any) => {
  showInfo(`Configure ${integration.name}`)
}
</script>