<script setup>
import Icon from '../common/Icon.vue';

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
      <Icon class="filter-chevron" name="arrow-down" :size="14" />
    </button>

    <div v-if="open" class="filter-options-panel">
      <slot />
    </div>
  </div>
</template>
