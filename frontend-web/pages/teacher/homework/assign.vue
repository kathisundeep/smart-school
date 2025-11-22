<template>
  <div>
    <PageHeader title="Assign Homework" :breadcrumbs="breadcrumbs" />

    <div class="max-w-4xl mx-auto">
      <Card>
        <form @submit.prevent="assignHomework" class="space-y-6">
          <!-- Class Selection -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Select Class</h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                v-model="homeworkForm.classId"
                label="Class"
                :options="classOptions"
                required
                @change="onClassChange"
              />
              <Select
                v-model="homeworkForm.sectionId"
                label="Section"
                :options="sectionOptions"
                :disabled="!homeworkForm.classId"
                required
              />
              <Select
                v-model="homeworkForm.subjectId"
                label="Subject"
                :options="subjectOptions"
                :disabled="!homeworkForm.classId"
                required
              />
            </div>
          </div>

          <!-- Homework Details -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Homework Details</h3>
            <div class="space-y-4">
              <Input
                v-model="homeworkForm.title"
                label="Title"
                placeholder="Chapter 5 - Exercise Problems"
                required
              />
              
              <Textarea
                v-model="homeworkForm.description"
                label="Description"
                placeholder="Complete all problems from page 45-48. Show all working steps."
                rows="4"
                required
              />

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  v-model="homeworkForm.dueDate"
                  type="date"
                  label="Due Date"
                  :min="tomorrow"
                  required
                />
                <Input
                  v-model="homeworkForm.dueTime"
                  type="time"
                  label="Due Time"
                  required
                />
              </div>

              <Select
                v-model="homeworkForm.priority"
                label="Priority"
                :options="[
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' }
                ]"
              />
            </div>
          </div>

          <!-- Resources -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Resources & Attachments</h3>
            
            <!-- File Upload -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-gray-700 mb-2">Upload Files</label>
              <div class="border-2 border-dashed border-gray-300 rounded-lg p-6">
                <input
                  type="file"
                  multiple
                  @change="handleFileUpload"
                  class="hidden"
                  ref="fileInput"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                />
                <div class="text-center">
                  <Icon name="mdi:cloud-upload" class="mx-auto h-12 w-12 text-gray-400" />
                  <p class="mt-2 text-sm text-gray-600">
                    <button
                      type="button"
                      @click="$refs.fileInput.click()"
                      class="font-medium text-primary-600 hover:text-primary-500"
                    >
                      Click to upload
                    </button>
                    or drag and drop
                  </p>
                  <p class="text-xs text-gray-500">PDF, DOC, XLS, PPT, Images up to 10MB each</p>
                </div>
              </div>
              
              <!-- Uploaded Files -->
              <div v-if="homeworkForm.attachments.length > 0" class="mt-4 space-y-2">
                <div
                  v-for="(file, index) in homeworkForm.attachments"
                  :key="index"
                  class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div class="flex items-center">
                    <Icon :name="getFileIcon(file.type)" class="h-8 w-8 text-gray-400 mr-3" />
                    <div>
                      <p class="text-sm font-medium">{{ file.name }}</p>
                      <p class="text-xs text-gray-500">{{ formatFileSize(file.size) }}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    @click="removeFile(index)"
                    class="text-red-600 hover:text-red-800"
                  >
                    <Icon name="mdi:close" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Reference Links -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Reference Links</label>
              <div class="space-y-2">
                <div v-for="(link, index) in homeworkForm.links" :key="index" class="flex gap-2">
                  <Input
                    v-model="link.url"
                    placeholder="https://example.com/resource"
                    class="flex-1"
                  />
                  <Button type="button" variant="ghost" @click="removeLink(index)">
                    <Icon name="mdi:close" />
                  </Button>
                </div>
                <Button type="button" variant="outline" @click="addLink" class="w-full">
                  <Icon name="mdi:plus" class="mr-2" />
                  Add Link
                </Button>
              </div>
            </div>
          </div>

          <!-- Additional Options -->
          <div>
            <h3 class="text-lg font-semibold mb-4">Additional Options</h3>
            <div class="space-y-3">
              <label class="flex items-center">
                <input
                  v-model="homeworkForm.allowLateSubmission"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600"
                />
                <span class="ml-2 text-sm">Allow late submission</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="homeworkForm.requireParentSignature"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600"
                />
                <span class="ml-2 text-sm">Require parent signature</span>
              </label>
              <label class="flex items-center">
                <input
                  v-model="homeworkForm.notifyParents"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600"
                />
                <span class="ml-2 text-sm">Notify parents via SMS/Email</span>
              </label>
            </div>
          </div>

          <!-- Preview Section -->
          <div class="bg-gray-50 rounded-lg p-4">
            <h4 class="font-medium mb-2">Preview</h4>
            <div class="bg-white rounded p-4 text-sm">
              <p class="font-medium">{{ homeworkForm.title || 'Homework Title' }}</p>
              <p class="text-gray-600 mt-1">{{ homeworkForm.description || 'Homework description will appear here...' }}</p>
              <p class="text-gray-500 mt-2">
                Due: {{ homeworkForm.dueDate ? formatDate(homeworkForm.dueDate) : 'Not set' }}
                {{ homeworkForm.dueTime || '' }}
              </p>
            </div>
          </div>

          <!-- Form Actions -->
          <div class="flex justify-end space-x-3 pt-6 border-t">
            <Button type="button" variant="ghost" @click="handleCancel">Cancel</Button>
            <Button type="button" variant="outline" @click="saveAsDraft">Save as Draft</Button>
            <Button type="submit" variant="primary" :loading="submitting">
              Assign Homework
            </Button>
          </div>
        </form>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const router = useRouter()
const route = useRoute()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Homework', to: '/teacher/homework' },
  { label: 'Assign Homework', to: '/teacher/homework/assign' }
]

const tomorrow = new Date()
tomorrow.setDate(tomorrow.getDate() + 1)
const tomorrowStr = tomorrow.toISOString().split('T')[0]

const submitting = ref(false)

const homeworkForm = reactive({
  classId: '',
  sectionId: '',
  subjectId: '',
  title: '',
  description: '',
  dueDate: '',
  dueTime: '23:59',
  priority: 'medium',
  attachments: [] as File[],
  links: [] as { url: string }[],
  allowLateSubmission: false,
  requireParentSignature: false,
  notifyParents: true
})

// Mock data
const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!homeworkForm.classId) return []
  return [
    { value: '1', label: 'Section A' },
    { value: '2', label: 'Section B' },
    { value: '3', label: 'Section C' }
  ]
})

const subjectOptions = computed(() => {
  if (!homeworkForm.classId) return []
  // In real app, fetch subjects based on teacher's assignment
  return [
    { value: '1', label: 'Mathematics' },
    { value: '2', label: 'Science' },
    { value: '3', label: 'English' }
  ]
})

const onClassChange = () => {
  homeworkForm.sectionId = ''
  homeworkForm.subjectId = ''
}

const handleFileUpload = (event: Event) => {
  const files = (event.target as HTMLInputElement).files
  if (files) {
    // Validate file size and type
    const validFiles = Array.from(files).filter(file => {
      if (file.size > 10 * 1024 * 1024) {
        showError(`File ${file.name} is too large. Max size is 10MB.`)
        return false
      }
      return true
    })
    
    homeworkForm.attachments.push(...validFiles)
  }
}

const removeFile = (index: number) => {
  homeworkForm.attachments.splice(index, 1)
}

const addLink = () => {
  homeworkForm.links.push({ url: '' })
}

const removeLink = (index: number) => {
  homeworkForm.links.splice(index, 1)
}

const getFileIcon = (type: string) => {
  if (type.includes('pdf')) return 'mdi:file-pdf'
  if (type.includes('word') || type.includes('doc')) return 'mdi:file-word'
  if (type.includes('excel') || type.includes('sheet')) return 'mdi:file-excel'
  if (type.includes('powerpoint') || type.includes('presentation')) return 'mdi:file-powerpoint'
  if (type.includes('image')) return 'mdi:file-image'
  return 'mdi:file'
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const validateForm = () => {
  if (!homeworkForm.classId || !homeworkForm.sectionId || !homeworkForm.subjectId) {
    showError('Please select class, section and subject')
    return false
  }
  
  if (!homeworkForm.title || !homeworkForm.description) {
    showError('Please enter homework title and description')
    return false
  }
  
  if (!homeworkForm.dueDate) {
    showError('Please select a due date')
    return false
  }
  
  return true
}

const assignHomework = async () => {
  if (!validateForm()) return

  submitting.value = true
  try {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    showSuccess('Homework assigned successfully')
    router.push('/teacher/homework')
  } catch (error) {
    showError('Failed to assign homework')
  } finally {
    submitting.value = false
  }
}

const saveAsDraft = async () => {
  if (!homeworkForm.title) {
    showError('Please enter a title to save as draft')
    return
  }

  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Homework saved as draft')
  } catch (error) {
    showError('Failed to save draft')
  }
}

const handleCancel = () => {
  if (confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
    router.push('/teacher/homework')
  }
}

onMounted(() => {
  // Check if class was passed in query
  if (route.query.class) {
    homeworkForm.classId = route.query.class as string
  }
})
</script>