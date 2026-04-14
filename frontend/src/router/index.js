import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from '../stores/user';

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
  },
  {
    path: '/menu',
    name: 'menu',
    component: () => import('../views/MenuView.vue'),
  },
  {
    path: '/today-menu',
    name: 'today-menu',
    component: () => import('../views/TodayMenuView.vue'),
  },
  {
    path: '/dish/:id',
    name: 'dish-detail',
    component: () => import('../views/DishDetailView.vue'),
  },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('../views/OrdersView.vue'),
  },
  {
    path: '/feedback',
    name: 'feedback',
    component: () => import('../views/FeedbackView.vue'),
  },
  {
    path: '/recharge',
    name: 'recharge',
    component: () => import('../views/RechargeView.vue'),
  },
  {
    path: '/daily-menu',
    name: 'daily-menu',
    component: () => import('../views/DailyMenuAdminView.vue'),
    meta: { admin: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const store = useUserStore();
  if (to.meta.public) {
    return next();
  }
  if (!store.isAuthenticated) {
    return next('/login');
  }
  if (to.meta.admin && !store.isAdmin) {
    return next('/dashboard');
  }
  return next();
});

export default router;


