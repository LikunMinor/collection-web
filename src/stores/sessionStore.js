import { reactive } from 'vue';

import { getCurrentUser, logout as logoutRequest } from '../api/auth.js';
import { clearSessionHint } from '../utils/session-hint.js';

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

async function fetchCurrentUser() {
  try {
    const { user } = await getCurrentUser();
    sessionStore.user = user;
    return user;
  } catch {
    sessionStore.user = null;
    clearSessionHint();
    return null;
  }
}

export async function loadCurrentSession() {
  await fetchCurrentUser();
  sessionStore.ready = true;
}

export async function refreshCurrentSession() {
  return fetchCurrentUser();
}
