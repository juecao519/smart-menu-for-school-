const express = require('express');
const { db } = require('../db');

const router = express.Router();

router.get('/', (req, res, next) => {
  try {
    const { hallId, category } = req.query;
    let query = 'SELECT * FROM menu_items WHERE is_available = 1';
    const params = [];

    if (hallId) {
      query += ' AND hall_id = ?';
      params.push(hallId);
    }
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    const items = db.prepare(`${query} ORDER BY hall_id, category, name`).all(...params);
    return res.json(items);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;





