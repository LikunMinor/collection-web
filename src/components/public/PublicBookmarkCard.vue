<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { collectBookmark } from '../../api/bookmarks.js';
import Icon from '../common/Icon.vue';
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
const pageTypeLabels = {
  article: '文章',
  product: '产品页',
  tool: '工具页',
  docs: '文档',
  repo: '代码仓库',
  video: '视频/课程',
  unknown: '未知类型'
};
const pageTypeLabel = computed(() => pageTypeLabels[props.bookmark.pageType] ?? pageTypeLabels.unknown);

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
  <article class="bookmark-list-item public-bookmark-card">
    <div class="bookmark-list-content">
      <div>
        <h3>{{ bookmark.title ?? '未命名收藏' }}</h3>
        <a :href="bookmark.url" target="_blank" rel="noreferrer">{{ bookmark.url }}</a>
      </div>
      <p>{{ bookmark.description ?? '暂无总结，可能还在处理或需要补充信息。' }}</p>
      <div v-if="articleTags.length" class="tag-row">
        <span v-for="tag in articleTags" :key="tag">{{ tag }}</span>
      </div>
    </div>

    <div class="public-bookmark-actions">
      <button class="ghost-button nav-link-with-icon" type="button" @click="collect">
        <Icon name="bookmark" :size="14" />
        {{ sessionStore.user ? '收藏到我的库' : '登录后收藏' }}
      </button>
    </div>
  </article>
</template>
