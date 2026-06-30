<script setup>
import { ref } from 'vue';

import { createBookmark } from '../../api/bookmarks.js';

const emit = defineEmits(['created', 'error']);
const url = ref('');
const submitting = ref(false);

async function submit() {
  submitting.value = true;
  try {
    await createBookmark(url.value);
    url.value = '';
    emit('created', '已收藏并开始处理');
  } catch (error) {
    emit('error', error.message);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <form class="capture-card" @submit.prevent="submit">
    <p class="eyebrow">新增收藏</p>
    <h2>粘贴文章链接</h2>
    <input v-model="url" type="url" placeholder="https://example.com/article" required />
    <button class="primary-button full-width" type="submit" :disabled="submitting">
      {{ submitting ? '处理中' : '收藏并总结' }}
    </button>
    <p class="muted">新收藏默认私有，确认适合分享后再改为公开。</p>
  </form>
</template>
