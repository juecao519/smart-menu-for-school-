<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import { useUserStore } from '../stores/user';

const router = useRouter();
const userStore = useUserStore();
const halls = ref([]);
const menu = ref([]);
const orders = ref([]);
const cart = ref([]);
const selectedHall = ref('');
const selectedItem = ref('');
const quantity = ref(1);
const dineType = ref('dine_in');
const message = ref('');
const selectedOrder = ref(null);
const showDetail = ref(false);

const hallMenu = computed(() => {
  if (!selectedHall.value) return [];
  return menu.value.filter((item) => item.hall_id === Number(selectedHall.value));
});

async function loadData() {
  const [hallRes, menuRes, orderRes] = await Promise.all([
    api.get('/halls'),
    api.get('/menu'),
    api.get('/orders'),
  ]);
  halls.value = hallRes.data;
  menu.value = menuRes.data;
  orders.value = orderRes.data;
}

function addToCart() {
  if (!selectedItem.value || !quantity.value) return;
  const item = hallMenu.value.find((m) => m.id === Number(selectedItem.value));
  if (!item) return;
  cart.value.push({ menu_item_id: item.id, name: item.name, quantity: quantity.value, price: item.price });
  selectedItem.value = '';
  quantity.value = 1;
}

function removeFromCart(index) {
  cart.value.splice(index, 1);
}

const cartTotal = computed(() => {
  return cart.value.reduce((sum, item) => sum + item.price * item.quantity, 0);
});
const packingFee = computed(() => (dineType.value === 'takeaway' ? 0.5 : 0));

const isTeacher = computed(() => userStore.profile?.role === 'teacher');
const actualFoodTotal = computed(() => (isTeacher.value ? cartTotal.value * 0.7 : cartTotal.value));
const actualTotal = computed(() => actualFoodTotal.value + packingFee.value);

const smallHall = computed(() => halls.value.find((h) => h.name === '小食堂') || null);
const bigHall = computed(() => halls.value.find((h) => h.name === '大食堂') || null);

function pickHall(hall) {
  if (!hall) return;
  selectedHall.value = hall.id;
  selectedItem.value = '';
  quantity.value = 1;
  cart.value = [];
  message.value = `已选择${hall.name}，请选择菜品`;
}

function pickDineType(type) {
  dineType.value = type === 'takeaway' ? 'takeaway' : 'dine_in';
}

function formatPickupNo(no) {
  if (no == null) return '—';
  return String(no).padStart(4, '0');
}

async function submitOrder() {
  if (!selectedHall.value || cart.value.length === 0) {
    message.value = '请选择餐厅并至少添加一种菜品';
    return;
  }
  try {
    const { data } = await api.post('/orders', {
      hall_id: Number(selectedHall.value),
      items: cart.value.map((item) => ({ menu_item_id: item.menu_item_id, quantity: item.quantity })),
      dine_type: dineType.value,
    });
    const hallName = halls.value.find((h) => h.id === Number(selectedHall.value))?.name || '该餐厅';
    cart.value = [];
    message.value = `下单成功，取餐号：${formatPickupNo(data.pickup_no)}，请到${hallName}对应窗口取餐`;
    await userStore.fetchProfile();
    await loadData();
  } catch (error) {
    message.value = error.response?.data?.message || '下单失败';
  }
}

async function viewOrderDetail(orderId) {
  try {
    const { data } = await api.get(`/orders/${orderId}`);
    selectedOrder.value = data;
    showDetail.value = true;
  } catch (error) {
    message.value = '加载订单详情失败';
  }
}

function closeDetail() {
  showDetail.value = false;
  selectedOrder.value = null;
}

async function cancelOrder(orderId) {
  if (!confirm('确定要取消这个订单吗？余额将自动退回。')) return;
  try {
    await api.patch(`/orders/${orderId}/cancel`);
    message.value = '订单已取消，余额已退回';
    await userStore.fetchProfile();
    await loadData();
    closeDetail();
  } catch (error) {
    message.value = error.response?.data?.message || '取消失败';
  }
}

const canCancel = (order) => {
  return order.status !== 'completed' && order.status !== 'cancelled';
};

onMounted(loadData);
</script>

<template>
  <section>
    <header>
      <div>
        <h1>智能点餐</h1>
        <p class="muted">选餐厅、加购物车、提交订单</p>
      </div>
    </header>

    <div class="layout">
      <article class="panel order-form">
        <h2>快速下单</h2>
        <div class="hall-buttons">
          <button
            class="hall-pick-btn"
            type="button"
            :disabled="!smallHall"
            :class="{ active: selectedHall === smallHall?.id }"
            @click="pickHall(smallHall)"
          >
            小食堂
          </button>
          <button
            class="hall-pick-btn"
            type="button"
            :disabled="!bigHall"
            :class="{ active: selectedHall === bigHall?.id }"
            @click="pickHall(bigHall)"
          >
            大食堂
          </button>
        </div>
        <div class="hall-buttons">
          <button
            class="hall-pick-btn"
            type="button"
            :class="{ active: dineType === 'dine_in' }"
            @click="pickDineType('dine_in')"
          >
            堂食
          </button>
          <button
            class="hall-pick-btn"
            type="button"
            :class="{ active: dineType === 'takeaway' }"
            @click="pickDineType('takeaway')"
          >
            打包（+¥0.5）
          </button>
        </div>

        <div v-if="selectedHall" class="dish-section">
          <label>
            菜品
            <select v-model="selectedItem">
              <option value="">请选择</option>
              <option v-for="item in hallMenu" :key="item.id" :value="item.id">
                {{ item.name }} (¥{{ Number(item.price).toFixed(1) }})
              </option>
            </select>
          </label>
        </div>

        <label>
          数量
          <input v-model.number="quantity" type="number" min="1" />
        </label>

        <button class="ghost" type="button" @click="addToCart">添加到订单</button>

        <ul class="cart">
          <li v-for="(item, index) in cart" :key="index" class="cart-item">
            <span>{{ item.name }} × {{ item.quantity }} = ¥{{ (item.price * item.quantity).toFixed(1) }}</span>
            <button class="remove-btn" @click="removeFromCart(index)">×</button>
          </li>
        </ul>
        <div v-if="cart.length > 0" class="cart-total">
          <p v-if="packingFee > 0" class="packing-fee">打包费：¥{{ packingFee.toFixed(1) }}</p>
          <template v-if="isTeacher">
            <p class="teacher-discount">教师 7 折优惠</p>
            <strong>预计实付：¥{{ actualTotal.toFixed(1) }}</strong>
            <span class="original">（原价 ¥{{ cartTotal.toFixed(1) }}）</span>
          </template>
          <template v-else>
            <strong>总计：¥{{ actualTotal.toFixed(1) }}</strong>
          </template>
        </div>

        <button class="primary" type="button" @click="submitOrder" :disabled="cart.length === 0">提交订单</button>
        <p class="message">{{ message }}</p>
      </article>

      <article class="panel">
        <div class="panel-header">
          <h2>历史订单</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>餐厅</th>
              <th>取餐号</th>
              <th>方式</th>
              <th>金额</th>
              <th>状态</th>
              <th>时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id" class="order-row">
              <td>{{ order.hall_name }}</td>
              <td><strong class="pickup-no">{{ formatPickupNo(order.pickup_no) }}</strong></td>
              <td>{{ order.dine_type === 'takeaway' ? '打包' : '堂食' }}</td>
              <td>¥{{ Number(order.total).toFixed(1) }}</td>
              <td><span class="status" :data-status="order.status">{{ order.status }}</span></td>
              <td>{{ order.created_at?.slice(0, 16) }}</td>
              <td>
                <button class="detail-btn" @click="viewOrderDetail(order.id)">详情</button>
                <button
                  v-if="canCancel(order)"
                  class="cancel-btn"
                  @click="cancelOrder(order.id)"
                >
                  取消
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </div>

    <!-- 订单详情弹窗 -->
    <div v-if="showDetail && selectedOrder" class="modal" @click.self="closeDetail">
      <div class="modal-content">
        <div class="modal-header">
          <h2>订单详情</h2>
          <button class="close-btn" @click="closeDetail">×</button>
        </div>
        <div class="modal-body">
          <div class="detail-row">
            <span>订单号：</span>
            <strong>#{{ selectedOrder.id }}</strong>
          </div>
          <div class="detail-row">
            <span>餐厅：</span>
            <strong>{{ selectedOrder.hall_name }}</strong>
          </div>
          <div class="detail-row highlight">
            <span>取餐号：</span>
            <strong class="pickup-no">{{ formatPickupNo(selectedOrder.pickup_no) }}</strong>
          </div>
          <p v-if="selectedOrder.pickup_no" class="pickup-tip">请凭取餐号到{{ selectedOrder.hall_name }}对应窗口取餐</p>
          <div class="detail-row">
            <span>状态：</span>
            <span class="status" :data-status="selectedOrder.status">{{ selectedOrder.status }}</span>
          </div>
          <div class="detail-row">
            <span>用餐方式：</span>
            <span>{{ selectedOrder.dine_type === 'takeaway' ? '打包' : '堂食' }}</span>
          </div>
          <div v-if="Number(selectedOrder.packing_fee || 0) > 0" class="detail-row">
            <span>打包费：</span>
            <span>¥{{ Number(selectedOrder.packing_fee).toFixed(1) }}</span>
          </div>
          <div class="detail-row">
            <span>下单时间：</span>
            <span>{{ selectedOrder.created_at }}</span>
          </div>
          <div v-if="selectedOrder.pickup_time" class="detail-row">
            <span>取餐时间：</span>
            <span>{{ selectedOrder.pickup_time }}</span>
          </div>
          <div class="items-section">
            <h3>菜品明细</h3>
            <table class="detail-table">
              <thead>
                <tr>
                  <th>菜品</th>
                  <th>单价</th>
                  <th>数量</th>
                  <th>小计</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in selectedOrder.items" :key="item.id">
                  <td>{{ item.menu_name }}</td>
                  <td>¥{{ Number(item.price).toFixed(1) }}</td>
                  <td>{{ item.quantity }}</td>
                  <td>¥{{ (item.price * item.quantity).toFixed(1) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3"><strong>总计</strong></td>
                  <td><strong>¥{{ Number(selectedOrder.total).toFixed(1) }}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div v-if="canCancel(selectedOrder)" class="modal-actions">
            <button class="cancel-btn" @click="cancelOrder(selectedOrder.id)">取消订单</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
}

.panel {
  background: #fff;
  padding: 24px;
  border-radius: 20px;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.08);
}

.hall-buttons {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.hall-pick-btn {
  width: auto !important;
  height: auto !important;
  min-width: 180px;
  padding: 14px 18px !important;
  font-weight: 600;
  border-radius: 16px;
  color: rgba(15, 23, 42, 0.5) !important;
  transition: color 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease;
}

.hall-pick-btn.active {
  color: #0f172a !important;
  opacity: 1;
  box-shadow:
    -8px -8px 16px #fafafd,
    8px 8px 16px #b6b9ba;
}

.hall-pick-btn:not(.active) {
  color: rgba(15, 23, 42, 0.5) !important;
  opacity: 0.75;
}

.dish-section {
  margin-bottom: 16px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
  color: #475569;
}

select,
input {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 10px;
}

.ghost {
  border: 1px dashed #f97316;
  background: transparent;
  border-radius: 12px;
  padding: 10px;
  color: #f97316;
  cursor: pointer;
}

.primary {
  width: 100%;
  border: none;
  border-radius: 12px;
  padding: 12px;
  background: #f97316;
  color: #fff;
  cursor: pointer;
  margin-top: 12px;
}

.cart {
  list-style: none;
  padding: 0;
  margin: 12px 0;
  color: #0f172a;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 10px 0;
  border-bottom: 1px solid #f1f5f9;
}

.cart-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.remove-btn {
  background: #fee2e2;
  color: #dc2626;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
}

.cart-total {
  margin: 12px 0;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
  text-align: right;
}

.cart-total .teacher-discount {
  margin: 0 0 4px;
  font-size: 13px;
  color: #f97316;
}

.cart-total .packing-fee {
  margin: 0 0 4px;
  font-size: 13px;
  color: #0f172a;
}

.cart-total .original {
  margin-left: 8px;
  font-size: 13px;
  color: #94a3b8;
}

.order-row {
  cursor: pointer;
}

.order-row:hover {
  background: #f8fafc;
}

.detail-btn,
.cancel-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 12px;
  margin-right: 8px;
}

.detail-btn {
  background: #dbeafe;
  color: #1e40af;
}

.cancel-btn {
  background: #fee2e2;
  color: #dc2626;
}

.status {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
}

.status[data-status='submitted'] {
  background: #dbeafe;
  color: #1e40af;
}

.status[data-status='preparing'] {
  background: #fef3c7;
  color: #c2410c;
}

.status[data-status='ready'] {
  background: #bbf7d0;
  color: #15803d;
}

.status[data-status='completed'] {
  background: #d1d5db;
  color: #374151;
}

.status[data-status='cancelled'] {
  background: #fee2e2;
  color: #dc2626;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #fff;
  border-radius: 20px;
  max-width: 600px;
  width: 90%;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid #e2e8f0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #94a3b8;
}

.modal-body {
  padding: 24px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #f1f5f9;
}

.detail-row.highlight {
  background: #fef3c7;
  margin: 0 -24px;
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
}

.pickup-no {
  font-size: 1.2em;
  color: #c2410c;
}

.pickup-tip {
  margin: 8px 0 0;
  color: #64748b;
  font-size: 14px;
}

.items-section {
  margin-top: 24px;
}

.detail-table {
  width: 100%;
  margin-top: 12px;
  border-collapse: collapse;
}

.detail-table th,
.detail-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #f1f5f9;
}

.detail-table tfoot {
  border-top: 2px solid #e2e8f0;
}

.modal-actions {
  margin-top: 24px;
  text-align: right;
}

.message {
  color: #0f172a;
  margin-top: 12px;
}
</style>

