<template>
  <div class="relative">
    <canvas ref="chartCanvas" />
    
    <!-- Loading State -->
    <div
      v-if="loading"
      class="absolute inset-0 flex items-center justify-center bg-white dark:bg-secondary-800 bg-opacity-75 dark:bg-opacity-75 rounded-lg"
    >
      <div class="flex items-center space-x-2">
        <div class="w-4 h-4 bg-primary-600 rounded-full animate-bounce" style="animation-delay: 0ms" />
        <div class="w-4 h-4 bg-primary-600 rounded-full animate-bounce" style="animation-delay: 150ms" />
        <div class="w-4 h-4 bg-primary-600 rounded-full animate-bounce" style="animation-delay: 300ms" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

interface Dataset {
  label: string
  data: number[]
  borderColor?: string
  backgroundColor?: string
  tension?: number
  fill?: boolean
}

interface Props {
  labels: string[]
  datasets: Dataset[]
  title?: string
  loading?: boolean
  height?: number
  responsive?: boolean
  showGrid?: boolean
  showLegend?: boolean
  smooth?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  height: 300,
  responsive: true,
  showGrid: true,
  showLegend: true,
  smooth: true
})

const chartCanvas = ref<HTMLCanvasElement>()
let chart: ChartJS | null = null

const defaultColors = [
  '#3B82F6', // primary-500
  '#10B981', // emerald-500
  '#F59E0B', // amber-500
  '#EF4444', // red-500
  '#8B5CF6', // violet-500
  '#06B6D4', // cyan-500
  '#F97316', // orange-500
  '#84CC16', // lime-500
]

const createChart = async () => {
  if (!chartCanvas.value || props.loading) return

  await nextTick()

  // Destroy existing chart
  if (chart) {
    chart.destroy()
  }

  const datasets = props.datasets.map((dataset, index) => ({
    ...dataset,
    borderColor: dataset.borderColor || defaultColors[index % defaultColors.length],
    backgroundColor: dataset.backgroundColor || defaultColors[index % defaultColors.length] + '20',
    tension: props.smooth ? 0.4 : 0,
    borderWidth: 2,
    pointRadius: 4,
    pointHoverRadius: 6,
    pointBackgroundColor: dataset.borderColor || defaultColors[index % defaultColors.length],
    pointBorderColor: '#fff',
    pointBorderWidth: 2,
  }))

  const config = {
    type: 'line' as const,
    data: {
      labels: props.labels,
      datasets,
    },
    options: {
      responsive: props.responsive,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: !!props.title,
          text: props.title,
          font: {
            size: 16,
            weight: '600' as const,
          },
          color: '#374151', // secondary-700
        },
        legend: {
          display: props.showLegend,
          position: 'top' as const,
          labels: {
            usePointStyle: true,
            padding: 20,
            color: '#6B7280', // secondary-500
          },
        },
        tooltip: {
          mode: 'index' as const,
          intersect: false,
          backgroundColor: '#1F2937', // secondary-800
          titleColor: '#F9FAFB',
          bodyColor: '#F9FAFB',
          borderColor: '#374151',
          borderWidth: 1,
          cornerRadius: 8,
          titleFont: {
            size: 14,
            weight: '600' as const,
          },
          bodyFont: {
            size: 13,
          },
        },
      },
      scales: {
        x: {
          display: true,
          grid: {
            display: props.showGrid,
            color: '#E5E7EB20',
          },
          border: {
            color: '#E5E7EB',
          },
          ticks: {
            color: '#6B7280',
            font: {
              size: 12,
            },
          },
        },
        y: {
          display: true,
          grid: {
            display: props.showGrid,
            color: '#E5E7EB20',
          },
          border: {
            color: '#E5E7EB',
          },
          ticks: {
            color: '#6B7280',
            font: {
              size: 12,
            },
          },
        },
      },
      interaction: {
        mode: 'nearest' as const,
        axis: 'x' as const,
        intersect: false,
      },
      elements: {
        point: {
          hoverBorderWidth: 3,
        },
      },
      animation: {
        duration: 1000,
        easing: 'easeInOutQuart' as const,
      },
    },
  }

  chart = new ChartJS(chartCanvas.value, config)
}

const updateChart = () => {
  if (chart && !props.loading) {
    chart.data.labels = props.labels
    chart.data.datasets = props.datasets.map((dataset, index) => ({
      ...dataset,
      borderColor: dataset.borderColor || defaultColors[index % defaultColors.length],
      backgroundColor: dataset.backgroundColor || defaultColors[index % defaultColors.length] + '20',
      tension: props.smooth ? 0.4 : 0,
    }))
    chart.update('active')
  }
}

onMounted(() => {
  createChart()
})

onBeforeUnmount(() => {
  if (chart) {
    chart.destroy()
  }
})

watch(
  () => [props.labels, props.datasets, props.loading],
  () => {
    if (props.loading) return
    nextTick(() => {
      if (chart) {
        updateChart()
      } else {
        createChart()
      }
    })
  },
  { deep: true }
)

defineExpose({
  chart
})
</script>