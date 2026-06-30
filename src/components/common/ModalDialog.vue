<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  open: {
    type: Boolean,
    default: false
  },
  size: {
    type: String,
    default: 'normal'
  }
});

defineEmits(['close']);
</script>

<template>
  <div v-if="open" class="modal-backdrop">
    <section class="modal" :class="`modal-${size}`">
      <button class="icon-button modal-close" type="button" aria-label="关闭" @click="$emit('close')">
        X
      </button>
      <h2>{{ title }}</h2>
      <slot />
    </section>
  </div>
</template>
