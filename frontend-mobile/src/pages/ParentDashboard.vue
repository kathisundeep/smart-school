<template>
  <q-page class="q-pa-md">
    <div class="row items-center q-mb-lg">
      <q-avatar size="56px" v-if="branding?.logo" class="q-mr-md">
        <img :src="branding.logo" />
      </q-avatar>
      <div>
        <div class="text-h5">{{ branding?.name || 'Smart School' }}</div>
        <div class="text-caption text-grey">Parent Dashboard</div>
      </div>
    </div>

    <q-card class="q-mb-md" v-if="children.length > 0">
      <q-card-section>
        <div class="text-h6">My Children</div>
      </q-card-section>
      <q-separator />
      <q-list>
        <q-item v-for="child in children" :key="child.id" clickable @click="selectedChild = child">
          <q-item-section avatar>
            <q-avatar color="primary" text-color="white">
              {{ child.firstName.charAt(0) }}{{ child.lastName.charAt(0) }}
            </q-avatar>
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ child.firstName }} {{ child.lastName }}</q-item-label>
            <q-item-label caption>Class {{ child.class }} - Section {{ child.section }}</q-item-label>
            <q-item-label caption>Roll No: {{ child.rollNumber }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-icon name="chevron_right" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-card>

    <div v-if="selectedChild" class="q-mt-md">
      <q-card>
        <q-card-section>
          <div class="text-h6">Fee Details - {{ selectedChild.firstName }}</div>
          <q-btn 
            flat 
            dense 
            icon="refresh" 
            @click="loadChildFees" 
            :loading="loading"
            class="float-right"
          />
        </q-card-section>
        <q-separator />
        <q-card-section v-if="feeDetails">
          <div class="row q-col-gutter-md">
            <div class="col-4">
              <div class="text-caption text-grey">Total Fees</div>
              <div class="text-h6">₹{{ feeDetails.totalFees }}</div>
            </div>
            <div class="col-4">
              <div class="text-caption text-grey">Paid</div>
              <div class="text-h6 text-positive">₹{{ feeDetails.paidFees }}</div>
            </div>
            <div class="col-4">
              <div class="text-caption text-grey">Pending</div>
              <div class="text-h6 text-negative">₹{{ feeDetails.pendingFees }}</div>
            </div>
          </div>
        </q-card-section>
        <q-separator v-if="feeDetails?.transactions?.length" />
        <q-list v-if="feeDetails?.transactions?.length">
          <q-item v-for="transaction in feeDetails.transactions" :key="transaction.id">
            <q-item-section>
              <q-item-label>{{ transaction.description }}</q-item-label>
              <q-item-label caption>{{ formatDate(transaction.date) }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-chip 
                :color="transaction.status === 'paid' ? 'positive' : transaction.status === 'overdue' ? 'negative' : 'warning'" 
                text-color="white"
              >
                ₹{{ transaction.amount }}
              </q-chip>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </div>

    <q-inner-loading :showing="loading">
      <q-spinner-oval size="50px" color="primary" />
    </q-inner-loading>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { ParentService, UserService } from '@shared/api'
import { storage, STORAGE_KEYS } from '@shared/utils'

const $q = useQuasar()

const branding = ref({})
const children = ref([])
const selectedChild = ref(null)
const feeDetails = ref(null)
const loading = ref(false)

onMounted(async () => {
  await loadBranding()
  await loadChildren()
})

async function loadBranding() {
  try {
    const cachedBranding = await storage.getItem(STORAGE_KEYS.SCHOOL_BRANDING)
    if (cachedBranding) {
      branding.value = JSON.parse(cachedBranding)
    }
    
    const data = await UserService.getSchoolBranding()
    branding.value = data
    await storage.setItem(STORAGE_KEYS.SCHOOL_BRANDING, JSON.stringify(data))
  } catch (error) {
    console.error('Failed to load branding:', error)
  }
}

async function loadChildren() {
  try {
    loading.value = true
    children.value = await ParentService.getChildren()
    if (children.value.length > 0) {
      selectedChild.value = children.value[0]
      await loadChildFees()
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: 'Failed to load children data'
    })
  } finally {
    loading.value = false
  }
}

async function loadChildFees() {
  if (!selectedChild.value) return
  
  try {
    loading.value = true
    feeDetails.value = await ParentService.getChildFees(selectedChild.value.id)
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: 'Failed to load fee details'
    })
  } finally {
    loading.value = false
  }
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}
</script>
