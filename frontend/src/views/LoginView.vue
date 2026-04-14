<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../stores/user';
import api from '../services/api';

const router = useRouter();
const store = useUserStore();
const mode = ref('login');
const error = ref('');
const successMsg = ref('');

const form = reactive({
  name: '',
  email: '',
  role: 'student',
  student_no: '',
  department: '',
  password: '',
});

const forgotForm = reactive({
  email: '',
  student_no: '',
  new_password: '',
  confirm_password: '',
});

async function handleSubmit() {
  error.value = '';
  successMsg.value = '';
  try {
    if (mode.value === 'login') {
      await store.login({ student_no: form.student_no, password: form.password });
    } else {
      const payload = {
        name: form.name,
        student_no: form.student_no,
        password: form.password,
        role: form.role,
        email: form.email ? form.email.trim() : '',
      };
      if (form.role === 'teacher') {
        payload.department = form.department;
      }
      await store.register(payload);
    }
    router.push('/dashboard');
  } catch (err) {
    error.value = err.response?.data?.message || '操作失败，请稍后再试';
  }
}

async function handleForgotSubmit() {
  error.value = '';
  successMsg.value = '';
  if (forgotForm.new_password !== forgotForm.confirm_password) {
    error.value = '两次输入的新密码不一致';
    return;
  }
  if (forgotForm.new_password.length < 6) {
    error.value = '新密码至少 6 位字符';
    return;
  }
  try {
    await api.post('/auth/forgot-password', {
      email: forgotForm.email.trim(),
      student_no: forgotForm.student_no.trim(),
      new_password: forgotForm.new_password,
    });
    successMsg.value = '密码已更新，请使用新密码登录';
    forgotForm.email = '';
    forgotForm.student_no = '';
    forgotForm.new_password = '';
    forgotForm.confirm_password = '';
    setTimeout(() => {
      mode.value = 'login';
      successMsg.value = '';
    }, 2000);
  } catch (err) {
    error.value = err.response?.data?.message || '找回失败，请检查邮箱与学号';
  }
}

function showForgot() {
  mode.value = 'forgot';
  error.value = '';
  successMsg.value = '';
}
</script>

<template>
  <section class="auth">
    <div class="panel">
      <h1>校园智慧餐饮平台</h1>
      <p class="sub">在线点餐、账户支付、菜谱留言</p>

      <div class="tabs">
        <button :class="{ active: mode === 'login' }" @click="mode = 'login'">登录</button>
        <button :class="{ active: mode === 'register' }" @click="mode = 'register'">注册</button>
      </div>

      <form v-if="mode !== 'forgot'" @submit.prevent="handleSubmit">
        <label v-if="mode === 'register'">
          姓名
          <input v-model="form.name" type="text" placeholder="填写真实姓名" required />
        </label>
        <label v-if="mode === 'register'">
          邮箱（用于找回密码）
          <input v-model="form.email" type="email" placeholder="例如：123@qq.com（建议填写）" />
        </label>
        <label v-if="mode === 'register'" class="identity-label">
          身份
          <div class="identity-options">
            <label class="radio-wrap">
              <input v-model="form.role" type="radio" value="student" />
              <span>学生</span>
            </label>
            <label class="radio-wrap">
              <input v-model="form.role" type="radio" value="teacher" />
              <span>教师</span>
            </label>
          </div>
        </label>
        <label>
          {{ form.role === 'teacher' ? '工号' : '学号' }}
          <input
            v-model="form.student_no"
            type="text"
            :placeholder="form.role === 'teacher' ? '例如：T2023001' : '例如：2023010001'"
            required
          />
        </label>
        <label v-if="mode === 'register' && form.role === 'teacher'">
          学院
          <input v-model="form.department" type="text" placeholder="例如：计算机学院" required />
        </label>
        <label>
          密码
          <input v-model="form.password" type="password" placeholder="至少6位字符" required />
        </label>
        <p v-if="mode === 'login'" class="forgot-wrap">
          <button type="button" class="forgot-btn" @click="showForgot">忘记密码？</button>
        </p>
        <p v-if="error" class="error">{{ error }}</p>
        <p v-if="successMsg" class="success">{{ successMsg }}</p>
        <button class="primary" type="submit" :disabled="store.loading">
          {{ store.loading ? '处理中...' : mode === 'login' ? '登录' : '注册' }}
        </button>
      </form>

      <form v-else @submit.prevent="handleForgotSubmit" class="forgot-form">
        <p class="forgot-desc">请输入注册时填写的邮箱与学号，并设置新密码</p>
        <label>
          邮箱
          <input v-model="forgotForm.email" type="email" placeholder="注册时填写的邮箱" required />
        </label>
        <label>
          学号
          <input v-model="forgotForm.student_no" type="text" placeholder="与注册时一致" required />
        </label>
        <label>
          新密码
          <input v-model="forgotForm.new_password" type="password" placeholder="至少6位字符" required />
        </label>
        <label>
          确认新密码
          <input v-model="forgotForm.confirm_password" type="password" placeholder="再次输入新密码" required />
        </label>
        <p v-if="error" class="error">{{ error }}</p>
        <p v-if="successMsg" class="success">{{ successMsg }}</p>
        <div class="forgot-actions">
          <button type="button" class="ghost" @click="mode = 'login'">返回登录</button>
          <button class="primary" type="submit">确认并更新密码</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.auth {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f97316, #fb923c);
  padding: 24px;
}

.panel {
  /* 你要求的“整块背景”改为 #a9a9a9 */
  background: rgba(169, 169, 169, 0.7) !important;
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  color: #e5e7eb !important;
  width: min(520px, 80vw);
  max-width: 520px;
  height: auto;
  max-height: 80vh;
  border-radius: 24px;
  padding: 40px 48px;
  box-shadow: 0 24px 40px rgba(0, 0, 0, 0.25) !important;
  overflow: auto;
  backdrop-filter: blur(12px) saturate(140%) !important;
  -webkit-backdrop-filter: blur(12px) saturate(140%) !important;
}

h1 {
  margin: 0 0 8px;
  font-size: 28px;
  color: #e5e7eb;
}

.sub {
  margin: 0 0 24px;
  color: rgba(229, 231, 235, 0.85);
}

.tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.tabs button {
  flex: 1;
  padding: 10px;
  border-radius: 12px;
  border: none;
  background: rgba(255, 255, 255, 0.14);
  cursor: pointer;
  /* 按你要求：按钮文字颜色保持不变，别变成白色 */
  color: #000 !important;
}

.tabs button.active {
  background: rgba(227, 229, 231, 0.79);
  color: #000 !important;
}

form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: rgba(229, 231, 235, 0.9);
}

input {
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 12px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.12) !important;
  color: #e5e7eb !important;
  font-size: 18px;
}

input::placeholder {
  color: rgba(229, 231, 235, 0.45) !important;
}

.primary {
  border: none;
  border-radius: 12px;
  background: #f97316;
  color: #000 !important;
  padding: 14px;
  font-size: 18px;
  cursor: pointer;
}

.error {
  color: #dc2626;
  margin: 0;
}

.success {
  color: #16a34a;
  margin: 0;
}

.identity-label {
  margin-bottom: 8px;
}

.identity-options {
  display: flex;
  gap: 20px;
  margin-top: 8px;
}

.radio-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  flex-direction: row;
}

.radio-wrap input {
  width: auto;
}

.forgot-wrap {
  margin: 0;
  text-align: right;
}

.forgot-btn {
  background: none;
  border: none;
  color: #000 !important;
  cursor: pointer;
  font-size: 14px;
  padding: 0;
}

.forgot-btn:hover {
  text-decoration: underline;
}

.forgot-form .forgot-desc {
  color: rgba(229, 231, 235, 0.85);
  font-size: 14px;
  margin: 0 0 16px;
}

.forgot-actions {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.forgot-actions .ghost {
  flex: 1;
  border: 1px solid #e2e8f0;
  background: rgba(227, 229, 231, 0.95);
  border-radius: 12px;
  padding: 12px;
  color: rgba(229, 231, 235, 0.9);
  cursor: pointer;
}

.forgot-actions .primary {
  flex: 1;
}

/* 表单整体字号稍微放大 */
form label,
form .error,
form .success {
  font-size: 16px;
}
</style>


