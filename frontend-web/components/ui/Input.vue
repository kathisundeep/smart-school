<template>
  <div :class="wrapperClass">
    <!-- Label -->
    <label
      v-if="label"
      :for="inputId"
      class="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-2"
    >
      {{ label }}
      <span v-if="required" class="text-danger-500 ml-1">*</span>
    </label>

    <!-- Input Container -->
    <div class="relative">
      <!-- Left Icon -->
      <div
        v-if="iconLeft"
        class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
      >
        <component
          :is="iconLeft"
          class="h-5 w-5 text-secondary-400"
        />
      </div>

      <!-- Input Field -->
      <input
        :id="inputId"
        ref="inputRef"
        :type="inputType"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :class="inputClasses"
        v-bind="$attrs"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
      />

      <!-- Right Icon/Action -->
      <div
        v-if="iconRight || type === 'password' || clearable"
        class="absolute inset-y-0 right-0 pr-3 flex items-center"
      >
        <!-- Clear Button -->
        <button
          v-if="clearable && modelValue"
          type="button"
          class="text-secondary-400 hover:text-secondary-600 focus:text-secondary-600 transition-colors"
          @click="clearInput"
        >
          <XMarkIcon class="h-5 w-5" />
        </button>

        <!-- Password Toggle -->
        <button
          v-else-if="type === 'password'"
          type="button"
          class="text-secondary-400 hover:text-secondary-600 focus:text-secondary-600 transition-colors"
          @click="togglePasswordVisibility"
        >
          <EyeIcon v-if="showPassword" class="h-5 w-5" />
          <EyeSlashIcon v-else class="h-5 w-5" />
        </button>

        <!-- Right Icon -->
        <component
          v-else-if="iconRight"
          :is="iconRight"
          class="h-5 w-5 text-secondary-400"
        />
      </div>
    </div>

    <!-- Helper Text -->
    <p
      v-if="error || hint"
      :class="[
        'mt-2 text-sm',
        error ? 'text-danger-600 dark:text-danger-400' : 'text-secondary-500 dark:text-secondary-400'
      ]"
    >
      {{ error || hint }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, useAttrs } from 'vue'
import { EyeIcon, EyeSlashIcon, XMarkIcon } from '@heroicons/vue/24/outline'

interface Props {
  modelValue?: string | number
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search'
  label?: string
  placeholder?: string
  hint?: string
  error?: string
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  clearable?: boolean
  iconLeft?: any
  iconRight?: any
  className?: string
  wrapperClass?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  size: 'md',
  disabled: false,
  readonly: false,
  required: false,
  clearable: false,
  className: '',
  wrapperClass: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const attrs = useAttrs()

const inputRef = ref<HTMLInputElement>()
const showPassword = ref(false)
const isFocused = ref(false)

const inputId = computed(() => 
  attrs.id as string || `input-${Math.random().toString(36).substr(2, 9)}`
)

const inputType = computed(() => {
  if (props.type === 'password') {
    return showPassword.value ? 'text' : 'password'
  }
  return props.type
})

const inputClasses = computed(() => {
  const baseClasses = [
    'form-input block w-full rounded-xl border-0 shadow-sm ring-1 ring-inset transition-all duration-200',
    'placeholder:text-secondary-400',
    'focus:ring-2 focus:ring-inset focus:ring-primary-600',
    'disabled:bg-secondary-50 disabled:text-secondary-500 disabled:cursor-not-allowed',
    'dark:bg-secondary-800 dark:text-white dark:ring-secondary-700',
    'dark:placeholder:text-secondary-500',
    'dark:focus:ring-primary-500',
    'dark:disabled:bg-secondary-900 dark:disabled:text-secondary-600',
    props.className
  ]

  // Size classes
  const sizeClasses = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-4 py-3 text-base'
  }

  // Icon padding adjustments
  const iconClasses = {
    left: props.iconLeft ? 'pl-10' : '',
    right: (props.iconRight || props.type === 'password' || props.clearable) ? 'pr-10' : ''
  }

  // State classes
  const stateClasses = props.error 
    ? 'ring-danger-500 focus:ring-danger-500 dark:ring-danger-400 dark:focus:ring-danger-400'
    : 'ring-secondary-300 dark:ring-secondary-600'

  return [
    ...baseClasses,
    sizeClasses[props.size],
    iconClasses.left,
    iconClasses.right,
    stateClasses
  ]
})

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}

const handleFocus = (event: FocusEvent) => {
  isFocused.value = true
  emit('focus', event)
}

const handleBlur = (event: FocusEvent) => {
  isFocused.value = false
  emit('blur', event)
}

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const clearInput = () => {
  emit('update:modelValue', '')
  inputRef.value?.focus()
}

const focus = () => {
  inputRef.value?.focus()
}

defineExpose({
  focus,
  inputRef
})
</script>