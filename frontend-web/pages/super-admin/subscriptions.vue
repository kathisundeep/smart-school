<template>
  <div>
    <PageHeader title="Subscription Plans" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:plus" class="mr-2" />
          Add Plan
        </Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      <Card v-for="plan in subscriptionPlans" :key="plan.id" :class="{ 'ring-2 ring-primary-500': plan.isPopular }">
        <div class="relative">
          <Badge v-if="plan.isPopular" variant="primary" class="absolute -top-3 -right-3">
            Most Popular
          </Badge>
          <div class="text-center mb-6">
            <h3 class="text-2xl font-bold text-gray-900 dark:text-white">{{ plan.name }}</h3>
            <p class="text-gray-600 dark:text-gray-400 mt-2">{{ plan.description }}</p>
          </div>

          <div class="text-center mb-6">
            <div class="text-4xl font-bold text-gray-900 dark:text-white">
              ${{ plan.price }}
              <span class="text-lg font-normal text-gray-600">/month</span>
            </div>
            <p class="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {{ plan.billingCycle }}
            </p>
          </div>

          <div class="space-y-3 mb-6">
            <div v-for="feature in plan.features" :key="feature" class="flex items-start">
              <Icon name="mdi:check-circle" class="text-green-500 mr-2 mt-0.5" />
              <span class="text-sm text-gray-700 dark:text-gray-300">{{ feature }}</span>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Max Students:</span>
              <span class="font-medium">{{ plan.maxStudents || 'Unlimited' }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Max Teachers:</span>
              <span class="font-medium">{{ plan.maxTeachers || 'Unlimited' }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Storage:</span>
              <span class="font-medium">{{ plan.storage }}</span>
            </div>
          </div>

          <div class="mt-6 pt-6 border-t space-y-2">
            <Button variant="outline" @click="editPlan(plan)" class="w-full">
              <Icon name="mdi:pencil" class="mr-2" />
              Edit Plan
            </Button>
            <Button 
              variant="ghost" 
              @click="deletePlan(plan)" 
              class="w-full text-red-600 hover:bg-red-50"
              :disabled="plan.activeSchools > 0"
            >
              <Icon name="mdi:delete" class="mr-2" />
              Delete Plan
            </Button>
          </div>

          <div class="mt-4 text-center text-sm text-gray-600">
            <span>{{ plan.activeSchools }} active schools</span>
          </div>
        </div>
      </Card>
    </div>

    <!-- Usage Statistics -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Plan Distribution</h3>
        </template>
        <div class="space-y-4">
          <div v-for="stat in planStats" :key="stat.plan">
            <div class="flex justify-between mb-1">
              <span class="text-sm font-medium">{{ stat.plan }}</span>
              <span class="text-sm text-gray-600">{{ stat.count }} schools</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div 
                class="bg-primary-600 h-2 rounded-full" 
                :style="{ width: `${stat.percentage}%` }"
              ></div>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Revenue Overview</h3>
        </template>
        <div class="space-y-4">
          <div>
            <p class="text-sm text-gray-600">Monthly Recurring Revenue</p>
            <p class="text-3xl font-bold text-gray-900 dark:text-white">${{ totalMRR.toLocaleString() }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-sm text-gray-600">Annual Revenue</p>
              <p class="text-xl font-semibold">${{ (totalMRR * 12).toLocaleString() }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-600">Avg. Revenue per School</p>
              <p class="text-xl font-semibold">${{ avgRevenuePerSchool }}</p>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- Create/Edit Plan Modal -->
    <Modal v-model:show="showCreateModal" :title="editingPlan ? 'Edit Plan' : 'Create Plan'" size="lg">
      <form @submit.prevent="savePlan" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <Input
            v-model="planForm.name"
            label="Plan Name"
            placeholder="Premium"
            required
          />
          <Input
            v-model.number="planForm.price"
            type="number"
            label="Monthly Price"
            placeholder="299"
            required
          />
          <Textarea
            v-model="planForm.description"
            label="Description"
            placeholder="Perfect for medium-sized schools"
            class="col-span-2"
            required
          />
          <Input
            v-model.number="planForm.maxStudents"
            type="number"
            label="Max Students"
            placeholder="2000"
          />
          <Input
            v-model.number="planForm.maxTeachers"
            type="number"
            label="Max Teachers"
            placeholder="100"
          />
          <Input
            v-model="planForm.storage"
            label="Storage"
            placeholder="100GB"
            required
          />
          <Select
            v-model="planForm.billingCycle"
            label="Billing Cycle"
            :options="[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' }
            ]"
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Features</label>
          <div class="space-y-2">
            <div v-for="(feature, index) in planForm.features" :key="index" class="flex gap-2">
              <Input
                v-model="planForm.features[index]"
                placeholder="Feature description"
                class="flex-1"
              />
              <Button variant="ghost" @click="removePlanFeature(index)">
                <Icon name="mdi:close" />
              </Button>
            </div>
            <Button variant="outline" @click="addPlanFeature" class="w-full">
              <Icon name="mdi:plus" class="mr-2" />
              Add Feature
            </Button>
          </div>
        </div>

        <div class="flex items-center">
          <input
            v-model="planForm.isPopular"
            type="checkbox"
            class="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <label class="ml-2 text-sm text-gray-700">Mark as popular</label>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="showCreateModal = false">Cancel</Button>
          <Button type="submit" variant="primary" :loading="saving">
            {{ editingPlan ? 'Update' : 'Create' }} Plan
          </Button>
        </div>
      </form>
    </Modal>

    <!-- Delete Confirmation Modal -->
    <Modal v-model:show="showDeleteModal" title="Delete Plan" size="sm">
      <p class="text-gray-600">Are you sure you want to delete this plan? This action cannot be undone.</p>
      <div class="flex justify-end space-x-3 mt-6">
        <Button variant="ghost" @click="showDeleteModal = false">Cancel</Button>
        <Button variant="danger" @click="confirmDelete" :loading="deleting">Delete</Button>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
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
  { label: 'Subscriptions', to: '/super-admin/subscriptions' }
]

const loading = ref(false)
const saving = ref(false)
const deleting = ref(false)
const showCreateModal = ref(false)
const showDeleteModal = ref(false)
const editingPlan = ref<any>(null)
const planToDelete = ref<any>(null)

const subscriptionPlans = ref([
  {
    id: 1,
    name: 'Basic',
    description: 'Perfect for small schools',
    price: 99,
    billingCycle: 'Monthly billing',
    maxStudents: 500,
    maxTeachers: 50,
    storage: '50GB',
    features: [
      'Student Management',
      'Teacher Management',
      'Basic Attendance',
      'Fee Collection',
      'Email Support'
    ],
    isPopular: false,
    activeSchools: 15
  },
  {
    id: 2,
    name: 'Premium',
    description: 'For growing schools',
    price: 299,
    billingCycle: 'Monthly billing',
    maxStudents: 2000,
    maxTeachers: 200,
    storage: '200GB',
    features: [
      'Everything in Basic',
      'Advanced Attendance',
      'Exam Management',
      'Parent Portal',
      'SMS Notifications',
      'Priority Support'
    ],
    isPopular: true,
    activeSchools: 42
  },
  {
    id: 3,
    name: 'Enterprise',
    description: 'For large institutions',
    price: 999,
    billingCycle: 'Monthly billing',
    maxStudents: null,
    maxTeachers: null,
    storage: 'Unlimited',
    features: [
      'Everything in Premium',
      'Multi-campus Support',
      'Custom Integrations',
      'API Access',
      'Dedicated Support',
      'Custom Training'
    ],
    isPopular: false,
    activeSchools: 8
  }
])

const planForm = reactive({
  name: '',
  description: '',
  price: 0,
  billingCycle: 'monthly',
  maxStudents: 0,
  maxTeachers: 0,
  storage: '',
  features: [''],
  isPopular: false
})

const planStats = computed(() => {
  const total = subscriptionPlans.value.reduce((sum, plan) => sum + plan.activeSchools, 0)
  return subscriptionPlans.value.map(plan => ({
    plan: plan.name,
    count: plan.activeSchools,
    percentage: total > 0 ? (plan.activeSchools / total) * 100 : 0
  }))
})

const totalMRR = computed(() => {
  return subscriptionPlans.value.reduce((sum, plan) => sum + (plan.price * plan.activeSchools), 0)
})

const avgRevenuePerSchool = computed(() => {
  const totalSchools = subscriptionPlans.value.reduce((sum, plan) => sum + plan.activeSchools, 0)
  return totalSchools > 0 ? Math.round(totalMRR.value / totalSchools) : 0
})

const editPlan = (plan: any) => {
  editingPlan.value = plan
  Object.assign(planForm, {
    name: plan.name,
    description: plan.description,
    price: plan.price,
    billingCycle: 'monthly',
    maxStudents: plan.maxStudents || 0,
    maxTeachers: plan.maxTeachers || 0,
    storage: plan.storage,
    features: [...plan.features],
    isPopular: plan.isPopular
  })
  showCreateModal.value = true
}

const deletePlan = (plan: any) => {
  planToDelete.value = plan
  showDeleteModal.value = true
}

const savePlan = async () => {
  saving.value = true
  try {
    if (editingPlan.value) {
      // Update existing plan
      const index = subscriptionPlans.value.findIndex(p => p.id === editingPlan.value.id)
      if (index !== -1) {
        subscriptionPlans.value[index] = {
          ...editingPlan.value,
          ...planForm
        }
      }
      showSuccess('Plan updated successfully')
    } else {
      // Create new plan
      const newPlan = {
        id: Date.now(),
        ...planForm,
        activeSchools: 0
      }
      subscriptionPlans.value.push(newPlan)
      showSuccess('Plan created successfully')
    }
    showCreateModal.value = false
    resetForm()
  } catch (error) {
    showError('Failed to save plan')
  } finally {
    saving.value = false
  }
}

const confirmDelete = async () => {
  deleting.value = true
  try {
    subscriptionPlans.value = subscriptionPlans.value.filter(p => p.id !== planToDelete.value.id)
    showSuccess('Plan deleted successfully')
    showDeleteModal.value = false
  } catch (error) {
    showError('Failed to delete plan')
  } finally {
    deleting.value = false
  }
}

const addPlanFeature = () => {
  planForm.features.push('')
}

const removePlanFeature = (index: number) => {
  planForm.features.splice(index, 1)
}

const resetForm = () => {
  editingPlan.value = null
  Object.assign(planForm, {
    name: '',
    description: '',
    price: 0,
    billingCycle: 'monthly',
    maxStudents: 0,
    maxTeachers: 0,
    storage: '',
    features: [''],
    isPopular: false
  })
}
</script>