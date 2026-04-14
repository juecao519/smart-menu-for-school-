const express = require('express');
const { db } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// 获取每日菜谱（早餐两餐厅固定：馒头、面包、包子、面条、豆浆、烧麦、鸡肉卷、汉堡，从 menu_items 的 category='早餐' 取）
router.get('/', (req, res, next) => {
  try {
    const { date, hallId, mealType } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const hallIds = hallId
      ? [Number(hallId)]
      : db.prepare('SELECT id FROM dining_halls').all().map((r) => r.id);

    const includeBreakfast = !mealType || mealType === 'breakfast';
    const includeLunchDinner = !mealType || mealType === 'lunch' || mealType === 'dinner';

    const result = [];

    if (includeBreakfast) {
      for (const hid of hallIds) {
        const hall = db.prepare('SELECT id, name FROM dining_halls WHERE id = ?').get(hid);
        if (!hall) continue;
        const items = db
          .prepare(
            `SELECT id, name, description, price, calories, category, tags, is_available, image
             FROM menu_items WHERE hall_id = ? AND category = '早餐' AND is_available = 1
             ORDER BY name`,
          )
          .all(hid);
        result.push({
          hall_id: hall.id,
          hall_name: hall.name,
          date: targetDate,
          meal_type: 'breakfast',
          items: items.map((m) => ({
            id: m.id,
            schedule_id: null,
            name: m.name,
            description: m.description,
            price: m.price,
            calories: m.calories,
            category: m.category,
            tags: m.tags,
            is_available: m.is_available === 1,
            image: m.image || null,
          })),
        });
      }
    }

    if (includeLunchDinner) {
      let query = `
        SELECT dms.id, dms.date, dms.meal_type, dms.is_available, dms.hall_id, dh.name as hall_name,
               dms.menu_item_id, mi.name as menu_name, mi.description, mi.price, mi.calories, mi.category, mi.tags, mi.image
        FROM daily_menu_schedule dms
        JOIN dining_halls dh ON dh.id = dms.hall_id
        JOIN menu_items mi ON mi.id = dms.menu_item_id
        WHERE dms.date = ? AND dms.meal_type IN ('lunch', 'dinner')
      `;
      const params = [targetDate];
      if (hallId) {
        query += ' AND dms.hall_id = ?';
        params.push(Number(hallId));
      }
      query += ' ORDER BY dms.hall_id, dms.meal_type, mi.name';
      const rows = db.prepare(query).all(...params);
      const byKey = {};
      rows.forEach((r) => {
        const key = `${r.hall_id}_${r.meal_type}`;
        if (!byKey[key]) {
          byKey[key] = {
            hall_id: r.hall_id,
            hall_name: r.hall_name,
            date: r.date,
            meal_type: r.meal_type,
            items: [],
          };
        }
        byKey[key].items.push({
          id: r.menu_item_id,
          schedule_id: r.id,
          name: r.menu_name,
          description: r.description,
          price: r.price,
          calories: r.calories,
          category: r.category,
          tags: r.tags,
          is_available: r.is_available === 1,
          image: r.image || null,
        });
      });
      result.push(...Object.values(byKey));
    }

    result.sort((a, b) => {
      const order = { breakfast: 0, lunch: 1, dinner: 2 };
      const ao = order[a.meal_type] ?? 3;
      const bo = order[b.meal_type] ?? 3;
      if (ao !== bo) return ao - bo;
      return a.hall_id - b.hall_id;
    });

    return res.json({ date: targetDate, menus: result });
  } catch (error) {
    return next(error);
  }
});

// 获取指定日期范围的菜谱
router.get('/range', (req, res, next) => {
  try {
    const { startDate, endDate, hallId } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'startDate and endDate required' });
    }

    let query = `
      SELECT 
        dms.date,
        dms.meal_type,
        dms.hall_id,
        dh.name as hall_name,
        COUNT(DISTINCT dms.menu_item_id) as item_count
      FROM daily_menu_schedule dms
      JOIN dining_halls dh ON dms.hall_id = dh.id
      WHERE dms.date BETWEEN ? AND ?
    `;
    const params = [startDate, endDate];

    if (hallId) {
      query += ' AND dms.hall_id = ?';
      params.push(hallId);
    }

    query += ' GROUP BY dms.date, dms.meal_type, dms.hall_id ORDER BY dms.date, dms.hall_id, dms.meal_type';

    const schedules = db.prepare(query).all(...params);
    return res.json({ schedules });
  } catch (error) {
    return next(error);
  }
});

// 管理员：添加每日菜谱
router.post('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { hall_id, menu_item_id, date, meal_type, is_available } = req.body;
    
    if (!hall_id || !menu_item_id || !date) {
      return res.status(400).json({ message: 'hall_id, menu_item_id, and date required' });
    }

    // 验证食堂和菜品是否存在
    const hall = db.prepare('SELECT id FROM dining_halls WHERE id = ?').get(hall_id);
    if (!hall) {
      return res.status(404).json({ message: 'Dining hall not found' });
    }

    const menuItem = db.prepare('SELECT id FROM menu_items WHERE id = ?').get(menu_item_id);
    if (!menuItem) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    const insert = db.prepare(`
      INSERT INTO daily_menu_schedule (hall_id, menu_item_id, date, meal_type, is_available)
      VALUES (?, ?, ?, ?, ?)
    `);

    try {
      const info = insert.run(
        hall_id,
        menu_item_id,
        date,
        meal_type || 'lunch',
        is_available !== undefined ? is_available : 1,
      );

      const schedule = db.prepare(`
        SELECT 
          dms.*,
          dh.name as hall_name,
          mi.name as menu_name
        FROM daily_menu_schedule dms
        JOIN dining_halls dh ON dms.hall_id = dh.id
        JOIN menu_items mi ON dms.menu_item_id = mi.id
        WHERE dms.id = ?
      `).get(info.lastInsertRowid);

      return res.status(201).json(schedule);
    } catch (error) {
      if (error.message.includes('UNIQUE constraint')) {
        return res.status(409).json({ message: 'This menu item is already scheduled for this date and meal type' });
      }
      throw error;
    }
  } catch (error) {
    return next(error);
  }
});

// 管理员：批量添加每日菜谱
router.post('/batch', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { schedules } = req.body;
    
    if (!Array.isArray(schedules) || schedules.length === 0) {
      return res.status(400).json({ message: 'schedules array required' });
    }

    const insert = db.prepare(`
      INSERT INTO daily_menu_schedule (hall_id, menu_item_id, date, meal_type, is_available)
      VALUES (?, ?, ?, ?, ?)
    `);

    const results = [];
    const errors = [];

    schedules.forEach((schedule, index) => {
      try {
        const { hall_id, menu_item_id, date, meal_type, is_available } = schedule;
        
        if (!hall_id || !menu_item_id || !date) {
          errors.push({ index, error: 'hall_id, menu_item_id, and date required' });
          return;
        }

        const info = insert.run(
          hall_id,
          menu_item_id,
          date,
          meal_type || 'lunch',
          is_available !== undefined ? is_available : 1,
        );

        results.push({ index, id: info.lastInsertRowid, success: true });
      } catch (error) {
        if (error.message.includes('UNIQUE constraint')) {
          errors.push({ index, error: 'Duplicate schedule' });
        } else {
          errors.push({ index, error: error.message });
        }
      }
    });

    return res.status(201).json({
      success: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (error) {
    return next(error);
  }
});

// 管理员：更新每日菜谱
router.patch('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_available, meal_type } = req.body;

    const existing = db.prepare('SELECT * FROM daily_menu_schedule WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const update = db.prepare(`
      UPDATE daily_menu_schedule
      SET is_available = COALESCE(?, is_available),
          meal_type = COALESCE(?, meal_type)
      WHERE id = ?
    `);
    update.run(
      is_available !== undefined ? is_available : existing.is_available,
      meal_type || existing.meal_type,
      id,
    );

    const updated = db.prepare(`
      SELECT 
        dms.*,
        dh.name as hall_name,
        mi.name as menu_name
      FROM daily_menu_schedule dms
      JOIN dining_halls dh ON dms.hall_id = dh.id
      JOIN menu_items mi ON dms.menu_item_id = mi.id
      WHERE dms.id = ?
    `).get(id);

    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

// 管理员：删除每日菜谱
router.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = db.prepare('SELECT * FROM daily_menu_schedule WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    db.prepare('DELETE FROM daily_menu_schedule WHERE id = ?').run(id);
    return res.json({ message: 'Schedule deleted successfully' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
