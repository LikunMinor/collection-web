<script setup>
defineProps({
  open: {
    type: Boolean,
    default: false
  },
  message: {
    type: String,
    default: '正在抓取并总结文章，请稍候...'
  }
});
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="summarize-loading-overlay" role="alertdialog" aria-modal="true" aria-live="assertive">
      <div class="summarize-loading-panel">
        <div class="summarize-loading-spinner" aria-hidden="true"></div>
        <p class="summarize-loading-eyebrow">AI Reading</p>
        <h2>正在生成总结</h2>
        <p>{{ message }}</p>
        <p class="summarize-loading-hint">请勿关闭页面或进行其他操作</p>
      </div>
    </div>
  </Teleport>
</template>
