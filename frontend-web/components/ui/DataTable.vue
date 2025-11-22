<template>
  <div class="space-y-4">
    <!-- Header with Search and Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <!-- Search -->
      <div class="relative max-w-xs">
        <MagnifyingGlassIcon class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-400" />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search..."
          class="form-input w-full pl-9 pr-4 py-2 text-sm border-secondary-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-secondary-800 dark:border-secondary-700 dark:text-white"
          @input="handleSearch"
        />
      </div>

      <!-- Actions -->
      <div v-if="$slots.actions" class="flex items-center gap-2">
        <slot name="actions" />
      </div>
    </div>

    <!-- Table Container -->
    <Card class="overflow-hidden p-0">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-secondary-200 dark:divide-secondary-700">
          <!-- Header -->
          <thead class="bg-secondary-50 dark:bg-secondary-800">
            <tr>
              <!-- Select All Checkbox -->
              <th
                v-if="selectable"
                class="px-6 py-3 text-left"
              >
                <input
                  type="checkbox"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  class="form-checkbox h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                  @change="toggleSelectAll"
                />
              </th>

              <!-- Column Headers -->
              <th
                v-for="column in columns"
                :key="column.key"
                :class="[
                  'px-6 py-3 text-xs font-medium text-secondary-500 dark:text-secondary-400 uppercase tracking-wider',
                  column.sortable ? 'cursor-pointer hover:text-secondary-700 dark:hover:text-secondary-300' : '',
                  column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'
                ]"
                @click="column.sortable && handleSort(column.key)"
              >
                <div class="flex items-center gap-1">
                  <span>{{ column.label }}</span>
                  <div
                    v-if="column.sortable"
                    class="flex flex-col"
                  >
                    <ChevronUpIcon
                      :class="[
                        'h-3 w-3 transition-colors',
                        sortKey === column.key && sortOrder === 'asc' 
                          ? 'text-primary-600' 
                          : 'text-secondary-400'
                      ]"
                    />
                    <ChevronDownIcon
                      :class="[
                        'h-3 w-3 -mt-1 transition-colors',
                        sortKey === column.key && sortOrder === 'desc' 
                          ? 'text-primary-600' 
                          : 'text-secondary-400'
                      ]"
                    />
                  </div>
                </div>
              </th>

              <!-- Actions Column -->
              <th
                v-if="$slots.rowActions"
                class="px-6 py-3 text-right text-xs font-medium text-secondary-500 dark:text-secondary-400 uppercase tracking-wider"
              >
                Actions
              </th>
            </tr>
          </thead>

          <!-- Body -->
          <tbody class="bg-white dark:bg-secondary-900 divide-y divide-secondary-200 dark:divide-secondary-700">
            <tr
              v-for="(item, index) in paginatedData"
              :key="getRowKey(item, index)"
              :class="[
                'hover:bg-secondary-50 dark:hover:bg-secondary-800 transition-colors',
                selectedRows.includes(getRowKey(item, index)) && 'bg-primary-50 dark:bg-primary-900/20'
              ]"
            >
              <!-- Select Checkbox -->
              <td v-if="selectable" class="px-6 py-4">
                <input
                  type="checkbox"
                  :checked="selectedRows.includes(getRowKey(item, index))"
                  class="form-checkbox h-4 w-4 text-primary-600 rounded focus:ring-primary-500"
                  @change="toggleRowSelection(getRowKey(item, index))"
                />
              </td>

              <!-- Data Cells -->
              <td
                v-for="column in columns"
                :key="column.key"
                :class="[
                  'px-6 py-4 text-sm text-secondary-900 dark:text-white',
                  column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : ''
                ]"
              >
                <slot
                  :name="`cell-${column.key}`"
                  :item="item"
                  :value="getValue(item, column.key)"
                  :index="index"
                >
                  {{ getValue(item, column.key) }}
                </slot>
              </td>

              <!-- Actions -->
              <td
                v-if="$slots.rowActions"
                class="px-6 py-4 text-right text-sm font-medium"
              >
                <slot
                  name="rowActions"
                  :item="item"
                  :index="index"
                />
              </td>
            </tr>

            <!-- Empty State -->
            <tr v-if="paginatedData.length === 0">
              <td
                :colspan="columnCount"
                class="px-6 py-12 text-center text-secondary-500 dark:text-secondary-400"
              >
                <slot name="empty">
                  <div class="flex flex-col items-center">
                    <InboxIcon class="h-12 w-12 text-secondary-300 dark:text-secondary-600 mb-4" />
                    <p class="text-lg font-medium mb-1">No data found</p>
                    <p class="text-sm">{{ searchQuery ? 'Try adjusting your search' : 'Get started by adding some data' }}</p>
                  </div>
                </slot>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="pagination && filteredData.length > pageSize"
        class="flex items-center justify-between px-6 py-4 border-t border-secondary-200 dark:border-secondary-700"
      >
        <div class="text-sm text-secondary-700 dark:text-secondary-300">
          Showing {{ ((currentPage - 1) * pageSize) + 1 }} to {{ Math.min(currentPage * pageSize, filteredData.length) }} of {{ filteredData.length }} results
        </div>

        <div class="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            :disabled="currentPage === 1"
            @click="previousPage"
          >
            <ChevronLeftIcon class="h-4 w-4" />
            Previous
          </Button>

          <div class="flex items-center gap-1">
            <button
              v-for="page in visiblePages"
              :key="page"
              :class="[
                'px-3 py-1 text-sm rounded-lg transition-colors',
                page === currentPage
                  ? 'bg-primary-600 text-white'
                  : 'text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-800'
              ]"
              @click="goToPage(page)"
            >
              {{ page }}
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            :disabled="currentPage === totalPages"
            @click="nextPage"
          >
            Next
            <ChevronRightIcon class="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  MagnifyingGlassIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InboxIcon
} from '@heroicons/vue/24/outline'

interface Column {
  key: string
  label: string
  sortable?: boolean
  align?: 'left' | 'center' | 'right'
}

interface Props {
  data: any[]
  columns: Column[]
  loading?: boolean
  selectable?: boolean
  pagination?: boolean
  pageSize?: number
  searchable?: boolean
  sortable?: boolean
  rowKey?: string | ((item: any) => string)
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  selectable: false,
  pagination: true,
  pageSize: 10,
  searchable: true,
  sortable: true,
  rowKey: 'id'
})

const emit = defineEmits<{
  'selection-change': [selectedRows: string[]]
  'row-click': [item: any, index: number]
}>()

// Reactive state
const searchQuery = ref('')
const sortKey = ref('')
const sortOrder = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const selectedRows = ref<string[]>([])

// Computed properties
const filteredData = computed(() => {
  let result = [...props.data]

  // Apply search
  if (searchQuery.value && props.searchable) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(item => 
      props.columns.some(column => 
        String(getValue(item, column.key)).toLowerCase().includes(query)
      )
    )
  }

  // Apply sorting
  if (sortKey.value && props.sortable) {
    result.sort((a, b) => {
      const aVal = getValue(a, sortKey.value)
      const bVal = getValue(b, sortKey.value)
      
      let comparison = 0
      if (aVal > bVal) comparison = 1
      else if (aVal < bVal) comparison = -1
      
      return sortOrder.value === 'desc' ? -comparison : comparison
    })
  }

  return result
})

const paginatedData = computed(() => {
  if (!props.pagination) return filteredData.value
  
  const start = (currentPage.value - 1) * props.pageSize
  const end = start + props.pageSize
  return filteredData.value.slice(start, end)
})

const totalPages = computed(() => 
  Math.ceil(filteredData.value.length / props.pageSize)
)

const visiblePages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  const delta = 2

  let range = []
  for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
    range.push(i)
  }

  if (current - delta > 2) {
    range.unshift('...')
  }
  if (current + delta < total - 1) {
    range.push('...')
  }

  range.unshift(1)
  if (total > 1) {
    range.push(total)
  }

  return range.filter((item, index, array) => array.indexOf(item) === index)
})

const columnCount = computed(() => {
  let count = props.columns.length
  if (props.selectable) count++
  if (props.$slots.rowActions) count++
  return count
})

const allSelected = computed(() => 
  paginatedData.value.length > 0 && selectedRows.value.length === paginatedData.value.length
)

const someSelected = computed(() => 
  selectedRows.value.length > 0 && selectedRows.value.length < paginatedData.value.length
)

// Methods
const getValue = (item: any, key: string) => {
  return key.split('.').reduce((obj, k) => obj?.[k], item)
}

const getRowKey = (item: any, index: number) => {
  if (typeof props.rowKey === 'function') {
    return props.rowKey(item)
  }
  return String(getValue(item, props.rowKey) ?? index)
}

const handleSearch = () => {
  currentPage.value = 1
}

const handleSort = (key: string) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortOrder.value = 'asc'
  }
}

const toggleSelectAll = () => {
  if (allSelected.value) {
    selectedRows.value = []
  } else {
    selectedRows.value = paginatedData.value.map((item, index) => getRowKey(item, index))
  }
  emit('selection-change', selectedRows.value)
}

const toggleRowSelection = (rowKey: string) => {
  const index = selectedRows.value.indexOf(rowKey)
  if (index > -1) {
    selectedRows.value.splice(index, 1)
  } else {
    selectedRows.value.push(rowKey)
  }
  emit('selection-change', selectedRows.value)
}

const previousPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
  }
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
  }
}

const goToPage = (page: number) => {
  currentPage.value = page
}

// Watch for data changes to reset pagination
watch(() => props.data, () => {
  currentPage.value = 1
  selectedRows.value = []
})

// Watch search to reset pagination
watch(searchQuery, () => {
  currentPage.value = 1
})
</script>