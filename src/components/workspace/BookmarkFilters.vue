<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import FilterDropdown from './FilterDropdown.vue';

const props = defineProps({
  categories: {
    type: Array,
    required: true
  },
  tagOptions: {
    type: Array,
    default: () => []
  },
  modelValue: {
    type: Object,
    required: true
  },
  mode: {
    type: String,
    default: 'time'
  },
  showManageCategories: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:modelValue', 'manageCategories']);

const rootEl = ref(null);
const openKey = ref(null);

const TIME_OPTIONS = [
  { value: 'all', label: '全部时间' },
  { value: '7', label: '最近7天' },
  { value: '30', label: '最近30天' },
  { value: '90', label: '最近90天' }
];

const PAGE_SIZE_OPTIONS = [
  { value: 10, label: '10 条' },
  { value: 20, label: '20 条' },
  { value: 30, label: '30 条' }
];

const selectedCategory = computed(() =>
  props.categories.find((category) => props.modelValue.categoryIds?.[0] === category.id) ?? null
);

const selectedTags = computed(() => props.modelValue.selectedTags ?? []);

const categoryButtonText = computed(() => selectedCategory.value?.name ?? '分类筛选');
const tagButtonText = computed(() => {
  if (!selectedTags.value.length) {
    return '标签筛选';
  }
  if (selectedTags.value.length === 1) {
    return selectedTags.value[0];
  }
  return `已选 ${selectedTags.value.length} 个标签`;
});
const timeButtonText = computed(() => {
  if (props.modelValue.timeRange === 'all') {
    return '时间筛选';
  }
  return timeLabel(props.modelValue.timeRange);
});
const pageSizeButtonText = computed(() => `${props.modelValue.pageSize} 条`);

const showCategoryFilter = computed(() => props.mode !== 'category');

const selectedChips = computed(() => {
  const chips = [];
  if (showCategoryFilter.value && selectedCategory.value) {
    chips.push({
      key: `category-${selectedCategory.value.id}`,
      label: selectedCategory.value.name,
      remove: () => patchFilter({ categoryIds: [], page: 1 })
    });
  }
  for (const tag of selectedTags.value) {
    chips.push({
      key: `tag-${tag}`,
      label: tag,
      remove: () =>
        patchFilter({
          selectedTags: selectedTags.value.filter((item) => item !== tag),
          page: 1
        })
    });
  }
  if (props.modelValue.timeRange !== 'all') {
    chips.push({
      key: 'time',
      label: timeLabel(props.modelValue.timeRange),
      remove: () => patchFilter({ timeRange: 'all', page: 1 })
    });
  }
  return chips;
});

function patchFilter(patch) {
  emit('update:modelValue', { ...props.modelValue, ...patch });
}

function toggleDropdown(key) {
  openKey.value = openKey.value === key ? null : key;
}

function closeDropdowns() {
  openKey.value = null;
}

function selectCategory(categoryId) {
  const currentId = selectedCategory.value?.id ?? '';
  if (categoryId === currentId) {
    closeDropdowns();
    return;
  }
  patchFilter({ categoryIds: categoryId ? [categoryId] : [], page: 1 });
  closeDropdowns();
}

function clearTags() {
  patchFilter({ selectedTags: [], page: 1 });
  closeDropdowns();
}

function toggleTag(tag) {
  const current = selectedTags.value;
  const next = current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag];
  patchFilter({ selectedTags: next, page: 1 });
}

function selectTimeRange(value) {
  if (value === props.modelValue.timeRange) {
    closeDropdowns();
    return;
  }
  patchFilter({ timeRange: value, page: 1 });
  closeDropdowns();
}

function selectPageSize(value) {
  if (value === props.modelValue.pageSize) {
    closeDropdowns();
    return;
  }
  patchFilter({ pageSize: value, page: 1 });
  closeDropdowns();
}

function clearFilters() {
  patchFilter({
    categoryIds: [],
    selectedTags: [],
    timeRange: 'all',
    keyword: '',
    page: 1
  });
}

function closeOnOutsideClick(event) {
  if (!rootEl.value?.contains(event.target)) {
    closeDropdowns();
  }
}

function timeLabel(value) {
  const labels = {
    all: '全部时间',
    7: '最近7天',
    30: '最近30天',
    90: '最近90天'
  };
  return labels[value] ?? '全部时间';
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick));
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOnOutsideClick));
</script>

<template>
  <section
    ref="rootEl"
    class="filter-panel collection-filter-panel"
    :class="{
      'collection-filter-panel--category-mode': mode === 'category' && showManageCategories,
      'collection-filter-panel--category-mode-readonly': mode === 'category' && !showManageCategories
    }"
  >
    <div v-if="showCategoryFilter" class="filter-field category-filter-field">
      <FilterDropdown
        :button-text="categoryButtonText"
        :open="openKey === 'category'"
        @toggle="toggleDropdown('category')"
      >
        <button
          class="filter-option-row"
          :class="{ selected: !selectedCategory }"
          type="button"
          @click="selectCategory('')"
        >
          全部分类
        </button>
        <button
          v-for="category in categories"
          :key="category.id"
          class="filter-option-row"
          :class="{ selected: selectedCategory?.id === category.id }"
          type="button"
          @click="selectCategory(category.id)"
        >
          {{ category.name }}
        </button>
      </FilterDropdown>
    </div>

    <div class="filter-field">
      <FilterDropdown
        :button-text="tagButtonText"
        :open="openKey === 'tag'"
        @toggle="toggleDropdown('tag')"
      >
        <span v-if="!tagOptions.length" class="filter-empty-option">暂无文章标签</span>
        <button
          class="filter-option-row"
          :class="{ selected: !selectedTags.length }"
          type="button"
          @click="clearTags"
        >
          全部标签
        </button>
        <button
          v-for="tag in tagOptions"
          :key="tag"
          class="filter-option-row"
          :class="{ selected: selectedTags.includes(tag) }"
          type="button"
          @click="toggleTag(tag)"
        >
          {{ tag }}
        </button>
      </FilterDropdown>
    </div>

    <div class="filter-field">
      <FilterDropdown
        :button-text="timeButtonText"
        :open="openKey === 'time'"
        @toggle="toggleDropdown('time')"
      >
        <button
          v-for="option in TIME_OPTIONS"
          :key="option.value"
          class="filter-option-row"
          :class="{ selected: modelValue.timeRange === option.value }"
          type="button"
          @click="selectTimeRange(option.value)"
        >
          {{ option.label }}
        </button>
      </FilterDropdown>
    </div>

    <div class="filter-field search-filter-field">
      <div class="filter-input-shell">
        <span>SEARCH</span>
        <input
          :value="modelValue.keyword"
          placeholder="搜索标题或总结"
          @input="patchFilter({ keyword: $event.target.value, page: 1 })"
        />
      </div>
    </div>

    <div class="filter-field page-size-field">
      <FilterDropdown
        :button-text="pageSizeButtonText"
        :open="openKey === 'pageSize'"
        @toggle="toggleDropdown('pageSize')"
      >
        <button
          v-for="option in PAGE_SIZE_OPTIONS"
          :key="option.value"
          class="filter-option-row"
          :class="{ selected: modelValue.pageSize === option.value }"
          type="button"
          @click="selectPageSize(option.value)"
        >
          {{ option.label }}
        </button>
      </FilterDropdown>
    </div>

    <div class="selected-filter-row">
      <div>
        <span class="muted-label">已筛选：</span>
        <button
          v-for="chip in selectedChips"
          :key="chip.key"
          class="selected-chip"
          type="button"
          @click="chip.remove"
        >
          {{ chip.label }} x
        </button>
        <span v-if="!selectedChips.length" class="muted-label">暂无筛选条件</span>
      </div>
      <button class="clear-filter-button" type="button" @click="clearFilters">清空筛选</button>
    </div>
  </section>
</template>
