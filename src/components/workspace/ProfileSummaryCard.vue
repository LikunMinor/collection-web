<script setup>
import { computed, ref } from 'vue';

import DropdownMenu from '../common/DropdownMenu.vue';
import Icon from '../common/Icon.vue';

const props = defineProps({
  user: {
    type: Object,
    required: true
  },
  editable: {
    type: Boolean,
    default: true
  },
  eyebrow: {
    type: String,
    default: '个人收藏中心'
  },
  wecomKfReady: {
    type: Boolean,
    default: false
  },
  wecomKfBound: {
    type: Boolean,
    default: false
  }
});
const emit = defineEmits(['edit', 'copied', 'createPublicPage', 'wecom-bind', 'wecom-unbind']);

const menuOpen = ref(false);
const hasPublicPage = computed(() => Boolean(props.user.username));
const publicUrl = computed(() =>
  hasPublicPage.value ? `${window.location.origin}/users/${props.user.username}` : ''
);
const avatarText = computed(() => (props.user.displayName || props.user.username || 'M').slice(0, 1));

async function copyUrl() {
  await navigator.clipboard.writeText(publicUrl.value);
  emit('copied', '公开收藏夹链接已复制');
}
</script>

<template>
  <section class="profile-summary-card">
    <div class="profile-avatar">{{ avatarText }}</div>
    <div class="profile-summary-main">
      <p class="eyebrow">{{ eyebrow }}</p>
      <h1>{{ user.displayName }}</h1>
      <p>{{ user.bio || '还没有填写收藏方向。' }}</p>
      <div v-if="hasPublicPage" class="public-url-row">
        <span>{{ publicUrl }}</span>
        <button class="copy-button" type="button" title="复制公开页面路径" @click="copyUrl">
          <Icon name="copy" :size="16" />
        </button>
      </div>
      <div v-else-if="editable" class="public-url-create">
        <p class="public-url-placeholder">尚未创建公开收藏页</p>
        <button class="secondary-button public-create-button" type="button" @click="emit('createPublicPage')">
          创建公开收藏页
        </button>
      </div>
      <p v-else class="public-url-placeholder">尚未创建公开收藏页</p>
    </div>
    <DropdownMenu v-if="editable" :open="menuOpen" @toggle="menuOpen = !menuOpen">
      <button class="menu-item" type="button" @click="emit('edit'); menuOpen = false">
        <Icon name="edit" />
        修改个人信息
      </button>
      <button
        v-if="wecomKfReady && !wecomKfBound"
        class="menu-item"
        type="button"
        @click="emit('wecom-bind'); menuOpen = false"
      >
        <Icon name="wechat" />
        生成微信绑定码
      </button>
      <button
        v-if="wecomKfReady && wecomKfBound"
        class="menu-item"
        type="button"
        @click="emit('wecom-unbind'); menuOpen = false"
      >
        <Icon name="lock" />
        解除微信绑定
      </button>
    </DropdownMenu>
  </section>
</template>
