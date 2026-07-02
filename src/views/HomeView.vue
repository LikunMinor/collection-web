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

const previewCards = [
  ['AI 产品设计方法论', '整理成 4 条核心观点，附带可复用标签。', '产品'],
  ['团队知识库搭建经验', '保留摘要和来源链接，后续可公开分享。', '知识管理'],
  ['长文阅读笔记', '抓取失败时仍保存 URL，等待人工补充。', '待补充']
];

const previewTags = ['AI', '产品', '效率', '公开页'];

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

    <div class="home-content">
      <section class="home-band flow-band">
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

        <div class="product-showcase" aria-label="Minor 产品流程预览">
          <div class="showcase-copy">
            <p class="eyebrow">Live Preview</p>
            <h3>从聊天窗口到结构化收藏库</h3>
            <p>
              这块展示真实使用路径：链接先进微信客服，再被 AI 摘要，最后进入可以筛选、整理和公开分享的收藏库。
            </p>
            <div class="showcase-tags">
              <span v-for="tag in previewTags" :key="tag">{{ tag }}</span>
            </div>
          </div>

          <div class="showcase-board">
            <div class="wechat-card">
              <span>企业微信客服</span>
              <p>帮我收藏这篇文章</p>
              <strong>https://example.com/article</strong>
            </div>
            <div class="ai-summary-card">
              <span>AI 摘要</span>
              <h4>自动生成标题、总结和标签</h4>
              <ul>
                <li>识别文章核心观点</li>
                <li>推荐分类和公开状态</li>
                <li>保留来源链接用于回看</li>
              </ul>
            </div>
            <div class="library-preview-card">
              <div class="library-preview-head">
                <span>收藏库</span>
                <strong>3 条新内容</strong>
              </div>
              <article v-for="card in previewCards" :key="card[0]">
                <div>
                  <h4>{{ card[0] }}</h4>
                  <p>{{ card[1] }}</p>
                </div>
                <span>{{ card[2] }}</span>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section class="home-band split-band">
        <div class="split-copy">
          <p class="eyebrow">Why Minor</p>
          <h2>解决收藏后的长期混乱</h2>
          <p>
            传统聊天收藏只有时间线，没有结构。Minor 为每个用户提供私有后台和公开收藏页，把“临时链接”变成可以持续整理的内容库。
          </p>
        </div>
        <div class="feature-grid">
          <article v-for="(item, index) in features" :key="item[0]">
            <div class="feature-icon">{{ index + 1 }}</div>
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
    </div>
  </main>
</template>
