# 校园智慧餐饮系统

基于 **Node.js + Express + SQLite** 与 **Vue 3 + Vite + Pinia** 打造的一站式校园智慧餐饮平台，支持菜品管理、订单提交、座位预约与实时反馈。

## 功能亮点

- 统一认证：JWT 登录注册、余额同步
- 智慧点餐：菜单多维筛选、快速下单、余额自动扣减
- 运营看板：餐厅概览、订单流转、反馈评分
- 预约系统：座位/包厢预约、状态跟踪、容量提醒
- 数据反馈：学生满意度、评论留存

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 后端 | Node.js 20、Express 5、better-sqlite3、JWT、bcrypt |
| 前端 | Vue 3、Vite、Pinia、Vue Router、Axios |
| 数据库 | SQLite（嵌入式，便于本地体验） |

## 快速开始

```bash
# 1. 安装依赖
cd backend && npm install
cd ../frontend && npm install

# 2. 生成示例数据
cd ../backend
npm run test         # 会执行 src/scripts/sampleData.js

# 3. 分别启动前后端
npm run dev          # backend: http://localhost:4000
cd ../frontend
npm run dev          # frontend: http://localhost:5173
```

前端 `.env` 可配置 `VITE_API_URL`，默认指向 `http://localhost:4000/api`。

## 接口速览

| 模块 | 路径 | 描述 |
| --- | --- | --- |
| Auth | `POST /api/auth/register` | 学生/管理端注册 |
| Auth | `POST /api/auth/login` | 登录并获取 JWT |
| Halls | `GET /api/halls` | 查询餐厅与容量 |
| Menu | `GET /api/menu` | 查询菜品（支持 hall/category） |
| Orders | `POST /api/orders` | 组合菜品一键下单 |
| Reservations | `POST /api/reservations` | 座位预约 |
| Feedback | `POST /api/feedback` | 评价餐厅 |

更多接口详见 `backend/src/routes/*`。

## 目录结构

```
backend/          Express + SQLite 服务
  src/
    routes/       REST 模块
    middleware/   鉴权 & 错误处理
    scripts/      数据初始化
frontend/         Vue 3 + Pinia 控制台
  src/
    views/        页面
    components/   复用组件
    stores/       Pinia 状态
```

## 后续扩展建议

- 集成物联网设备：智能称重、柜口取餐
- 实时通知：WebSocket 推送取餐提醒
- BI 报表：菜品销量、供需预测
- 第三方支付：聚合支付、代扣补贴

欢迎根据学校具体场景继续扩展。祝开发顺利！





