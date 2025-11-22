<template>
  <div>
    <label v-if="label" :class="labelClasses">
      {{ label }}
    </label>
    <div class="relative mt-2">
      <select
        v-model="internalValue"
        :class="selectClasses"
        :disabled="disabled"
        :required="required"
        @change="handleChange"
      >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <option
          v-for="option in options"
          :key="getOptionValue(option)"
          :value="getOptionValue(option)"
        >
          {{ getOptionLabel(option) }}
        </option>
      </select>
      <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
        <Icon name="heroicons:chevron-up-down" class="h-5 w-5 text-secondary-400" aria-hidden="true" />
      </div>
    </div>
    <p v-if="hint && !error" class="mt-2 text-sm text-secondary-500 dark:text-secondary-400">{{ hint }}</p>
    <p v-if="error" class="mt-2 text-sm text-danger-600 dark:text-danger-400">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface Props {
  modelValue?: any
  options: any[]
  label?: string
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
  required?: boolean
  labelKey?: string
  valueKey?: string
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  required: false,
  labelKey: 'label',
  valueKey: 'value'
})

const emit = defineEmits<{
  'update:modelValue': [value: any]
  'change': [value: any]
}>()

const internalValue = ref(props.modelValue)

watch(() => props.modelValue, (newValue) => {
  internalValue.value = newValue
})

const handleChange = () => {
  emit('update:modelValue', internalValue.value)
  emit('change', internalValue.value)
}

const getOptionLabel = (option: any) => {
  if (typeof option === 'string') return option
  return option[props.labelKey]
}

const getOptionValue = (option: any) => {
  if (typeof option === 'string') return option
  return option[props.valueKey]
}

const labelClasses = computed(() => [
  'block text-sm font-medium text-secondary-700 dark:text-secondary-300',
  props.required && 'required'
])

const selectClasses = computed(() => [
  'block w-full rounded-xl border-0 py-2.5 pl-4 pr-10 text-sm shadow-sm ring-1 ring-inset appearance-none',
  'focus:ring-2 focus:ring-inset transition-colors duration-200',
  props.error
    ? 'ring-danger-300 text-danger-900 placeholder:text-danger-300 focus:ring-danger-500 dark:ring-danger-600 dark:text-danger-400'
    : 'ring-secondary-300 text-secondary-900 placeholder:text-secondary-400 focus:ring-primary-600 dark:bg-secondary-800 dark:ring-secondary-700 dark:text-white dark:placeholder:text-secondary-500 dark:focus:ring-primary-500',
  props.disabled && 'opacity-50 cursor-not-allowed bg-secondary-50 dark:bg-secondary-900'
])
</script>