<script setup>
import { reactive, ref, watch } from 'vue';

import { createCategory, deleteCategory, updateCategory } from '../../api/categories.js';

const props = defineProps({
  categories: {
    type: Array,
    required: true
  }
});
const emit = defineEmits(['changed', 'error']);

const newCategoryName = ref('');
const draftNames = reactive({});

watch(
  () => props.categories,
  (categories) => {
    for (const category of categories) {
      draftNames[category.id] = category.name;
    }
  },
  { immediate: true }
);

async function addCategory() {
  const name = newCategoryName.value.trim();
  if (!name) {
    emit('error', '请输入分类名称');
    return;
  }

  try {
    await createCategory(name);
    newCategoryName.value = '';
    emit('changed', '分类已新增');
  } catch (error) {
    emit('error', error.message);
  }
}

async function renameCategory(category) {
  try {
    await updateCategory(category.id, { name: draftNames[category.id] });
    emit('changed', '分类已改名');
  } catch (error) {
    emit('error', error.message);
  }
}

async function removeCategory(categoryId) {
  try {
    await deleteCategory(categoryId);
    emit('changed', '分类已删除');
  } catch (error) {
    emit('error', error.message);
  }
}
</script>

<template>
  <section class="category-manager-card">
    <div class="category-manager-head">
      <div>
        <p class="eyebrow">Folders</p>
        <h2>分类管理</h2>
        <p>默认分类不可删除。新增分类后，可在收藏编辑里调整文章归属。</p>
      </div>

      <form class="category-create-form" @submit.prevent="addCategory">
        <div class="form-field compact">
          <label>新增分类</label>
          <input v-model="newCategoryName" placeholder="例如：AI 产品" />
        </div>
        <button class="primary-button" type="submit">新增</button>
      </form>
    </div>

    <div class="category-manager-list">
      <form
        v-for="category in categories"
        :key="category.id"
        class="category-manager-row"
        @submit.prevent="renameCategory(category)"
      >
        <div class="form-field compact">
          <label>{{ category.isDefault ? '默认分类' : '自定义分类' }}</label>
          <input v-model="draftNames[category.id]" />
        </div>
        <span class="category-badge" :class="{ default: category.isDefault }">
          {{ category.isDefault ? '默认' : '自定义' }}
        </span>
        <button class="ghost-button" type="submit">改名</button>
        <button
          v-if="!category.isDefault"
          class="danger-button"
          type="button"
          @click="removeCategory(category.id)"
        >
          删除
        </button>
      </form>
    </div>
  </section>
</template>
