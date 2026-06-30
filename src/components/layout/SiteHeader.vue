<script setup>
import { useRouter } from 'vue-router';

import logoUrl from '../../assets/logo.svg';
import { clearSession, sessionStore } from '../../stores/sessionStore.js';

const router = useRouter();

async function logout() {
  await clearSession();
  router.push('/');
}
</script>

<template>
  <header class="site-header">
    <RouterLink class="brand" to="/">
      <img class="brand-logo" :src="logoUrl" alt="Minor" />
      <span>
        <strong>Minor</strong>
        <small>AI 收藏助手</small>
      </span>
    </RouterLink>

    <nav class="nav-actions">
      <RouterLink to="/">首页</RouterLink>
      <RouterLink to="/app">我的收藏</RouterLink>
      <RouterLink v-if="sessionStore.user?.username" :to="`/users/${sessionStore.user.username}`">
        公开页
      </RouterLink>
      <RouterLink v-if="sessionStore.user?.role === 'owner'" to="/app/admin">管理</RouterLink>
      <button v-if="sessionStore.user" class="ghost-button" type="button" @click="logout">
        退出
      </button>
      <RouterLink v-else class="primary-button nav-login" to="/login">登录 / 注册</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.nav-login {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}
</style>
