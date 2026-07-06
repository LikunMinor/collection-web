import { createRouter, createWebHistory } from 'vue-router';

import HomeView from '../views/HomeView.vue';
import AdminView from '../views/AdminView.vue';
import CategoryDetailView from '../views/CategoryDetailView.vue';
import LegalView from '../views/LegalView.vue';
import LoginView from '../views/LoginView.vue';
import NotFoundView from '../views/NotFoundView.vue';
import PublicCollectionView from '../views/PublicCollectionView.vue';
import WorkspaceView from '../views/WorkspaceView.vue';
import { loadCurrentSession, refreshCurrentSession, sessionStore } from '../stores/sessionStore.js';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView, meta: { guest: true } },
    { path: '/app', name: 'workspace', component: WorkspaceView, meta: { requiresAuth: true } },
    {
      path: '/app/categories/:categoryId',
      name: 'categoryDetail',
      component: CategoryDetailView,
      meta: { requiresAuth: true }
    },
    { path: '/app/admin', name: 'admin', component: AdminView, meta: { requiresAuth: true, requiresOwner: true } },
    { path: '/users/:identifier', name: 'publicCollection', component: PublicCollectionView },
    { path: '/u/:identifier', redirect: (to) => `/users/${to.params.identifier}` },
    { path: '/privacy', name: 'privacy', component: LegalView, props: { type: 'privacy' } },
    { path: '/terms', name: 'terms', component: LegalView, props: { type: 'terms' } },
    { path: '/:pathMatch(.*)*', name: 'notFound', component: NotFoundView }
  ]
});

router.beforeEach(async (to) => {
  if (!sessionStore.ready) {
    await loadCurrentSession();
  } else if (to.meta.requiresAuth && !sessionStore.user) {
    await refreshCurrentSession();
  }

  if (to.meta.requiresAuth && !sessionStore.user) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.meta.requiresOwner && sessionStore.user?.role !== 'owner') {
    return { name: 'workspace' };
  }

  if (to.meta.guest && sessionStore.user) {
    return { name: 'workspace' };
  }

  return true;
});
