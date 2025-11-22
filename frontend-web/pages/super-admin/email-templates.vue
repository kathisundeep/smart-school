<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="mb-8">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Email Templates</h1>
          <p class="text-gray-600 dark:text-gray-400 mt-1">
            Manage system email templates with variables and customization
          </p>
        </div>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="heroicons:plus" class="h-4 w-4 mr-2" />
          Create Template
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Templates List -->
      <div class="lg:col-span-1">
        <Card>
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Templates</h3>
              <Badge variant="secondary" size="sm">{{ templates.length }}</Badge>
            </div>
          </template>
          
          <div class="space-y-2">
            <div
              v-for="template in templates"
              :key="template.id"
              @click="selectTemplate(template)"
              :class="[
                'p-3 rounded-lg cursor-pointer transition-colors border',
                selectedTemplate?.id === template.id
                  ? 'bg-primary-50 border-primary-200 dark:bg-primary-900/20 dark:border-primary-800'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-800 border-transparent'
              ]"
            >
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <h4 class="font-medium text-gray-900 dark:text-white">{{ template.name }}</h4>
                  <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">{{ template.subject }}</p>
                  <div class="flex items-center space-x-2 mt-2">
                    <Badge :variant="template.isActive ? 'success' : 'secondary'" size="xs">
                      {{ template.isActive ? 'Active' : 'Inactive' }}
                    </Badge>
                    <Badge variant="info" size="xs">{{ template.category }}</Badge>
                  </div>
                </div>
                <Button variant="ghost" size="sm" @click.stop="editTemplate(template)">
                  <Icon name="heroicons:pencil" class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <!-- Available Variables -->
        <Card class="mt-6">
          <template #header>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Available Variables</h3>
          </template>
          
          <div class="space-y-2">
            <div class="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Click to copy variable to clipboard
            </div>
            <div class="grid grid-cols-1 gap-2">
              <div
                v-for="variable in availableVariables"
                :key="variable"
                class="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700"
                @click="copyVariable(variable)"
              >
                <code class="text-sm text-primary-600 dark:text-primary-400">
                  {{ formatVariable(variable) }}
                </code>
                <Icon name="heroicons:clipboard" class="h-4 w-4 text-gray-400" />
              </div>
            </div>
          </div>
        </Card>
      </div>

      <!-- Template Editor -->
      <div class="lg:col-span-2">
        <div v-if="selectedTemplate" class="space-y-6">
          <!-- Template Preview/Editor -->
          <Card>
            <template #header>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
                  {{ editMode ? 'Edit Template' : 'Template Preview' }}
                </h3>
                <div class="flex items-center space-x-2">
                  <Button variant="secondary" @click="sendTestEmail" :loading="sendingTest">
                    <Icon name="heroicons:paper-airplane" class="h-4 w-4 mr-2" />
                    Send Test
                  </Button>
                  <Button
                    :variant="editMode ? 'success' : 'primary'"
                    @click="editMode ? saveTemplate() : toggleEditMode()"
                    :loading="saving"
                  >
                    <Icon :name="editMode ? 'heroicons:check' : 'heroicons:pencil'" class="h-4 w-4 mr-2" />
                    {{ editMode ? 'Save' : 'Edit' }}
                  </Button>
                </div>
              </div>
            </template>

            <div class="space-y-4">
              <!-- Subject -->
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subject
                </label>
                <Input
                  v-if="editMode"
                  v-model="editingTemplate.subject"
                  placeholder="Email subject"
                />
                <div v-else class="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p class="font-medium text-gray-900 dark:text-white">{{ selectedTemplate.subject }}</p>
                </div>
              </div>

              <!-- Content -->
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Content
                </label>
                <div v-if="editMode" class="space-y-2">
                  <div class="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                    <Icon name="heroicons:information-circle" class="h-4 w-4" />
                    <span>Use variables like {{ formatVariable('user_name') }} in your template</span>
                  </div>
                  <textarea
                    v-model="editingTemplate.content"
                    rows="12"
                    class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Email content with variables..."
                  ></textarea>
                </div>
                <div v-else class="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div class="prose dark:prose-invert max-w-none">
                    <div v-html="renderTemplate(selectedTemplate.content)"></div>
                  </div>
                </div>
              </div>

              <!-- Template Settings -->
              <div v-if="editMode" class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <Select
                  v-model="editingTemplate.category"
                  label="Category"
                  :options="categoryOptions"
                />
                <div class="flex items-center space-x-3">
                  <label class="text-sm font-medium text-gray-700 dark:text-gray-300">Active</label>
                  <input
                    type="checkbox"
                    v-model="editingTemplate.isActive"
                    class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                  />
                </div>
              </div>
            </div>
          </Card>

          <!-- Template Statistics -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <div class="text-center">
                <p class="text-sm text-gray-600 dark:text-gray-400">Times Sent</p>
                <p class="text-2xl font-bold text-gray-900 dark:text-white mt-1">{{ selectedTemplate.stats.sent }}</p>
              </div>
            </Card>
            <Card>
              <div class="text-center">
                <p class="text-sm text-gray-600 dark:text-gray-400">Open Rate</p>
                <p class="text-2xl font-bold text-gray-900 dark:text-white mt-1">{{ selectedTemplate.stats.openRate }}%</p>
              </div>
            </Card>
            <Card>
              <div class="text-center">
                <p class="text-sm text-gray-600 dark:text-gray-400">Last Modified</p>
                <p class="text-sm text-gray-900 dark:text-white mt-1">{{ formatDate(selectedTemplate.updatedAt) }}</p>
              </div>
            </Card>
          </div>
        </div>

        <!-- No Template Selected -->
        <div v-else class="h-96 flex items-center justify-center">
          <div class="text-center">
            <Icon name="heroicons:envelope" class="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">No Template Selected</h3>
            <p class="text-gray-600 dark:text-gray-400">Select a template from the list to view or edit</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Template Modal -->
    <Modal v-model:show="showCreateModal" title="Create Email Template" size="lg">
      <form @submit.prevent="createTemplate" class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            v-model="newTemplate.name"
            label="Template Name"
            placeholder="Welcome Email"
            required
          />
          <Select
            v-model="newTemplate.category"
            label="Category"
            :options="categoryOptions"
            required
          />
        </div>
        
        <Input
          v-model="newTemplate.subject"
          label="Subject Line"
          placeholder="Welcome to our school!"
          required
        />

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Email Content
          </label>
          <textarea
            v-model="newTemplate.content"
            rows="8"
            class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
            placeholder="Dear {{user_name}},&#10;&#10;Welcome to our school..."
            required
          ></textarea>
        </div>

        <div class="flex items-center space-x-3">
          <input
            type="checkbox"
            v-model="newTemplate.isActive"
            id="active"
            class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
          />
          <label for="active" class="text-sm font-medium text-gray-700 dark:text-gray-300">
            Make template active
          </label>
        </div>

        <div class="flex justify-end space-x-3 pt-4">
          <Button variant="ghost" @click="showCreateModal = false">Cancel</Button>
          <Button type="submit" variant="primary" :loading="creating">Create Template</Button>
        </div>
      </form>
    </Modal>

    <!-- Test Email Modal -->
    <Modal v-model:show="showTestModal" title="Send Test Email" size="md">
      <form @submit.prevent="confirmSendTest" class="space-y-4">
        <Input
          v-model="testEmail"
          type="email"
          label="Test Email Address"
          placeholder="test@example.com"
          required
        />

        <div class="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
          <div class="flex">
            <Icon name="heroicons:exclamation-triangle" class="h-5 w-5 text-yellow-400" />
            <div class="ml-3">
              <h3 class="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Test Email Preview
              </h3>
              <p class="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                Variables will be replaced with sample data for testing.
              </p>
            </div>
          </div>
        </div>

        <div class="flex justify-end space-x-3">
          <Button variant="ghost" @click="showTestModal = false">Cancel</Button>
          <Button type="submit" variant="primary" :loading="sendingTest">Send Test</Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import axios from 'axios'

// Use super-admin-dashboard layout
definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const config = useRuntimeConfig()

// State
const templates = ref<any[]>([])
const selectedTemplate = ref<any>(null)
const editMode = ref(false)
const editingTemplate = ref<any>({})

// Modals
const showCreateModal = ref(false)
const showTestModal = ref(false)

// Loading states
const loading = ref(false)
const creating = ref(false)
const saving = ref(false)
const sendingTest = ref(false)

// Forms
const newTemplate = reactive({
  name: '',
  subject: '',
  content: '',
  category: 'notification',
  isActive: true
})

const testEmail = ref('')

// Available variables for templates
const availableVariables = [
  'user_name',
  'user_email',
  'school_name',
  'school_address',
  'school_phone',
  'school_email',
  'current_date',
  'academic_year',
  'student_name',
  'parent_name',
  'teacher_name',
  'class_name',
  'subject_name',
  'fee_amount',
  'due_date',
  'exam_name',
  'exam_date',
  'homework_title',
  'event_name',
  'event_date'
]

// Category options
const categoryOptions = [
  { value: 'notification', label: 'Notification' },
  { value: 'welcome', label: 'Welcome' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'exam', label: 'Exam' },
  { value: 'fee', label: 'Fee' },
  { value: 'event', label: 'Event' },
  { value: 'homework', label: 'Homework' },
  { value: 'report', label: 'Report' }
]

// Mock data
templates.value = [
  {
    id: 1,
    name: 'Welcome Email',
    subject: 'Welcome to {{school_name}}!',
    content: `Dear {{user_name}},

Welcome to {{school_name}}! We are delighted to have you join our educational community.

Your account has been successfully created with the following details:
- Email: {{user_email}}
- Academic Year: {{academic_year}}

Please feel free to contact us at {{school_email}} if you have any questions.

Best regards,
{{school_name}} Administration`,
    category: 'welcome',
    isActive: true,
    stats: { sent: 1250, openRate: 89 },
    createdAt: new Date('2023-01-15'),
    updatedAt: new Date('2023-11-15')
  },
  {
    id: 2,
    name: 'Fee Reminder',
    subject: 'Fee Payment Reminder - Due {{due_date}}',
    content: `Dear {{parent_name}},

This is a friendly reminder that the fee payment for {{student_name}} in {{class_name}} is due on {{due_date}}.

Amount Due: {{fee_amount}}

Please make the payment at your earliest convenience to avoid any late fees.

For payment queries, contact us at {{school_phone}}.

Thank you,
{{school_name}} Accounts Department`,
    category: 'fee',
    isActive: true,
    stats: { sent: 890, openRate: 76 },
    createdAt: new Date('2023-02-10'),
    updatedAt: new Date('2023-10-20')
  },
  {
    id: 3,
    name: 'Exam Notification',
    subject: 'Upcoming Exam: {{exam_name}} on {{exam_date}}',
    content: `Dear {{student_name}},

This is to inform you about the upcoming {{exam_name}} scheduled on {{exam_date}}.

Please ensure you:
- Arrive 30 minutes before the exam
- Bring required stationery and ID card
- Review the syllabus thoroughly

For any queries, contact your class teacher {{teacher_name}}.

Best wishes,
Academic Department
{{school_name}}`,
    category: 'exam',
    isActive: true,
    stats: { sent: 2100, openRate: 94 },
    createdAt: new Date('2023-03-05'),
    updatedAt: new Date('2023-11-01')
  },
  {
    id: 4,
    name: 'Event Invitation',
    subject: 'You are invited to {{event_name}}',
    content: `Dear {{parent_name}},

You and your family are cordially invited to attend {{event_name}} on {{event_date}}.

This is a wonderful opportunity for our school community to come together and celebrate our students' achievements.

Event Details:
- Date: {{event_date}}
- Venue: {{school_name}} Campus
- Contact: {{school_phone}}

We look forward to your presence.

Warm regards,
{{school_name}} Event Committee`,
    category: 'event',
    isActive: false,
    stats: { sent: 450, openRate: 82 },
    createdAt: new Date('2023-04-12'),
    updatedAt: new Date('2023-09-15')
  }
]

// Methods
const getAuthHeader = () => {
  const token = localStorage.getItem('auth-token')
  return { Authorization: `Bearer ${token}` }
}

const selectTemplate = (template: any) => {
  selectedTemplate.value = template
  editMode.value = false
}

const toggleEditMode = () => {
  editMode.value = true
  editingTemplate.value = { ...selectedTemplate.value }
}

const editTemplate = (template: any) => {
  selectedTemplate.value = template
  editMode.value = true
  editingTemplate.value = { ...template }
}

const saveTemplate = async () => {
  saving.value = true
  try {
    // API call to save template
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Update local template
    const index = templates.value.findIndex(t => t.id === editingTemplate.value.id)
    if (index !== -1) {
      templates.value[index] = { ...editingTemplate.value, updatedAt: new Date() }
      selectedTemplate.value = templates.value[index]
    }
    
    editMode.value = false
  } catch (error) {
    console.error('Failed to save template:', error)
  } finally {
    saving.value = false
  }
}

const createTemplate = async () => {
  creating.value = true
  try {
    // API call to create template
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    const template = {
      id: templates.value.length + 1,
      ...newTemplate,
      stats: { sent: 0, openRate: 0 },
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    templates.value.unshift(template)
    showCreateModal.value = false
    
    // Reset form
    Object.assign(newTemplate, {
      name: '',
      subject: '',
      content: '',
      category: 'notification',
      isActive: true
    })
  } catch (error) {
    console.error('Failed to create template:', error)
  } finally {
    creating.value = false
  }
}

const sendTestEmail = () => {
  showTestModal.value = true
}

const confirmSendTest = async () => {
  sendingTest.value = true
  try {
    // API call to send test email
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    showTestModal.value = false
    testEmail.value = ''
  } catch (error) {
    console.error('Failed to send test email:', error)
  } finally {
    sendingTest.value = false
  }
}

const copyVariable = async (variable: string) => {
  try {
    await navigator.clipboard.writeText(`{{${variable}}}`)
    // Show success toast
  } catch (error) {
    console.error('Failed to copy variable:', error)
  }
}

const renderTemplate = (content: string) => {
  // Replace variables with sample data for preview
  const sampleData: Record<string, string> = {
    user_name: 'John Doe',
    user_email: 'john@example.com',
    school_name: 'Smart International School',
    school_address: '123 Education Street',
    school_phone: '+1-234-567-8900',
    school_email: 'info@smartschool.com',
    current_date: new Date().toLocaleDateString(),
    academic_year: '2023-2024',
    student_name: 'Jane Smith',
    parent_name: 'Mr. & Mrs. Smith',
    teacher_name: 'Ms. Johnson',
    class_name: 'Grade 10-A',
    subject_name: 'Mathematics',
    fee_amount: '$500',
    due_date: '15th December 2023',
    exam_name: 'Mid-term Examination',
    exam_date: '20th December 2023',
    homework_title: 'Chapter 5 Exercises',
    event_name: 'Annual Sports Day',
    event_date: '25th December 2023'
  }
  
  let rendered = content
  Object.entries(sampleData).forEach(([key, value]) => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    rendered = rendered.replace(regex, value)
  })
  
  return rendered.replace(/\n/g, '<br>')
}

const formatDate = (date: string | Date) => {
  return new Date(date).toLocaleDateString()
}

const formatVariable = (variable: string) => {
  return `{{${variable}}}`
}
</script>