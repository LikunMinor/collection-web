<script setup>
import { computed, onBeforeUnmount, reactive, watch } from 'vue';

import { createWecomKfBindingCode } from '../../api/channel-bindings.js';
import Icon from '../common/Icon.vue';
import ModalDialog from '../common/ModalDialog.vue';

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['close', 'notice']);

const KF_ENTRY_URL = String(import.meta.env.VITE_WECOM_KF_ENTRY_URL ?? '').trim();

const state = reactive({
  generating: false,
  code: '',
  expiresAt: null,
  error: '',
  copied: false,
  now: Date.now()
});

let countdownTimer = null;
let copiedTimer = null;

const expiresInSeconds = computed(() => {
  if (!state.expiresAt) {
    return 0;
  }
  return Math.max(0, Math.floor((new Date(state.expiresAt).getTime() - state.now) / 1000));
});

const expiresLabel = computed(() => {
  const total = expiresInSeconds.value;
  if (total <= 0) {
    return '已过期';
  }
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
});

function startCountdown() {
  stopCountdown();
  countdownTimer = window.setInterval(() => {
    state.now = Date.now();
    if (state.expiresAt && expiresInSeconds.value <= 0) {
      state.code = '';
      state.expiresAt = null;
      stopCountdown();
    }
  }, 1000);
}

function stopCountdown() {
  if (countdownTimer) {
    window.clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function resetState() {
  state.generating = false;
  state.code = '';
  state.expiresAt = null;
  state.error = '';
  state.copied = false;
  stopCountdown();
}

async function generateCode() {
  state.generating = true;
  state.error = '';
  try {
    const result = await createWecomKfBindingCode();
    state.code = result.code ?? '';
    state.expiresAt = result.expiresAt ?? null;
    state.now = Date.now();
    startCountdown();
  } catch (error) {
    state.error = error.message || '生成绑定码失败';
  } finally {
    state.generating = false;
  }
}

async function copyCode() {
  if (!state.code) {
    return;
  }
  await navigator.clipboard.writeText(state.code);
  state.copied = true;
  if (copiedTimer) {
    window.clearTimeout(copiedTimer);
  }
  copiedTimer = window.setTimeout(() => {
    state.copied = false;
  }, 2000);
  emit('notice', '绑定码已复制');
}

function openKfEntry() {
  if (!KF_ENTRY_URL) {
    return;
  }
  window.open(KF_ENTRY_URL, '_blank', 'noopener,noreferrer');
}

function handleClose() {
  emit('close');
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      resetState();
      generateCode();
    } else {
      resetState();
    }
  }
);

onBeforeUnmount(() => {
  stopCountdown();
  if (copiedTimer) {
    window.clearTimeout(copiedTimer);
  }
});
</script>

<template>
  <ModalDialog title="生成微信绑定码" :open="open" @close="handleClose">
    <div class="modal-form">
      <p class="modal-lead">将 6 位绑定码发送到微信客服，即可完成账号绑定。</p>
      <ol class="kf-steps">
        <li>复制下方绑定码（10 分钟内有效）</li>
        <li>打开微信客服会话</li>
        <li>发送绑定码，收到「绑定成功」即可</li>
      </ol>

      <p v-if="state.error" class="kf-error">{{ state.error }}</p>

      <div v-else-if="state.code" class="kf-code-card">
        <span class="kf-code">{{ state.code }}</span>
        <div class="kf-code-meta">
          <span class="kf-expire">剩余 {{ expiresLabel }}</span>
          <button class="copy-button kf-copy-button" type="button" @click="copyCode">
            <Icon name="copy" :size="14" />
            {{ state.copied ? '已复制' : '复制' }}
          </button>
        </div>
      </div>

      <p v-else-if="state.generating" class="kf-muted">正在生成绑定码...</p>

      <div class="modal-actions-row">
        <button class="secondary-button full-width nav-link-with-icon" type="button" :disabled="state.generating" @click="generateCode">
          <Icon name="refresh" :size="14" />
          {{ state.generating ? '生成中...' : '刷新绑定码' }}
        </button>
        <button
          v-if="KF_ENTRY_URL"
          class="primary-button full-width nav-link-with-icon"
          type="button"
          @click="openKfEntry"
        >
          <Icon name="wechat" :size="14" />
          打开微信客服
        </button>
      </div>
    </div>
  </ModalDialog>
</template>

<style scoped>
.kf-steps {
  margin: 0 0 1rem;
  padding-left: 1.1rem;
  color: rgb(51 65 85);
  font-size: 0.875rem;
  line-height: 1.6;
}

.kf-muted {
  margin: 0;
  color: rgb(100 116 139);
  font-size: 0.875rem;
}

.kf-error {
  margin: 0 0 1rem;
  color: rgb(220 38 38);
  font-size: 0.875rem;
}

.kf-code-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
  padding: 0.85rem 1rem;
  border: 1px dashed rgb(148 163 184);
  border-radius: 0.75rem;
  background: rgb(248 250 252);
}

.kf-code {
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: rgb(15 23 42);
}

.kf-code-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.35rem;
}

.kf-copy-button {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  width: auto;
  height: auto;
  padding: 0.35rem 0.65rem;
  border: 1px solid rgb(203 213 225);
  border-radius: 0.5rem;
  background: white;
  color: rgb(51 65 85);
  font-size: 0.8rem;
  font-weight: 700;
}
</style>
