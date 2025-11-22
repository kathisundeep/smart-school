<template>
  <div>
    <PageHeader title="Messages" :breadcrumbs="breadcrumbs">
      <template #actions>
        <button @click="showComposeModal = true" class="btn-primary">
          <Icon name="mdi:message-plus" class="mr-2" />
          New Message
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <!-- Sidebar -->
      <div class="lg:col-span-1">
        <div class="card">
          <div class="card-body">
            <!-- Folders -->
            <div class="space-y-2 mb-6">
              <button 
                v-for="folder in folders" 
                :key="folder.id"
                @click="selectFolder(folder)"
                class="w-full flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                :class="selectedFolder.id === folder.id ? 'bg-blue-50 text-blue-600' : ''"
              >
                <div class="flex items-center space-x-3">
                  <Icon :name="folder.icon" class="text-xl" />
                  <span>{{ folder.name }}</span>
                </div>
                <span v-if="folder.unread > 0" class="badge badge-red">{{ folder.unread }}</span>
              </button>
            </div>

            <div class="border-t pt-6">
              <h4 class="text-sm font-medium text-gray-600 mb-3">Quick Contacts</h4>
              <div class="space-y-2">
                <button 
                  v-for="contact in quickContacts" 
                  :key="contact.id"
                  @click="composeToContact(contact)"
                  class="w-full flex items-center space-x-3 p-2 rounded hover:bg-gray-50"
                >
                  <div class="h-8 w-8 flex-shrink-0">
                    <img
                      v-if="contact.profilePicture"
                      :src="contact.profilePicture"
                      :alt="contact.name"
                      class="h-8 w-8 rounded-full"
                    />
                    <div v-else class="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                      <Icon name="mdi:account" class="text-gray-600 text-sm" />
                    </div>
                  </div>
                  <div class="flex-1 text-left">
                    <p class="text-sm font-medium">{{ contact.name }}</p>
                    <p class="text-xs text-gray-500">{{ contact.role }}</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Messages List -->
      <div class="lg:col-span-3">
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">{{ selectedFolder.name }}</h3>
            <div class="flex items-center space-x-3">
              <input 
                v-model="searchQuery"
                type="text"
                placeholder="Search messages..."
                class="input input-sm"
              />
              <button @click="refreshMessages" class="btn-icon">
                <Icon name="mdi:refresh" />
              </button>
            </div>
          </div>
          <div class="card-body">
            <div v-if="loading" class="text-center py-12">
              <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            </div>

            <div v-else-if="filteredMessages.length > 0">
              <!-- Message List -->
              <div v-if="!selectedMessage" class="space-y-2">
                <div 
                  v-for="message in filteredMessages" 
                  :key="message.id"
                  @click="selectMessage(message)"
                  class="p-4 border rounded-lg cursor-pointer hover:shadow-sm transition-all"
                  :class="!message.isRead ? 'bg-blue-50 border-blue-200' : ''"
                >
                  <div class="flex items-start space-x-3">
                    <div class="h-10 w-10 flex-shrink-0">
                      <img
                        v-if="message.sender.profilePicture"
                        :src="message.sender.profilePicture"
                        :alt="message.sender.name"
                        class="h-10 w-10 rounded-full"
                      />
                      <div v-else class="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                        <Icon name="mdi:account" class="text-gray-600" />
                      </div>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex justify-between items-start mb-1">
                        <div>
                          <p class="font-medium">{{ message.sender.name }}</p>
                          <p class="text-sm text-gray-600">{{ message.subject }}</p>
                        </div>
                        <div class="text-right ml-4">
                          <p class="text-sm text-gray-500">{{ formatMessageTime(message.sentAt) }}</p>
                          <div v-if="message.attachments > 0" class="flex items-center justify-end mt-1">
                            <Icon name="mdi:paperclip" class="text-gray-400 text-sm" />
                            <span class="text-xs text-gray-500 ml-1">{{ message.attachments }}</span>
                          </div>
                        </div>
                      </div>
                      <p class="text-sm text-gray-700 line-clamp-2">{{ message.preview }}</p>
                      <div v-if="message.relatedTo" class="mt-2 flex items-center space-x-2 text-xs text-gray-500">
                        <Icon name="mdi:account-child" />
                        <span>{{ message.relatedTo }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Message Detail -->
              <div v-else>
                <div class="mb-4 flex items-center justify-between">
                  <button @click="selectedMessage = null" class="btn-secondary btn-sm">
                    <Icon name="mdi:arrow-left" class="mr-2" />
                    Back to Messages
                  </button>
                  <div class="flex items-center space-x-2">
                    <button @click="replyToMessage" class="btn-secondary btn-sm">
                      <Icon name="mdi:reply" class="mr-1" />
                      Reply
                    </button>
                    <button @click="forwardMessage" class="btn-secondary btn-sm">
                      <Icon name="mdi:forward" />
                    </button>
                    <button @click="deleteMessage" class="btn-secondary btn-sm text-red-600">
                      <Icon name="mdi:delete" />
                    </button>
                  </div>
                </div>

                <div class="border rounded-lg p-6">
                  <div class="mb-6">
                    <div class="flex items-start space-x-4 mb-4">
                      <div class="h-12 w-12 flex-shrink-0">
                        <img
                          v-if="selectedMessage.sender.profilePicture"
                          :src="selectedMessage.sender.profilePicture"
                          :alt="selectedMessage.sender.name"
                          class="h-12 w-12 rounded-full"
                        />
                        <div v-else class="h-12 w-12 rounded-full bg-gray-300 flex items-center justify-center">
                          <Icon name="mdi:account" class="text-gray-600" />
                        </div>
                      </div>
                      <div class="flex-1">
                        <h3 class="font-semibold text-lg">{{ selectedMessage.subject }}</h3>
                        <div class="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                          <span>From: {{ selectedMessage.sender.name }}</span>
                          <span>•</span>
                          <span>{{ formatDate(selectedMessage.sentAt) }}</span>
                        </div>
                        <div v-if="selectedMessage.relatedTo" class="mt-2 text-sm text-gray-600">
                          Regarding: {{ selectedMessage.relatedTo }}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="prose max-w-none" v-html="selectedMessage.content"></div>

                  <!-- Attachments -->
                  <div v-if="selectedMessage.attachmentList && selectedMessage.attachmentList.length > 0" class="mt-6 pt-6 border-t">
                    <h4 class="font-medium mb-3">Attachments</h4>
                    <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <a 
                        v-for="attachment in selectedMessage.attachmentList" 
                        :key="attachment.id"
                        :href="attachment.url"
                        target="_blank"
                        class="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50"
                      >
                        <Icon :name="getFileIcon(attachment.type)" class="text-2xl" />
                        <div class="flex-1 min-w-0">
                          <p class="text-sm font-medium truncate">{{ attachment.name }}</p>
                          <p class="text-xs text-gray-500">{{ attachment.size }}</p>
                        </div>
                      </a>
                    </div>
                  </div>

                  <!-- Message Thread -->
                  <div v-if="selectedMessage.thread && selectedMessage.thread.length > 0" class="mt-6 pt-6 border-t">
                    <h4 class="font-medium mb-3">Previous Messages</h4>
                    <div class="space-y-4">
                      <div v-for="msg in selectedMessage.thread" :key="msg.id" class="p-4 bg-gray-50 rounded-lg">
                        <div class="flex justify-between items-start mb-2">
                          <p class="font-medium text-sm">{{ msg.sender }}</p>
                          <p class="text-xs text-gray-500">{{ formatDate(msg.sentAt) }}</p>
                        </div>
                        <div class="text-sm text-gray-700" v-html="msg.content"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="text-center py-12">
              <Icon name="mdi:message-outline" class="text-6xl text-gray-400 mb-4" />
              <p class="text-gray-600">No messages found</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Compose Message Modal -->
    <Modal v-model="showComposeModal" title="New Message" size="lg">
      <div class="space-y-4">
        <div>
          <label class="label required">To</label>
          <select v-model="composeForm.recipientId" class="input" required>
            <option value="">Select Recipient</option>
            <optgroup v-for="group in recipientGroups" :key="group.label" :label="group.label">
              <option v-for="recipient in group.recipients" :key="recipient.id" :value="recipient.id">
                {{ recipient.name }} ({{ recipient.role }})
              </option>
            </optgroup>
          </select>
        </div>

        <div>
          <label class="label">Related to Child</label>
          <select v-model="composeForm.studentId" class="input">
            <option value="">Select Child (Optional)</option>
            <option v-for="child in children" :key="child.studentId" :value="child.studentId">
              {{ child.student.user.name }}
            </option>
          </select>
        </div>

        <div>
          <label class="label required">Subject</label>
          <input 
            v-model="composeForm.subject" 
            type="text" 
            class="input"
            placeholder="Enter message subject..."
            required
          />
        </div>

        <div>
          <label class="label required">Message</label>
          <div class="border rounded-lg">
            <div class="p-2 border-b bg-gray-50 flex items-center space-x-2">
              <button @click="formatText('bold')" class="btn-icon btn-sm" title="Bold">
                <Icon name="mdi:format-bold" />
              </button>
              <button @click="formatText('italic')" class="btn-icon btn-sm" title="Italic">
                <Icon name="mdi:format-italic" />
              </button>
              <button @click="formatText('underline')" class="btn-icon btn-sm" title="Underline">
                <Icon name="mdi:format-underline" />
              </button>
            </div>
            <textarea 
              v-model="composeForm.message"
              rows="8"
              class="w-full p-3 focus:outline-none"
              placeholder="Type your message..."
              required
            ></textarea>
          </div>
        </div>

        <div>
          <label class="label">Attachments</label>
          <input 
            type="file"
            @change="handleFileUpload"
            multiple
            class="input"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
          />
          <p class="text-xs text-gray-500 mt-1">Max 5 files, 10MB each</p>
          
          <div v-if="composeForm.attachments.length > 0" class="mt-2 space-y-2">
            <div 
              v-for="(file, index) in composeForm.attachments" 
              :key="index"
              class="flex items-center justify-between p-2 bg-gray-50 rounded"
            >
              <span class="text-sm">{{ file.name }}</span>
              <button @click="removeAttachment(index)" class="text-red-600 hover:text-red-800">
                <Icon name="mdi:close" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showComposeModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="saveDraft" class="btn-secondary">
          Save Draft
        </button>
        <button @click="sendMessage" class="btn-primary">
          <Icon name="mdi:send" class="mr-2" />
          Send Message
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: 'Messages', to: '/parent/messages' }
]

const loading = ref(false)
const searchQuery = ref('')
const messages = ref([])
const selectedMessage = ref(null)
const selectedFolder = ref({ id: 'inbox', name: 'Inbox' })
const showComposeModal = ref(false)
const children = ref([])
const recipientGroups = ref([])
const quickContacts = ref([])

const folders = ref([
  { id: 'inbox', name: 'Inbox', icon: 'mdi:inbox', unread: 3 },
  { id: 'sent', name: 'Sent', icon: 'mdi:send', unread: 0 },
  { id: 'drafts', name: 'Drafts', icon: 'mdi:file-document-edit-outline', unread: 0 },
  { id: 'starred', name: 'Starred', icon: 'mdi:star', unread: 0 },
  { id: 'archive', name: 'Archive', icon: 'mdi:archive', unread: 0 },
  { id: 'trash', name: 'Trash', icon: 'mdi:delete', unread: 0 }
])

const composeForm = ref({
  recipientId: '',
  studentId: '',
  subject: '',
  message: '',
  attachments: []
})

// Filtered messages
const filteredMessages = computed(() => {
  return messages.value.filter(message => {
    const matchesSearch = !searchQuery.value || 
      message.subject.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      message.preview.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      message.sender.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    return matchesSearch
  })
})

// Fetch messages
const fetchMessages = async () => {
  loading.value = true
  try {
    const response = await $api.get(`/api/parent/messages/${selectedFolder.value.id}`)
    messages.value = response.data.messages
    
    // Update unread count
    const folder = folders.value.find(f => f.id === selectedFolder.value.id)
    if (folder) {
      folder.unread = response.data.unreadCount
    }
  } catch (error) {
    showError('Failed to load messages')
  } finally {
    loading.value = false
  }
}

// Fetch children
const fetchChildren = async () => {
  try {
    const response = await $api.get('/api/parent/children')
    children.value = response.data
  } catch (error) {
    console.error('Failed to load children:', error)
  }
}

// Fetch recipients
const fetchRecipients = async () => {
  try {
    const response = await $api.get('/api/parent/message-recipients')
    recipientGroups.value = response.data.groups
    quickContacts.value = response.data.quickContacts
  } catch (error) {
    console.error('Failed to load recipients:', error)
  }
}

// Select folder
const selectFolder = (folder) => {
  selectedFolder.value = folder
  selectedMessage.value = null
  fetchMessages()
}

// Select message
const selectMessage = async (message) => {
  selectedMessage.value = message
  
  // Mark as read
  if (!message.isRead) {
    try {
      await $api.put(`/api/parent/messages/${message.id}/read`)
      message.isRead = true
      
      // Update unread count
      const folder = folders.value.find(f => f.id === selectedFolder.value.id)
      if (folder && folder.unread > 0) {
        folder.unread--
      }
    } catch (error) {
      console.error('Failed to mark message as read:', error)
    }
  }
}

// Format message time
const formatMessageTime = (date) => {
  const messageDate = new Date(date)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  if (messageDate.toDateString() === today.toDateString()) {
    return messageDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  } else if (messageDate.toDateString() === yesterday.toDateString()) {
    return 'Yesterday'
  } else if (messageDate.getFullYear() === today.getFullYear()) {
    return messageDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  } else {
    return messageDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }
}

// Get file icon
const getFileIcon = (type) => {
  const icons = {
    pdf: 'mdi:file-pdf-box',
    doc: 'mdi:file-word-box',
    docx: 'mdi:file-word-box',
    jpg: 'mdi:file-image',
    jpeg: 'mdi:file-image',
    png: 'mdi:file-image'
  }
  return icons[type] || 'mdi:file'
}

// Compose to contact
const composeToContact = (contact) => {
  composeForm.value.recipientId = contact.id
  showComposeModal.value = true
}

// Handle file upload
const handleFileUpload = (event) => {
  const files = Array.from(event.target.files)
  if (composeForm.value.attachments.length + files.length > 5) {
    showError('Maximum 5 files allowed')
    return
  }
  
  composeForm.value.attachments.push(...files)
}

// Remove attachment
const removeAttachment = (index) => {
  composeForm.value.attachments.splice(index, 1)
}

// Format text (placeholder)
const formatText = (format) => {
  console.log('Format text:', format)
  // Implement text formatting
}

// Send message
const sendMessage = async () => {
  if (!composeForm.value.recipientId || !composeForm.value.subject || !composeForm.value.message) {
    showError('Please fill all required fields')
    return
  }
  
  try {
    const formData = new FormData()
    formData.append('recipientId', composeForm.value.recipientId)
    formData.append('subject', composeForm.value.subject)
    formData.append('message', composeForm.value.message)
    
    if (composeForm.value.studentId) {
      formData.append('studentId', composeForm.value.studentId)
    }
    
    composeForm.value.attachments.forEach(file => {
      formData.append('attachments', file)
    })
    
    await $api.post('/api/parent/messages/send', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    showSuccess('Message sent successfully')
    showComposeModal.value = false
    
    // Reset form
    composeForm.value = {
      recipientId: '',
      studentId: '',
      subject: '',
      message: '',
      attachments: []
    }
    
    // Refresh messages
    fetchMessages()
  } catch (error) {
    showError('Failed to send message')
  }
}

// Save draft
const saveDraft = async () => {
  try {
    await $api.post('/api/parent/messages/draft', composeForm.value)
    showSuccess('Draft saved')
    showComposeModal.value = false
  } catch (error) {
    showError('Failed to save draft')
  }
}

// Reply to message
const replyToMessage = () => {
  composeForm.value = {
    recipientId: selectedMessage.value.sender.id,
    studentId: selectedMessage.value.studentId || '',
    subject: `Re: ${selectedMessage.value.subject}`,
    message: `\n\n---\nOn ${formatDate(selectedMessage.value.sentAt)}, ${selectedMessage.value.sender.name} wrote:\n${selectedMessage.value.content}`,
    attachments: []
  }
  showComposeModal.value = true
}

// Forward message
const forwardMessage = () => {
  composeForm.value = {
    recipientId: '',
    studentId: selectedMessage.value.studentId || '',
    subject: `Fwd: ${selectedMessage.value.subject}`,
    message: `\n\n--- Forwarded message ---\nFrom: ${selectedMessage.value.sender.name}\nDate: ${formatDate(selectedMessage.value.sentAt)}\nSubject: ${selectedMessage.value.subject}\n\n${selectedMessage.value.content}`,
    attachments: []
  }
  showComposeModal.value = true
}

// Delete message
const deleteMessage = async () => {
  if (!confirm('Are you sure you want to delete this message?')) return
  
  try {
    await $api.delete(`/api/parent/messages/${selectedMessage.value.id}`)
    showSuccess('Message deleted')
    selectedMessage.value = null
    fetchMessages()
  } catch (error) {
    showError('Failed to delete message')
  }
}

// Refresh messages
const refreshMessages = () => {
  fetchMessages()
}

onMounted(() => {
  fetchChildren()
  fetchRecipients()
  fetchMessages()
})
</script>