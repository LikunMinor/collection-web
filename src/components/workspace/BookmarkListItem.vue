<script setup>
import { computed, ref } from 'vue';

import DropdownMenu from '../common/DropdownMenu.vue';
import Icon from '../common/Icon.vue';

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

defineEmits(['edit', 'delete']);

const menuOpen = ref(false);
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
</script>

<template>
  <article class="bookmark-list-item">
    <div class="bookmark-list-content">
      <div>
        <h3>{{ bookmark.title ?? '未命名收藏' }}</h3>
        <a :href="bookmark.url" target="_blank" rel="noreferrer">{{ bookmark.url }}</a>
      </div>
      <p>{{ bookmark.description ?? '暂无总结，可能还在处理或需要补充信息。' }}</p>
      <div class="meta-row">
        <span class="meta-item"><Icon name="folder" :size="13" />{{ categoryName }}</span>
        <span class="meta-item">
          <Icon :name="bookmark.visibility === 'public' ? 'globe' : 'lock'" :size="13" />
          {{ bookmark.visibility === 'public' ? '公开' : '私有' }}
        </span>
        <span class="meta-item"><Icon name="link" :size="13" />{{ pageTypeLabel }}</span>
      </div>
      <div v-if="articleTags.length" class="tag-row">
        <span v-for="tag in articleTags" :key="tag"><Icon name="tag" :size="11" />{{ tag }}</span>
      </div>
    </div>

    <DropdownMenu :open="menuOpen" @toggle="menuOpen = !menuOpen">
      <button class="menu-item" type="button" @click="$emit('edit', bookmark); menuOpen = false">
        <Icon name="edit" />
        编辑
      </button>
      <button class="menu-item danger" type="button" @click="$emit('delete', bookmark); menuOpen = false">
        <Icon name="delete" />
        删除
      </button>
    </DropdownMenu>
  </article>
</template>
