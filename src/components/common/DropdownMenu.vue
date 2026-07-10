<script setup>
import Icon from './Icon.vue';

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
      <Icon name="more" :size="18" />
    </button>
    <div v-if="open" class="dropdown-menu">
      <slot />
    </div>
  </div>
</template>
