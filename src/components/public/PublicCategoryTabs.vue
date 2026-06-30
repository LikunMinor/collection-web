<script setup>
defineProps({
  categories: {
    type: Array,
    required: true
  },
  selectedCategoryId: {
    type: String,
    default: null
  }
});

defineEmits(['select']);
</script>

<template>
  <aside class="public-categories">
    <button
      v-for="category in categories"
      :key="category.id"
      class="category-tab"
      :class="{ active: category.id === selectedCategoryId }"
      type="button"
      @click="$emit('select', category.id)"
    >
      {{ category.name }}
      <span v-if="category.isDefault">默认</span>
    </button>
  </aside>
</template>
