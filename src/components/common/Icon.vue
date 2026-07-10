<script setup>
import { computed } from 'vue';

const ICON_CLASS = {
  copy: 'icon-copy',
  more: 'icon-gengduo',
  tag: 'icon-tag',
  home: 'icon-home',
  'arrow-down': 'icon-arrow-down',
  logout: 'icon-logout',
  clock: 'icon-clock',
  wechat: 'icon-wechat',
  addbtn: 'icon-addbtn',
  plus: 'icon-plus',
  bookmark: 'icon-bookmark',
  user: 'icon-User',
  search: 'icon-Search',
  lock: 'icon-lock',
  refresh: 'icon-refresh',
  'arrow-left': 'icon-arrow-left-bold',
  'arrow-right': 'icon-arrow-right-bold',
  folder: 'icon-folder',
  link: 'icon-all-link',
  edit: 'icon-edit',
  globe: 'icon-globe',
  delete: 'icon-delete',
  close: 'icon-plus'
};

const props = defineProps({
  name: {
    type: String,
    required: true
  },
  size: {
    type: [Number, String],
    default: 16
  },
  label: {
    type: String,
    default: ''
  }
});

const iconClass = computed(() => ICON_CLASS[props.name] ?? props.name);
const sizeStyle = computed(() => ({
  fontSize: typeof props.size === 'number' ? `${props.size}px` : props.size
}));
</script>

<template>
  <i
    class="iconfont app-icon"
    :class="[iconClass, { 'app-icon--close': name === 'close' }]"
    :style="sizeStyle"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    role="img"
  />
</template>
