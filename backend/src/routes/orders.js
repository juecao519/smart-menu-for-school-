const express = require('express');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, (req, res, next) => {
  try {
    const { id } = req.user;

    const baseQuery = `
      SELECT o.*, s.name AS student_name, h.name AS hall_name
      FROM orders o
      JOIN students s ON s.id = o.student_id
      JOIN dining_halls h ON h.id = o.hall_id
    `;

    const orders = db.prepare(`${baseQuery} WHERE o.student_id = ? ORDER BY o.created_at DESC`).all(id);

    const itemsMap = {};
    const items = db
      .prepare(
        `SELECT oi.*, mi.name AS menu_name
         FROM order_items oi
         JOIN menu_items mi ON mi.id = oi.menu_item_id`,
      )
      .all();
    items.forEach((item) => {
      if (!itemsMap[item.order_id]) {
        itemsMap[item.order_id] = [];
      }
      itemsMap[item.order_id].push(item);
    });

    return res.json(
      orders.map((order) => ({
        ...order,
        items: itemsMap[order.id] || [],
      })),
    );
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, (req, res, next) => {
  try {
    const { hall_id, items, pickup_time, dine_type } = req.body;
    if (!hall_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Hall and at least one item required' });
    }
    const selectedDineType = dine_type === 'takeaway' ? 'takeaway' : 'dine_in';

    const createOrder = db.transaction(() => {
      const student = db.prepare('SELECT balance, role FROM students WHERE id = ?').get(req.user.id);
      if (!student) {
        throw new Error('Student not found');
      }
      const isTeacher = student.role === 'teacher';
      const discount = isTeacher ? 0.7 : 1;

      let foodTotal = 0;
      const enrichedItems = items.map((entry) => {
        const menuItem = db
          .prepare('SELECT id, price, name FROM menu_items WHERE id = ? AND is_available = 1')
          .get(entry.menu_item_id);
        if (!menuItem) {
          throw new Error('Menu item unavailable');
        }
        const quantity = entry.quantity || 1;
        const itemTotal = menuItem.price * quantity * discount;
        foodTotal += itemTotal;
        return { ...menuItem, quantity, chargedPrice: menuItem.price * discount };
      });
      const packingFee = selectedDineType === 'takeaway' ? 0.5 : 0;
      const total = foodTotal + packingFee;

      if (student.balance < total) {
        const err = new Error('余额不足，请先充值');
        err.status = 400;
        throw err;
      }

      const countRow = db
        .prepare(
          `SELECT COUNT(*) AS n FROM orders
           WHERE hall_id = ? AND date(created_at, 'localtime') = date('now', 'localtime')`,
        )
        .get(hall_id);
      const nextPickupNo = (countRow?.n ?? 0) + 1;

      const orderStmt = db.prepare(
        `INSERT INTO orders (student_id, hall_id, total, dine_type, packing_fee, pickup_time, pickup_no)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      );
      const orderInfo = orderStmt.run(
        req.user.id,
        hall_id,
        total,
        selectedDineType,
        packingFee,
        pickup_time || null,
        nextPickupNo,
      );

      const itemStmt = db.prepare(
        `INSERT INTO order_items (order_id, menu_item_id, quantity, price)
         VALUES (?, ?, ?, ?)`,
      );
      enrichedItems.forEach((item) => {
        itemStmt.run(orderInfo.lastInsertRowid, item.id, item.quantity, item.chargedPrice);
      });

      const balanceStmt = db.prepare('UPDATE students SET balance = balance - ? WHERE id = ?');
      balanceStmt.run(total, req.user.id);

      return orderInfo.lastInsertRowid;
    });

    const orderId = createOrder();
    const saved = db
      .prepare(
        `SELECT o.*, h.name AS hall_name 
         FROM orders o JOIN dining_halls h ON h.id = o.hall_id
         WHERE o.id = ?`,
      )
      .get(orderId);
    const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);

    return res.status(201).json({ ...saved, items: orderItems });
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const { id } = req.params;
    const { id: userId } = req.user;

    const order = db
      .prepare(
        `SELECT o.*, s.name AS student_name, h.name AS hall_name
         FROM orders o
         JOIN students s ON s.id = o.student_id
         JOIN dining_halls h ON h.id = o.hall_id
         WHERE o.id = ?`,
      )
      .get(id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.student_id !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const items = db
      .prepare(
        `SELECT oi.*, mi.name AS menu_name
         FROM order_items oi
         JOIN menu_items mi ON mi.id = oi.menu_item_id
         WHERE oi.order_id = ?`,
      )
      .all(id);

    return res.json({ ...order, items });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/cancel', authenticate, (req, res, next) => {
  try {
    const { id } = req.params;
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.student_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only cancel your own orders' });
    }

    if (order.status === 'completed' || order.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot cancel completed or cancelled order' });
    }

    const cancelOrder = db.transaction(() => {
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('cancelled', id);
      db.prepare('UPDATE students SET balance = balance + ? WHERE id = ?').run(order.total, order.student_id);
    });

    cancelOrder();

    const updated = db
      .prepare(
        `SELECT o.*, h.name AS hall_name
         FROM orders o JOIN dining_halls h ON h.id = o.hall_id
         WHERE o.id = ?`,
      )
      .get(id);
    return res.json({ ...updated, message: 'Order cancelled and refunded' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;


