<template>
  <div class="flex items-center justify-between">
    <div class="text-sm text-gray-700">
      Showing page {{ currentPage }} of {{ totalPages }}
    </div>
    <nav class="flex items-center space-x-2">
      <button
        @click="$emit('change', currentPage - 1)"
        :disabled="currentPage === 1"
        class="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Icon name="mdi:chevron-left" />
      </button>
      
      <template v-for="page in displayPages" :key="page">
        <button
          v-if="page !== '...'"
          @click="$emit('change', page)"
          :class="[
            'px-3 py-1 text-sm border rounded',
            page === currentPage 
              ? 'bg-blue-600 text-white border-blue-600' 
              : 'hover:bg-gray-50'
          ]"
        >
          {{ page }}
        </button>
        <span v-else class="px-2">...</span>
      </template>
      
      <button
        @click="$emit('change', currentPage + 1)"
        :disabled="currentPage === totalPages"
        class="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Icon name="mdi:chevron-right" />
      </button>
    </nav>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: {
    type: Number,
    required: true
  },
  totalPages: {
    type: Number,
    required: true
  },
  maxVisible: {
    type: Number,
    default: 7
  }
})

defineEmits(['change'])

const displayPages = computed(() => {
  const pages = []
  const half = Math.floor(props.maxVisible / 2)
  
  let start = Math.max(1, props.currentPage - half)
  let end = Math.min(props.totalPages, props.currentPage + half)
  
  if (props.currentPage - half < 1) {
    end = Math.min(props.totalPages, end + (half - props.currentPage + 1))
  }
  
  if (props.currentPage + half > props.totalPages) {
    start = Math.max(1, start - (props.currentPage + half - props.totalPages))
  }
  
  if (start > 1) {
    pages.push(1)
    if (start > 2) pages.push('...')
  }
  
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  
  if (end < props.totalPages) {
    if (end < props.totalPages - 1) pages.push('...')
    pages.push(props.totalPages)
  }
  
  return pages
})
</script>