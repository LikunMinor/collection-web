<script setup>
defineProps({
  type: {
    type: String,
    required: true
  }
});
</script>

<template>
  <main class="legal-page">
    <section class="legal-card">
      <p class="eyebrow">{{ type === 'privacy' ? 'Privacy' : 'Terms' }}</p>
      <h1>{{ type === 'privacy' ? '隐私政策' : '用户条款' }}</h1>
      <p>
        当前页面是产品早期占位版本。正式上线前需要补齐完整法律文本，包括账号体系、企业微信客服消息处理、AI
        总结数据使用、用户公开收藏展示、删除与导出机制等内容。
      </p>
      <div class="legal-list">
        <article>
          <h2>数据处理范围</h2>
          <p>系统仅围绕用户提交的链接、AI 摘要、分类、标签、备注和必要处理元数据提供服务。</p>
        </article>
        <article>
          <h2>公开与私有</h2>
          <p>新收藏默认私有。只有用户主动设置为公开的收藏才会出现在公开收藏页。</p>
        </article>
        <article>
          <h2>第三方服务</h2>
          <p>后续接入微信登录、企业微信客服和大模型服务时，需要在本页面补充第三方处理说明。</p>
        </article>
      </div>
    </section>
  </main>
</template>
