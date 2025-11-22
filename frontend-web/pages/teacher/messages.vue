<template>
  <div>
    <PageHeader title="Parent Messages" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showComposeModal = true">
          <Icon name="mdi:email-plus" class="mr-2" />
          New Message
        </Button>
      </template>
    </PageHeader>

    <!-- Tabs -->
    <div class="border-b mb-6">
      <nav class="-mb-px flex space-x-8">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          @click="activeTab = tab.value"
          :class="[
            'py-2 px-1 border-b-2 font-medium text-sm',
            activeTab === tab.value
              ? 'border-primary-500 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          {{ tab.label }}
          <Badge 
            v-if="tab.count" 
            size="sm" 
            :variant="tab.value === 'inbox' && unreadCount > 0 ? 'danger' : 'secondary'"
            class="ml-2"
          >
            {{ tab.count }}
          </Badge>
        </button>
      </nav>
    </div>

    <!-- Search and Filters -->
    <Card class="mb-6">
      <div class="flex flex-col md:flex-row gap-4">
        <div class="flex-1">
          <Input
            v-model="searchQuery"
            placeholder="Search messages..."
            @input="debouncedSearch"
          >
            <template #prefix>
              <Icon name="mdi:magnify" class="text-gray-400" />
            </template>
          </Input>
        </div>
        <Select
          v-model="filterClass"
          placeholder="All Classes"
          :options="classOptions"
          class="w-full md:w-48"
        />
        <Select
          v-model="filterStatus"
          placeholder="All Status"
          :options="[
            { value: 'all', label: 'All Messages' },
            { value: 'unread', label: 'Unread' },
            { value: 'starred', label: 'Starred' },
            { value: 'important', label: 'Important' }
          ]"
          class="w-full md:w-48"
        />
      </div>
    </Card>

    <!-- Messages List -->
    <Card v-if="filteredMessages.length > 0">
      <div class="divide-y divide-gray-200">
        <div
          v-for="message in paginatedMessages"
          :key="message.id"
          @click="viewMessage(message)"
          :class="[
            'p-4 hover:bg-gray-50 cursor-pointer transition-colors',
            !message.isRead && activeTab === 'inbox' ? 'bg-blue-50' : ''
          ]"
        >
          <div class="flex items-start space-x-3">
            <img
              :src="message.sender.avatar || '/default-profile.png'"
              :alt="message.sender.name"
              class="h-10 w-10 rounded-full"
            />
            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-sm font-medium text-gray-900">
                    {{ activeTab === 'sent' ? message.recipient.name : message.sender.name }}
                  </p>
                  <p class="text-xs text-gray-500">
                    {{ activeTab === 'sent' ? message.recipient.relation : message.sender.relation }}
                  </p>
                </div>
                <div class="flex items-center space-x-2">
                  <button
                    @click.stop="toggleStar(message)"
                    class="text-gray-400 hover:text-yellow-500"
                  >
                    <Icon 
                      :name="message.isStarred ? 'mdi:star' : 'mdi:star-outline'" 
                      :class="message.isStarred ? 'text-yellow-500' : ''"
                    />
                  </button>
                  <span class="text-xs text-gray-500">
                    {{ formatRelativeTime(message.timestamp) }}
                  </span>
                </div>
              </div>
              <p class="text-sm font-medium mt-1">{{ message.subject }}</p>
              <p class="text-sm text-gray-600 mt-1 truncate">{{ message.preview }}</p>
              <div class="flex items-center space-x-2 mt-2">
                <Badge 
                  v-if="message.priority === 'high'" 
                  variant="danger" 
                  size="sm"
                >
                  Important
                </Badge>
                <Badge 
                  v-if="message.hasAttachment" 
                  variant="secondary" 
                  size="sm"
                >
                  <Icon name="mdi:paperclip" class="mr-1" />
                  Attachment
                </Badge>
                <span v-if="message.replyCount > 0" class="text-xs text-gray-500">
                  {{ message.replyCount }} replies
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div class="mt-4 pt-4 border-t">
        <Pagination
          v-model:page="currentPage"
          :total="filteredMessages.length"
          :per-page="messagesPerPage"
        />
      </div>
    </Card>

    <!-- Empty State -->
    <Card v-else class="text-center py-12">
      <Icon name="mdi:email-outline" class="text-6xl text-gray-400 mb-4" />
      <p class="text-gray-500">No messages found</p>
    </Card>

    <!-- Message Detail Modal -->
    <Modal v-model:show="showMessageModal" title="" size="lg">
      <div v-if="selectedMessage">
        <!-- Message Header -->
        <div class="border-b pb-4 mb-4">
          <h3 class="text-lg font-semibold mb-2">{{ selectedMessage.subject }}</h3>
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <img
                :src="selectedMessage.sender.avatar || '/default-profile.png'"
                :alt="selectedMessage.sender.name"
                class="h-10 w-10 rounded-full"
              />
              <div>
                <p class="font-medium">{{ selectedMessage.sender.name }}</p>
                <p class="text-sm text-gray-600">{{ selectedMessage.sender.relation }}</p>
              </div>
            </div>
            <p class="text-sm text-gray-500">
              {{ formatDate(selectedMessage.timestamp) }}
            </p>
          </div>
        </div>

        <!-- Message Content -->
        <div class="mb-6">
          <div class="prose max-w-none" v-html="selectedMessage.content"></div>
          
          <!-- Attachments -->
          <div v-if="selectedMessage.attachments?.length" class="mt-4">
            <h4 class="font-medium mb-2">Attachments</h4>
            <div class="space-y-2">
              <div
                v-for="attachment in selectedMessage.attachments"
                :key="attachment.id"
                class="flex items-center p-2 border rounded hover:bg-gray-50 cursor-pointer"
                @click="downloadAttachment(attachment)"
              >
                <Icon :name="getFileIcon(attachment.type)" class="h-6 w-6 text-gray-400 mr-3" />
                <div class="flex-1">
                  <p class="text-sm font-medium">{{ attachment.name }}</p>
                  <p class="text-xs text-gray-500">{{ formatFileSize(attachment.size) }}</p>
                </div>
                <Icon name="mdi:download" class="text-gray-400" />
              </div>
            </div>
          </div>
        </div>

        <!-- Previous Messages in Thread -->
        <div v-if="selectedMessage.thread?.length" class="border-t pt-4">
          <h4 class="font-medium mb-3">Previous Messages</h4>
          <div class="space-y-4">
            <div
              v-for="reply in selectedMessage.thread"
              :key="reply.id"
              class="pl-4 border-l-2 border-gray-200"
            >
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center space-x-2">
                  <img
                    :src="reply.sender.avatar || '/default-profile.png'"
                    :alt="reply.sender.name"
                    class="h-6 w-6 rounded-full"
                  />
                  <span class="text-sm font-medium">{{ reply.sender.name }}</span>
                </div>
                <span class="text-xs text-gray-500">{{ formatDate(reply.timestamp) }}</span>
              </div>
              <div class="text-sm text-gray-600" v-html="reply.content"></div>
            </div>
          </div>
        </div>

        <!-- Reply Form -->
        <div class="border-t pt-4 mt-6">
          <h4 class="font-medium mb-3">Reply</h4>
          <form @submit.prevent="sendReply" class="space-y-4">
            <Textarea
              v-model="replyContent"
              placeholder="Type your reply..."
              rows="4"
              required
            />
            <div class="flex justify-end space-x-3">
              <Button variant="ghost" @click="closeMessageModal">Cancel</Button>
              <Button type="submit" variant="primary" :loading="sendingReply">
                Send Reply
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Modal>

    <!-- Compose Message Modal -->
    <Modal v-model:show="showComposeModal" title="New Message" size="lg">
      <form @submit.prevent="sendMessage" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <Select
            v-model="composeForm.class"
            label="Select Class"
            :options="classOptions"
            required
            @change="onClassSelect"
          />
          <Select
            v-model="composeForm.student"
            label="Select Student"
            :options="studentOptions"
            :disabled="!composeForm.class"
            required
          />
        </div>
        
        <Select
          v-model="composeForm.recipient"
          label="Send To"
          :options="[
            { value: 'father', label: 'Father' },
            { value: 'mother', label: 'Mother' },
            { value: 'both', label: 'Both Parents' }
          ]"
          required
        />

        <Input
          v-model="composeForm.subject"
          label="Subject"
          placeholder="Enter message subject"
          required
        />

        <Select
          v-model="composeForm.priority"
          label="Priority"
          :options="[
            { value: 'normal', label: 'Normal' },
            { value: 'high', label: 'High' },
            { value: 'low', label: 'Low' }
          ]"
        />

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Message</label>
          <Textarea
            v-model="composeForm.content"
            placeholder="Type your message..."
            rows="8"
            required
          />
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
                PDF, DOC, XLS, PNG, JPG (max 10MB)
              </p>
            </button>
          </div>
          <div v-if="composeForm.attachments.length > 0" class="mt-2 space-y-2">
            <div
              v-for="(file, index) in composeForm.attachments"
              :key="index"
              class="flex items-center justify-between p-2 bg-gray-50 rounded"
            >
              <span class="text-sm">{{ file.name }}</span>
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

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeComposeModal">Cancel</Button>
          <Button variant="outline" @click="saveDraft">Save as Draft</Button>
          <Button type="submit" variant="primary" :loading="sending">
            Send Message
          </Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate, formatRelativeTime } from '~/utils/date'
import { debounce } from 'lodash-es'

const { $api } = useApi()
const { showSuccess, showError, showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Parent Messages', to: '/teacher/messages' }
]

const activeTab = ref('inbox')
const searchQuery = ref('')
const filterClass = ref('')
const filterStatus = ref('all')
const currentPage = ref(1)
const messagesPerPage = 10
const showMessageModal = ref(false)
const showComposeModal = ref(false)
const selectedMessage = ref<any>(null)
const replyContent = ref('')
const sendingReply = ref(false)
const sending = ref(false)

const composeForm = reactive({
  class: '',
  student: '',
  recipient: 'both',
  subject: '',
  priority: 'normal',
  content: '',
  attachments: [] as File[]
})

const unreadCount = computed(() => messages.value.filter(m => !m.isRead && m.type === 'received').length)

const tabs = computed(() => [
  { value: 'inbox', label: 'Inbox', count: messages.value.filter(m => m.type === 'received').length },
  { value: 'sent', label: 'Sent', count: messages.value.filter(m => m.type === 'sent').length },
  { value: 'drafts', label: 'Drafts', count: messages.value.filter(m => m.type === 'draft').length },
  { value: 'starred', label: 'Starred', count: messages.value.filter(m => m.isStarred).length }
])

// Mock data
const messages = ref([
  {
    id: 1,
    type: 'received',
    sender: {
      name: 'Mrs. Sarah Johnson',
      avatar: null,
      relation: 'Mother of Emily Johnson (Grade 10A)'
    },
    recipient: {
      name: 'Me',
      relation: 'Class Teacher'
    },
    subject: 'Regarding Emily\'s absence',
    preview: 'Dear Teacher, Emily has been unwell since yesterday with fever...',
    content: `
      <p>Dear Teacher,</p>
      <p>Emily has been unwell since yesterday with fever and cold. The doctor has advised rest for 2-3 days. 
      I request you to excuse her absence for this period.</p>
      <p>Please share any homework or assignments that she needs to complete.</p>
      <p>Thank you for your understanding.</p>
      <p>Regards,<br>Mrs. Sarah Johnson</p>
    `,
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    isRead: false,
    isStarred: true,
    priority: 'normal',
    hasAttachment: true,
    attachments: [
      { id: 1, name: 'medical_certificate.pdf', type: 'application/pdf', size: 256000 }
    ],
    replyCount: 0,
    thread: []
  },
  {
    id: 2,
    type: 'sent',
    sender: {
      name: 'Me',
      relation: 'Class Teacher'
    },
    recipient: {
      name: 'Mr. David Wilson',
      relation: 'Father of John Wilson (Grade 10A)'
    },
    subject: 'John\'s Performance Update',
    preview: 'I wanted to discuss John\'s recent performance in Mathematics...',
    content: `
      <p>Dear Mr. Wilson,</p>
      <p>I hope this message finds you well. I wanted to discuss John's recent performance in Mathematics.</p>
      <p>While John is a bright student, I've noticed he's been struggling with the recent topics in algebra. 
      I recommend some extra practice sessions to help him catch up.</p>
      <p>Would you be available for a brief meeting this week to discuss how we can support him better?</p>
      <p>Best regards,<br>Teacher</p>
    `,
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
    isRead: true,
    isStarred: false,
    priority: 'high',
    hasAttachment: false,
    replyCount: 1,
    thread: [
      {
        id: 3,
        sender: {
          name: 'Mr. David Wilson',
          avatar: null
        },
        content: '<p>Thank you for bringing this to my attention. I\'m available on Thursday after 4 PM.</p>',
        timestamp: new Date(Date.now() - 18 * 60 * 60 * 1000)
      }
    ]
  }
])

const classOptions = [
  { value: '1', label: 'Grade 10 - Section A' },
  { value: '2', label: 'Grade 9 - Section B' },
  { value: '3', label: 'Grade 8 - Section A' }
]

const studentOptions = computed(() => {
  if (!composeForm.class) return []
  
  // Mock students based on selected class
  return [
    { value: '1', label: 'John Wilson' },
    { value: '2', label: 'Emily Johnson' },
    { value: '3', label: 'Michael Brown' },
    { value: '4', label: 'Sarah Davis' }
  ]
})

const filteredMessages = computed(() => {
  let result = messages.value

  // Filter by tab
  if (activeTab.value === 'starred') {
    result = result.filter(m => m.isStarred)
  } else if (activeTab.value !== 'all') {
    result = result.filter(m => m.type === (activeTab.value === 'inbox' ? 'received' : activeTab.value))
  }

  // Filter by search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(m => 
      m.subject.toLowerCase().includes(query) ||
      m.preview.toLowerCase().includes(query) ||
      m.sender.name.toLowerCase().includes(query)
    )
  }

  // Filter by class
  if (filterClass.value) {
    // Implementation would filter by class association
  }

  // Filter by status
  if (filterStatus.value !== 'all') {
    if (filterStatus.value === 'unread') {
      result = result.filter(m => !m.isRead)
    } else if (filterStatus.value === 'starred') {
      result = result.filter(m => m.isStarred)
    } else if (filterStatus.value === 'important') {
      result = result.filter(m => m.priority === 'high')
    }
  }

  return result.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
})

const paginatedMessages = computed(() => {
  const start = (currentPage.value - 1) * messagesPerPage
  const end = start + messagesPerPage
  return filteredMessages.value.slice(start, end)
})

const debouncedSearch = debounce(() => {
  currentPage.value = 1
}, 300)

const viewMessage = (message: any) => {
  selectedMessage.value = message
  if (!message.isRead && message.type === 'received') {
    message.isRead = true
  }
  showMessageModal.value = true
}

const toggleStar = (message: any) => {
  message.isStarred = !message.isStarred
}

const sendReply = async () => {
  if (!replyContent.value.trim()) return
  
  sendingReply.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Reply sent successfully')
    closeMessageModal()
  } catch (error) {
    showError('Failed to send reply')
  } finally {
    sendingReply.value = false
  }
}

const closeMessageModal = () => {
  showMessageModal.value = false
  selectedMessage.value = null
  replyContent.value = ''
}

const onClassSelect = () => {
  composeForm.student = ''
}

const handleFileUpload = (event: Event) => {
  const files = Array.from((event.target as HTMLInputElement).files || [])
  
  files.forEach(file => {
    if (file.size > 10 * 1024 * 1024) {
      showError(`File ${file.name} is too large. Maximum size is 10MB.`)
      return
    }
    composeForm.attachments.push(file)
  })
}

const removeAttachment = (index: number) => {
  composeForm.attachments.splice(index, 1)
}

const sendMessage = async () => {
  sending.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1500))
    showSuccess('Message sent successfully')
    closeComposeModal()
  } catch (error) {
    showError('Failed to send message')
  } finally {
    sending.value = false
  }
}

const saveDraft = async () => {
  try {
    await new Promise(resolve => setTimeout(resolve, 500))
    showSuccess('Message saved as draft')
    closeComposeModal()
  } catch (error) {
    showError('Failed to save draft')
  }
}

const closeComposeModal = () => {
  showComposeModal.value = false
  Object.assign(composeForm, {
    class: '',
    student: '',
    recipient: 'both',
    subject: '',
    priority: 'normal',
    content: '',
    attachments: []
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

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
</script>