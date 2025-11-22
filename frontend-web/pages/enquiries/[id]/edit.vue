<template>
  <div>
    <PageHeader title="Edit Enquiry" :breadcrumbs="breadcrumbs">
      <template #actions>
        <NuxtLink :to="`/enquiries/${id}`">
          <button class="btn-secondary">
            <Icon name="mdi:arrow-left" class="mr-2" />
            Back to Details
          </button>
        </NuxtLink>
      </template>
    </PageHeader>

    <div v-if="loading" class="flex justify-center py-8">
      <Icon name="mdi:loading" class="animate-spin text-4xl text-gray-400" />
    </div>

    <form v-else @submit.prevent="submitForm">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Student Information -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Student Information</h3>
          </div>
          <div class="card-body space-y-4">
            <div>
              <label class="label required">Student Name</label>
              <input
                v-model="form.studentName"
                type="text"
                class="input"
                required
              />
            </div>
            <div>
              <label class="label required">Grade Applying For</label>
              <select v-model="form.grade" class="input" required>
                <option value="">Select Grade</option>
                <option v-for="cls in classes" :key="cls.id" :value="cls.name">
                  {{ cls.name }}{{ cls.section ? ` - ${cls.section}` : '' }}
                </option>
              </select>
            </div>
            <div>
              <label class="label required">Academic Year</label>
              <select v-model="form.academicYear" class="input" required>
                <option value="">Select Year</option>
                <option value="2024-25">2024-25</option>
                <option value="2025-26">2025-26</option>
              </select>
            </div>
            <div>
              <label class="label">Current School</label>
              <input
                v-model="form.currentSchool"
                type="text"
                class="input"
              />
            </div>
          </div>
        </div>

        <!-- Parent Information -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Parent/Guardian Information</h3>
          </div>
          <div class="card-body space-y-4">
            <div>
              <label class="label required">Parent/Guardian Name</label>
              <input
                v-model="form.parentName"
                type="text"
                class="input"
                required
              />
            </div>
            <div>
              <label class="label required">Phone Number</label>
              <input
                v-model="form.phone"
                type="tel"
                class="input"
                required
              />
            </div>
            <div>
              <label class="label">Alternate Phone</label>
              <input
                v-model="form.alternatePhone"
                type="tel"
                class="input"
              />
            </div>
            <div>
              <label class="label">Email</label>
              <input
                v-model="form.email"
                type="email"
                class="input"
              />
            </div>
          </div>
        </div>

        <!-- Enquiry Details -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Enquiry Details</h3>
          </div>
          <div class="card-body space-y-4">
            <div>
              <label class="label">Source</label>
              <select v-model="form.source" class="input">
                <option value="">Select Source</option>
                <option value="walk-in">Walk-in</option>
                <option value="online">Online</option>
                <option value="referral">Referral</option>
                <option value="advertisement">Advertisement</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label class="label">Status</label>
              <select v-model="form.status" class="input">
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="interested">Interested</option>
                <option value="not-interested">Not Interested</option>
                <option value="converted" :disabled="!hasApplication">Converted</option>
              </select>
            </div>
            <div>
              <label class="label">Priority</label>
              <select v-model="form.priority" class="input">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label class="label">Assign To</label>
              <select v-model="form.assignedToId" class="input">
                <option :value="null">Unassigned</option>
                <option v-for="user in assignableUsers" :key="user.id" :value="user.id">
                  {{ user.name }}
                </option>
              </select>
            </div>
            <div>
              <label class="label">Follow-up Date</label>
              <input
                v-model="form.followUpDate"
                type="date"
                class="input"
                :min="minDate"
              />
            </div>
          </div>
        </div>

        <!-- Notes -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Notes</h3>
          </div>
          <div class="card-body">
            <div>
              <label class="label">Additional Notes</label>
              <textarea
                v-model="form.notes"
                rows="6"
                class="input"
                placeholder="Any specific requirements, interests, or concerns..."
              ></textarea>
            </div>
          </div>
        </div>
      </div>

      <!-- Form Actions -->
      <div class="mt-6 flex justify-end space-x-3">
        <NuxtLink :to="`/enquiries/${id}`">
          <button type="button" class="btn-secondary">
            Cancel
          </button>
        </NuxtLink>
        <button type="submit" class="btn-primary" :disabled="loading">
          <Icon v-if="loading" name="mdi:loading" class="animate-spin mr-2" />
          Update Enquiry
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const route = useRoute()
const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const id = route.params.id
const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Enquiries', to: '/enquiries' },
  { label: 'Edit', to: `/enquiries/${id}/edit` }
]

const loading = ref(true)
const classes = ref([])
const assignableUsers = ref([])
const hasApplication = ref(false)

const form = ref({
  studentName: '',
  parentName: '',
  email: '',
  phone: '',
  alternatePhone: '',
  currentSchool: '',
  grade: '',
  academicYear: '',
  source: '',
  status: '',
  priority: '',
  notes: '',
  followUpDate: '',
  assignedToId: null
})

const minDate = computed(() => {
  const date = new Date()
  return date.toISOString().split('T')[0]
})

const fetchEnquiry = async () => {
  try {
    const response = await $api.get(`/api/enquiries/${id}`)
    const enquiry = response.data.data
    
    // Populate form
    form.value = {
      studentName: enquiry.studentName,
      parentName: enquiry.parentName,
      email: enquiry.email || '',
      phone: enquiry.phone,
      alternatePhone: enquiry.alternatePhone || '',
      currentSchool: enquiry.currentSchool || '',
      grade: enquiry.grade,
      academicYear: enquiry.academicYear,
      source: enquiry.source || '',
      status: enquiry.status,
      priority: enquiry.priority,
      notes: enquiry.notes || '',
      followUpDate: enquiry.followUpDate ? 
        new Date(enquiry.followUpDate).toISOString().split('T')[0] : '',
      assignedToId: enquiry.assignedToId
    }
    
    hasApplication.value = !!enquiry.application
  } catch (error) {
    showError('Failed to load enquiry')
    router.push('/enquiries')
  }
}

const fetchClasses = async () => {
  try {
    const response = await $api.get('/api/classes')
    classes.value = response.data
  } catch (error) {
    showError('Failed to load classes')
  }
}

const fetchAssignableUsers = async () => {
  try {
    const response = await $api.get('/api/staff', { 
      params: { limit: 100, isActive: true } 
    })
    assignableUsers.value = response.data.data.map(staff => staff.user)
  } catch (error) {
    console.error('Failed to load assignable users:', error)
  }
}

const submitForm = async () => {
  loading.value = true
  try {
    await $api.put(`/api/enquiries/${id}`, form.value)
    showSuccess('Enquiry updated successfully')
    router.push(`/enquiries/${id}`)
  } catch (error) {
    showError(error.response?.data?.error || 'Failed to update enquiry')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await Promise.all([
    fetchEnquiry(),
    fetchClasses(),
    fetchAssignableUsers()
  ])
  loading.value = false
})
</script>