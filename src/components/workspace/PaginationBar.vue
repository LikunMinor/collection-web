<script setup>
defineProps({
  page: {
    type: Number,
    required: true
  },
  totalPages: {
    type: Number,
    required: true
  },
  total: {
    type: Number,
    required: true
  }
});

defineEmits(['change']);
</script>

<template>
  <nav class="pagination-bar" aria-label="分页">
    <span>共 {{ total }} 条</span>
    <div>
      <button class="ghost-button" type="button" :disabled="page <= 1" @click="$emit('change', page - 1)">
        上一页
      </button>
      <strong>{{ page }} / {{ totalPages || 1 }}</strong>
      <button
        class="ghost-button"
        type="button"
        :disabled="page >= totalPages"
        @click="$emit('change', page + 1)"
      >
        下一页
      </button>
    </div>
  </nav>
</template>
