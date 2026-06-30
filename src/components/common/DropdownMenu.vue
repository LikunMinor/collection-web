<script setup>
defineProps({
  open: {
    type: Boolean,
    default: false
  }
});

defineEmits(['toggle']);
</script>

<template>
  <div class="menu-wrap">
    <button class="dots-button" type="button" aria-label="更多操作" @click="$emit('toggle')">
      <span>...</span>
    </button>
    <div v-if="open" class="dropdown-menu">
      <slot />
    </div>
  </div>
</template>
