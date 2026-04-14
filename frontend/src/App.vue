<script setup>
import { RouterView } from 'vue-router';
import NavBar from './components/NavBar.vue';
import { useUserStore } from './stores/user';

const userStore = useUserStore();
</script>

<template>
  <div class="app-shell">
    <NavBar v-if="userStore.isAuthenticated" />
    <main>
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  background: #f5f6fb;
  color: #1f2a37;
}

main {
  margin-left: 260px;
  padding: 32px;
}

@media (max-width: 960px) {
  main {
    margin-left: 0;
    padding: 16px;
  }
}
</style>
