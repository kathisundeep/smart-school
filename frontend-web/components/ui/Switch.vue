<template>
  <button
    :class="switchClasses"
    @click="toggle"
    :disabled="disabled"
    role="switch"
    :aria-checked="modelValue"
  >
    <span class="sr-only">{{ label }}</span>
    <span
      :class="toggleClasses"
      aria-hidden="true"
    >
      <Icon v-if="modelValue && showIcon" name="heroicons:check" class="h-3 w-3 text-white" />
      <Icon v-else-if="!modelValue && showIcon" name="heroicons:x-mark" class="h-3 w-3 text-secondary-400" />
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  modelValue?: boolean
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  showIcon?: boolean
  label?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  disabled: false,
  size: 'md',
  showIcon: false,
  label: 'Toggle'
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const toggle = () => {
  if (!props.disabled) {
    emit('update:modelValue', !props.modelValue)
  }
}

const sizes = {
  sm: {
    switch: 'w-9 h-5',
    toggle: 'h-4 w-4',
    translate: 'translate-x-4'
  },
  md: {
    switch: 'w-11 h-6',
    toggle: 'h-5 w-5',
    translate: 'translate-x-5'
  },
  lg: {
    switch: 'w-14 h-7',
    toggle: 'h-6 w-6',
    translate: 'translate-x-7'
  }
}

const switchClasses = computed(() => [
  'relative inline-flex flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-600 focus:ring-offset-2',
  sizes[props.size].switch,
  props.modelValue ? 'bg-primary-600' : 'bg-secondary-200 dark:bg-secondary-700',
  props.disabled ? 'opacity-50 cursor-not-allowed' : ''
])

const toggleClasses = computed(() => [
  'pointer-events-none inline-block transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out flex items-center justify-center',
  sizes[props.size].toggle,
  props.modelValue ? sizes[props.size].translate : 'translate-x-0'
])
</script>