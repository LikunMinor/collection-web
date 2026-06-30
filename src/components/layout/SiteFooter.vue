<script setup>
import logoUrl from '../../assets/logo.svg';
</script>

<template>
  <footer class="site-footer">
    <RouterLink class="footer-brand" to="/">
      <img class="footer-logo" :src="logoUrl" alt="Minor" />
      <strong>Minor</strong>
    </RouterLink>

    <nav class="footer-nav" aria-label="底部导航">
      <RouterLink to="/terms">用户条款</RouterLink>
      <RouterLink to="/privacy">隐私政策</RouterLink>
      <a class="footer-icon-link" href="https://github.com/" target="_blank" rel="noreferrer">
        <span class="icon-placeholder">GH</span>
      </a>
    </nav>

    <p class="footer-copyright">© 2026 Minor</p>
  </footer>
</template>
