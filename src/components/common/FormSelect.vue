<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import Icon from '../common/Icon.vue';

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: ''
  },
  options: {
    type: Array,
    default: () => []
  },
  placeholder: {
    type: String,
    default: '请选择'
  }
});

const emit = defineEmits(['update:modelValue']);

const open = ref(false);
const rootEl = ref(null);

const selectedLabel = computed(() => {
  const option = props.options.find((item) => item.value === props.modelValue);
  return option?.label ?? props.placeholder;
});

function toggle() {
  open.value = !open.value;
}

function select(value) {
  if (value !== props.modelValue) {
    emit('update:modelValue', value);
  }
  open.value = false;
}

function closeOnOutsideClick(event) {
  if (!rootEl.value?.contains(event.target)) {
    open.value = false;
  }
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick));
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOnOutsideClick));
</script>

<template>
  <div ref="rootEl" class="filter-popover form-select">
    <button
      class="filter-chip-button"
      :class="{ open }"
      type="button"
      @click="toggle"
    >
      <span class="filter-chip-label">{{ selectedLabel }}</span>
      <Icon class="filter-chevron" name="arrow-down" :size="14" />
    </button>

    <div v-if="open" class="filter-options-panel form-select-panel">
      <button
        v-for="option in options"
        :key="String(option.value)"
        class="filter-option-row"
        :class="{ selected: modelValue === option.value }"
        type="button"
        @click="select(option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </div>
</template>
