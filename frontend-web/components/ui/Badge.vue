<template>
  <span :class="badgeClasses">
    <component
      v-if="icon"
      :is="icon"
      class="h-3 w-3 mr-1.5"
    />
    
    <slot />
    
    <button
      v-if="closable"
      class="ml-1.5 inline-flex h-3 w-3 items-center justify-center rounded-full hover:bg-black hover:bg-opacity-20 focus:bg-black focus:bg-opacity-20 focus:outline-none"
      @click="$emit('close')"
    >
      <svg class="h-2 w-2" stroke="currentColor" fill="none" viewBox="0 0 8 8">
        <path stroke-linecap="round" stroke-width="1.5" d="m1 1 6 6m0-6L1 7" />
      </svg>
    </button>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  rounded?: boolean
  closable?: boolean
  icon?: any
  className?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'sm',
  rounded: false,
  closable: false,
  className: ''
})

defineEmits<{
  close: []
}>()

const badgeClasses = computed(() => {
  const baseClasses = [
    'inline-flex items-center font-medium transition-all duration-200',
    props.className
  ]

  // Size classes
  const sizeClasses = {
    xs: 'px-2 py-0.5 text-xs',
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  }

  // Rounded classes
  const roundedClasses = props.rounded ? 'rounded-full' : 'rounded-lg'

  // Variant classes
  const variantClasses = {
    primary: 'bg-primary-100 text-primary-800 dark:bg-primary-800 dark:text-primary-100',
    secondary: 'bg-secondary-100 text-secondary-800 dark:bg-secondary-800 dark:text-secondary-100',
    success: 'bg-success-100 text-success-800 dark:bg-success-800 dark:text-success-100',
    warning: 'bg-warning-100 text-warning-800 dark:bg-warning-800 dark:text-warning-100',
    danger: 'bg-danger-100 text-danger-800 dark:bg-danger-800 dark:text-danger-100',
    info: 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100'
  }

  return [
    ...baseClasses,
    sizeClasses[props.size],
    roundedClasses,
    variantClasses[props.variant]
  ]
})
</script>