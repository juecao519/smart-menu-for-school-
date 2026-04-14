<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import { useUserStore } from '../stores/user';
import wechatIcon from '../assets/wechat.png';
import alipayIcon from '../assets/alipay.png';

const router = useRouter();
const store = useUserStore();
const amount = ref(50);
const channel = ref('wechat');
const message = ref('');
const loading = ref(false);

const presetAmounts = [50, 100, 200, 500];
const channels = [
  { value: 'wechat', label: '微信支付', icon: wechatIcon },
  { value: 'alipay', label: '支付宝', icon: alipayIcon },
];

async function recharge() {
  if (!amount.value || amount.value <= 0) {
    message.value = '请输入有效的充值金额';
    return;
  }
  loading.value = true;
  message.value = '';
  try {
    await api.post('/auth/recharge', { amount: amount.value, channel: channel.value });
    const channelName = channel.value === 'wechat' ? '微信支付' : '支付宝';
    message.value = `充值成功！已通过${channelName}充值 ¥${amount.value}`;
    await store.fetchProfile();
    setTimeout(() => {
      router.push('/dashboard');
    }, 1500);
  } catch (error) {
    message.value = error.response?.data?.message || '充值失败，请稍后再试';
  } finally {
    loading.value = false;
  }
}

function selectPreset(value) {
  amount.value = value;
}

onMounted(() => {
  if (!store.profile) {
    store.fetchProfile();
  }
});
</script>

<template>
  <section>
    <header>
      <div>
        <h1>账户充值</h1>
        <p class="muted">为您的校园卡账户充值，支持在线点餐</p>
      </div>
    </header>

    <div class="recharge-container">
      <article class="panel">
        <div class="balance-card">
          <p class="label">当前余额</p>
          <p class="balance">¥{{ store.profile?.balance != null ? Number(store.profile.balance).toFixed(1) : '0.0' }}</p>
        </div>

        <h2>充值渠道</h2>
        <div class="channel-grid">
          <button
            v-for="c in channels"
            :key="c.value"
            class="channel-btn"
            :class="{ active: channel === c.value }"
            type="button"
            @click="channel = c.value"
          >
            <span class="channel-icon">
              <img :src="c.icon" :alt="c.label" class="channel-img" />
            </span>
            <span class="channel-label">{{ c.label }}</span>
          </button>
        </div>

        <h2>选择充值金额</h2>
        <div class="preset-grid">
          <button
            v-for="preset in presetAmounts"
            :key="preset"
            class="preset-btn"
            :class="{ active: amount === preset }"
            @click="selectPreset(preset)"
          >
            ¥{{ preset }}
          </button>
        </div>

        <label>
          自定义金额
          <input v-model.number="amount" type="number" min="1" placeholder="请输入充值金额" />
        </label>

        <button class="primary" type="button" @click="recharge" :disabled="loading">
          {{ loading ? '处理中...' : `使用${channel === 'wechat' ? '微信支付' : '支付宝'}充值 ¥${amount}` }}
        </button>

        <p v-if="message" :class="message.includes('成功') ? 'success' : 'error'">
          {{ message }}
        </p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.recharge-container {
  max-width: 500px;
  margin: 0 auto;
}

.panel {
  background: #fff;
  padding: 32px;
  border-radius: 20px;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
}

.balance-card {
  background: linear-gradient(135deg, #f97316, #fb923c);
  color: #fff;
  padding: 24px;
  border-radius: 16px;
  margin-bottom: 32px;
  text-align: center;
}

.label {
  margin: 0;
  opacity: 0.9;
  font-size: 14px;
}

.balance {
  margin: 8px 0 0;
  font-size: 36px;
  font-weight: 700;
}

h2 {
  margin: 0 0 16px;
  font-size: 18px;
}

.channel-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

.channel-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.2s;
}

.channel-btn:hover {
  border-color: #f97316;
}

.channel-btn.active {
  border-color: #f97316;
  background: #fff7ed;
  color: #f97316;
}

.channel-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  height: 48px;
  border-radius: 8px;
  background: #f1f5f9;
  overflow: hidden;
}

.channel-img {
  width: 36px;
  height: 36px;
  object-fit: contain;
}

.channel-btn.active .channel-icon {
  background: #ffedd5;
}

.channel-label {
  font-weight: 500;
}

.preset-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

.preset-btn {
  padding: 16px;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.2s;
}

.preset-btn:hover {
  border-color: #f97316;
}

.preset-btn.active {
  border-color: #f97316;
  background: #fff7ed;
  color: #f97316;
}

label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 24px;
  color: #475569;
}

input {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  font-size: 16px;
}

.primary {
  width: 100%;
  border: none;
  border-radius: 12px;
  padding: 16px;
  background: #f97316;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.primary:hover:not(:disabled) {
  background: #ea580c;
}

.primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.success {
  margin-top: 16px;
  color: #15803d;
  text-align: center;
}

.error {
  margin-top: 16px;
  color: #dc2626;
  text-align: center;
}
</style>




