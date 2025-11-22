<template>
  <div>
    <PageHeader title="Announcements" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:bullhorn" class="mr-2" />
          New Announcement
        </Button>
      </template>
    </PageHeader>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">Total Announcements</p>
            <p class="text-2xl font-bold">{{ stats.total }}</p>
          </div>
          <Icon name="mdi:bullhorn" class="text-3xl text-gray-400" />
        </div>
      </Card>
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">Active</p>
            <p class="text-2xl font-bold text-green-600">{{ stats.active }}</p>
          </div>
          <Icon name="mdi:check-circle" class="text-3xl text-green-400" />
        </div>
      </Card>
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">Scheduled</p>
            <p class="text-2xl font-bold text-blue-600">{{ stats.scheduled }}</p>
          </div>
          <Icon name="mdi:clock-outline" class="text-3xl text-blue-400" />
        </div>
      </Card>
      <Card>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">This Month</p>
            <p class="text-2xl font-bold text-purple-600">{{ stats.thisMonth }}</p>
          </div>
          <Icon name="mdi:calendar-month" class="text-3xl text-purple-400" />
        </div>
      </Card>
    </div>

    <!-- Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="filters.status"
          placeholder="All Status"
          :options="[
            { value: 'all', label: 'All Status' },
            { value: 'active', label: 'Active' },
            { value: 'scheduled', label: 'Scheduled' },
            { value: 'expired', label: 'Expired' },
            { value: 'draft', label: 'Drafts' }
          ]"
          @change="fetchAnnouncements"
        />
        <Select
          v-model="filters.audience"
          placeholder="All Audience"
          :options="[
            { value: 'all', label: 'All Audience' },
            { value: 'students', label: 'Students Only' },
            { value: 'parents', label: 'Parents Only' },
            { value: 'both', label: 'Students & Parents' }
          ]"
          @change="fetchAnnouncements"
        />
        <Select
          v-model="filters.priority"
          placeholder="All Priority"
          :options="[
            { value: 'all', label: 'All Priority' },
            { value: 'high', label: 'High Priority' },
            { value: 'normal', label: 'Normal' },
            { value: 'low', label: 'Low Priority' }
          ]"
          @change="fetchAnnouncements"
        />
        <Input
          v-model="filters.search"
          placeholder="Search announcements..."
          @input="debouncedSearch"
        >
          <template #prefix>
            <Icon name="mdi:magnify" class="text-gray-400" />
          </template>
        </Input>
      </div>
    </Card>

    <!-- Announcements List -->
    <div class="space-y-4">
      <Card 
        v-for="announcement in announcements" 
        :key="announcement.id"
        :class="{
          'border-l-4 border-red-500': announcement.priority === 'high',
          'border-l-4 border-blue-500': announcement.priority === 'normal',
          'border-l-4 border-gray-300': announcement.priority === 'low'
        }"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <div class="flex items-center space-x-2 mb-2">
              <h3 class="text-lg font-semibold">{{ announcement.title }}</h3>
              <Badge :variant="getStatusVariant(announcement.status)" size="sm">
                {{ announcement.status }}
              </Badge>
              <Badge 
                v-if="announcement.priority === 'high'" 
                variant="danger" 
                size="sm"
              >
                High Priority
              </Badge>
            </div>
            
            <p class="text-gray-600 mb-3">{{ announcement.content }}</p>
            
            <div class="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <div class="flex items-center">
                <Icon name="mdi:account-group" class="mr-1" />
                {{ getAudienceLabel(announcement.audience) }}
              </div>
              <div class="flex items-center">
                <Icon name="mdi:calendar" class="mr-1" />
                {{ formatDate(announcement.publishDate) }}
              </div>
              <div v-if="announcement.expiryDate" class="flex items-center">
                <Icon name="mdi:calendar-remove" class="mr-1" />
                Expires: {{ formatDate(announcement.expiryDate) }}
              </div>
              <div class="flex items-center">
                <Icon name="mdi:eye" class="mr-1" />
                {{ announcement.views }} views
              </div>
              <div v-if="announcement.attachments?.length" class="flex items-center">
                <Icon name="mdi:paperclip" class="mr-1" />
                {{ announcement.attachments.length }} attachments
              </div>
            </div>
          </div>
          
          <div class="flex items-center space-x-2 ml-4">
            <button
              @click="viewAnnouncement(announcement)"
              class="text-blue-600 hover:text-blue-800"
              title="View"
            >
              <Icon name="mdi:eye" />
            </button>
            <button
              v-if="announcement.status !== 'expired'"
              @click="editAnnouncement(announcement)"
              class="text-gray-600 hover:text-gray-800"
              title="Edit"
            >
              <Icon name="mdi:pencil" />
            </button>
            <button
              @click="deleteAnnouncement(announcement)"
              class="text-red-600 hover:text-red-800"
              title="Delete"
            >
              <Icon name="mdi:delete" />
            </button>
          </div>
        </div>
      </Card>
    </div>

    <!-- Pagination -->
    <div class="mt-6" v-if="totalPages > 1">
      <Pagination
        v-model:page="currentPage"
        :total="totalItems"
        :per-page="itemsPerPage"
      />
    </div>

    <!-- Create/Edit Announcement Modal -->
    <Modal 
      v-model:show="showCreateModal" 
      :title="isEditing ? 'Edit Announcement' : 'Create Announcement'"
      size="lg"
    >
      <form @submit.prevent="saveAnnouncement" class="space-y-4">
        <Input
          v-model="announcementForm.title"
          label="Title"
          placeholder="Enter announcement title"
          required
        />

        <div class="grid grid-cols-2 gap-4">
          <Select
            v-model="announcementForm.priority"
            label="Priority"
            :options="[
              { value: 'high', label: 'High' },
              { value: 'normal', label: 'Normal' },
              { value: 'low', label: 'Low' }
            ]"
            required
          />
          <Select
            v-model="announcementForm.audience"
            label="Target Audience"
            :options="[
              { value: 'students', label: 'Students Only' },
              { value: 'parents', label: 'Parents Only' },
              { value: 'both', label: 'Students & Parents' }
            ]"
            required
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Select Classes
          </label>
          <div class="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
            <label
              v-for="classItem in availableClasses"
              :key="classItem.id"
              class="flex items-center p-2 hover:bg-gray-50 rounded"
            >
              <input
                v-model="announcementForm.classes"
                :value="classItem.id"
                type="checkbox"
                class="rounded border-gray-300 text-primary-600 mr-3"
              />
              <span>{{ classItem.name }}</span>
            </label>
          </div>
          <p class="text-xs text-gray-500 mt-1">Leave empty to send to all your classes</p>
        </div>

        <Textarea
          v-model="announcementForm.content"
          label="Content"
          placeholder="Enter announcement content..."
          rows="4"
          required
        />

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Publish Date & Time
            </label>
            <input
              v-model="announcementForm.publishDate"
              type="datetime-local"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
              required
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Expiry Date & Time (Optional)
            </label>
            <input
              v-model="announcementForm.expiryDate"
              type="datetime-local"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
            />
          </div>
        </div>

        <!-- Attachments -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Attachments (Optional)
          </label>
          <div class="border-2 border-dashed border-gray-300 rounded-lg p-4">
            <input
              type="file"
              multiple
              @change="handleFileUpload"
              class="hidden"
              ref="fileInput"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            />
            <button
              type="button"
              @click="$refs.fileInput.click()"
              class="w-full text-center"
            >
              <Icon name="mdi:cloud-upload" class="h-8 w-8 mx-auto text-gray-400" />
              <p class="text-sm text-gray-600 mt-2">
                Click to upload or drag and drop
              </p>
              <p class="text-xs text-gray-500 mt-1">
                PDF, DOC, XLS, PNG, JPG (max 5MB)
              </p>
            </button>
          </div>
          <div v-if="announcementForm.attachments.length > 0" class="mt-2 space-y-2">
            <div
              v-for="(file, index) in announcementForm.attachments"
              :key="index"
              class="flex items-center justify-between p-2 bg-gray-50 rounded"
            >
              <div class="flex items-center">
                <Icon :name="getFileIcon(file.type)" class="mr-2 text-gray-400" />
                <span class="text-sm">{{ file.name }}</span>
              </div>
              <button
                type="button"
                @click="removeAttachment(index)"
                class="text-red-600 hover:text-red-800"
              >
                <Icon name="mdi:close" />
              </button>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <label class="flex items-center">
            <input
              v-model="announcementForm.sendNotification"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600"
            />
            <span class="ml-2 text-sm">Send push notification</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="announcementForm.sendEmail"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600"
            />
            <span class="ml-2 text-sm">Send email notification</span>
          </label>
          <label class="flex items-center">
            <input
              v-model="announcementForm.pinToTop"
              type="checkbox"
              class="rounded border-gray-300 text-primary-600"
            />
            <span class="ml-2 text-sm">Pin to top of announcements</span>
          </label>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button 
            variant="outline" 
            @click="saveAsDraft"
            v-if="!isEditing"
          >
            Save as Draft
          </Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ isEditing ? 'Update' : 'Publish' }} Announcement
          </Button>
        </div>
      </form>
    </Modal>

    <!-- View Announcement Modal -->
    <Modal v-model:show="showViewModal" title="Announcement Details" size="lg">
      <div v-if="selectedAnnouncement" class="space-y-4">
        <div>
          <h3 class="text-xl font-semibold mb-2">{{ selectedAnnouncement.title }}</h3>
          <div class="flex items-center space-x-4 text-sm text-gray-600 mb-4">
            <span>
              <Icon name="mdi:calendar" class="inline mr-1" />
              Published: {{ formatDate(selectedAnnouncement.publishDate) }}
            </span>
            <span>
              <Icon name="mdi:eye" class="inline mr-1" />
              {{ selectedAnnouncement.views }} views
            </span>
            <Badge :variant="getStatusVariant(selectedAnnouncement.status)">
              {{ selectedAnnouncement.status }}
            </Badge>
          </div>
        </div>
        
        <div class="prose max-w-none">
          <p>{{ selectedAnnouncement.content }}</p>
        </div>

        <div v-if="selectedAnnouncement.attachments?.length" class="pt-4 border-t">
          <h4 class="font-medium mb-3">Attachments</h4>
          <div class="space-y-2">
            <div
              v-for="attachment in selectedAnnouncement.attachments"
              :key="attachment.id"
              class="flex items-center p-3 border rounded hover:bg-gray-50 cursor-pointer"
              @click="downloadAttachment(attachment)"
            >
              <Icon :name="getFileIcon(attachment.type)" class="h-8 w-8 text-gray-400 mr-3" />
              <div class="flex-1">
                <p class="text-sm font-medium">{{ attachment.name }}</p>
                <p class="text-xs text-gray-500">{{ formatFileSize(attachment.size) }}</p>
              </div>
              <Icon name="mdi:download" class="text-gray-400" />
            </div>
          </div>
        </div>

        <div class="pt-4 border-t">
          <h4 class="font-medium mb-3">Audience</h4>
          <div class="space-y-2">
            <p class="text-sm">
              <span class="font-medium">Target:</span> 
              {{ getAudienceLabel(selectedAnnouncement.audience) }}
            </p>
            <p class="text-sm">
              <span class="font-medium">Classes:</span> 
              {{ selectedAnnouncement.classes?.join(', ') || 'All Classes' }}
            </p>
          </div>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate, formatFileSize } from '~/utils/date'
import { debounce } from 'lodash-es'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Announcements', to: '/teacher/announcements' }
]

const showCreateModal = ref(false)
const showViewModal = ref(false)
const isEditing = ref(false)
const selectedAnnouncement = ref<any>(null)
const saving = ref(false)
const currentPage = ref(1)
const itemsPerPage = 10
const totalItems = ref(0)

const filters = reactive({
  status: 'all',
  audience: 'all',
  priority: 'all',
  search: ''
})

const announcementForm = reactive({
  id: null,
  title: '',
  content: '',
  priority: 'normal',
  audience: 'both',
  classes: [] as string[],
  publishDate: '',
  expiryDate: '',
  attachments: [] as any[],
  sendNotification: true,
  sendEmail: false,
  pinToTop: false
})

const stats = ref({
  total: 48,
  active: 15,
  scheduled: 3,
  thisMonth: 12
})

// Mock data
const announcements = ref([
  {
    id: 1,
    title: 'Parent-Teacher Meeting Schedule',
    content: 'Dear Parents, The parent-teacher meeting for this term will be held on Saturday, 25th January from 9 AM to 1 PM. Please make sure to attend.',
    priority: 'high',
    audience: 'parents',
    classes: ['Grade 10A', 'Grade 9B'],
    publishDate: new Date('2024-01-15'),
    expiryDate: new Date('2024-01-26'),
    status: 'active',
    views: 245,
    attachments: [
      { id: 1, name: 'meeting_schedule.pdf', type: 'application/pdf', size: 256000 }
    ]
  },
  {
    id: 2,
    title: 'Homework Submission Reminder',
    content: 'Students are reminded to submit their Mathematics homework by tomorrow. Late submissions will not be accepted.',
    priority: 'normal',
    audience: 'students',
    classes: ['Grade 10A'],
    publishDate: new Date('2024-01-18'),
    expiryDate: null,
    status: 'active',
    views: 167,
    attachments: []
  },
  {
    id: 3,
    title: 'Science Fair Participation',
    content: 'We are excited to announce the upcoming Science Fair. Interested students can register by 30th January.',
    priority: 'normal',
    audience: 'both',
    classes: ['All Classes'],
    publishDate: new Date('2024-01-28'),
    expiryDate: new Date('2024-02-15'),
    status: 'scheduled',
    views: 0,
    attachments: []
  }
])

const availableClasses = [
  { id: '10a', name: 'Grade 10 - Section A' },
  { id: '10b', name: 'Grade 10 - Section B' },
  { id: '9a', name: 'Grade 9 - Section A' },
  { id: '9b', name: 'Grade 9 - Section B' },
  { id: '8a', name: 'Grade 8 - Section A' }
]

const totalPages = computed(() => Math.ceil(totalItems.value / itemsPerPage))

const debouncedSearch = debounce(() => {
  fetchAnnouncements()
}, 300)

const fetchAnnouncements = () => {
  // Fetch announcements based on filters
  showInfo('Fetching announcements...')
}

const getStatusVariant = (status: string) => {
  const variants: Record<string, string> = {
    active: 'success',
    scheduled: 'info',
    expired: 'secondary',
    draft: 'warning'
  }
  return variants[status] || 'secondary'
}

const getAudienceLabel = (audience: string) => {
  const labels: Record<string, string> = {
    students: 'Students Only',
    parents: 'Parents Only',
    both: 'Students & Parents'
  }
  return labels[audience] || audience
}

const viewAnnouncement = (announcement: any) => {
  selectedAnnouncement.value = announcement
  showViewModal.value = true
}

const editAnnouncement = (announcement: any) => {
  isEditing.value = true
  Object.assign(announcementForm, {
    ...announcement,
    publishDate: formatDateForInput(announcement.publishDate),
    expiryDate: announcement.expiryDate ? formatDateForInput(announcement.expiryDate) : ''
  })
  showCreateModal.value = true
}

const deleteAnnouncement = async (announcement: any) => {
  if (confirm(`Are you sure you want to delete "${announcement.title}"?`)) {
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      showSuccess('Announcement deleted successfully')
      fetchAnnouncements()
    } catch (error) {
      showError('Failed to delete announcement')
    }
  }
}

const saveAnnouncement = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess(isEditing.value ? 'Announcement updated successfully' : 'Announcement published successfully')
    closeCreateModal()
    fetchAnnouncements()
  } catch (error) {
    showError('Failed to save announcement')
  } finally {
    saving.value = false
  }
}

const saveAsDraft = async () => {
  announcementForm.status = 'draft'
  await saveAnnouncement()
}

const handleFileUpload = (event: Event) => {
  const files = Array.from((event.target as HTMLInputElement).files || [])
  
  files.forEach(file => {
    if (file.size > 5 * 1024 * 1024) {
      showError(`File ${file.name} is too large. Maximum size is 5MB.`)
      return
    }
    announcementForm.attachments.push({
      name: file.name,
      type: file.type,
      size: file.size,
      file
    })
  })
}

const removeAttachment = (index: number) => {
  announcementForm.attachments.splice(index, 1)
}

const closeCreateModal = () => {
  showCreateModal.value = false
  isEditing.value = false
  Object.assign(announcementForm, {
    id: null,
    title: '',
    content: '',
    priority: 'normal',
    audience: 'both',
    classes: [],
    publishDate: '',
    expiryDate: '',
    attachments: [],
    sendNotification: true,
    sendEmail: false,
    pinToTop: false
  })
}

const downloadAttachment = (attachment: any) => {
  showInfo(`Downloading ${attachment.name}...`)
}

const getFileIcon = (type: string) => {
  if (type.includes('pdf')) return 'mdi:file-pdf'
  if (type.includes('word') || type.includes('doc')) return 'mdi:file-word'
  if (type.includes('excel') || type.includes('sheet')) return 'mdi:file-excel'
  if (type.includes('image')) return 'mdi:file-image'
  return 'mdi:file'
}

const formatDateForInput = (date: Date) => {
  return date.toISOString().slice(0, 16)
}
</script>