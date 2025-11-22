<template>
  <div class="w-full">
    <div class="border-b border-secondary-200 dark:border-secondary-700">
      <nav class="-mb-px flex space-x-8" aria-label="Tabs">
        <button
          v-for="(tab, index) in tabs"
          :key="index"
          @click="emit('update:modelValue', index)"
          :class="tabClasses(index)"
        >
          <Icon v-if="tab.icon" :name="tab.icon" class="mr-2 h-4 w-4" />
          {{ tab.name }}
          <Badge v-if="tab.badge" :variant="tab.badgeVariant || 'primary'" size="xs" class="ml-2">
            {{ tab.badge }}
          </Badge>
        </button>
      </nav>
    </div>
    <div class="mt-4">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Tab {
  name: string
  icon?: string
  badge?: string | number
  badgeVariant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
}

interface Props {
  tabs: Tab[]
  modelValue: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const tabClasses = (index: number) => computed(() => [
  'group inline-flex items-center px-1 py-4 border-b-2 font-medium text-sm transition-colors',
  props.modelValue === index
    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
    : 'border-transparent text-secondary-500 hover:border-secondary-300 hover:text-secondary-700 dark:text-secondary-400 dark:hover:text-secondary-300'
])
</script>