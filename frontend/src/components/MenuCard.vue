<script setup>
import { useRouter } from 'vue-router';

defineProps({
  item: {
    type: Object,
    required: true,
  },
});

const router = useRouter();
</script>

<template>
  <div class="menu-card" role="button" tabindex="0" @click="router.push(`/dish/${item.id}`)" @keydown.enter="router.push(`/dish/${item.id}`)">
    <div class="row">
      <h3>{{ item.name }}</h3>
      <span class="price">¥{{ Number(item.price).toFixed(1) }}</span>
    </div>
    <p class="desc">{{ item.description }}</p>
    <div class="meta">
      <span>{{ item.category }}</span>
      <span v-if="item.calories">{{ item.calories }} kcal</span>
      <span v-if="item.tags">{{ item.tags }}</span>
    </div>
    <div class="status" v-if="!item.is_available">今日售罄</div>
  </div>
</template>

<style scoped>
.menu-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
  cursor: pointer;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.price {
  font-weight: 600;
  color: #f97316;
}

.desc {
  margin: 0;
  color: #64748b;
}

.meta {
  display: flex;
  gap: 12px;
  color: #94a3b8;
  font-size: 14px;
}

.status {
  color: #ef4444;
  font-weight: 600;
}
</style>





