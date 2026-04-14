<script setup>
import { computed, onMounted, ref } from 'vue';
import MenuCard from '../components/MenuCard.vue';
import api from '../services/api';

const halls = ref([]);
const menu = ref([]);
const selectedHall = ref('all');
const selectedCategory = ref('all');
const loading = ref(true);

async function fetchData() {
  loading.value = true;
  try {
    const [hallRes, menuRes] = await Promise.all([api.get('/halls'), api.get('/menu')]);
    halls.value = hallRes.data;
    menu.value = menuRes.data;
  } finally {
    loading.value = false;
  }
}

onMounted(fetchData);

const categories = computed(() => {
  const cats = new Set(menu.value.map((item) => item.category).filter(Boolean));
  return Array.from(cats);
});

const filteredMenu = computed(() => {
  let result = menu.value;
  
  if (selectedHall.value !== 'all') {
    result = result.filter((item) => item.hall_id === Number(selectedHall.value));
  }
  
  if (selectedCategory.value !== 'all') {
    result = result.filter((item) => item.category === selectedCategory.value);
  }
  
  return result;
});
</script>

<template>
  <section>
    <header class="header">
      <div>
        <h1>菜品智能看板</h1>
        <p class="muted">营养标签与热门窗口</p>
      </div>
      <div class="filters">
        <select v-model="selectedHall">
          <option value="all">全部餐厅</option>
          <option v-for="hall in halls" :key="hall.id" :value="hall.id">
            {{ hall.name }}
          </option>
        </select>
        <select v-model="selectedCategory">
          <option value="all">全部分类</option>
          <option v-for="cat in categories" :key="cat" :value="cat">
            {{ cat }}
          </option>
        </select>
      </div>
    </header>

    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="filteredMenu.length === 0" class="empty">
      <p>暂无符合条件的菜品</p>
    </div>
    <div v-else class="menu-grid">
      <MenuCard v-for="item in filteredMenu" :key="item.id" :item="item" />
    </div>
  </section>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.muted {
  margin: 0;
  color: #94a3b8;
}

.filters {
  display: flex;
  gap: 12px;
}

select {
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  padding: 10px 16px;
}

.empty {
  padding: 48px;
  text-align: center;
  color: #94a3b8;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
}

.loading {
  padding: 24px;
  background: #fff;
  border-radius: 16px;
}
</style>


