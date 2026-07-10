<script setup>
import { computed, onMounted, reactive, watch } from 'vue';
import { RouterLink } from 'vue-router';

import { updateProfile } from '../api/auth.js';
import { deleteWecomKfBinding, getWecomKfBindingStatus } from '../api/channel-bindings.js';
import { getMyLlmSettings, updateMyLlmSettings } from '../api/llm.js';
import {
  createBookmark,
  deleteBookmark,
  listBookmarks,
  previewBookmark,
  updateBookmark
} from '../api/bookmarks.js';
import { createCategory, listCategories } from '../api/categories.js';
import FormSelect from '../components/common/FormSelect.vue';
import Icon from '../components/common/Icon.vue';
import ModalDialog from '../components/common/ModalDialog.vue';
import SummarizeLoadingOverlay from '../components/common/SummarizeLoadingOverlay.vue';
import WecomKfBindingModal from '../components/workspace/WecomKfBindingModal.vue';
import BookmarkFilters from '../components/workspace/BookmarkFilters.vue';
import BookmarkListItem from '../components/workspace/BookmarkListItem.vue';
import CreatePublicPageModal from '../components/workspace/CreatePublicPageModal.vue';
import PaginationBar from '../components/workspace/PaginationBar.vue';
import ProfileSummaryCard from '../components/workspace/ProfileSummaryCard.vue';
import { sessionStore } from '../stores/sessionStore.js';
import { buildCategoryOptions, VISIBILITY_OPTIONS } from '../utils/bookmarkFormOptions.js';
import { cleanBookmarkTags } from '../utils/cleanBookmarkTags.js';
import { getPreviewFailureMessage } from '../utils/previewFailureMessage.js';
import { resolveCategoryId } from '../utils/resolveCategoryId.js';
import {
  BOOKMARK_SUMMARY_MAX_LENGTH,
  limitBookmarkSummary
} from '../utils/limitBookmarkSummary.js';

const state = reactive({
  categories: [],
  bookmarks: [],
  bookmarkTotal: 0,
  bookmarkTotalPages: 0,
  status: '',
  loading: false,
  addUrl: '',
  pendingBookmarkUrl: '',
  summarizing: false,
  viewMode: 'time',
  filters: {
    categoryIds: [],
    timeRange: 'all',
    keyword: '',
    pageSize: 10,
    page: 1
  },
  profileModalOpen: false,
  wecomKfModalOpen: false,
  wecomKfUnbindModalOpen: false,
  wecomKfBound: false,
  wecomKfReady: false,
  unbindingWecomKf: false,
  editModalOpen: false,
  confirmModalOpen: false,
  confirmModalManual: false,
  confirmModalModel: '',
  confirmModalPageType: '',
  summaryFailureModalOpen: false,
  summaryFailureMessage: '',
  duplicateModalOpen: false,
  duplicateBookmark: null,
  deleteModalOpen: false,
  categoryCreateModalOpen: false,
  createPublicPageModalOpen: false,
  resumeBookmarkSaveAfterPublicPage: false,
  selectedBookmark: null,
  newCategoryForm: {
    name: '',
    description: ''
  },
  profileForm: {
    displayName: '',
    bio: ''
  },
  llmForm: {
    provider: 'deepseek',
    kimiFallbackEnabled: true
  },
  llmOptions: [],
  llmMeta: {
    kimiFallbackAvailable: false
  },
  llmLoadError: '',
  savingProfile: false,
  bookmarkForm: {
    title: '',
    description: '',
    tags: [],
    tagInput: '',
    categoryId: '',
    pageType: '',
    visibility: 'private'
  }
});

const summaryCharCount = computed(() => [...state.bookmarkForm.description].length);
const categoryOptions = computed(() => buildCategoryOptions(state.categories));

const llmSelectOptions = computed(() =>
  state.llmOptions
    .filter((option) => option.configured)
    .map((option) => ({
      value: option.id,
      label: `${option.label}（${option.model}）`
    }))
);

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

const filteredBookmarks = computed(() => state.bookmarks);

const totalPages = computed(() => Math.max(1, state.bookmarkTotalPages || 1));

const timelineGroups = computed(() => {
  const groups = new Map();
  for (const bookmark of filteredBookmarks.value) {
    const key = formatDateGroup(bookmark.createdAt);
    groups.set(key, [...(groups.get(key) ?? []), bookmark]);
  }
  return Array.from(groups, ([date, items]) => ({ date, items }));
});

const categoryGroups = computed(() =>
  state.categories
    .map((category) => {
      const items = filteredBookmarks.value.filter((bookmark) => bookmark.categoryId === category.id);
      return { category, items, previewItems: items.slice(0, 3) };
    })
    .filter((group) => group.items.length > 0)
);

const hasPublicPage = computed(() => Boolean(sessionStore.user?.username));

const PAGE_TYPE_LABELS = {
  article: '文章',
  product: '产品页',
  tool: '工具页',
  docs: '文档',
  repo: '代码仓库',
  video: '视频/课程',
  unknown: '未知类型'
};

let suppressBookmarkReload = false;

function buildBookmarkListQuery() {
  if (state.viewMode === 'category') {
    return { page: 1, pageSize: 500 };
  }

  return {
    page: state.filters.page,
    pageSize: state.filters.pageSize,
    categoryIds: state.filters.categoryIds,
    keyword: state.filters.keyword.trim(),
    timeRange: state.filters.timeRange
  };
}

async function loadBookmarks() {
  const bookmarkBody = await listBookmarks(buildBookmarkListQuery());
  state.bookmarks = bookmarkBody.items;
  state.bookmarkTotal = bookmarkBody.total;
  state.bookmarkTotalPages = bookmarkBody.totalPages;
}

async function loadWorkspace() {
  if (!sessionStore.user) {
    return;
  }

  state.loading = true;
  suppressBookmarkReload = true;
  try {
    const categoryBody = await listCategories();
    state.categories = categoryBody.items;
    if (!state.bookmarkForm.categoryId) {
      state.bookmarkForm.categoryId = state.categories[0]?.id ?? '';
    }
    await loadBookmarks();
  } catch (error) {
    state.status = error.message;
  } finally {
    state.loading = false;
    suppressBookmarkReload = false;
  }
}

function openSummaryFailureModal(message) {
  state.summaryFailureMessage = message || '总结失败，请稍后重试';
  state.summaryFailureModalOpen = true;
  state.status = state.summaryFailureMessage;
}

function closeSummaryFailureModal() {
  state.summaryFailureModalOpen = false;
  state.summaryFailureMessage = '';
  state.pendingBookmarkUrl = '';
}

function openEmptyConfirmModal() {
  state.selectedBookmark = null;
  state.confirmModalManual = true;
  state.confirmModalModel = '';
  state.confirmModalPageType = '';
  state.bookmarkForm.title = '';
  state.bookmarkForm.description = '';
  state.bookmarkForm.tags = [];
  state.bookmarkForm.categoryId =
    state.categories.find((category) => category.isDefault)?.id ?? state.categories[0]?.id ?? '';
  state.bookmarkForm.pageType = '';
  state.bookmarkForm.visibility = 'private';
  state.bookmarkForm.tagInput = '';
  state.confirmModalOpen = true;
}

function continueManualBookmark() {
  state.summaryFailureModalOpen = false;
  state.summaryFailureMessage = '';
  openEmptyConfirmModal();
  state.status = '自动总结未完成，链接已保留，请手动填写后保存';
}

function openDuplicateBookmarkModal(bookmark = null) {
  state.duplicateBookmark = bookmark;
  state.duplicateModalOpen = true;
  state.status = '该页面已在你的收藏夹中';
}

function closeDuplicateBookmarkModal() {
  state.duplicateModalOpen = false;
  state.duplicateBookmark = null;
}

function openEditFromDuplicate() {
  const bookmark = state.duplicateBookmark;
  closeDuplicateBookmarkModal();
  if (bookmark) {
    openEditModal(bookmark);
  }
}

async function submitNewBookmark() {
  if (state.summarizing) {
    return;
  }

  const url = state.addUrl.trim();
  if (!url) {
    return;
  }

  state.summarizing = true;
  state.status = '';
  try {
    const result = await previewBookmark(url);
    state.addUrl = '';
    state.pendingBookmarkUrl = url;

    if (result.status === 'completed' && result.preview) {
      openConfirmModalFromPreview(result.preview, result.model);
      state.status =
        result.model === 'stub-summarizer'
          ? '当前为本地 stub 模式（未调用 AI），请在 backend/.env 配置 LLM_PROVIDER=deepseek/kimi 和对应 API Key'
          : `总结完成（${result.model}），请确认后保存`;
      return;
    }

    if (result.status === 'partial') {
      openSummaryFailureModal(getPreviewFailureMessage(result.errorCode));
      return;
    }

    openSummaryFailureModal('总结失败，请稍后重试');
  } catch (error) {
    if (error.errorCode === 'already_bookmarked') {
      state.addUrl = '';
      state.pendingBookmarkUrl = '';
      openDuplicateBookmarkModal(error.bookmark ?? null);
      return;
    }

    state.pendingBookmarkUrl = url;
    const message =
      error.errorCode === 'daily_summary_limit_reached'
        ? '今日 AI 总结额度已用完，但你仍然可以手动保存这个链接。'
        : error.message;
    openSummaryFailureModal(message);
  } finally {
    state.summarizing = false;
  }
}

function openConfirmModalFromPreview(preview, model = '') {
  state.selectedBookmark = null;
  state.confirmModalManual = false;
  state.confirmModalModel = model;
  state.confirmModalPageType = preview.pageType ?? '';
  state.bookmarkForm.title = preview.title ?? '';
  state.bookmarkForm.description = limitBookmarkSummary(preview.summary ?? preview.oneSentence ?? '');
  state.bookmarkForm.tags = cleanBookmarkTags(preview.suggestedTags ?? []);
  state.bookmarkForm.categoryId = resolveCategoryId(state.categories, preview.suggestedCategory);
  state.bookmarkForm.pageType = preview.pageType ?? '';
  state.bookmarkForm.visibility = 'private';
  state.bookmarkForm.tagInput = '';
  state.confirmModalOpen = true;
}

function closeConfirmModal() {
  state.confirmModalOpen = false;
  state.confirmModalManual = false;
  state.confirmModalModel = '';
  state.confirmModalPageType = '';
  state.pendingBookmarkUrl = '';
  state.selectedBookmark = null;
}

async function confirmBookmarkSave() {
  if (!state.pendingBookmarkUrl) {
    state.status = '缺少待保存的链接，请重新提交';
    state.confirmModalOpen = false;
    return;
  }

  if (state.bookmarkForm.visibility === 'public' && !hasPublicPage.value) {
    state.status = '设为公开前，需先创建公开收藏页';
    state.resumeBookmarkSaveAfterPublicPage = true;
    state.createPublicPageModalOpen = true;
    return;
  }

  try {
    await createBookmark({
      url: state.pendingBookmarkUrl,
      ...buildBookmarkPayload()
    });
    state.addUrl = '';
    closeConfirmModal();
    state.status = '收藏已保存';
    await loadWorkspace();
  } catch (error) {
    state.status = error.message;
  }
}

async function submitNewCategory() {
  const name = state.newCategoryForm.name.trim();
  if (!name) {
    state.status = '请输入分类名称';
    return;
  }

  try {
    await createCategory(name);
    state.newCategoryForm.name = '';
    state.newCategoryForm.description = '';
    state.categoryCreateModalOpen = false;
    state.status = '分类已新增';
    await loadWorkspace();
  } catch (error) {
    state.status = error.message;
  }
}

function openProfileModal() {
  state.profileForm.displayName = sessionStore.user.displayName ?? '';
  state.profileForm.bio = sessionStore.user.bio ?? '';
  state.profileModalOpen = true;
  loadMyLlmSettings();
}

async function loadWecomKfStatus() {
  try {
    const status = await getWecomKfBindingStatus();
    state.wecomKfReady = true;
    state.wecomKfBound = Boolean(status.bound);
  } catch (error) {
    state.wecomKfBound = false;
    state.wecomKfReady = !(error.status === 503 || error.errorCode === 'not_configured');
  }
}

function openWecomKfBindModal() {
  state.wecomKfModalOpen = true;
}

function closeWecomKfBindModal() {
  state.wecomKfModalOpen = false;
  loadWecomKfStatus();
}

function openWecomKfUnbindModal() {
  state.wecomKfUnbindModalOpen = true;
}

async function confirmWecomKfUnbind() {
  state.unbindingWecomKf = true;
  try {
    await deleteWecomKfBinding();
    state.wecomKfUnbindModalOpen = false;
    state.wecomKfBound = false;
    state.status = '已解除微信客服绑定';
  } catch (error) {
    state.status = error.message || '解除绑定失败';
  } finally {
    state.unbindingWecomKf = false;
  }
}

async function loadMyLlmSettings() {
  state.llmLoadError = '';
  try {
    const body = await getMyLlmSettings();
    state.llmOptions = body.options ?? [];
    state.llmMeta.kimiFallbackAvailable = Boolean(body.kimiFallbackAvailable);
    const configured = state.llmOptions.filter((option) => option.configured);
    const savedProvider = body.settings?.provider ?? 'deepseek';
    const matched = configured.find((option) => option.id === savedProvider);
    state.llmForm.provider = matched?.id ?? configured[0]?.id ?? savedProvider;
    state.llmForm.kimiFallbackEnabled = Boolean(body.settings?.kimiFallbackEnabled);
  } catch (error) {
    state.llmOptions = [];
    if (error.status === 404 || error.errorCode === 'not_found') {
      state.llmLoadError = '后端尚未部署模型选择功能';
    } else if (error.status === 401) {
      state.llmLoadError = '登录已过期，请重新登录后再试。';
    } else {
      state.llmLoadError = error.message || '读取模型列表失败';
    }
  }
}

async function saveProfile() {
  state.savingProfile = true;
  try {
    const [profileResult] = await Promise.all([
      updateProfile({ ...state.profileForm }),
      updateMyLlmSettings({
        provider: state.llmForm.provider,
        kimiFallbackEnabled:
          state.llmForm.provider === 'deepseek' && state.llmMeta.kimiFallbackAvailable
      })
    ]);
    sessionStore.user = profileResult.user;
    state.profileModalOpen = false;
    state.status = '个人设置已保存';
  } catch (error) {
    const messages = {
      deepseek_not_configured: 'DeepSeek 尚未在服务器配置，请联系管理员',
      kimi_not_configured: 'Kimi 尚未在服务器配置，请联系管理员',
      kimi_fallback_not_configured: 'Kimi 兜底尚未配置，请联系管理员'
    };
    state.status = messages[error.errorCode] ?? error.message;
  } finally {
    state.savingProfile = false;
  }
}

function openEditModal(bookmark) {
  state.selectedBookmark = bookmark;
  state.bookmarkForm.title = bookmark.title ?? '';
  state.bookmarkForm.description = bookmark.description ?? '';
  state.bookmarkForm.tags = [...(bookmark.tags ?? [])];
  state.bookmarkForm.tagInput = '';
  state.bookmarkForm.categoryId = bookmark.categoryId ?? state.categories[0]?.id ?? '';
  state.bookmarkForm.pageType = bookmark.pageType ?? '';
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
    await loadWorkspace();
  } catch (error) {
    state.status = error.message;
  }
}

function openCreatePublicPageModal() {
  state.createPublicPageModalOpen = true;
}

async function handlePublicPageCreated(user) {
  sessionStore.user = user;
  state.status = `公开收藏页已创建：/users/${user.username}`;
  if (state.resumeBookmarkSaveAfterPublicPage) {
    state.resumeBookmarkSaveAfterPublicPage = false;
    if (state.confirmModalOpen) {
      await confirmBookmarkSave();
    } else {
      await saveBookmark();
    }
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
    await loadWorkspace();
  } catch (error) {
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
  loadBookmarks().catch((error) => {
    state.status = error.message;
  });
}

function formatDateGroup(value) {
  const date = value ? new Date(value) : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year} / ${month} / ${day}`;
}

function pageTypeLabel(pageType) {
  return PAGE_TYPE_LABELS[pageType] ?? PAGE_TYPE_LABELS.unknown;
}

onMounted(() => {
  loadWorkspace();
  loadWecomKfStatus();
});
watch(() => sessionStore.user, loadWorkspace);
watch(
  () => state.summarizing,
  (summarizing) => {
    document.body.style.overflow = summarizing ? 'hidden' : '';
  }
);
watch(
  () => [
    state.filters.page,
    state.filters.pageSize,
    state.filters.categoryIds.join(','),
    state.filters.timeRange,
    state.filters.keyword
  ],
  () => {
    if (!sessionStore.user || state.loading || suppressBookmarkReload) {
      return;
    }
    loadBookmarks().catch((error) => {
      state.status = error.message;
    });
  }
);
</script>

<template>
  <SummarizeLoadingOverlay :open="state.summarizing" />

  <ModalDialog title="已在收藏夹中" :open="state.duplicateModalOpen" @close="closeDuplicateBookmarkModal">
    <div class="modal-form">
      <p class="modal-lead">这个链接已经在你的收藏夹中，不会重复创建。</p>
      <article v-if="state.duplicateBookmark" class="duplicate-preview">
        <h3>{{ state.duplicateBookmark.title ?? '未命名收藏' }}</h3>
        <p>{{ state.duplicateBookmark.description ?? '暂无总结，可以进入编辑后补充。' }}</p>
        <div class="meta-row">
          <span>重复 {{ state.duplicateBookmark.duplicateCount ?? 0 }} 次</span>
          <span>{{ formatDateGroup(state.duplicateBookmark.createdAt) }}</span>
        </div>
      </article>
      <p v-else class="muted-label">未能读取已有收藏详情，可以回到收藏列表搜索这个链接。</p>
      <div class="modal-actions-row">
        <button class="secondary-button full-width" type="button" @click="closeDuplicateBookmarkModal">
          我知道了
        </button>
        <button
          v-if="state.duplicateBookmark"
          class="primary-button full-width"
          type="button"
          @click="openEditFromDuplicate"
        >
          去编辑
        </button>
      </div>
    </div>
  </ModalDialog>

  <ModalDialog
    title="无法完成总结"
    :open="state.summaryFailureModalOpen"
    @close="closeSummaryFailureModal"
  >
    <div class="modal-form">
      <p class="modal-lead">{{ state.summaryFailureMessage }}</p>
      <p class="muted-label">
        链接已保留。自动总结只是增强能力，你仍然可以手动填写标题、总结和标签后保存。
      </p>
      <div class="modal-actions-row">
        <button class="secondary-button full-width" type="button" @click="closeSummaryFailureModal">
          取消
        </button>
        <button class="primary-button full-width" type="button" @click="continueManualBookmark">
          手动保存
        </button>
      </div>
    </div>
  </ModalDialog>

  <main v-if="!sessionStore.user" class="center-page">
    <section class="empty-state">
      <p class="eyebrow">需要登录</p>
      <h1>登录后管理你的收藏</h1>
      <p>这里用于新增、筛选、编辑、删除收藏，并设置公开或私有。</p>
      <RouterLink class="primary-button" to="/login">登录 / 注册</RouterLink>
    </section>
  </main>

  <main v-else class="workspace-page pro-workspace">
    <ProfileSummaryCard
      :user="sessionStore.user"
      :wecom-kf-ready="state.wecomKfReady"
      :wecom-kf-bound="state.wecomKfBound"
      @edit="openProfileModal"
      @copied="state.status = $event"
      @create-public-page="openCreatePublicPageModal"
      @wecom-bind="openWecomKfBindModal"
      @wecom-unbind="openWecomKfUnbindModal"
    />

    <section class="quick-create-card refined-create-card">
      <div class="quick-create-copy">
        <span class="quick-create-icon"><Icon name="addbtn" :size="22" /></span>
        <div>
          <p class="eyebrow">Quick Capture</p>
          <h2>新增收藏</h2>
          <p>粘贴文章链接，系统会自动抓取、理解并总结。新收藏默认私有，确认适合分享后再改为公开。</p>
        </div>
      </div>

      <form class="quick-create-form" @submit.prevent="submitNewBookmark">
        <div class="quick-input-wrap">
          <Icon name="link" :size="16" />
          <input v-model="state.addUrl" type="url" placeholder="https://example.com/article" required />
        </div>
        <button class="primary-button quick-submit-button" type="submit" :disabled="state.summarizing">
          {{ state.summarizing ? '总结中...' : '收藏并总结' }}
        </button>
      </form>
    </section>

    <section class="collection-shell">
      <div class="collection-head">
        <div>
          <h1>{{ state.viewMode === 'time' ? '全部收藏' : '分类视图' }}</h1>
          <p>
            {{
              state.viewMode === 'time'
                ? `共 ${state.bookmarkTotal} 条内容`
                : '按分类浏览你的收藏内容，每个分类默认展示 3 条'
            }}
          </p>
        </div>
        <div class="collection-actions">
          <button
            v-if="state.viewMode === 'category'"
            class="secondary-button nav-link-with-icon"
            type="button"
            @click="state.categoryCreateModalOpen = true"
          >
            <Icon name="plus" :size="14" />
            新增分类
          </button>
          <div class="view-switch">
            <button
              type="button"
              :class="{ active: state.viewMode === 'time' }"
              @click="setViewMode('time')"
            >
              <Icon name="clock" :size="14" />
              时间视图
            </button>
            <button
              type="button"
              :class="{ active: state.viewMode === 'category' }"
              @click="setViewMode('category')"
            >
              <Icon name="folder" :size="14" />
              分类视图
            </button>
          </div>
        </div>
      </div>

      <BookmarkFilters
        v-model="state.filters"
        :categories="state.categories"
        :mode="state.viewMode"
        show-manage-categories
        @manage-categories="state.categoryCreateModalOpen = true"
      />

      <section v-if="state.viewMode === 'time'" class="article-board flat-board">
        <div class="article-board-head">
          <div>
            <p class="eyebrow">Timeline</p>
            <h2>{{ state.bookmarkTotal }} 条收藏</h2>
          </div>
          <p class="status-line">{{ state.loading ? '加载中' : state.status }}</p>
        </div>

        <div class="timeline-list">
          <section v-for="group in timelineGroups" :key="group.date" class="timeline-group">
            <h3>{{ group.date }}</h3>
            <div class="article-list">
              <BookmarkListItem
                v-for="bookmark in group.items"
                :key="bookmark.id"
                :bookmark="bookmark"
                :categories="state.categories"
                @edit="openEditModal"
                @delete="openDeleteModal"
              />
            </div>
          </section>
          <section v-if="!filteredBookmarks.length" class="empty-inline">
            <h3>没有符合条件的收藏</h3>
            <p>可以调整搜索关键词、分类、标签或时间筛选。</p>
          </section>
        </div>

        <PaginationBar
          :page="state.filters.page"
          :total-pages="totalPages"
          :total="state.bookmarkTotal"
          @change="setPage"
        />
      </section>

      <section v-else class="category-view-board">
        <section v-for="group in categoryGroups" :key="group.category.id" class="category-section-card">
          <div class="category-section-head">
            <div>
              <p class="eyebrow">Folder</p>
              <h2>{{ group.category.name }}</h2>
              <p>{{ group.items.length }} 条收藏</p>
            </div>
            <RouterLink class="ghost-button" :to="`/app/categories/${group.category.id}`">
              查看详情
            </RouterLink>
          </div>

          <div class="category-preview-list">
            <article v-for="bookmark in group.previewItems" :key="bookmark.id" class="category-preview-card">
              <h3>{{ bookmark.title ?? '未命名收藏' }}</h3>
              <p>{{ bookmark.description ?? '暂无总结，可能还在处理或需要补充信息。' }}</p>
            </article>
          </div>
        </section>

        <section v-if="!categoryGroups.length" class="empty-inline">
          <h3>暂无分类内容</h3>
          <p>可以新建分类，或调整当前筛选条件。</p>
        </section>
      </section>
    </section>

    <ModalDialog title="新增分类" :open="state.categoryCreateModalOpen" @close="state.categoryCreateModalOpen = false">
      <form class="modal-form" @submit.prevent="submitNewCategory">
        <div class="form-field">
          <label>分类名称</label>
          <p>用于在分类视图和收藏编辑中归档内容。</p>
          <input v-model="state.newCategoryForm.name" placeholder="例如：AI 产品" />
        </div>
        <div class="form-field">
          <label>分类描述</label>
          <p>当前先作为页面说明预留，后续可以接入后端保存。</p>
          <textarea v-model="state.newCategoryForm.description" placeholder="简单说明这个分类收藏什么"></textarea>
        </div>
        <button class="primary-button full-width" type="submit">创建分类</button>
      </form>
    </ModalDialog>

    <ModalDialog title="修改个人信息" :open="state.profileModalOpen" @close="state.profileModalOpen = false">
      <form class="modal-form" @submit.prevent="saveProfile">
        <div class="form-field llm-settings-field">
          <label>摘要模型</label>
          <FormSelect
            v-if="llmSelectOptions.length"
            v-model="state.llmForm.provider"
            :options="llmSelectOptions"
            placeholder="选择模型"
          />
          <p v-else-if="state.llmLoadError" class="llm-empty-hint">{{ state.llmLoadError }}</p>
          <p v-else class="llm-empty-hint">暂无可选模型，请在服务器 backend/.env 配置 LLM_API_KEY 或 KIMI_API_KEY 后重启后端。</p>
        </div>

        <div class="form-field">
          <label>展示名称</label>
          <input v-model="state.profileForm.displayName" placeholder="例如：Minor" />
        </div>
        <div v-if="sessionStore.user?.username" class="form-field">
          <label>公开页用户名</label>
          <p>创建后不可修改，公开链接为 /users/{{ sessionStore.user.username }}。</p>
          <input :value="sessionStore.user.username" disabled />
        </div>
        <div v-else class="form-field">
          <label>公开收藏页</label>
          <p>你还没有创建公开收藏页，创建后才会生成 /users/用户名 链接。</p>
          <button class="secondary-button" type="button" @click="state.profileModalOpen = false; openCreatePublicPageModal()">
            创建公开收藏页
          </button>
        </div>
        <div class="form-field">
          <label>收藏方向简介</label>
          <p>告诉访问者你主要收藏哪些领域的内容。</p>
          <textarea v-model="state.profileForm.bio" placeholder="例如：AI 产品、独立开发、效率工具"></textarea>
        </div>

        <button class="primary-button full-width" type="submit" :disabled="state.savingProfile">
          {{ state.savingProfile ? '保存中' : '保存' }}
        </button>
      </form>
    </ModalDialog>

    <ModalDialog title="确认收藏" size="wide" :open="state.confirmModalOpen" @close="closeConfirmModal">
      <form class="modal-form bookmark-edit-form" @submit.prevent="confirmBookmarkSave">
        <p v-if="state.confirmModalManual" class="modal-lead">
          自动总结未完成，请手动填写标题、总结和标签。链接已保留，保存后会写入你的收藏库。
        </p>
        <p v-else class="modal-lead">
          AI 已阅读文章并生成总结，你可以修改标题、总结、标签和分类后再保存。
        </p>
        <p v-if="!state.confirmModalManual && state.confirmModalPageType" class="page-type-note">
          页面类型：{{ pageTypeLabel(state.confirmModalPageType) }}
        </p>
        <p v-if="!state.confirmModalManual && state.confirmModalModel === 'stub-summarizer'" class="modal-warning">
          当前未调用真实大模型，只是截取了网页正文前 {{ BOOKMARK_SUMMARY_MAX_LENGTH }} 字。请配置 DeepSeek 后重新总结。
        </p>
        <div class="form-field">
          <label>文章标题</label>
          <input v-model="state.bookmarkForm.title" placeholder="请输入文章标题" />
        </div>
        <div class="form-field">
          <label>文章总结<span class="field-hint" style="margin-left:auto">{{ summaryCharCount }} / {{ BOOKMARK_SUMMARY_MAX_LENGTH }} 字</span></label>
          <textarea
            v-model="state.bookmarkForm.description"
            placeholder="请输入文章总结"
            :maxlength="BOOKMARK_SUMMARY_MAX_LENGTH"
            @input="syncBookmarkDescriptionLimit"
          ></textarea>
        </div>
        <div class="form-field">
          <label>文章标签</label>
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
        <div class="form-row-pair">
          <div class="form-field">
            <label>所属分类</label>
            <FormSelect v-model="state.bookmarkForm.categoryId" :options="categoryOptions" placeholder="选择分类" />
          </div>
          <div class="form-field">
            <label>可见范围</label>
            <FormSelect v-model="state.bookmarkForm.visibility" :options="VISIBILITY_OPTIONS" />
          </div>
        </div>
        <button class="primary-button full-width" type="submit">保存收藏</button>
      </form>
    </ModalDialog>

    <ModalDialog title="编辑收藏" size="wide" :open="state.editModalOpen" @close="state.editModalOpen = false">
      <form class="modal-form bookmark-edit-form" @submit.prevent="saveBookmark">
        <div class="form-row-pair">
          <div class="form-field">
            <label>所属分类</label>
            <FormSelect v-model="state.bookmarkForm.categoryId" :options="categoryOptions" placeholder="选择分类" />
          </div>
          <div class="form-field">
            <label>可见范围</label>
            <FormSelect v-model="state.bookmarkForm.visibility" :options="VISIBILITY_OPTIONS" />
          </div>
        </div>
        <div class="form-field">
          <label>文章标题</label>
          <input v-model="state.bookmarkForm.title" placeholder="请输入文章标题" />
        </div>
        <div class="form-field">
          <label>文章总结<span class="field-hint" style="margin-left:auto">{{ summaryCharCount }} / {{ BOOKMARK_SUMMARY_MAX_LENGTH }} 字</span></label>
          <textarea
            v-model="state.bookmarkForm.description"
            placeholder="请输入文章总结"
            :maxlength="BOOKMARK_SUMMARY_MAX_LENGTH"
            @input="syncBookmarkDescriptionLimit"
          ></textarea>
        </div>
        <div class="form-field">
          <label>文章标签</label>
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
        <button class="primary-button full-width" type="submit">保存修改</button>
      </form>
    </ModalDialog>

    <CreatePublicPageModal
      :open="state.createPublicPageModalOpen"
      @close="state.createPublicPageModalOpen = false; state.resumeBookmarkSaveAfterPublicPage = false"
      @success="handlePublicPageCreated"
    />

    <WecomKfBindingModal
      :open="state.wecomKfModalOpen"
      @close="closeWecomKfBindModal"
      @notice="state.status = $event"
    />

    <ModalDialog title="解除微信绑定" :open="state.wecomKfUnbindModalOpen" @close="state.wecomKfUnbindModalOpen = false">
      <div class="modal-form">
        <p class="modal-lead">解除后，微信客服发送的链接将不再自动收藏到当前账号。</p>
        <div class="modal-actions-row">
          <button class="secondary-button full-width" type="button" @click="state.wecomKfUnbindModalOpen = false">
            取消
          </button>
          <button class="danger-button full-width" type="button" :disabled="state.unbindingWecomKf" @click="confirmWecomKfUnbind">
            {{ state.unbindingWecomKf ? '解除中...' : '确认解除' }}
          </button>
        </div>
      </div>
    </ModalDialog>

    <ModalDialog title="删除收藏" :open="state.deleteModalOpen" @close="state.deleteModalOpen = false">
      <div class="modal-form">
        <p>确定删除「{{ state.selectedBookmark?.title ?? '未命名收藏' }}」吗？这个操作会从你的收藏中心移除它。</p>
        <button class="danger-button full-width" type="button" @click="confirmDelete">确认删除</button>
      </div>
    </ModalDialog>
  </main>
</template>

<style scoped>
.llm-settings-field :deep(.form-select) {
  width: 100%;
}

.llm-settings-field :deep(.filter-chip-button) {
  width: 100%;
  justify-content: space-between;
}

.llm-empty-hint {
  margin: 0;
  color: rgb(100 116 139);
  font-size: 0.875rem;
}
</style>
