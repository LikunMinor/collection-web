<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { collectBookmark } from '../../api/bookmarks.js';
import { sessionStore } from '../../stores/sessionStore.js';

const props = defineProps({
  bookmark: {
    type: Object,
    required: true
  },
  categories: {
    type: Array,
    required: true
  }
});
const emit = defineEmits(['collected', 'error']);

const router = useRouter();

const articleTags = computed(() => props.bookmark.tags ?? []);
const categoryName = computed(
  () => props.categories.find((category) => category.id === props.bookmark.categoryId)?.name ?? '默认分类'
);

async function collect() {
  if (!sessionStore.user) {
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } });
    return;
  }

  try {
    await collectBookmark(props.bookmark.id);
    emit('collected', '已收藏到你的私有库');
  } catch (error) {
    emit('error', error.message);
  }
}
</script>

<template>
  <article class="public-bookmark-card">
    <div class="public-bookmark-meta">
      <span>{{ categoryName }}</span>
      <time>{{ bookmark.createdAt?.slice(0, 10) }}</time>
    </div>
    <h3>{{ bookmark.title || bookmark.url }}</h3>
    <p v-if="bookmark.description" class="public-bookmark-summary">{{ bookmark.description }}</p>
    <div v-if="articleTags.length" class="tag-row">
      <span v-for="tag in articleTags" :key="tag" class="tag-chip">{{ tag }}</span>
    </div>
    <div class="public-bookmark-actions">
      <a class="text-link" :href="bookmark.url" target="_blank" rel="noreferrer">阅读原文</a>
      <button class="ghost-button" type="button" @click="collect">
        {{ sessionStore.user ? '收藏到我的库' : '登录后收藏' }}
      </button>
    </div>
  </article>
</template>
