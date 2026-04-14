<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import api from '../services/api';
import { useUserStore } from '../stores/user';

const userStore = useUserStore();
const halls = ref([]);
const menuByHall = ref({});
const selectedDate = ref('');
const selectedHall = ref('');
const dailyMenus = ref({ date: '', menus: [] });
const addMealType = ref('lunch');
const addMenuItemId = ref('');
const message = ref('');
const loading = ref(false);

function todayStr() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

async function loadHalls() {
  const { data } = await api.get('/halls');
  halls.value = data;
}

async function loadMenuForHall(hallId) {
  if (!hallId) return;
  const { data } = await api.get('/menu', { params: { hallId } });
  menuByHall.value[hallId] = data;
}

async function loadDailyMenu() {
  if (!selectedDate.value || !selectedHall.value) {
    dailyMenus.value = { date: selectedDate.value, menus: [] };
    return;
  }
  loading.value = true;
  try {
    const { data } = await api.get('/daily-menu', {
      params: { date: selectedDate.value, hallId: selectedHall.value },
    });
    dailyMenus.value = data;
  } catch (e) {
    message.value = e.response?.data?.message || '加载失败';
    dailyMenus.value = { date: selectedDate.value, menus: [] };
  } finally {
    loading.value = false;
  }
}

async function addDish() {
  if (!selectedHall.value || !selectedDate.value || !addMenuItemId.value) {
    message.value = '请选择食堂、日期和菜品';
    return;
  }
  try {
    await api.post('/daily-menu', {
      hall_id: Number(selectedHall.value),
      menu_item_id: Number(addMenuItemId.value),
      date: selectedDate.value,
      meal_type: addMealType.value,
    });
    message.value = '已加入当日菜谱';
    addMenuItemId.value = '';
    await loadDailyMenu();
  } catch (e) {
    message.value = e.response?.data?.message || '添加失败';
  }
}

async function removeDish(scheduleId) {
  if (!confirm('确定从当日菜谱中移除？')) return;
  try {
    await api.delete(`/daily-menu/${scheduleId}`);
    message.value = '已移除';
    await loadDailyMenu();
  } catch (e) {
    message.value = e.response?.data?.message || '移除失败';
  }
}

const mealTypeLabel = (type) => {
  const map = { lunch: '午餐', dinner: '晚餐' };
  return map[type] || type;
};

const lunchDinnerMenus = computed(() => {
  return (dailyMenus.value.menus || []).filter((g) => g.meal_type !== 'breakfast');
});

const currentHallMenu = computed(() => {
  if (!selectedHall.value) return [];
  return menuByHall.value[selectedHall.value] || [];
});

watch(selectedHall, (id) => {
  if (id) loadMenuForHall(id);
});

watch([selectedDate, selectedHall], () => {
  loadDailyMenu();
});

onMounted(() => {
  selectedDate.value = todayStr();
  loadHalls();
});
</script>

<template>
  <section>
    <header>
      <h1>每日菜谱管理</h1>
      <p class="muted">管理员可设置当天各食堂供应的菜品（仅午餐、晚餐）</p>
      <p class="breakfast-note">早餐两餐厅固定供应：馒头、面包、包子、面条、豆浆、烧麦、鸡肉卷、汉堡（无需设置）</p>
    </header>

    <div class="filters">
      <label>
        日期
        <input v-model="selectedDate" type="date" />
      </label>
      <label>
        食堂
        <select v-model="selectedHall">
          <option value="">请选择</option>
          <option v-for="h in halls" :key="h.id" :value="h.id">{{ h.name }}</option>
        </select>
      </label>
    </div>

    <div v-if="selectedHall" class="panel add-form">
      <h2>添加菜品到当日菜谱</h2>
      <div class="row">
        <label>
          餐次
          <select v-model="addMealType">
            <option value="lunch">午餐</option>
            <option value="dinner">晚餐</option>
          </select>
        </label>
        <label>
          菜品
          <select v-model="addMenuItemId">
            <option value="">请选择</option>
            <option v-for="m in currentHallMenu" :key="m.id" :value="m.id">
              {{ m.name }} (¥{{ Number(m.price).toFixed(1) }})
            </option>
          </select>
        </label>
        <button class="primary" type="button" @click="addDish">添加</button>
      </div>
    </div>

    <p v-if="message" class="message">{{ message }}</p>

    <div v-if="loading" class="muted">加载中…</div>
    <template v-else-if="selectedDate && selectedHall">
      <div v-for="group in lunchDinnerMenus" :key="group.hall_id + group.meal_type" class="panel">
        <h2>{{ mealTypeLabel(group.meal_type) }}</h2>
        <ul class="dish-list">
          <li v-for="item in group.items" :key="item.schedule_id" class="dish-item">
            <span>{{ item.name }}</span>
            <span class="meta">¥{{ Number(item.price).toFixed(1) }}</span>
            <button class="remove-btn" type="button" @click="removeDish(item.schedule_id)">移除</button>
          </li>
        </ul>
        <p v-if="!group.items || group.items.length === 0" class="empty">暂无菜品</p>
      </div>
    </template>
    <p v-else class="muted">请选择日期和食堂</p>
  </section>
</template>

<style scoped>
.filters {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.filters label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #475569;
}

.filters input,
.filters select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  min-width: 160px;
}

.breakfast-note {
  margin: 8px 0 0;
  font-size: 14px;
  color: #64748b;
  background: #f1f5f9;
  padding: 10px 14px;
  border-radius: 8px;
}

.panel {
  background: #fff;
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
  margin-bottom: 20px;
}

.add-form .row {
  display: flex;
  gap: 16px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.add-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #475569;
}

.add-form select {
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  min-width: 180px;
}

.primary {
  padding: 10px 20px;
  border-radius: 8px;
  border: none;
  background: #f97316;
  color: #fff;
  cursor: pointer;
}

.dish-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.dish-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #f1f5f9;
}

.dish-item .meta {
  color: #64748b;
  margin-left: auto;
}

.remove-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: none;
  background: #fee2e2;
  color: #dc2626;
  cursor: pointer;
  font-size: 12px;
}

.empty,
.muted {
  color: #94a3b8;
  margin: 0;
}

.message {
  margin: 12px 0;
  color: #0f172a;
}
</style>
