<template>
  <div>
    <PageHeader :title="`Enquiry ${enquiry?.enquiryNumber || ''}`" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-2">
          <NuxtLink :to="`/enquiries/${id}/edit`">
            <button class="btn-secondary">
              <Icon name="mdi:pencil" class="mr-2" />
              Edit
            </button>
          </NuxtLink>
          <button 
            v-if="enquiry?.status !== 'converted'" 
            @click="showConvertModal = true"
            class="btn-primary"
          >
            <Icon name="mdi:arrow-right-bold" class="mr-2" />
            Convert to Application
          </button>
        </div>
      </template>
    </PageHeader>

    <div v-if="loading" class="flex justify-center py-8">
      <Icon name="mdi:loading" class="animate-spin text-4xl text-gray-400" />
    </div>

    <div v-else-if="enquiry" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Main Details -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Status Card -->
        <div class="card">
          <div class="card-body">
            <div class="flex justify-between items-start">
              <div>
                <h3 class="text-lg font-semibold mb-2">Status Information</h3>
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <span class="text-sm text-gray-500">Status</span>
                    <div class="mt-1">
                      <span :class="getStatusBadgeClass(enquiry.status)">
                        {{ formatStatus(enquiry.status) }}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span class="text-sm text-gray-500">Priority</span>
                    <div class="mt-1">
                      <span :class="getPriorityBadgeClass(enquiry.priority)">
                        {{ enquiry.priority }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="text-right">
                <span class="text-sm text-gray-500">Created</span>
                <div class="text-sm">{{ formatDate(enquiry.createdAt) }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Student Information -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Student Information</h3>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <span class="label">Student Name</span>
                <p class="text-gray-900">{{ enquiry.studentName }}</p>
              </div>
              <div>
                <span class="label">Grade</span>
                <p class="text-gray-900">{{ enquiry.grade }}</p>
              </div>
              <div>
                <span class="label">Academic Year</span>
                <p class="text-gray-900">{{ enquiry.academicYear }}</p>
              </div>
              <div>
                <span class="label">Current School</span>
                <p class="text-gray-900">{{ enquiry.currentSchool || '-' }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Parent Information -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Parent/Guardian Information</h3>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <span class="label">Parent Name</span>
                <p class="text-gray-900">{{ enquiry.parentName }}</p>
              </div>
              <div>
                <span class="label">Phone</span>
                <p class="text-gray-900">{{ enquiry.phone }}</p>
              </div>
              <div>
                <span class="label">Alternate Phone</span>
                <p class="text-gray-900">{{ enquiry.alternatePhone || '-' }}</p>
              </div>
              <div>
                <span class="label">Email</span>
                <p class="text-gray-900">{{ enquiry.email || '-' }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Notes -->
        <div v-if="enquiry.notes" class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Notes</h3>
          </div>
          <div class="card-body">
            <p class="text-gray-700 whitespace-pre-wrap">{{ enquiry.notes }}</p>
          </div>
        </div>

        <!-- Follow-ups -->
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Follow-ups</h3>
            <button @click="showFollowUpModal = true" class="btn-primary btn-sm">
              <Icon name="mdi:plus" class="mr-1" />
              Add Follow-up
            </button>
          </div>
          <div class="card-body">
            <div v-if="enquiry.followUps?.length > 0" class="space-y-4">
              <div v-for="followUp in enquiry.followUps" :key="followUp.id" 
                   class="border-l-4 border-blue-500 pl-4">
                <div class="flex justify-between items-start">
                  <div>
                    <p class="text-gray-900">{{ followUp.notes }}</p>
                    <p v-if="followUp.nextAction" class="text-sm text-gray-600 mt-1">
                      Next Action: {{ followUp.nextAction }}
                    </p>
                  </div>
                  <span class="text-sm text-gray-500">
                    {{ formatDate(followUp.contactDate) }}
                  </span>
                </div>
              </div>
            </div>
            <div v-else class="text-center py-4 text-gray-500">
              No follow-ups recorded
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Assignment -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Assignment</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div>
                <span class="label">Assigned To</span>
                <p class="text-gray-900">
                  {{ enquiry.assignedTo?.name || 'Unassigned' }}
                </p>
              </div>
              <div>
                <span class="label">Created By</span>
                <p class="text-gray-900">{{ enquiry.createdBy?.name }}</p>
              </div>
              <div v-if="enquiry.followUpDate">
                <span class="label">Next Follow-up</span>
                <p class="text-gray-900">{{ formatDate(enquiry.followUpDate) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Source -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Source Information</h3>
          </div>
          <div class="card-body">
            <div>
              <span class="label">Source</span>
              <p class="text-gray-900">{{ formatSource(enquiry.source) || '-' }}</p>
            </div>
          </div>
        </div>

        <!-- Application Link -->
        <div v-if="enquiry.application" class="card bg-green-50">
          <div class="card-body">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-green-800 font-medium">Converted to Application</p>
                <p class="text-sm text-green-700">{{ enquiry.application.applicationNumber }}</p>
              </div>
              <NuxtLink :to="`/applications/${enquiry.application.id}`">
                <button class="text-green-600 hover:text-green-800">
                  <Icon name="mdi:arrow-right" />
                </button>
              </NuxtLink>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Quick Actions</h3>
          </div>
          <div class="card-body space-y-2">
            <button @click="changeStatus" class="w-full btn-secondary text-left">
              <Icon name="mdi:swap-horizontal" class="mr-2" />
              Change Status
            </button>
            <button @click="reassign" class="w-full btn-secondary text-left">
              <Icon name="mdi:account-switch" class="mr-2" />
              Reassign
            </button>
            <button v-if="canDelete" @click="deleteEnquiry" class="w-full btn-danger text-left">
              <Icon name="mdi:delete" class="mr-2" />
              Delete Enquiry
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Follow-up Modal -->
    <Modal v-model="showFollowUpModal" title="Add Follow-up">
      <form @submit.prevent="addFollowUp">
        <div class="space-y-4">
          <div>
            <label class="label required">Notes</label>
            <textarea
              v-model="followUpForm.notes"
              rows="3"
              class="input"
              required
            ></textarea>
          </div>
          <div>
            <label class="label">Next Action</label>
            <input
              v-model="followUpForm.nextAction"
              type="text"
              class="input"
            />
          </div>
          <div>
            <label class="label">Contact Date</label>
            <input
              v-model="followUpForm.contactDate"
              type="date"
              class="input"
              :max="maxDate"
            />
          </div>
          <div>
            <label class="label">Next Follow-up Date</label>
            <input
              v-model="followUpForm.nextFollowUpDate"
              type="date"
              class="input"
              :min="minDate"
            />
          </div>
        </div>
        <div class="mt-6 flex justify-end space-x-3">
          <button type="button" @click="showFollowUpModal = false" class="btn-secondary">
            Cancel
          </button>
          <button type="submit" class="btn-primary">
            Add Follow-up
          </button>
        </div>
      </form>
    </Modal>

    <!-- Convert to Application Modal -->
    <Modal v-model="showConvertModal" title="Convert to Application" size="lg">
      <div class="mb-4">
        <p class="text-gray-600">
          This will create a new application from this enquiry. The enquiry status will be 
          updated to "Converted".
        </p>
      </div>
      <div class="flex justify-end space-x-3">
        <button @click="showConvertModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="convertToApplication" class="btn-primary">
          Convert to Application
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { useAuthStore } from '~/stores/useAuthStore'
import { formatDate } from '~/utils/date'

const route = useRoute()
const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError, confirm } = useToast()
const authStore = useAuthStore()

const id = route.params.id
const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Enquiries', to: '/enquiries' },
  { label: 'Details', to: `/enquiries/${id}` }
]

const loading = ref(true)
const enquiry = ref(null)
const showFollowUpModal = ref(false)
const showConvertModal = ref(false)

const followUpForm = ref({
  notes: '',
  nextAction: '',
  contactDate: new Date().toISOString().split('T')[0],
  nextFollowUpDate: ''
})

const minDate = computed(() => new Date().toISOString().split('T')[0])
const maxDate = computed(() => new Date().toISOString().split('T')[0])

const canDelete = computed(() => {
  return enquiry.value && 
         !enquiry.value.application && 
         enquiry.value.status !== 'converted'
})

const formatStatus = (status) => {
  return status.split('-').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ')
}

const formatSource = (source) => {
  return source?.split('-').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ')
}

const getStatusBadgeClass = (status) => {
  const classes = {
    'new': 'badge badge-blue',
    'contacted': 'badge badge-yellow',
    'interested': 'badge badge-green',
    'not-interested': 'badge badge-red',
    'converted': 'badge badge-purple'
  }
  return classes[status] || 'badge badge-gray'
}

const getPriorityBadgeClass = (priority) => {
  const classes = {
    'low': 'badge badge-gray',
    'medium': 'badge badge-yellow',
    'high': 'badge badge-red'
  }
  return classes[priority] || 'badge badge-gray'
}

const fetchEnquiry = async () => {
  loading.value = true
  try {
    const response = await $api.get(`/api/enquiries/${id}`)
    enquiry.value = response.data.data
  } catch (error) {
    showError('Failed to load enquiry details')
    router.push('/enquiries')
  } finally {
    loading.value = false
  }
}

const addFollowUp = async () => {
  try {
    await $api.post(`/api/enquiries/${id}/followups`, followUpForm.value)
    showSuccess('Follow-up added successfully')
    showFollowUpModal.value = false
    followUpForm.value = {
      notes: '',
      nextAction: '',
      contactDate: new Date().toISOString().split('T')[0],
      nextFollowUpDate: ''
    }
    fetchEnquiry()
  } catch (error) {
    showError('Failed to add follow-up')
  }
}

const convertToApplication = () => {
  router.push(`/applications/new?enquiryId=${id}`)
}

const changeStatus = async () => {
  // Implement status change modal/logic
  showError('Status change not yet implemented')
}

const reassign = async () => {
  // Implement reassignment modal/logic
  showError('Reassignment not yet implemented')
}

const deleteEnquiry = async () => {
  const confirmed = await confirm(
    'Delete Enquiry',
    'Are you sure you want to delete this enquiry? This action cannot be undone.'
  )
  
  if (confirmed) {
    try {
      await $api.delete(`/api/enquiries/${id}`)
      showSuccess('Enquiry deleted successfully')
      router.push('/enquiries')
    } catch (error) {
      showError('Failed to delete enquiry')
    }
  }
}

onMounted(() => {
  fetchEnquiry()
})
</script>