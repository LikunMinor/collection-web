<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';

import {
  createInviteCode,
  disableInviteCode,
  getMyUsage,
  listAdminUsers,
  listInviteCodes,
  transferOwner
} from '../api/auth.js';
import { getAdminLlmSettings } from '../api/admin.js';
import Icon from '../components/common/Icon.vue';
import { setSessionUser } from '../stores/sessionStore.js';

const router = useRouter();
const loading = ref(true);
const creating = ref(false);
const transferring = ref(false);
const refreshing = ref(false);
const status = ref('');
const usage = ref(null);
const inviteCodes = ref([]);
const users = ref([]);

const inviteForm = reactive({
  maxUses: 1,
  expiresInDays: 7,
  note: ''
});

const transferForm = reactive({
  email: ''
});

const llmUsageLogs = ref([]);
const llmSettingsHistory = ref([]);
const llmMeta = ref({
  kimiFallbackAvailable: false
});

const activeInviteCount = computed(
  () => inviteCodes.value.filter((invite) => invite.status === 'active').length
);

async function loadAdmin() {
  loading.value = true;
  status.value = '';
  try {
    const [inviteBody, userBody, usageBody, llmBody] = await Promise.all([
      listInviteCodes(),
      listAdminUsers(),
      getMyUsage(),
      getAdminLlmSettings()
    ]);
    inviteCodes.value = inviteBody.items;
    users.value = userBody.items;
    usage.value = usageBody.usage;
    llmUsageLogs.value = llmBody.usageLogs ?? [];
    llmSettingsHistory.value = llmBody.settingsHistory ?? [];
    llmMeta.value = {
      kimiFallbackAvailable: Boolean(llmBody.kimiFallbackAvailable)
    };
  } catch (error) {
    status.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function refreshAdmin() {
  refreshing.value = true;
  await loadAdmin();
  refreshing.value = false;
}

async function submitInvite() {
  creating.value = true;
  status.value = '';
  try {
    await createInviteCode({
      maxUses: Number(inviteForm.maxUses),
      expiresInDays: Number(inviteForm.expiresInDays),
      note: inviteForm.note
    });
    inviteForm.note = '';
    await loadAdmin();
    status.value = '邀请码已生成';
  } catch (error) {
    status.value = error.message;
  } finally {
    creating.value = false;
  }
}

async function revokeInvite(inviteCodeId) {
  status.value = '';
  try {
    await disableInviteCode(inviteCodeId);
    await loadAdmin();
    status.value = '邀请码已作废';
  } catch (error) {
    status.value = error.message;
  }
}

async function copyInviteCode(code) {
  try {
    await navigator.clipboard.writeText(code);
    status.value = `已复制邀请码 ${code}`;
  } catch {
    status.value = '复制失败，请手动选中邀请码复制';
  }
}

async function submitTransfer() {
  const email = transferForm.email.trim();
  if (!email) {
    status.value = '请输入要移交的账号邮箱';
    return;
  }

  const confirmed = window.confirm(
    `确认将站长权限移交给 ${email}？\n移交后您将变为普通成员，无法再访问管理后台。`
  );
  if (!confirmed) {
    return;
  }

  transferring.value = true;
  status.value = '';
  try {
    const result = await transferOwner({ email });
    setSessionUser(result.user);
    transferForm.email = '';
    router.push('/app');
  } catch (error) {
    status.value = error.message;
  } finally {
    transferring.value = false;
  }
}

function formatDate(value) {
  if (!value) {
    return '长期有效';
  }
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date(value));
}

function inviteStatusLabel(statusValue) {
  const labels = {
    active: '可用',
    used: '已用完',
    expired: '已过期',
    disabled: '已作废'
  };
  return labels[statusValue] ?? statusValue;
}

function roleLabel(role) {
  return role === 'owner' ? '站长' : '成员';
}

function statusClass(statusValue) {
  return `status-badge ${statusValue}`;
}

function providerLabel(provider) {
  if (provider === 'kimi') {
    return 'Kimi';
  }
  if (provider === 'deepseek') {
    return 'DeepSeek';
  }
  return provider;
}

function llmActionLabel(action) {
  return action === 'preview' ? '预览' : action === 'ingest' ? '收藏' : action;
}

function llmStatusLabel(logStatus) {
  return logStatus === 'success' ? '成功' : '失败';
}

onMounted(loadAdmin);
</script>

<template>
  <section class="admin-page">
    <div class="admin-hero">
      <div>
        <p class="eyebrow">Owner Console</p>
        <h1>管理后台</h1>
        <p>管理成员邀请和站长权限。这里保持轻量，只放站长真正需要的操作。</p>
      </div>
      <div class="admin-actions">
        <button class="ghost-button nav-link-with-icon" type="button" :disabled="refreshing || loading" @click="refreshAdmin">
          <Icon name="refresh" :size="14" />
          {{ refreshing ? '刷新中' : '刷新' }}
        </button>
        <RouterLink class="secondary-button admin-back-button" to="/app">
          <Icon name="arrow-left" :size="14" />
          返回收藏夹
        </RouterLink>
      </div>
    </div>

    <p v-if="loading" class="admin-loading">正在读取后台数据...</p>
    <p v-if="status" class="admin-status">{{ status }}</p>

    <div v-if="!loading" class="admin-content">
      <section class="admin-panel llm-panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">AI Model</p>
            <h2>摘要模型日志</h2>
          </div>
          <p>每位成员可在「修改个人信息」里选择自己的摘要模型。这里查看全站调用记录与变更历史。</p>
        </div>

        <div v-if="llmSettingsHistory.length" class="llm-history">
          <h3>用户模型变更记录</h3>
          <div class="admin-table llm-history-table">
            <div class="table-row table-row-head">
              <span>时间</span>
              <span>用户</span>
              <span>模型</span>
              <span>兜底</span>
            </div>
            <div v-for="entry in llmSettingsHistory" :key="entry.id" class="table-row">
              <span>{{ formatDate(entry.createdAt) }}</span>
              <span class="muted">{{ entry.targetUserEmail || entry.changedByEmail || '未知' }}</span>
              <span>{{ providerLabel(entry.provider) }}</span>
              <span>{{ entry.kimiFallbackEnabled ? '开启' : '关闭' }}</span>
            </div>
          </div>
        </div>

        <div class="llm-usage">
          <h3>调用记录</h3>
          <div v-if="!llmUsageLogs.length" class="empty-inline">
            <p>暂无调用记录。</p>
          </div>
          <div v-else class="admin-table llm-usage-table">
            <div class="table-row table-row-head">
              <span>时间</span>
              <span>用户</span>
              <span>动作</span>
              <span>配置</span>
              <span>实际模型</span>
              <span>状态</span>
              <span>耗时</span>
            </div>
            <div v-for="log in llmUsageLogs" :key="log.id" class="table-row">
              <span>{{ formatDate(log.createdAt) }}</span>
              <span class="muted">{{ log.userEmail || '—' }}</span>
              <span>{{ llmActionLabel(log.action) }}</span>
              <span>{{ providerLabel(log.configuredProvider) }}</span>
              <span>
                {{ log.model }}
                <small v-if="log.usedFallback" class="fallback-tag">兜底</small>
              </span>
              <span :class="statusClass(log.status)">{{ llmStatusLabel(log.status) }}</span>
              <span>{{ log.durationMs != null ? `${log.durationMs}ms` : '—' }}</span>
            </div>
          </div>
        </div>
      </section>

      <div class="admin-columns">
        <section class="admin-panel invite-panel">
          <div class="panel-head">
            <div>
              <p class="eyebrow">Invite</p>
              <h2>生成邀请码</h2>
            </div>
            <p>给新成员创建一次性或多次使用的邀请码。</p>
          </div>

          <form class="invite-form" @submit.prevent="submitInvite">
            <label>
              可用次数
              <input v-model.number="inviteForm.maxUses" type="number" min="1" max="20" />
            </label>
            <label>
              有效天数
              <input v-model.number="inviteForm.expiresInDays" type="number" min="1" max="30" />
            </label>
            <label class="wide-field">
              备注
              <input v-model="inviteForm.note" type="text" placeholder="例如：给小明" />
            </label>
            <button class="primary-button wide-field" type="submit" :disabled="creating">
              {{ creating ? '生成中' : '生成邀请码' }}
            </button>
          </form>
        </section>

        <section class="admin-panel summary-panel">
          <div class="panel-head">
            <div>
              <p class="eyebrow">Overview</p>
              <h2>成员概览</h2>
            </div>
          </div>
          <div class="summary-list">
            <div>
              <span>成员数</span>
              <strong>{{ users.length }}</strong>
            </div>
            <div>
              <span>可用邀请码</span>
              <strong>{{ activeInviteCount }}</strong>
            </div>
            <div>
              <span>全部邀请码</span>
              <strong>{{ inviteCodes.length }}</strong>
            </div>
          </div>
        </section>
      </div>

      <section class="admin-panel">
        <div class="panel-head table-head">
          <div>
            <p class="eyebrow">Invites</p>
            <h2>邀请码列表</h2>
          </div>
          <p>{{ activeInviteCount }} 个仍可使用</p>
        </div>

        <div v-if="!inviteCodes.length" class="empty-inline">
          <h3>暂无邀请码</h3>
          <p>生成邀请码后，新成员可以在注册时使用。</p>
        </div>
        <div v-else class="admin-table">
          <div class="table-row table-row-head">
            <span>邀请码</span>
            <span>使用情况</span>
            <span>有效期</span>
            <span>备注</span>
            <span>操作</span>
          </div>
          <div v-for="invite in inviteCodes" :key="invite.id" class="table-row">
            <div class="code-cell">
              <strong>{{ invite.code }}</strong>
              <span :class="statusClass(invite.status)">{{ inviteStatusLabel(invite.status) }}</span>
            </div>
            <span>{{ invite.usedCount }} / {{ invite.maxUses }}</span>
            <span>{{ formatDate(invite.expiresAt) }}</span>
            <span class="muted truncate-text">{{ invite.note || '无备注' }}</span>
            <div class="row-actions">
              <button class="ghost-button compact nav-link-with-icon" type="button" @click="copyInviteCode(invite.code)">
                <Icon name="copy" :size="13" />
                复制
              </button>
              <button
                v-if="invite.status === 'active' || invite.status === 'used'"
                class="danger-button compact"
                type="button"
                @click="revokeInvite(invite.id)"
              >
                作废
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="admin-panel">
        <div class="panel-head table-head">
          <div>
            <p class="eyebrow">Members</p>
            <h2>成员列表</h2>
          </div>
          <p>{{ users.length }} 个账号</p>
        </div>

        <div class="admin-table user-table">
          <div class="table-row table-row-head">
            <span>账号</span>
            <span>角色</span>
            <span>今日总结</span>
            <span>注册时间</span>
          </div>
          <div v-for="user in users" :key="user.id" class="table-row">
            <div>
              <strong>{{ user.email }}</strong>
              <p class="muted">{{ user.displayName || '未设置展示名' }}</p>
            </div>
            <span :class="statusClass(user.role)">{{ roleLabel(user.role) }}</span>
            <span>
              {{ user.summaryUsage.used }} / {{ user.summaryUsage.limit }}
              <small>剩余 {{ user.summaryUsage.remaining }}</small>
            </span>
            <span>{{ formatDate(user.createdAt) }}</span>
          </div>
        </div>
      </section>

      <section class="admin-panel danger-zone">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Danger Zone</p>
            <h2>移交站长</h2>
          </div>
          <p>移交后当前账号会变为普通成员，并失去管理后台访问权限。</p>
        </div>
        <form class="transfer-form" @submit.prevent="submitTransfer">
          <label>
            目标账号邮箱
            <input
              v-model="transferForm.email"
              type="email"
              required
              placeholder="friend@example.com"
            />
          </label>
          <button class="danger-button" type="submit" :disabled="transferring">
            {{ transferring ? '移交中' : '确认移交' }}
          </button>
        </form>
      </section>
    </div>
  </section>
</template>

<style scoped>
.admin-page {
  display: grid;
  gap: 1.25rem;
  width: min(1180px, calc(100% - 36px));
  margin: 0 auto;
  padding: 1.5rem 0 3rem;
}

.admin-hero,
.admin-panel {
  border: 1px solid rgb(226 232 240);
  background: white;
  box-shadow: 0 18px 45px rgb(15 23 42 / 0.06);
}

.admin-hero {
  display: grid;
  gap: 1.5rem;
  align-items: end;
  border-radius: 1.5rem;
  padding: 1.5rem;
}

.admin-hero h1 {
  margin-top: 0.35rem;
  font-size: clamp(2rem, 4vw, 3.25rem);
  font-weight: 900;
  line-height: 1.05;
  color: rgb(15 23 42);
}

.admin-hero p:not(.eyebrow) {
  margin-top: 0.75rem;
  max-width: 48rem;
  color: rgb(71 85 105);
  line-height: 1.75;
}

.admin-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.admin-back-button {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding-inline: 1rem;
  text-decoration: none;
  font-weight: 700;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.admin-back-button:hover {
  background: rgb(204 251 241);
  box-shadow: inset 0 0 0 1px rgb(153 246 228);
}

.admin-loading,
.admin-status {
  border-radius: 0.875rem;
  padding: 0.875rem 1rem;
  font-size: 0.875rem;
}

.admin-loading {
  background: rgb(241 245 249);
  color: rgb(71 85 105);
}

.admin-status {
  border: 1px solid rgb(20 184 166 / 0.24);
  background: rgb(240 253 250);
  color: rgb(15 118 110);
  font-weight: 800;
}

.admin-content {
  display: grid;
  gap: 1rem;
}

.admin-columns {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1.35fr) minmax(18rem, 0.65fr);
  align-items: stretch;
}

.admin-panel {
  min-width: 0;
  border-radius: 1.25rem;
  padding: 1.25rem;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.panel-head h2 {
  margin-top: 0.25rem;
  font-size: 1.25rem;
  font-weight: 900;
  color: rgb(15 23 42);
}

.panel-head p {
  max-width: 22rem;
  color: rgb(100 116 139);
  font-size: 0.875rem;
  line-height: 1.6;
}

.invite-form {
  display: grid;
  gap: 0.875rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.invite-form label,
.transfer-form label {
  display: grid;
  gap: 0.5rem;
  color: rgb(51 65 85);
  font-size: 0.875rem;
  font-weight: 900;
}

.wide-field {
  grid-column: 1 / -1;
}

.summary-panel {
  display: grid;
  align-content: start;
}

.summary-list {
  display: grid;
  gap: 0.75rem;
}

.summary-list div {
  display: flex;
  min-height: 3.75rem;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-radius: 0.875rem;
  background: rgb(248 250 252);
  padding: 0.85rem 1rem;
}

.summary-list span {
  color: rgb(100 116 139);
  font-size: 0.875rem;
  font-weight: 900;
}

.summary-list strong {
  color: rgb(15 23 42);
  font-size: 1.5rem;
  font-weight: 900;
}

.table-head {
  align-items: end;
  border-bottom: 1px solid rgb(226 232 240);
  padding-bottom: 1rem;
}

.admin-table {
  display: grid;
}

.table-row {
  display: grid;
  gap: 1rem;
  align-items: center;
  grid-template-columns: minmax(12rem, 1.4fr) 0.6fr 0.7fr minmax(9rem, 1fr) auto;
  min-height: 4.25rem;
  border-top: 1px solid rgb(241 245 249);
  padding: 0.85rem 0;
}

.user-table .table-row {
  grid-template-columns: minmax(14rem, 1.4fr) 0.5fr 0.7fr 0.7fr;
}

.table-row:last-child {
  border-bottom: 0;
}

.table-row-head {
  min-height: auto;
  padding-top: 0;
  color: rgb(100 116 139);
  font-size: 0.75rem;
  font-weight: 900;
}

.table-row strong {
  display: block;
  min-width: 0;
  overflow-wrap: anywhere;
  color: rgb(15 23 42);
}

.table-row small {
  display: block;
  margin-top: 0.2rem;
  color: rgb(100 116 139);
  font-size: 0.75rem;
}

.code-cell {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.status-badge {
  display: inline-flex;
  min-height: 1.75rem;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 0 0.625rem;
  background: rgb(241 245 249);
  color: rgb(71 85 105);
  font-size: 0.75rem;
  font-weight: 900;
}

.status-badge.active,
.status-badge.owner {
  background: rgb(204 251 241);
  color: rgb(15 118 110);
}

.status-badge.used {
  background: rgb(219 234 254);
  color: rgb(29 78 216);
}

.status-badge.expired,
.status-badge.disabled {
  background: rgb(254 226 226);
  color: rgb(185 28 28);
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.compact {
  min-height: 2.25rem;
  padding-inline: 0.75rem;
  font-size: 0.875rem;
}

.truncate-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.danger-zone {
  border-color: rgb(254 202 202);
  background: rgb(255 251 251);
}

.danger-zone .eyebrow {
  color: rgb(185 28 28);
}

.transfer-form {
  display: grid;
  gap: 0.875rem;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
}

.llm-panel {
  display: grid;
  gap: 1.25rem;
}

.llm-form {
  display: grid;
  gap: 1rem;
}

.llm-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.75rem;
}

.llm-option {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding: 0.9rem 1rem;
  border: 1px solid rgb(226 232 240);
  border-radius: 0.875rem;
  cursor: pointer;
}

.llm-option.selected {
  border-color: rgb(37 99 235);
  background: rgb(239 246 255);
}

.llm-option.disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.llm-option strong {
  display: block;
}

.llm-option span,
.llm-option small {
  display: block;
  color: rgb(100 116 139);
}

.llm-fallback-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: rgb(51 65 85);
  font-size: 0.875rem;
  font-weight: 700;
}

.llm-form-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.llm-history,
.llm-usage {
  display: grid;
  gap: 0.75rem;
}

.llm-history h3,
.llm-usage h3 {
  margin: 0;
  font-size: 1rem;
}

.llm-history-table,
.llm-usage-table {
  overflow-x: auto;
}

.llm-usage-table .table-row {
  grid-template-columns: 1.2fr 1.4fr 0.7fr 0.8fr 1.2fr 0.7fr 0.7fr;
  min-width: 760px;
}

.llm-history-table .table-row {
  grid-template-columns: 1.2fr 1.3fr 0.8fr 0.7fr;
}

.status-badge.success {
  background: rgb(220 252 231);
  color: rgb(21 128 61);
}

.status-badge.failed {
  background: rgb(254 226 226);
  color: rgb(185 28 28);
}

.fallback-tag {
  margin-left: 0.35rem;
  color: rgb(180 83 9);
}

@media (min-width: 860px) {
  .admin-hero {
    grid-template-columns: minmax(0, 1fr) auto;
  }
}

@media (max-width: 980px) {
  .admin-columns {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .admin-columns {
    grid-template-columns: 1fr;
  }

  .table-row,
  .user-table .table-row {
    grid-template-columns: 1fr;
    gap: 0.45rem;
  }

  .table-row-head {
    display: none;
  }

  .row-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .admin-page {
    width: calc(100% - 24px);
    padding-top: 0.75rem;
  }

  .admin-hero,
  .admin-panel {
    border-radius: 1rem;
    padding: 1rem;
  }

  .admin-actions,
  .panel-head,
  .transfer-form {
    display: grid;
    grid-template-columns: 1fr;
  }

  .invite-form {
    grid-template-columns: 1fr;
  }
}
</style>
