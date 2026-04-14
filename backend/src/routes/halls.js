const express = require('express');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res, next) => {
  try {
    const halls = db.prepare('SELECT * FROM dining_halls').all();
    return res.json(halls);
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/overview', authenticate, (req, res, next) => {
  try {
    const { id } = req.params;
    const hall = db.prepare('SELECT * FROM dining_halls WHERE id = ?').get(id);
    if (!hall) {
      return res.status(404).json({ message: 'Dining hall not found' });
    }

    const menuCount = db.prepare('SELECT COUNT(*) AS count FROM menu_items WHERE hall_id = ?').get(id)
      .count;
    const avgRatingRow = db
      .prepare(
        `SELECT AVG(f.rating) AS rating FROM feedback f
         JOIN menu_items mi ON mi.id = f.menu_item_id WHERE mi.hall_id = ?`,
      )
      .get(id);
    const avgRating = avgRatingRow && avgRatingRow.rating != null ? Number(avgRatingRow.rating).toFixed(2) : null;

    return res.json({
      ...hall,
      stats: {
        menuCount,
        avgRating,
      },
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;





