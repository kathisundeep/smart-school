<template>
  <component
    :is="tag"
    :class="buttonClasses"
    :disabled="disabled || loading"
    :to="to"
    @click="handleClick"
  >
    <!-- Loading Spinner -->
    <svg
      v-if="loading"
      class="animate-spin -ml-1 mr-2 h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        class="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        stroke-width="4"
      />
      <path
        class="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>

    <!-- Icon (left) -->
    <component
      v-if="iconLeft && !loading"
      :is="iconLeft"
      :class="[
        'h-4 w-4',
        $slots.default ? 'mr-2' : ''
      ]"
    />

    <!-- Content -->
    <slot />

    <!-- Icon (right) -->
    <component
      v-if="iconRight"
      :is="iconRight"
      :class="[
        'h-4 w-4',
        $slots.default ? 'ml-2' : ''
      ]"
    />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'ghost' | 'outline'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  disabled?: boolean
  loading?: boolean
  rounded?: boolean
  iconLeft?: any
  iconRight?: any
  to?: string
  className?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  disabled: false,
  loading: false,
  rounded: false,
  className: ''
})

const emit = defineEmits<{
  click: [event: Event]
}>()

const tag = computed(() => props.to ? 'NuxtLink' : 'button')

const buttonClasses = computed(() => {
  const baseClasses = [
    'inline-flex items-center justify-center font-medium transition-all duration-200 ease-in-out',
    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-secondary-900',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
    props.className
  ]

  // Size classes
  const sizeClasses = {
    xs: 'px-2.5 py-1.5 text-xs',
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
    xl: 'px-8 py-4 text-lg'
  }

  // Rounded classes
  const roundedClasses = props.rounded ? 'rounded-full' : 'rounded-xl'

  // Variant classes
  const variantClasses = {
    primary: [
      'bg-primary-600 text-white shadow-sm',
      'hover:bg-primary-700 hover:shadow-md',
      'active:bg-primary-800',
      'focus:ring-primary-500'
    ],
    secondary: [
      'bg-secondary-100 text-secondary-900 shadow-sm',
      'hover:bg-secondary-200 hover:shadow-md',
      'active:bg-secondary-300',
      'dark:bg-secondary-800 dark:text-white dark:hover:bg-secondary-700',
      'focus:ring-secondary-500'
    ],
    success: [
      'bg-success-600 text-white shadow-sm',
      'hover:bg-success-700 hover:shadow-md',
      'active:bg-success-800',
      'focus:ring-success-500'
    ],
    warning: [
      'bg-warning-500 text-white shadow-sm',
      'hover:bg-warning-600 hover:shadow-md',
      'active:bg-warning-700',
      'focus:ring-warning-500'
    ],
    danger: [
      'bg-danger-600 text-white shadow-sm',
      'hover:bg-danger-700 hover:shadow-md',
      'active:bg-danger-800',
      'focus:ring-danger-500'
    ],
    ghost: [
      'text-secondary-700 dark:text-secondary-300',
      'hover:bg-secondary-100 hover:text-secondary-900',
      'dark:hover:bg-secondary-800 dark:hover:text-white',
      'focus:ring-secondary-500'
    ],
    outline: [
      'border border-secondary-300 text-secondary-700 bg-white shadow-sm',
      'hover:bg-secondary-50 hover:text-secondary-900 hover:border-secondary-400',
      'dark:bg-secondary-800 dark:text-secondary-300 dark:border-secondary-600',
      'dark:hover:bg-secondary-700 dark:hover:text-white dark:hover:border-secondary-500',
      'focus:ring-secondary-500'
    ]
  }

  return [
    ...baseClasses,
    sizeClasses[props.size],
    roundedClasses,
    ...variantClasses[props.variant]
  ]
})

const handleClick = (event: Event) => {
  if (!props.disabled && !props.loading) {
    emit('click', event)
  }
}
</script>