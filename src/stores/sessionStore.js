import { reactive } from 'vue';

import { getCurrentUser, logout as logoutRequest } from '../api/auth.js';
import { clearSessionHint, hasSessionHint, setSessionHint } from '../utils/session-hint.js';

export const sessionStore = reactive({
  user: null,
  ready: false
});

export function setSessionUser(user) {
  sessionStore.user = user;
  if (!user) {
    clearSessionHint();
  }
}

export async function clearSession() {
  try {
    await logoutRequest();
  } catch {
    // ignore logout failures and clear local state anyway
  }
  sessionStore.user = null;
  clearSessionHint();
}

export async function loadCurrentSession({ force = false } = {}) {
  if (!force && !hasSessionHint()) {
    sessionStore.user = null;
    sessionStore.ready = true;
    return;
  }

  try {
    const { user } = await getCurrentUser();
    sessionStore.user = user;
  } catch {
    sessionStore.user = null;
    clearSessionHint();
  } finally {
    sessionStore.ready = true;
  }
}
