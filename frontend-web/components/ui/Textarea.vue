<template>
  <div>
    <label v-if="label" :class="labelClasses">
      {{ label }}
    </label>
    <div class="relative mt-2">
      <textarea
        v-model="internalValue"
        :class="textareaClasses"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :rows="rows"
        :maxlength="maxlength"
        @input="handleInput"
        @blur="emit('blur')"
        @focus="emit('focus')"
      />
      <div v-if="maxlength" class="absolute bottom-2 right-2 text-xs text-secondary-400 dark:text-secondary-500">
        {{ internalValue.length }} / {{ maxlength }}
      </div>
    </div>
    <p v-if="hint && !error" class="mt-2 text-sm text-secondary-500 dark:text-secondary-400">{{ hint }}</p>
    <p v-if="error" class="mt-2 text-sm text-danger-600 dark:text-danger-400">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface Props {
  modelValue?: string
  label?: string
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
  required?: boolean
  rows?: number
  maxlength?: number
  autoResize?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  disabled: false,
  required: false,
  rows: 3,
  autoResize: false
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'input': [value: string]
  'blur': []
  'focus': []
}>()

const internalValue = ref(props.modelValue)

watch(() => props.modelValue, (newValue) => {
  internalValue.value = newValue
})

const handleInput = () => {
  emit('update:modelValue', internalValue.value)
  emit('input', internalValue.value)
}

const labelClasses = computed(() => [
  'block text-sm font-medium text-secondary-700 dark:text-secondary-300',
  props.required && 'required'
])

const textareaClasses = computed(() => [
  'block w-full rounded-xl border-0 px-4 py-2.5 text-sm shadow-sm ring-1 ring-inset resize-none',
  'focus:ring-2 focus:ring-inset transition-colors duration-200',
  props.error
    ? 'ring-danger-300 text-danger-900 placeholder:text-danger-300 focus:ring-danger-500 dark:ring-danger-600 dark:text-danger-400'
    : 'ring-secondary-300 text-secondary-900 placeholder:text-secondary-400 focus:ring-primary-600 dark:bg-secondary-800 dark:ring-secondary-700 dark:text-white dark:placeholder:text-secondary-500 dark:focus:ring-primary-500',
  props.disabled && 'opacity-50 cursor-not-allowed bg-secondary-50 dark:bg-secondary-900',
  props.maxlength && 'pr-16'
])
</script>