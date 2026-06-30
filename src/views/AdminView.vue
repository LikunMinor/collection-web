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

const activeInviteCount = computed(
  () => inviteCodes.value.filter((invite) => invite.status === 'active').length
);

async function loadAdmin() {
  loading.value = true;
  status.value = '';
  try {
    const [inviteBody, userBody, usageBody] = await Promise.all([
      listInviteCodes(),
      listAdminUsers(),
      getMyUsage()
    ]);
    inviteCodes.value = inviteBody.items;
    users.value = userBody.items;
    usage.value = usageBody.usage;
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
        <button class="ghost-button" type="button" :disabled="refreshing || loading" @click="refreshAdmin">
          {{ refreshing ? '刷新中' : '刷新' }}
        </button>
        <RouterLink class="primary-button" to="/app">返回收藏夹</RouterLink>
      </div>
    </div>

    <p v-if="loading" class="admin-loading">正在读取后台数据...</p>
    <p v-if="status" class="admin-status">{{ status }}</p>

    <div v-if="!loading" class="admin-content">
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
              <button class="ghost-button compact" type="button" @click="copyInviteCode(invite.code)">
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
