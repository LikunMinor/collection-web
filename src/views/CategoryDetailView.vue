<script setup>
import { computed, onMounted, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { deleteBookmark, listBookmarks, listBookmarkTags, updateBookmark } from '../api/bookmarks.js';
import { deleteCategory, listCategories, updateCategory } from '../api/categories.js';
import FormSelect from '../components/common/FormSelect.vue';
import ModalDialog from '../components/common/ModalDialog.vue';
import BookmarkFilters from '../components/workspace/BookmarkFilters.vue';
import BookmarkListItem from '../components/workspace/BookmarkListItem.vue';
import CreatePublicPageModal from '../components/workspace/CreatePublicPageModal.vue';
import PaginationBar from '../components/workspace/PaginationBar.vue';
import { sessionStore } from '../stores/sessionStore.js';
import { buildCategoryOptions, VISIBILITY_OPTIONS } from '../utils/bookmarkFormOptions.js';
import { cleanBookmarkTags } from '../utils/cleanBookmarkTags.js';
import {
  BOOKMARK_SUMMARY_MAX_LENGTH,
  limitBookmarkSummary
} from '../utils/limitBookmarkSummary.js';

const route = useRoute();
const router = useRouter();

const state = reactive({
  categories: [],
  bookmarks: [],
  bookmarkTotal: 0,
  bookmarkTotalPages: 0,
  tagOptionsList: [],
  status: '',
  loading: false,
  filters: {
    categoryIds: [],
    selectedTags: [],
    timeRange: 'all',
    keyword: '',
    pageSize: 10,
    page: 1
  },
  editCategoryModalOpen: false,
  deleteCategoryModalOpen: false,
  editModalOpen: false,
  deleteModalOpen: false,
  createPublicPageModalOpen: false,
  resumeBookmarkSaveAfterPublicPage: false,
  selectedBookmark: null,
  categoryForm: {
    name: ''
  },
  bookmarkForm: {
    title: '',
    description: '',
    tags: [],
    tagInput: '',
    categoryId: '',
    visibility: 'private'
  }
});

const category = computed(() =>
  state.categories.find((item) => item.id === route.params.categoryId) ?? null
);

const summaryCharCount = computed(() => [...state.bookmarkForm.description].length);
const categoryOptions = computed(() => buildCategoryOptions(state.categories));

function buildBookmarkPayload() {
  const { tagInput, ...payload } = state.bookmarkForm;
  return {
    ...payload,
    description: limitBookmarkSummary(payload.description)
  };
}

function syncBookmarkDescriptionLimit() {
  state.bookmarkForm.description = limitBookmarkSummary(state.bookmarkForm.description);
}

const tagOptions = computed(() => state.tagOptionsList);
const filteredBookmarks = computed(() => state.bookmarks);
const publicCount = computed(
  () => state.bookmarks.filter((bookmark) => bookmark.visibility === 'public').length
);
const privateCount = computed(() => state.bookmarks.length - publicCount.value);
const totalPages = computed(() => Math.max(1, state.bookmarkTotalPages || 1));

let suppressBookmarkReload = false;

function buildBookmarkListQuery() {
  return {
    page: state.filters.page,
    pageSize: state.filters.pageSize,
    categoryIds: [route.params.categoryId],
    keyword: state.filters.keyword.trim(),
    tags: state.filters.selectedTags,
    timeRange: state.filters.timeRange
  };
}

async function loadBookmarks() {
  const bookmarkBody = await listBookmarks(buildBookmarkListQuery());
  state.bookmarks = bookmarkBody.items;
  state.bookmarkTotal = bookmarkBody.total;
  state.bookmarkTotalPages = bookmarkBody.totalPages;
}

const hasPublicPage = computed(() => Boolean(sessionStore.user?.username));

async function loadPage() {
  state.loading = true;
  suppressBookmarkReload = true;
  try {
    const [categoryBody, tagsBody] = await Promise.all([listCategories(), listBookmarkTags()]);
    state.categories = categoryBody.items;
    state.tagOptionsList = tagsBody.items;
    state.filters.categoryIds = [route.params.categoryId];
    state.filters.page = 1;
    await loadBookmarks();
  } catch (error) {
    state.status = error.message;
  } finally {
    state.loading = false;
    suppressBookmarkReload = false;
  }
}

function openCategoryEdit() {
  state.categoryForm.name = category.value?.name ?? '';
  state.editCategoryModalOpen = true;
}

async function saveCategory() {
  try {
    await updateCategory(route.params.categoryId, { name: state.categoryForm.name });
    state.editCategoryModalOpen = false;
    state.status = '分类已更新';
    await loadPage();
  } catch (error) {
    state.status = error.message;
  }
}

async function confirmDeleteCategory() {
  try {
    await deleteCategory(route.params.categoryId);
    state.deleteCategoryModalOpen = false;
    await router.push('/app');
  } catch (error) {
    state.status = error.message;
  }
}

function openEditModal(bookmark) {
  state.selectedBookmark = bookmark;
  state.bookmarkForm.title = bookmark.title ?? '';
  state.bookmarkForm.description = bookmark.description ?? '';
  state.bookmarkForm.tags = [...(bookmark.tags ?? [])];
  state.bookmarkForm.tagInput = '';
  state.bookmarkForm.categoryId = bookmark.categoryId ?? route.params.categoryId;
  state.bookmarkForm.visibility = bookmark.visibility ?? 'private';
  state.editModalOpen = true;
}

async function saveBookmark() {
  if (state.bookmarkForm.visibility === 'public' && !hasPublicPage.value) {
    state.status = '设为公开前，需先创建公开收藏页';
    state.resumeBookmarkSaveAfterPublicPage = true;
    state.createPublicPageModalOpen = true;
    return;
  }

  try {
    await updateBookmark(state.selectedBookmark.id, buildBookmarkPayload());
    state.editModalOpen = false;
    state.status = '收藏已保存';
    await loadPage();
  } catch (error) {
    state.status = error.message;
  }
}

async function handlePublicPageCreated(user) {
  sessionStore.user = user;
  state.status = `公开收藏页已创建：/users/${user.username}`;
  if (state.resumeBookmarkSaveAfterPublicPage) {
    state.resumeBookmarkSaveAfterPublicPage = false;
    await saveBookmark();
  }
}

function addBookmarkTag() {
  const tag = state.bookmarkForm.tagInput.trim();
  if (!tag) {
    return;
  }
  state.bookmarkForm.tags = cleanBookmarkTags([...state.bookmarkForm.tags, tag]);
  state.bookmarkForm.tagInput = '';
}

function removeBookmarkTag(tag) {
  state.bookmarkForm.tags = state.bookmarkForm.tags.filter((item) => item !== tag);
}

function openDeleteModal(bookmark) {
  state.selectedBookmark = bookmark;
  state.deleteModalOpen = true;
}

async function confirmDelete() {
  try {
    await deleteBookmark(state.selectedBookmark.id);
    state.deleteModalOpen = false;
    state.status = '收藏已删除';
    await loadPage();
  } catch (error) {
    state.status = error.message;
  }
}

function setPage(page) {
  state.filters.page = Math.min(Math.max(1, page), totalPages.value);
}

onMounted(loadPage);
watch(() => route.params.categoryId, loadPage);
watch(
  () => [
    state.filters.page,
    state.filters.pageSize,
    state.filters.selectedTags.join(','),
    state.filters.timeRange,
    state.filters.keyword
  ],
  () => {
    if (!category.value || state.loading || suppressBookmarkReload) {
      return;
    }
    loadBookmarks().catch((error) => {
      state.status = error.message;
    });
  }
);
</script>

<template>
  <main class="workspace-page pro-workspace">
    <section v-if="state.loading" class="empty-state">
      <h1>正在加载分类</h1>
    </section>

    <section v-else-if="!category" class="empty-state">
      <h1>没有找到这个分类</h1>
      <p>{{ state.status || '请检查分类是否存在。' }}</p>
    </section>

    <template v-else>
      <section class="category-detail-hero">
        <div>
          <p class="eyebrow">Category</p>
          <h1>{{ category.name }}</h1>
          <p>
            共 {{ state.bookmarkTotal }} 条收藏 ·
            当前页公开 {{ publicCount }} 条 · 私有 {{ privateCount }} 条
          </p>
        </div>
        <div class="category-detail-actions">
          <button class="secondary-button" type="button" @click="openCategoryEdit">编辑分类</button>
          <button class="ghost-button" type="button" disabled title="后端合并能力待接入">合并分类</button>
          <button
            class="danger-button"
            type="button"
            :disabled="category.isDefault"
            @click="state.deleteCategoryModalOpen = true"
          >
            删除分类
          </button>
        </div>
      </section>

      <BookmarkFilters
        v-model="state.filters"
        :categories="[category]"
        :tag-options="tagOptions"
      />

      <section class="article-board">
        <div class="article-board-head">
          <div>
            <p class="eyebrow">Category Articles</p>
            <h2>{{ state.bookmarkTotal }} 条收藏</h2>
          </div>
          <p class="status-line">{{ state.status }}</p>
        </div>

        <div class="article-list">
          <BookmarkListItem
            v-for="bookmark in filteredBookmarks"
            :key="bookmark.id"
            :bookmark="bookmark"
            :categories="state.categories"
            @edit="openEditModal"
            @delete="openDeleteModal"
          />
          <section v-if="!filteredBookmarks.length" class="empty-inline">
            <h3>这个分类暂无符合条件的收藏</h3>
            <p>可以调整标签、时间或搜索条件。</p>
          </section>
        </div>

        <PaginationBar
          :page="state.filters.page"
          :total-pages="totalPages"
          :total="state.bookmarkTotal"
          @change="setPage"
        />
      </section>

      <ModalDialog title="编辑分类" :open="state.editCategoryModalOpen" @close="state.editCategoryModalOpen = false">
        <form class="modal-form" @submit.prevent="saveCategory">
          <div class="form-field">
            <label>分类名称</label>
            <p>默认分类可以改名，但不能删除。</p>
            <input v-model="state.categoryForm.name" placeholder="请输入分类名称" />
          </div>
          <button class="primary-button full-width" type="submit">保存分类</button>
        </form>
      </ModalDialog>

      <ModalDialog title="删除分类" :open="state.deleteCategoryModalOpen" @close="state.deleteCategoryModalOpen = false">
        <div class="modal-form">
          <p>确定删除「{{ category.name }}」吗？该分类下的收藏会回到默认分类。</p>
          <button class="danger-button full-width" type="button" @click="confirmDeleteCategory">确认删除</button>
        </div>
      </ModalDialog>

      <ModalDialog title="编辑收藏" size="wide" :open="state.editModalOpen" @close="state.editModalOpen = false">
        <form class="modal-form bookmark-edit-form" @submit.prevent="saveBookmark">
          <div class="form-field full">
            <label>文章标题</label>
            <input v-model="state.bookmarkForm.title" placeholder="请输入文章标题" />
          </div>
          <div class="form-field full">
            <label>文章总结</label>
            <p>总结不超过 {{ BOOKMARK_SUMMARY_MAX_LENGTH }} 字。</p>
            <textarea
              v-model="state.bookmarkForm.description"
              placeholder="请输入文章总结"
              :maxlength="BOOKMARK_SUMMARY_MAX_LENGTH"
              @input="syncBookmarkDescriptionLimit"
            ></textarea>
            <p class="field-hint">{{ summaryCharCount }} / {{ BOOKMARK_SUMMARY_MAX_LENGTH }} 字</p>
          </div>
          <div class="form-field full">
            <label>文章标签</label>
            <p>只填写文章内容属性，例如 MCP、API、AI 产品；不要把分类、公开或私有当作标签。</p>
            <div class="tag-edit-box">
              <div v-if="state.bookmarkForm.tags.length" class="tag-edit-list">
                <button
                  v-for="tag in state.bookmarkForm.tags"
                  :key="tag"
                  class="editable-tag"
                  type="button"
                  @click="removeBookmarkTag(tag)"
                >
                  {{ tag }} ×
                </button>
              </div>
              <div class="tag-edit-input-row">
                <input
                  v-model="state.bookmarkForm.tagInput"
                  placeholder="输入标签后回车，例如 MCP"
                  @keydown.enter.prevent="addBookmarkTag"
                />
                <button class="secondary-button" type="button" @click="addBookmarkTag">添加</button>
              </div>
            </div>
          </div>
          <div class="form-field">
            <label>所属分类</label>
            <FormSelect v-model="state.bookmarkForm.categoryId" :options="categoryOptions" placeholder="选择分类" />
          </div>
          <div class="form-field">
            <label>可见范围</label>
            <p v-if="hasPublicPage">公开后会展示在你的个人公开页。</p>
            <p v-else>设为公开前需先创建公开收藏页，否则不会对外展示。</p>
            <FormSelect v-model="state.bookmarkForm.visibility" :options="VISIBILITY_OPTIONS" />
          </div>
          <button class="primary-button full-width full" type="submit">保存修改</button>
        </form>
      </ModalDialog>

      <CreatePublicPageModal
        :open="state.createPublicPageModalOpen"
        @close="state.createPublicPageModalOpen = false; state.resumeBookmarkSaveAfterPublicPage = false"
        @success="handlePublicPageCreated"
      />

      <ModalDialog title="删除收藏" :open="state.deleteModalOpen" @close="state.deleteModalOpen = false">
        <div class="modal-form">
          <p>确定删除「{{ state.selectedBookmark?.title ?? '未命名收藏' }}」吗？</p>
          <button class="danger-button full-width" type="button" @click="confirmDelete">确认删除</button>
        </div>
      </ModalDialog>
    </template>
  </main>
</template>
