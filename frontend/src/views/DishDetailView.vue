<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../services/api';
import { publicAssetUrl } from '../utils/publicAssetUrl';

const route = useRoute();
const router = useRouter();

const dishId = computed(() => String(route.params.id || ''));
const dish = ref(null);
const loading = ref(false);
const message = ref('');

function safeToNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function generateMarketingText(item) {
  if (!item) return '';
  const name = item.name || '';
  const category = item.category || '';

  // 按名称关键词简单生成一句“特色介绍”
  const kw = [
    { test: /烤鸭|鸭/, text: '皮脆肉嫩，咬下去外层香气四溢，回味浓郁。' },
    { test: /麻辣|火锅|川/, text: '香辣入味，麻与辣层次分明，越吃越有劲。' },
    { test: /蒸|清蒸|鱼/, text: '少油清鲜，锁住食材原汁原味，口感细嫩。' },
    { test: /豆腐|麻婆/, text: '麻香浓郁、酱香浸润，拌饭一口停不下来。' },
    { test: /面|米饭|拌饭|焖/, text: '汤汁或酱香包裹每一口，饱腹又满足。' },
    { test: /馒头|面包|包子|汉堡|豆浆|烧麦/, text: '早餐友好，香软可口，搭配轻松开胃。' },
    { test: /螺蛳粉/, text: '酸辣鲜香、汤底浓郁，配料丰富口感层次明显。' },
    { test: /凉面|冷面/, text: '冰爽Q弹，酸甜清爽不腻，适合热天来一碗。' },
    { test: /鸡丁|宫保|鸡肉卷|鸡/, text: '咸香酸甜平衡，鸡肉鲜嫩更耐吃。' },
    { test: /肉丝|肉|红烧肉/, text: '浓香入味、肥瘦相宜，软糯满足。' },
    { test: /轻食|果蔬/, text: '清爽搭配，口感均衡，适合想吃得轻一点的人。' },
  ];

  const hit = kw.find((x) => x.test.test(name) || x.test.test(category));
  if (hit) return hit.text;
  return '口味均衡，现做现配，适合快速满足一顿好心情。';
}

async function loadDish() {
  loading.value = true;
  message.value = '';
  try {
    const { data } = await api.get('/menu');
    const target = data.find((x) => String(x.id) === dishId.value);
    if (!target) {
      message.value = '未找到该菜品';
      dish.value = null;
      return;
    }
    dish.value = target;
  } catch (e) {
    message.value = '加载失败';
  } finally {
    loading.value = false;
  }
}

onMounted(loadDish);
watch(dishId, () => {
  loadDish();
});
</script>

<template>
  <section class="wrap">
    <header class="header">
      <button type="button" class="back" @click="router.back()">← 返回</button>
      <div class="title-wrap">
        <h1 class="title">{{ dish?.name || '菜品详情' }}</h1>
        <p class="muted" v-if="dish">
          {{ dish.category }} · {{ dish.calories ? dish.calories + ' kcal' : '' }}
        </p>
      </div>
    </header>

    <div v-if="loading" class="loading">加载中…</div>
    <div v-else-if="message" class="empty">{{ message }}</div>

    <article v-else class="content">
      <div class="image-card">
        <img
          v-if="dish?.image"
          :src="publicAssetUrl(dish.image)"
          :alt="dish.name"
          class="image"
        />
        <div v-else class="placeholder">
          <span>🍽️</span>
        </div>
      </div>

      <div class="info">
        <div class="price-row">
          <span class="price">¥{{ safeToNumber(dish?.price) != null ? safeToNumber(dish.price).toFixed(1) : '--' }}</span>
          <span v-if="dish?.tags" class="tags">{{ dish.tags }}</span>
        </div>

        <p v-if="dish?.description" class="desc">{{ dish.description }}</p>
        <p class="marketing">{{ generateMarketingText(dish) }}</p>

        <div class="meta">
          <div class="meta-row">
            <span>食堂：</span>
            <strong>{{ dish?.hall_id ? `食堂 #${dish.hall_id}` : '—' }}</strong>
          </div>
          <div class="meta-row">
            <span>状态：</span>
            <strong>{{ dish?.is_available ? '可点餐' : '今日售罄' }}</strong>
          </div>
        </div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.wrap {
  padding: 24px 16px;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.back {
  padding: 10px 14px !important;
  width: auto !important;
  height: auto !important;
}

.title-wrap {
  flex: 1;
}

.title {
  margin: 0;
  font-size: 28px;
  color: #0f172a;
}

.muted {
  margin: 6px 0 0;
  color: #64748b;
}

.loading,
.empty {
  color: #64748b;
  padding: 24px;
}

.content {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 20px;
  align-items: start;
}

.image-card {
  border-radius: 16px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.25);
  border: 1px solid rgba(160, 160, 160, 0.25);
  backdrop-filter: blur(10px);
  /* 避免子元素 height:100% 在无明确父高时塌成 0，导致图片“消失” */
  min-height: 280px;
  aspect-ratio: 4 / 3;
}

.image {
  width: 100%;
  height: 100%;
  max-height: 520px;
  object-fit: cover;
  display: block;
}

.placeholder {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  background: linear-gradient(145deg, #fef3c7, #ffedd5);
}

.info {
  border-radius: 16px;
  padding: 18px;
  border: 1px solid rgba(160, 160, 160, 0.25);
  backdrop-filter: blur(10px);
  background: rgba(255, 255, 255, 0.25);
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 16px;
  flex-wrap: wrap;
}

.price {
  font-size: 28px;
  font-weight: 700;
  color: #0f172a;
}

.tags {
  color: #64748b;
  font-size: 14px;
}

.desc {
  margin: 12px 0 0;
  color: #0f172a;
  line-height: 1.6;
}

.marketing {
  margin: 14px 0 0;
  color: #64748b;
  line-height: 1.7;
}

.meta {
  margin-top: 18px;
  border-top: 1px solid rgba(160, 160, 160, 0.25);
  padding-top: 12px;
  color: #64748b;
}

.meta-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}

@media (max-width: 900px) {
  .content {
    grid-template-columns: 1fr;
  }
}
</style>

