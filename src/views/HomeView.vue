<script setup>
import { useRouter } from 'vue-router';

import HeroVisual from '../components/home/HeroVisual.vue';
import { sessionStore } from '../stores/sessionStore.js';

const router = useRouter();

const workflow = [
  ['01', '微信发送链接', '在企业微信客服里把文章链接发给 Minor。'],
  ['02', 'AI 理解正文', '自动抓取正文并生成标题、总结、标签和分类建议。'],
  ['03', '进入收藏库', '默认私有保存，可在后台编辑、筛选、公开分享。']
];

const features = [
  ['失败兜底', '抓取失败仍保存 URL，并明确显示失败原因，引导你补充信息。'],
  ['公开收藏页', '可把精选收藏按分类展示给别人，私有内容不会泄露。'],
  ['可管理后台', '支持搜索、分类、分页、公开状态和编辑删除操作。'],
  ['低正文留存', '不长期保存正文，只保留摘要、标题、标签和必要处理元数据。']
];

function primaryAction() {
  router.push(sessionStore.user ? '/app' : '/login');
}
</script>

<template>
  <main class="home-page">
    <section class="hero-section">
      <div class="hero-copy">
        <p class="eyebrow">把聊天里的链接变成可管理的知识库</p>
        <h1>Minor 收藏助手</h1>
        <p class="hero-text">
          你把文章链接发给企业微信客服，AI 自动读取、理解、总结并归档。以后不再面对一串看不懂的链接，也不用翻聊天记录找资料。
        </p>
        <div class="hero-actions">
          <button class="primary-button large" type="button" @click="primaryAction">
            {{ sessionStore.user ? '进入我的收藏' : '登录 / 注册' }}
          </button>
          <RouterLink
            v-if="sessionStore.user?.username"
            class="text-link"
            :to="`/users/${sessionStore.user.username}`"
          >
            查看我的公开页
          </RouterLink>
          <RouterLink v-else class="ghost-button" to="/login">登录后生成公开页</RouterLink>
        </div>
      </div>
      <HeroVisual />
    </section>

    <section class="home-band">
      <div class="home-section-heading">
        <p class="eyebrow">Product Flow</p>
        <h2>从随手收藏到可复用知识资产</h2>
        <p>Minor 的重点不是“存链接”，而是把链接转成可理解、可检索、可分享的收藏条目。</p>
      </div>
      <div class="workflow-grid">
        <article v-for="item in workflow" :key="item[0]" class="workflow-card">
          <span>{{ item[0] }}</span>
          <h3>{{ item[1] }}</h3>
          <p>{{ item[2] }}</p>
        </article>
      </div>
    </section>

    <section class="home-band split-band">
      <div>
        <p class="eyebrow">Why Minor</p>
        <h2>解决收藏后的长期混乱</h2>
        <p>
          传统聊天收藏只有时间线，没有结构。Minor 为每个用户提供私有后台和公开收藏页，把“临时链接”变成可以持续整理的内容库。
        </p>
      </div>
      <div class="feature-grid">
        <article v-for="item in features" :key="item[0]">
          <div class="feature-icon">□</div>
          <h3>{{ item[0] }}</h3>
          <p>{{ item[1] }}</p>
        </article>
      </div>
    </section>

    <section class="home-band metric-band">
      <article>
        <strong>Private First</strong>
        <span>新收藏默认私有</span>
      </article>
      <article>
        <strong>AI Summary</strong>
        <span>按文章理解生成总结</span>
      </article>
      <article>
        <strong>Public Shelf</strong>
        <span>精选内容可分享</span>
      </article>
    </section>

    <section class="home-cta">
      <p class="eyebrow">Start</p>
      <h2>先把收藏流程跑起来</h2>
      <p>后续再接微信扫码登录、企业微信客服回调和真实大模型，总体结构已经为多用户产品预留。</p>
      <button class="primary-button large" type="button" @click="primaryAction">
        {{ sessionStore.user ? '进入后台' : '开始使用' }}
      </button>
    </section>
  </main>
</template>
