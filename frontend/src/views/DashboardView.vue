<script setup>
import { onBeforeUnmount, onMounted, ref, watchEffect } from 'vue';
import StatCard from '../components/StatCard.vue';
import api from '../services/api';
import { useUserStore } from '../stores/user';

const store = useUserStore();
const halls = ref([]);
const orders = ref([]);
const feedback = ref([]);
const loading = ref(true);
const nowTick = ref(Date.now());
let timerId = null;

function parseCreatedAt(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value).trim();
  if (!str) return null;

  // 兼容：YYYY-MM-DD HH:mm:ss 或 ISO（带/不带时区）
  const noZ = str.replace(/Z$/, '');
  if (noZ.includes('T')) {
    const [datePart, timePart] = noZ.split('T');
    const [y, m, d] = datePart.split('-').map(Number);
    const [hh, mm, ssPart] = timePart.split(':');
    const ss = Number((ssPart || '0').split('.')[0]);
    return new Date(y, m - 1, d, Number(hh || 0), Number(mm || 0), ss);
  }
  if (noZ.includes(' ')) {
    const [datePart, timePart] = noZ.split(' ');
    const [y, m, d] = datePart.split('-').map(Number);
    const [hh, mm, ssPart] = timePart.split(':');
    const ss = Number((ssPart || '0').split('.')[0]);
    return new Date(y, m - 1, d, Number(hh || 0), Number(mm || 0), ss);
  }

  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getWeekStart(now) {
  // Monday 00:00
  const d = new Date(now);
  const day = d.getDay(); // 0(Sun) - 6(Sat)
  const diff = (day + 6) % 7; // Mon => 0, Sun => 6
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function loadData() {
  loading.value = true;
  try {
    const [hallRes, orderRes, feedbackRes] = await Promise.all([
      api.get('/halls'),
      api.get('/orders'),
      api.get('/feedback'),
    ]);
    halls.value = hallRes.data;
    orders.value = orderRes.data;
    feedback.value = feedbackRes.data;
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  if (!store.profile) {
    store.fetchProfile();
  }
  loadData();
  // 为满足“每周一 00:00 归零”，定时刷新统计口径
  timerId = setInterval(() => {
    nowTick.value = Date.now();
  }, 60 * 1000);
});

onBeforeUnmount(() => {
  if (timerId) clearInterval(timerId);
});

const stats = ref([
  { title: '账户余额', value: `¥${store.profile?.balance ?? '---'}`, caption: '可在任意餐厅消费' },
  { title: '本周订单', value: '0', caption: '在线点餐' },
]);

watchEffect(() => {
  // 依赖 nowTick 和 orders：保证周一 00:00 后会自动归零
  const weekStart = getWeekStart(new Date(nowTick.value));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  const weeklyOrdersCount = orders.value.filter((o) => {
    const dt = parseCreatedAt(o.created_at);
    return dt && dt >= weekStart && dt < weekEnd;
  }).length;

  stats.value = [
    {
      title: '账户余额',
      value: store.profile ? `¥${Number(store.profile.balance).toFixed(1)}` : '---',
      caption: '可在任意餐厅消费',
    },
    {
      title: '本周订单',
      value: weeklyOrdersCount,
      caption: '在线点餐',
    },
  ];
});
</script>

<template>
  <section>
    <header>
      <div>
        <p class="welcome">你好，{{ store.profile?.name }} </p>
        <h1>校园餐饮</h1>
        <p class="muted">实时掌握菜品供应</p>
      </div>
    </header>

    <div class="grid-3">
      <StatCard v-for="card in stats" :key="card.title" v-bind="card" />
    </div>

    <div class="panels">
      <article class="panel">
        <h2>热门餐厅</h2>
        <p class="muted">查看食堂与菜品信息</p>
        <div class="list">
          <div v-for="hall in halls" :key="hall.id" class="hall-row">
            <div>
              <strong>{{ hall.name }}</strong>
              <p v-if="hall.location">{{ hall.location }}</p>
              <p v-if="hall.tags" class="tags">{{ hall.tags }}</p>
              <RouterLink :to="{ path: '/today-menu', query: { hallId: hall.id } }" class="today-link">
                今日菜 →
              </RouterLink>
            </div>
          </div>
        </div>
      </article>

      <article class="panel">
        <h2>菜谱留言</h2>
        <p class="muted">近期对菜品的评价</p>
        <div class="list">
          <div v-for="item in feedback.slice(0, 4)" :key="item.id" class="feedback">
            <div>
              <strong>{{ item.author_name }}</strong> · {{ item.menu_name }}
              <p>{{ item.comment || '——' }}</p>
            </div>
            <span class="rating">{{ item.rating }}⭐</span>
          </div>
        </div>
      </article>
    </div>

    <article class="panel wide">
      <div class="panel-header">
        <div>
          <h2>最新订单</h2>
          <p class="muted">在线点餐、到店取餐</p>
        </div>
        <RouterLink to="/orders" class="link">查看全部</RouterLink>
      </div>
      <table>
        <thead>
          <tr>
            <th>餐厅</th>
            <th>总价</th>
            <th>状态</th>
            <th>取餐方式</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orders.slice(0, 5)" :key="order.id">
            <td>{{ order.hall_name }}</td>
            <td>¥{{ Number(order.total).toFixed(1) }}</td>
            <td><span class="status">{{ order.status }}</span></td>
            <td>{{ order.pickup_time || '到店自取' }}</td>
          </tr>
        </tbody>
      </table>
    </article>
  </section>
</template>

<style scoped>
header {
  margin-bottom: 24px;
}

.welcome {
  margin: 0;
  color: #94a3b8;
}

h1 {
  margin: 4px 0;
}

.muted {
  color: #94a3b8;
  margin: 0;
}

.grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.panels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  margin-bottom: 32px;
}

.panel {
  background: #fff;
  padding: 24px;
  border-radius: 20px;
  box-shadow: 0 16px 32px rgba(15, 23, 42, 0.08);
}

.panel.wide {
  width: 100%;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 16px;
}

.hall-row {
  margin-bottom: 8px;
}

.hall-row .tags {
  margin: 4px 0 0;
  color: #64748b;
  font-size: 14px;
}

.badge {
  padding: 6px 12px;
  border-radius: 999px;
  background: #fef3c7;
  color: #c2410c;
  font-size: 12px;
}

.feedback {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.rating {
  font-weight: 600;
  color: #f97316;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.link {
  text-decoration: none;
  color: #f97316;
}

.today-link {
  display: inline-block;
  margin-top: 8px;
  font-size: 14px;
  color: #f97316;
  text-decoration: none;
}

.today-link:hover {
  text-decoration: underline;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  text-align: left;
  padding: 12px 0;
  border-bottom: 1px solid #f1f5f9;
}

.status {
  padding: 4px 10px;
  border-radius: 999px;
  background: #f1f5f9;
}
</style>

