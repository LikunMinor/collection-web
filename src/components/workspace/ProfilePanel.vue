<script setup>
import { reactive, ref, watch } from 'vue';

import { changePassword, updateProfile } from '../../api/auth.js';
import { sessionStore } from '../../stores/sessionStore.js';
import { evaluatePasswordStrength, isPasswordStrongEnough } from '../../utils/password-strength.js';

const emit = defineEmits(['saved', 'error']);

const form = reactive({
  displayName: '',
  bio: ''
});

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});
const changingPassword = ref(false);

watch(
  () => sessionStore.user,
  (user) => {
    form.displayName = user?.displayName ?? '';
    form.bio = user?.bio ?? '';
  },
  { immediate: true }
);

async function submit() {
  try {
    const { user } = await updateProfile({ ...form });
    sessionStore.user = user;
    emit('saved', '资料已保存');
  } catch (error) {
    emit('error', error.message);
  }
}

async function submitPassword() {
  if (!isPasswordStrongEnough(passwordForm.newPassword)) {
    emit('error', '新密码强度过低，请使用至少 8 位且包含字母和数字的密码');
    return;
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    emit('error', '两次输入的新密码不一致');
    return;
  }

  changingPassword.value = true;
  try {
    await changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    });
    passwordForm.oldPassword = '';
    passwordForm.newPassword = '';
    passwordForm.confirmPassword = '';
    emit('saved', '密码已修改');
  } catch (error) {
    emit('error', error.message);
  } finally {
    changingPassword.value = false;
  }
}
</script>

<template>
  <section class="profile-panel">
    <div>
      <p class="eyebrow">个人后台</p>
      <h1>我的收藏管理</h1>
      <p class="muted">公开页：/users/{{ sessionStore.user?.username }}（注册后不可修改）</p>
    </div>
    <form class="profile-form" @submit.prevent="submit">
      <input v-model="form.displayName" placeholder="展示名称" />
      <input v-model="form.bio" placeholder="描述你的收藏方向" />
      <button class="secondary-button" type="submit">保存资料</button>
    </form>
    <form class="profile-form password-form" @submit.prevent="submitPassword">
      <input
        v-model="passwordForm.oldPassword"
        type="password"
        placeholder="当前密码"
        autocomplete="current-password"
        required
      />
      <input
        v-model="passwordForm.newPassword"
        type="password"
        placeholder="新密码（至少 8 位，含字母和数字）"
        autocomplete="new-password"
        minlength="8"
        required
      />
      <span
        v-if="passwordForm.newPassword"
        class="password-level"
        :class="evaluatePasswordStrength(passwordForm.newPassword).level"
      >
        强度：{{ evaluatePasswordStrength(passwordForm.newPassword).label }}
      </span>
      <input
        v-model="passwordForm.confirmPassword"
        type="password"
        placeholder="确认新密码"
        autocomplete="new-password"
        minlength="8"
        required
      />
      <button class="secondary-button" type="submit" :disabled="changingPassword">
        {{ changingPassword ? '修改中' : '修改密码' }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.password-form {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgb(226 232 240);
}

.password-level {
  font-size: 0.8rem;
  font-weight: 600;
}

.password-level.low {
  color: rgb(239 68 68);
}

.password-level.medium {
  color: rgb(249 115 22);
}

.password-level.high {
  color: rgb(34 197 94);
}
</style>
