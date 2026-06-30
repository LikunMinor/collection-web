<script setup>
import { computed, ref, watch } from 'vue';

import { enablePublicPage } from '../../api/auth.js';
import { checkUsernameAvailability } from '../../api/publicCollections.js';
import { getUsernameValidationMessage, normalizeUsername } from '../../utils/username.js';
import ModalDialog from '../common/ModalDialog.vue';

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['close', 'success']);

const usernameInput = ref('');
const submitting = ref(false);
const checking = ref(false);
const availability = ref(null);
const submitError = ref('');
let checkTimer = null;

const normalizedUsername = computed(() => normalizeUsername(usernameInput.value));
const formatError = computed(() => getUsernameValidationMessage(usernameInput.value));
const previewUrl = computed(() =>
  normalizedUsername.value
    ? `${window.location.origin}/users/${normalizedUsername.value}`
    : `${window.location.origin}/users/你的用户名`
);

const canSubmit = computed(() => {
  return (
    !submitting.value &&
    !checking.value &&
    !formatError.value &&
    normalizedUsername.value &&
    availability.value?.available === true
  );
});

function resetForm() {
  usernameInput.value = '';
  submitting.value = false;
  checking.value = false;
  availability.value = null;
  submitError.value = '';
  if (checkTimer) {
    clearTimeout(checkTimer);
    checkTimer = null;
  }
}

async function runAvailabilityCheck(value) {
  const message = getUsernameValidationMessage(value);
  if (message) {
    availability.value = null;
    checking.value = false;
    return;
  }

  checking.value = true;
  try {
    availability.value = await checkUsernameAvailability(normalizedUsername.value);
  } catch {
    availability.value = { available: false, reason: 'unknown' };
  } finally {
    checking.value = false;
  }
}

watch(
  () => props.open,
  (open) => {
    if (!open) {
      resetForm();
    }
  }
);

watch(usernameInput, (value) => {
  submitError.value = '';
  availability.value = null;
  if (checkTimer) {
    clearTimeout(checkTimer);
  }
  if (!value.trim()) {
    checking.value = false;
    return;
  }
  if (getUsernameValidationMessage(value)) {
    checking.value = false;
    return;
  }
  checking.value = true;
  checkTimer = setTimeout(() => {
    runAvailabilityCheck(value);
  }, 350);
});

async function submit() {
  if (!canSubmit.value) {
    return;
  }

  submitting.value = true;
  submitError.value = '';
  try {
    const { user } = await enablePublicPage(normalizedUsername.value);
    emit('success', user);
    emit('close');
  } catch (error) {
    submitError.value = error.message || '创建失败，请换一个用户名重试';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <ModalDialog title="创建公开收藏页" :open="open" @close="$emit('close')">
    <form class="modal-form" @submit.prevent="submit">
      <div class="form-field full">
        <label>公开页用户名</label>
        <p>用于生成你的公开链接，例如 /users/minor。创建后不可修改，请谨慎填写。</p>
        <input
          v-model="usernameInput"
          placeholder="例如：minor"
          autocomplete="off"
          spellcheck="false"
        />
        <p v-if="formatError" class="form-error">{{ formatError }}</p>
        <p v-else-if="checking" class="form-hint">正在检查用户名是否可用…</p>
        <p v-else-if="availability?.available" class="form-success">用户名可用</p>
        <p v-else-if="availability && !availability.available" class="form-error">该用户名已被占用，请换一个</p>
      </div>

      <div class="form-field full">
        <label>预览链接</label>
        <p class="public-page-preview">{{ previewUrl }}</p>
      </div>

      <div class="public-page-notes">
        <p class="public-page-notes-title">说明</p>
        <ul class="public-page-rules">
          <li>3–20 位，小写字母、数字、下划线、连字符</li>
          <li>创建后才会对外开放公开收藏内容</li>
          <li>未创建公开页前，即使收藏设为公开也不会对外展示</li>
        </ul>
      </div>

      <p v-if="submitError" class="form-error">{{ submitError }}</p>
      <button class="primary-button full-width" type="submit" :disabled="!canSubmit">
        {{ submitting ? '创建中…' : '确认创建公开页' }}
      </button>
    </form>
  </ModalDialog>
</template>
