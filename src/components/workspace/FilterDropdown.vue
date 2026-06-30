<script setup>
defineProps({
  buttonText: {
    type: String,
    required: true
  },
  open: {
    type: Boolean,
    default: false
  }
});

defineEmits(['toggle']);
</script>

<template>
  <div class="filter-popover">
    <button
      class="filter-chip-button"
      :class="{ open }"
      type="button"
      @click="$emit('toggle')"
    >
      <span class="filter-chip-label">{{ buttonText }}</span>
      <svg class="filter-chevron" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
          clip-rule="evenodd"
        />
      </svg>
    </button>

    <div v-if="open" class="filter-options-panel">
      <slot />
    </div>
  </div>
</template>
