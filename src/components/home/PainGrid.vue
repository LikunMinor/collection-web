<script setup>
const painItems = [
  {
    title: '链接没有上下文',
    description: '发到微信后只剩一串 URL，过几天就不知道它讲什么。'
  },
  {
    title: '内容不可检索',
    description: '聊天记录适合沟通，不适合长期沉淀和分类管理。'
  },
  {
    title: '抓取失败也要保底',
    description: '抓不到或 404 时仍保存 URL，并让用户补充标题、摘要和标签。'
  }
];
</script>

<template>
  <section class="pain-section">
    <div>
      <p class="eyebrow">解决的问题</p>
      <h2>收藏不是把链接丢进聊天框</h2>
    </div>
    <div class="pain-grid">
      <article v-for="item in painItems" :key="item.title">
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
      </article>
    </div>
  </section>
</template>
