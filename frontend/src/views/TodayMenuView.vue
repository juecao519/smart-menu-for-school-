<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../services/api';
import { publicAssetUrl } from '../utils/publicAssetUrl';

const route = useRoute();
const router = useRouter();
const hallId = computed(() => route.query.hallId || '');
const hall = ref(null);
const dailyMenus = ref({ date: '', menus: [] });
const loading = ref(false);

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

async function loadTodayMenu() {
  if (!hallId.value) {
    dailyMenus.value = { date: todayStr(), menus: [] };
    return;
  }
  loading.value = true;
  try {
    const { data } = await api.get('/daily-menu', {
      params: { date: todayStr(), hallId: hallId.value },
    });
    dailyMenus.value = data;
    if (data.menus?.length) {
      hall.value = { id: data.menus[0].hall_id, name: data.menus[0].hall_name };
    } else {
      const hallsRes = await api.get('/halls');
      const h = hallsRes.data.find((x) => String(x.id) === String(hallId.value));
      hall.value = h ? { id: h.id, name: h.name } : null;
    }
  } catch (e) {
    dailyMenus.value = { date: todayStr(), menus: [] };
    const hallsRes = await api.get('/halls');
    const h = hallsRes.data.find((x) => String(x.id) === String(hallId.value));
    hall.value = h ? { id: h.id, name: h.name } : null;
  } finally {
    loading.value = false;
  }
}

const mealTypeLabel = (type) => {
  const map = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐' };
  return map[type] || type;
};

function dishImageUrl(item) {
  if (item.image) return publicAssetUrl(item.image);
  return null;
}

function openDish(id) {
  if (!id) return;
  router.push(`/dish/${id}`);
}

watch(hallId, () => loadTodayMenu(), { immediate: true });
onMounted(() => loadTodayMenu());
</script>

<template>
  <section>
    <header>
      <h1>{{ hall ? hall.name + ' 今日菜' : '今日菜' }}</h1>
      <p class="muted">{{ dailyMenus.date }} · 点击「今日菜」可查看当日供应</p>
    </header>

    <div v-if="loading" class="loading">加载中…</div>
    <template v-else-if="hallId && hall">
      <div v-for="group in dailyMenus.menus" :key="group.meal_type" class="meal-section">
        <h2 class="meal-title">{{ mealTypeLabel(group.meal_type) }}</h2>
        <div class="dish-grid">
          <div
            v-for="item in group.items"
            :key="item.id"
            class="dish-card"
            role="button"
            tabindex="0"
            @click="openDish(item.id)"
            @keydown.enter="openDish(item.id)"
          >
            <div class="dish-image-wrap">
              <img
                v-if="dishImageUrl(item)"
                :src="dishImageUrl(item)"
                :alt="item.name"
                class="dish-image"
              />
              <div v-else class="dish-placeholder">
                <span class="dish-emoji">🍽️</span>
              </div>
            </div>
            <div class="dish-info">
              <strong class="dish-name">{{ item.name }}</strong>
              <p v-if="item.description" class="dish-desc">{{ item.description }}</p>
              <div class="dish-meta">
                <span class="dish-price">¥{{ Number(item.price).toFixed(1) }}</span>
                <span v-if="item.calories" class="dish-cal">{{ item.calories }} kcal</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p v-if="!dailyMenus.menus || dailyMenus.menus.length === 0" class="empty">
        暂无当日菜谱，请稍后再看或联系食堂
      </p>
    </template>
    <p v-else class="muted">请从总览页「热门餐厅」选择食堂的「今日菜」进入</p>
  </section>
</template>

<style scoped>
.meal-section {
  margin-bottom: 32px;
}

.meal-title {
  margin: 0 0 16px;
  font-size: 20px;
  color: #0f172a;
  padding-bottom: 8px;
  border-bottom: 2px solid #f97316;
}

.dish-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.dish-card {
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
  transition: box-shadow 0.2s;
  cursor: pointer;
}

.dish-card:hover {
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.1);
}

.dish-image-wrap {
  width: 100%;
  aspect-ratio: 4/3;
  background: #f1f5f9;
  overflow: hidden;
}

.dish-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dish-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #fef3c7 0%, #ffedd5 100%);
}

.dish-emoji {
  font-size: 48px;
}

.dish-info {
  padding: 14px;
}

.dish-name {
  display: block;
  font-size: 16px;
  color: #0f172a;
  margin-bottom: 4px;
}

.dish-desc {
  margin: 0 0 8px;
  font-size: 13px;
  color: #64748b;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.dish-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
}

.dish-price {
  color: #f97316;
  font-weight: 600;
}

.dish-cal {
  color: #94a3b8;
}

.loading,
.empty,
.muted {
  color: #64748b;
  margin: 0;
}
</style>
