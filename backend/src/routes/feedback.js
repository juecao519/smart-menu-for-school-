const express = require('express');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// 菜谱留言板：按菜品查留言，支持实名/匿名展示
router.get('/', (req, res, next) => {
  try {
    const { menuItemId } = req.query;
    let query = `
      SELECT f.id, f.menu_item_id, f.rating, f.comment, f.is_anonymous, f.created_at,
             mi.name AS menu_name,
             CASE WHEN f.is_anonymous = 1 THEN '匿名' ELSE s.name END AS author_name
      FROM feedback f
      JOIN students s ON s.id = f.student_id
      JOIN menu_items mi ON mi.id = f.menu_item_id
    `;
    const params = [];
    if (menuItemId) {
      query += ' WHERE f.menu_item_id = ?';
      params.push(menuItemId);
    }
    query += ' ORDER BY f.created_at DESC LIMIT 100';
    const items = db.prepare(query).all(...params);
    return res.json(items);
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, (req, res, next) => {
  try {
    const { menu_item_id, rating, comment, is_anonymous } = req.body;
    if (!menu_item_id || !rating) {
      return res.status(400).json({ message: 'menu_item_id and rating required' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be 1-5' });
    }

    const insert = db.prepare(
      `INSERT INTO feedback (student_id, menu_item_id, rating, comment, is_anonymous)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const info = insert.run(
      req.user.id,
      menu_item_id,
      rating,
      comment || '',
      is_anonymous ? 1 : 0,
    );

    const saved = db.prepare('SELECT * FROM feedback WHERE id = ?').get(info.lastInsertRowid);
    return res.status(201).json(saved);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;





