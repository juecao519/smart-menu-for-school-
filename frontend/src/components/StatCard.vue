<script setup>
defineProps({
  title: String,
  value: [String, Number],
  caption: String,
  trend: Number,
});
</script>

<template>
  <div class="card">
    <div class="label">{{ title }}</div>
    <div class="value">{{ value }}</div>
    <div class="row" v-if="caption">
      <span class="caption">{{ caption }}</span>
    </div>
  </div>
</template>

<style scoped>
.card {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label {
  color: #94a3b8;
  font-size: 14px;
}

.value {
  font-size: 32px;
  font-weight: 600;
  color: #0f172a;
}

.row {
  color: #94a3b8;
  font-size: 14px;
}
</style>





