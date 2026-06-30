<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';

import { sessionStore } from '../../stores/sessionStore.js';

const props = defineProps({
  variant: {
    type: String,
    default: 'not_enabled'
  }
});

const content = computed(() => {
  if (props.variant === 'not_found') {
    return {
      eyebrow: '公开收藏页',
      title: '没有找到这个公开收藏页',
      description: '链接可能已失效，或用户名不存在。请检查地址是否正确。',
      tips: ['确认链接是否完整', '公开页需用户创建后才会生效', '展示名称与公开页用户名可能不同']
    };
  }

  return {
    eyebrow: '公开收藏页',
    title: '该用户暂未开放公开收藏访问',
    description: '对方还没有创建公开收藏页，或选择了暂不对外展示。私有收藏内容不会通过此链接访问。',
    tips: ['公开收藏页需用户主动创建后才会开放', '未开通前，即使收藏设为公开也不会对外展示', '你可以返回首页，或登录后创建自己的公开页']
  };
});
</script>

<template>
  <section class="public-status-page">
    <div class="public-status-card">
      <div class="public-status-icon" :class="variant">
        <svg v-if="variant === 'not_enabled'" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 11V8a5 5 0 0110 0v3"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
          <rect
            x="5"
            y="11"
            width="14"
            height="10"
            rx="2.5"
            stroke="currentColor"
            stroke-width="1.8"
          />
          <circle cx="12" cy="16" r="1.2" fill="currentColor" />
        </svg>
        <svg v-else viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 8v4m0 4h.01M10.2 4.5l-6.4 11.1A2 2 0 005.6 19h12.8a2 2 0 001.8-3.4L13.8 4.5a2 2 0 00-3.6 0z"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <p class="eyebrow">{{ content.eyebrow }}</p>
      <h1>{{ content.title }}</h1>
      <p class="public-status-description">{{ content.description }}</p>

      <ul class="public-status-tips">
        <li v-for="tip in content.tips" :key="tip">{{ tip }}</li>
      </ul>

      <div class="public-status-actions">
        <RouterLink class="primary-button" to="/">返回首页</RouterLink>
        <RouterLink v-if="sessionStore.user" class="ghost-button" to="/app">进入我的收藏</RouterLink>
        <RouterLink v-else class="ghost-button" to="/">了解 Minor</RouterLink>
      </div>
    </div>
  </section>
</template>
