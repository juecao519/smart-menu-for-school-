<script setup>
import { onMounted, ref } from 'vue';
import api from '../services/api';

const menuItems = ref([]);
const feedback = ref([]);
const filterMenuId = ref('');
const form = ref({
  menu_item_id: '',
  rating: 5,
  comment: '',
  is_anonymous: false,
});
const message = ref('');

async function loadMenu() {
  const { data } = await api.get('/menu');
  menuItems.value = data;
}

async function loadData() {
  const params = filterMenuId.value ? { menuItemId: filterMenuId.value } : {};
  const { data } = await api.get('/feedback', { params });
  feedback.value = data;
}

async function submit() {
  if (!form.value.menu_item_id) {
    message.value = '请选择菜品';
    return;
  }
  try {
    await api.post('/feedback', {
      menu_item_id: Number(form.value.menu_item_id),
      rating: Number(form.value.rating),
      comment: form.value.comment,
      is_anonymous: !!form.value.is_anonymous,
    });
    message.value = '留言成功';
    form.value = { menu_item_id: '', rating: 5, comment: '', is_anonymous: false };
    await loadData();
  } catch (error) {
    message.value = error.response?.data?.message || '提交失败';
  }
}

onMounted(() => {
  loadMenu();
  loadData();
});
</script>

<template>
  <section>
    <header>
      <h1>菜谱留言板</h1>
      <p class="muted">对菜品进行实名或匿名评价</p>
    </header>

    <div class="grid">
      <article class="panel">
        <h2>发表评价</h2>
        <label>
          选择菜品
          <select v-model="form.menu_item_id">
            <option value="">请选择</option>
            <option v-for="item in menuItems" :key="item.id" :value="item.id">
              {{ item.name }}（{{ Number(item.price).toFixed(1) }}元）
            </option>
          </select>
        </label>
        <label>
          评分（1-5）
          <input v-model.number="form.rating" type="number" min="1" max="5" />
        </label>
        <label>
          留言
          <textarea v-model="form.comment" rows="4" placeholder="口味、份量、建议等"></textarea>
        </label>
        <label class="checkbox">
          <input v-model="form.is_anonymous" type="checkbox" />
          匿名发布
        </label>
        <button class="primary" type="button" @click="submit">提交</button>
        <p class="message">{{ message }}</p>
      </article>

      <article class="panel">
        <h2>留言列表</h2>
        <label class="filter">
          按菜品筛选
          <select v-model="filterMenuId" @change="loadData">
            <option value="">全部</option>
            <option v-for="item in menuItems" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </label>
        <ul class="list">
          <li v-for="item in feedback" :key="item.id">
            <div>
              <strong>{{ item.author_name }}</strong> · {{ item.menu_name }}
              <p>{{ item.comment || '（未填写）' }}</p>
            </div>
            <span class="rating">{{ item.rating }}⭐</span>
          </li>
        </ul>
        <p v-if="feedback.length === 0" class="empty">暂无留言</p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 24px;
}

.panel {
  background: #fff;
  padding: 24px;
  border-radius: 20px;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
  color: #475569;
}

label.checkbox {
  flex-direction: row;
  align-items: center;
}

label.filter {
  margin-bottom: 16px;
}

select,
input,
textarea {
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  padding: 10px;
}

.primary {
  width: 100%;
  border: none;
  border-radius: 12px;
  background: #f97316;
  color: #fff;
  padding: 12px;
  cursor: pointer;
}

.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.list li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.rating {
  font-weight: 600;
  color: #f97316;
}

.message {
  color: #0f172a;
  margin-top: 12px;
}

.empty {
  color: #94a3b8;
  margin: 0;
}
</style>
