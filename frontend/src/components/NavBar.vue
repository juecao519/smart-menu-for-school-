<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';

const router = useRouter();
const store = useUserStore();

const links = computed(() => {
  const base = [
    { label: '总览', path: '/dashboard' },
    { label: '菜品', path: '/menu' },
    { label: '订单', path: '/orders' },
    { label: '菜谱留言', path: '/feedback' },
    { label: '充值', path: '/recharge' },
  ];
  if (store.isAdmin) {
    base.push({ label: '每日菜谱', path: '/daily-menu' });
  }
  return base;
});

const userInitials = computed(() => store.profile?.name?.slice(0, 1).toUpperCase() || 'U');

const roleLabel = computed(() => {
  const r = store.profile?.role;
  const map = { student: '学生', teacher: '教师', admin: '管理员' };
  return map[r] || r || '';
});

function handleLogout() {
  store.logout();
  router.push('/login');
}
</script>

<template>
  <aside class="nav">
    <div class="brand">
      <div class="logo">OK</div>
      <div>
        <p class="title">智慧餐饮</p>
        <p class="subtitle">线上平台</p>
      </div>
    </div>

    <nav>
      <RouterLink v-for="link in links" :key="link.path" :to="link.path" class="nav-link">
        {{ link.label }}
      </RouterLink>
    </nav>

    <div class="user-box" v-if="store.profile">
      <div class="avatar">{{ userInitials }}</div>
      <div>
        <p class="name">{{ store.profile.name }}</p>
        <p class="role">{{ roleLabel }}</p>
      </div>
      <button class="logout" @click="handleLogout">退出</button>
    </div>
  </aside>
</template>

<style scoped>
.nav {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: 240px;
  background: #111827;
  color: #f9fafb;
  padding: 32px 24px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.brand {
  display: flex;
  gap: 12px;
  align-items: center;
}

.logo {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f97316, #facc15);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

.title {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.subtitle {
  margin: 0;
  color: #9ca3af;
  font-size: 12px;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-link {
  color: #d1d5db;
  text-decoration: none;
  padding: 10px 12px;
  border-radius: 8px;
  transition: background 0.2s;
}

.nav-link.router-link-active {
  background: rgba(249, 115, 22, 0.15);
  color: #fef3c7;
}

.user-box {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.05);
  padding: 12px;
  border-radius: 12px;
}

.avatar {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: #f97316;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}

.name {
  margin: 0;
  font-weight: 600;
}

.role {
  margin: 0;
  font-size: 12px;
  color: #9ca3af;
}

.logout {
  margin-left: auto;
  background: none;
  border: none;
  color: #fca5a5;
  cursor: pointer;
}

@media (max-width: 960px) {
  .nav {
    position: static;
    width: auto;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
  }
  nav {
    flex-direction: row;
    flex-wrap: wrap;
  }
  .user-box {
    width: 100%;
  }
}
</style>





