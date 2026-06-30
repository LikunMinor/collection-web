<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import {
  getRegisterHints,
  login,
  register,
  resetPassword,
  sendPasswordResetCode,
  sendRegisterVerificationCode
} from '../api/auth.js';
import { setSessionUser } from '../stores/sessionStore.js';
import { evaluatePasswordStrength, isPasswordStrongEnough } from '../utils/password-strength.js';

const route = useRoute();
const router = useRouter();

const mode = ref('login');
const submitting = ref(false);
const sendingCode = ref(false);
const countdown = ref(0);
const errorMessage = ref('');
const successMessage = ref('');
const inviteRequired = ref(true);
const bootstrapOwnerRegistration = ref(false);
let countdownTimer = null;

const form = reactive({
  email: '',
  password: '',
  confirmPassword: '',
  inviteCode: '',
  verificationCode: ''
});

const title = computed(() => {
  if (mode.value === 'register') return '注册 Minor';
  if (mode.value === 'forgot') return '重置密码';
  return '登录 Minor';
});
const needsCode = computed(() => mode.value === 'register' || mode.value === 'forgot');
const needsPasswordStrength = computed(() => mode.value === 'register' || mode.value === 'forgot');
const passwordStrength = computed(() => evaluatePasswordStrength(form.password));
const canSendCode = computed(
  () => needsCode.value && form.email.trim() && countdown.value === 0 && !sendingCode.value
);

function switchMode(nextMode) {
  mode.value = nextMode;
  errorMessage.value = '';
  successMessage.value = '';
  if (nextMode === 'register') {
    loadRegisterHints();
  }
}

async function loadRegisterHints() {
  const email = form.email.trim();
  if (!email || !email.includes('@')) {
    inviteRequired.value = true;
    bootstrapOwnerRegistration.value = false;
    return;
  }

  try {
    const hints = await getRegisterHints(email);
    inviteRequired.value = hints.inviteRequired;
    bootstrapOwnerRegistration.value = hints.bootstrapOwner;
  } catch {
    inviteRequired.value = true;
    bootstrapOwnerRegistration.value = false;
  }
}

watch(
  () => form.email,
  () => {
    if (mode.value === 'register') {
      loadRegisterHints();
    }
  }
);

function startCountdown(seconds) {
  countdown.value = seconds;
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
  countdownTimer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) {
      countdown.value = 0;
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }, 1000);
}

async function sendVerificationCode() {
  errorMessage.value = '';
  sendingCode.value = true;
  try {
    const send = mode.value === 'forgot' ? sendPasswordResetCode : sendRegisterVerificationCode;
    const result = await send({ email: form.email.trim() });
    startCountdown(result.retryAfterSeconds ?? 60);
  } catch (error) {
    if (error.retryAfterSeconds) {
      startCountdown(error.retryAfterSeconds);
    }
    errorMessage.value = error.message;
  } finally {
    sendingCode.value = false;
  }
}

async function submit() {
  errorMessage.value = '';
  successMessage.value = '';
  submitting.value = true;
  try {
    if (mode.value === 'forgot') {
      if (!isPasswordStrongEnough(form.password)) {
        throw new Error('密码强度过低，请使用至少 8 位且包含字母和数字的密码');
      }
      if (form.password !== form.confirmPassword) {
        throw new Error('两次输入的密码不一致');
      }
      const verificationCode = form.verificationCode.trim();
      if (!/^\d{6}$/.test(verificationCode)) {
        throw new Error('请输入 6 位数字验证码');
      }
      await resetPassword({
        email: form.email,
        password: form.password,
        verificationCode
      });
      form.password = '';
      form.confirmPassword = '';
      form.verificationCode = '';
      switchMode('login');
      successMessage.value = '密码已重置，请使用新密码登录';
      return;
    }

    if (mode.value === 'register') {
      if (inviteRequired.value && !form.inviteCode.trim()) {
        throw new Error('请填写邀请码');
      }
      if (!isPasswordStrongEnough(form.password)) {
        throw new Error('密码强度过低，请使用至少 8 位且包含字母和数字的密码');
      }
      if (form.password !== form.confirmPassword) {
        throw new Error('两次输入的密码不一致');
      }
      const verificationCode = form.verificationCode.trim();
      if (!/^\d{6}$/.test(verificationCode)) {
        throw new Error('请输入 6 位数字验证码');
      }
      const data = await register({
        email: form.email,
        password: form.password,
        inviteCode: inviteRequired.value ? form.inviteCode : '',
        verificationCode
      });
      setSessionUser(data.user);
    } else {
      const data = await login({
        email: form.email,
        password: form.password
      });
      setSessionUser(data.user);
    }

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/app';
    await router.replace(redirect);
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    submitting.value = false;
  }
}

onBeforeUnmount(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
});
</script>

<template>
  <section class="auth-page">
    <div class="auth-card">
      <p class="eyebrow">账号入口</p>
      <h1>{{ title }}</h1>
      <p class="muted">
        {{
          mode === 'forgot'
            ? '输入注册邮箱，获取验证码后设置新密码。'
            : '本站为邀请制，注册需要邮箱验证码；站长首次注册可免邀请码。'
        }}
      </p>

      <div v-if="mode !== 'forgot'" class="auth-tabs">
        <button
          class="auth-tab"
          :class="{ active: mode === 'login' }"
          type="button"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          class="auth-tab"
          :class="{ active: mode === 'register' }"
          type="button"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <form class="stack-form" novalidate @submit.prevent="submit">
        <label>
          邮箱
          <input v-model="form.email" type="email" required autocomplete="email" />
        </label>
        <label v-if="needsCode">
          邮箱验证码
          <div class="verification-row">
            <input
              v-model="form.verificationCode"
              type="text"
              required
              inputmode="numeric"
              maxlength="6"
              autocomplete="one-time-code"
              placeholder="6 位数字"
            />
            <button
              class="ghost-button"
              type="button"
              :disabled="!canSendCode"
              @click="sendVerificationCode"
            >
              {{ sendingCode ? '发送中' : countdown > 0 ? `${countdown}s` : '发送验证码' }}
            </button>
          </div>
        </label>
        <label>
          {{ mode === 'forgot' ? '新密码' : '密码' }}
          <input
            v-model="form.password"
            type="password"
            required
            minlength="8"
            :autocomplete="needsPasswordStrength ? 'new-password' : 'current-password'"
          />
          <div v-if="needsPasswordStrength && form.password" class="password-strength">
            <div class="password-strength-bar">
              <span
                class="password-strength-segment"
                :class="{
                  active: passwordStrength.score >= 1,
                  low: passwordStrength.score >= 1 && passwordStrength.level !== 'high',
                  high: passwordStrength.level === 'high'
                }"
              />
              <span
                class="password-strength-segment"
                :class="{
                  active: passwordStrength.score >= 2,
                  medium: passwordStrength.level === 'medium',
                  high: passwordStrength.level === 'high'
                }"
              />
              <span
                class="password-strength-segment"
                :class="{
                  active: passwordStrength.score >= 3,
                  high: passwordStrength.level === 'high'
                }"
              />
            </div>
            <span
              class="password-strength-label"
              :class="passwordStrength.level"
            >
              {{ passwordStrength.label }}
            </span>
          </div>
          <p v-if="needsPasswordStrength" class="password-hint muted">
            至少 8 位，含字母和数字为「中」，更长且含大小写/符号为「高」
          </p>
        </label>
        <label v-if="needsPasswordStrength">
          确认密码
          <input
            v-model="form.confirmPassword"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
          />
        </label>
        <label v-if="mode === 'register' && inviteRequired">
          邀请码
          <input v-model="form.inviteCode" type="text" required placeholder="例如 MINOR-AB12CD34" />
        </label>
        <p v-else-if="mode === 'register' && bootstrapOwnerRegistration" class="muted bootstrap-note">
          当前为站长首次注册，无需邀请码。
        </p>
        <button class="primary-button full-width" type="submit" :disabled="submitting">
          {{
            submitting
              ? '提交中'
              : mode === 'login'
                ? '登录'
                : mode === 'forgot'
                  ? '重置密码'
                  : '注册'
          }}
        </button>
        <div class="auth-links">
          <button
            v-if="mode === 'login'"
            class="link-button"
            type="button"
            @click="switchMode('forgot')"
          >
            忘记密码？
          </button>
          <button
            v-if="mode === 'forgot'"
            class="link-button"
            type="button"
            @click="switchMode('login')"
          >
            返回登录
          </button>
        </div>
        <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>
        <p v-if="successMessage" class="form-success">{{ successMessage }}</p>
      </form>
    </div>
  </section>
</template>

<style scoped>
.auth-page {
  min-height: 70vh;
  display: grid;
  place-items: center;
  padding: 2rem 1rem;
}

.auth-card {
  width: min(100%, 28rem);
  display: grid;
  gap: 1rem;
  padding: 1.75rem;
  border: 1px solid rgb(226 232 240);
  border-radius: 1rem;
  background: white;
}

.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.auth-tab {
  border: 1px solid rgb(226 232 240);
  border-radius: 999px;
  padding: 0.55rem 0.75rem;
  background: white;
}

.auth-tab.active {
  border-color: rgb(15 23 42);
  background: rgb(15 23 42);
  color: white;
}

.verification-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
  align-items: center;
}

.password-strength {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.password-strength-bar {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.35rem;
}

.password-strength-segment {
  height: 0.35rem;
  border-radius: 999px;
  background: rgb(226 232 240);
}

.password-strength-segment.active.low {
  background: rgb(239 68 68);
}

.password-strength-segment.active.medium {
  background: rgb(249 115 22);
}

.password-strength-segment.active.high {
  background: rgb(34 197 94);
}

.password-strength-label {
  min-width: 1.25rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.password-strength-label.low {
  color: rgb(239 68 68);
}

.password-strength-label.medium {
  color: rgb(249 115 22);
}

.password-strength-label.high {
  color: rgb(34 197 94);
}

.password-hint {
  margin: 0.35rem 0 0;
  font-size: 0.8rem;
}

.bootstrap-note {
  margin: 0;
  padding: 0.75rem 0.9rem;
  border-radius: 0.75rem;
  background: rgb(240 253 244);
  color: rgb(21 128 61);
}

.auth-links {
  display: flex;
  justify-content: flex-end;
}

.link-button {
  border: none;
  background: none;
  padding: 0;
  font-size: 0.875rem;
  color: rgb(37 99 235);
  cursor: pointer;
}

.link-button:hover {
  text-decoration: underline;
}

.form-success {
  margin: 0;
  font-size: 0.875rem;
  color: rgb(21 128 61);
}
</style>
