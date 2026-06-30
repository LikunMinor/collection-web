<script setup>
import { computed, onMounted, reactive, watch } from 'vue';
import { useRoute } from 'vue-router';

import { getPublicCollection } from '../api/publicCollections.js';
import PublicBookmarkCard from '../components/public/PublicBookmarkCard.vue';
import PublicPageStatusCard from '../components/public/PublicPageStatusCard.vue';
import BookmarkFilters from '../components/workspace/BookmarkFilters.vue';
import PaginationBar from '../components/workspace/PaginationBar.vue';
import ProfileSummaryCard from '../components/workspace/ProfileSummaryCard.vue';

const route = useRoute();
const state = reactive({
  collection: null,
  pageState: 'loading',
  status: '',
  viewMode: 'time',
  defaultCategoryApplied: false,
  filters: {
    categoryIds: [],
    selectedTags: [],
    timeRange: 'all',
    keyword: '',
    pageSize: 10,
    page: 1
  }
});

const publicItems = computed(() => state.collection?.items ?? []);
const categories = computed(() => state.collection?.categories ?? []);

const tagOptions = computed(() => {
  const tags = new Set();
  for (const bookmark of publicItems.value) {
    for (const tag of bookmark.tags ?? []) {
      tags.add(tag);
    }
  }
  return Array.from(tags).sort((left, right) => left.localeCompare(right, 'zh-CN'));
});

const filteredItems = computed(() => {
  const keyword = state.filters.keyword.trim().toLowerCase();
  return publicItems.value.filter((item) => {
    const categoryMatched =
      state.filters.categoryIds.length === 0 ||
      state.filters.categoryIds.includes(item.categoryId);
    const text = `${item.title ?? ''} ${item.description ?? ''}`.toLowerCase();
    return (
      categoryMatched &&
      isWithinTimeRange(item) &&
      matchesSelectedTags(item) &&
      (!keyword || text.includes(keyword))
    );
  });
});

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredItems.value.length / state.filters.pageSize))
);

const pagedItems = computed(() => {
  const start = (state.filters.page - 1) * state.filters.pageSize;
  return filteredItems.value.slice(start, start + state.filters.pageSize);
});

const timelineGroups = computed(() => {
  const groups = new Map();
  for (const bookmark of pagedItems.value) {
    const key = formatDateGroup(bookmark.createdAt);
    groups.set(key, [...(groups.get(key) ?? []), bookmark]);
  }
  return Array.from(groups, ([date, items]) => ({ date, items }));
});

const categoryGroups = computed(() =>
  categories.value
    .map((category) => {
      const items = filteredItems.value.filter((bookmark) => bookmark.categoryId === category.id);
      return { category, items, previewItems: items.slice(0, 3) };
    })
    .filter((group) => group.items.length > 0)
);

function applyDefaultCategory() {
  if (state.defaultCategoryApplied || state.filters.categoryIds.length) {
    return;
  }

  const defaultCategory =
    categories.value.find((category) => category.isDefault) ?? categories.value[0];
  if (defaultCategory) {
    state.filters.categoryIds = [defaultCategory.id];
    state.filters.page = 1;
    state.defaultCategoryApplied = true;
  }
}

async function loadCollection() {
  state.pageState = 'loading';
  state.status = '';
  state.collection = null;
  state.defaultCategoryApplied = false;
  state.viewMode = 'time';
  state.filters.categoryIds = [];
  state.filters.selectedTags = [];
  state.filters.timeRange = 'all';
  state.filters.keyword = '';
  state.filters.page = 1;

  try {
    state.collection = await getPublicCollection(route.params.identifier);
    applyDefaultCategory();
    state.pageState = 'ready';
  } catch (error) {
    if (error.errorCode === 'public_page_not_enabled') {
      state.pageState = 'not_enabled';
      return;
    }
    state.pageState = 'not_found';
    state.status = error.message;
  }
}

function setPage(page) {
  state.filters.page = Math.min(Math.max(1, page), totalPages.value);
}

function setViewMode(mode) {
  state.viewMode = mode;
  state.filters.page = 1;
  if (mode === 'category') {
    state.filters.categoryIds = [];
  }
}

function matchesSelectedTags(bookmark) {
  if (!state.filters.selectedTags.length) {
    return true;
  }
  const tags = new Set(bookmark.tags ?? []);
  return state.filters.selectedTags.every((tag) => tags.has(tag));
}

function isWithinTimeRange(bookmark) {
  if (state.filters.timeRange === 'all') {
    return true;
  }
  const createdAt = new Date(bookmark.createdAt ?? 0).getTime();
  const days = Number(state.filters.timeRange);
  return createdAt >= Date.now() - days * 24 * 60 * 60 * 1000;
}

function formatDateGroup(value) {
  const date = value ? new Date(value) : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year} / ${month} / ${day}`;
}

onMounted(loadCollection);
watch(() => route.params.identifier, loadCollection);
watch(
  () => filteredItems.value.length,
  () => {
    if (state.filters.page > totalPages.value) {
      state.filters.page = totalPages.value;
    }
  }
);
</script>

<template>
  <main class="public-page" :class="{ 'public-page--status': state.pageState !== 'ready' }">
    <section v-if="state.pageState === 'loading'" class="public-status-page">
      <div class="public-status-card public-status-card--loading">
        <div class="public-status-spinner" aria-hidden="true"></div>
        <p class="eyebrow">公开收藏页</p>
        <h1>正在加载公开收藏</h1>
        <p class="public-status-description">请稍候，正在获取公开内容。</p>
      </div>
    </section>

    <PublicPageStatusCard v-else-if="state.pageState === 'not_enabled'" variant="not_enabled" />

    <PublicPageStatusCard v-else-if="state.pageState === 'not_found'" variant="not_found" />

    <div v-else class="pro-workspace">
      <ProfileSummaryCard
        :user="state.collection.user"
        :editable="false"
        eyebrow="公开收藏页"
        @copied="state.status = $event"
      />

      <section class="collection-shell">
        <div class="collection-head">
          <div>
            <h1>{{ state.viewMode === 'time' ? '全部公开收藏' : '分类视图' }}</h1>
            <p>
              {{
                state.viewMode === 'time'
                  ? `共 ${filteredItems.length} 条公开内容`
                  : '按分类浏览公开收藏，每个分类默认展示 3 条'
              }}
            </p>
          </div>
          <div class="collection-actions">
            <div class="view-switch">
              <button
                type="button"
                :class="{ active: state.viewMode === 'time' }"
                @click="setViewMode('time')"
              >
                时间视图
              </button>
              <button
                type="button"
                :class="{ active: state.viewMode === 'category' }"
                @click="setViewMode('category')"
              >
                分类视图
              </button>
            </div>
          </div>
        </div>

        <BookmarkFilters
          v-model="state.filters"
          :categories="categories"
          :tag-options="tagOptions"
          :mode="state.viewMode"
        />

        <section v-if="state.viewMode === 'time'" class="article-board flat-board">
          <div class="article-board-head">
            <div>
              <p class="eyebrow">Timeline</p>
              <h2>{{ filteredItems.length }} 条公开收藏</h2>
            </div>
            <p class="status-line">{{ state.status }}</p>
          </div>

          <div class="timeline-list">
            <section v-for="group in timelineGroups" :key="group.date" class="timeline-group">
              <h3>{{ group.date }}</h3>
              <div class="article-list">
                <PublicBookmarkCard
                  v-for="bookmark in group.items"
                  :key="bookmark.id"
                  :bookmark="bookmark"
                  :categories="categories"
                  @collected="state.status = $event"
                  @error="state.status = $event"
                />
              </div>
            </section>
            <section v-if="!pagedItems.length" class="empty-inline">
              <h3>没有符合条件的公开收藏</h3>
              <p>可以调整搜索关键词、分类、标签或时间筛选。</p>
            </section>
          </div>

          <PaginationBar
            :page="state.filters.page"
            :total-pages="totalPages"
            :total="filteredItems.length"
            @change="setPage"
          />
        </section>

        <section v-else class="category-view-board">
          <section v-for="group in categoryGroups" :key="group.category.id" class="category-section-card">
            <div class="category-section-head">
              <div>
                <p class="eyebrow">Folder</p>
                <h2>{{ group.category.name }}</h2>
                <p>{{ group.items.length }} 条公开收藏</p>
              </div>
            </div>

            <div class="category-preview-list">
              <article v-for="bookmark in group.previewItems" :key="bookmark.id" class="category-preview-card">
                <h3>{{ bookmark.title ?? '未命名收藏' }}</h3>
                <p>{{ bookmark.description ?? '暂无总结。' }}</p>
              </article>
            </div>
          </section>

          <section v-if="!categoryGroups.length" class="empty-inline">
            <h3>暂无公开分类内容</h3>
            <p>可以调整当前筛选条件。</p>
          </section>
        </section>
      </section>
    </div>
  </main>
</template>
