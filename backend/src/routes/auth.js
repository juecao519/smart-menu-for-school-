const express = require('express');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const config = require('../config');
const { hashPassword, comparePassword } = require('../utils/password');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function issueToken(student) {
  return jwt.sign(
    {
      id: student.id,
      student_no: student.student_no,
      role: student.role,
      name: student.name,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
}

router.post('/register', (req, res, next) => {
  try {
    const { name, student_no, password, role, email, department } = req.body;
    const userRole = role === 'teacher' ? 'teacher' : 'student';
    if (!name || !student_no || !password) {
      return res.status(400).json({ message: '姓名、学号/工号、密码均为必填' });
    }
    if (userRole === 'teacher' && !department) {
      return res.status(400).json({ message: '教师需填写学院' });
    }

    const existing = db
      .prepare('SELECT id FROM students WHERE student_no = ?')
      .get(student_no.trim());
    if (existing) {
      return res.status(409).json({ message: '学号/工号已被注册' });
    }

    const passwordHash = hashPassword(password);
    const insert = db.prepare(
      `INSERT INTO students (name, student_no, email, password_hash, role, department, balance)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    const info = insert.run(
      name.trim(),
      student_no.trim(),
      email ? email.trim() : null,
      passwordHash,
      userRole,
      userRole === 'teacher' ? (department || '').trim() : null,
      config.defaultBalance,
    );

    const student = db
      .prepare('SELECT id, name, student_no, role, department, balance FROM students WHERE id = ?')
      .get(info.lastInsertRowid);

    const token = issueToken(student);
    return res.status(201).json({ token, user: student, type: 'student' });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', (req, res, next) => {
  try {
    const { student_no, password } = req.body;
    if (!student_no || !password) {
      return res.status(400).json({ message: 'Student_no and password required' });
    }

    const student = db
      .prepare('SELECT * FROM students WHERE student_no = ?')
      .get(student_no);
    if (!student || !comparePassword(password, student.password_hash)) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = issueToken(student);
    const payload = {
      id: student.id,
      name: student.name,
      student_no: student.student_no,
      role: student.role,
      department: student.department || null,
      balance: student.balance,
    };
    return res.json({ token, user: payload, type: 'student' });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', authenticate, (req, res, next) => {
  try {
    const student = db
      .prepare('SELECT id, name, student_no, role, department, balance FROM students WHERE id = ?')
      .get(req.user.id);
    if (!student) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({ ...student, type: 'student' });
  } catch (error) {
    return next(error);
  }
});

router.post('/forgot-password', (req, res, next) => {
  try {
    const { email, student_no, new_password } = req.body;
    if (!email || !student_no || !new_password) {
      return res.status(400).json({ message: '邮箱、学号和新密码均为必填' });
    }
    if (String(new_password).length < 6) {
      return res.status(400).json({ message: '新密码至少 6 位字符' });
    }

    const student = db
      .prepare('SELECT id FROM students WHERE student_no = ?')
      .get(student_no.trim());
    if (!student) {
      return res.status(404).json({ message: '未找到匹配的账号，请确认学号正确' });
    }
    const full = db.prepare('SELECT id, email FROM students WHERE id = ?').get(student.id);
    const givenEmail = (email || '').trim().toLowerCase();
    const storedEmail = (full.email || '').trim().toLowerCase();
    if (!storedEmail || storedEmail !== givenEmail) {
      return res.status(404).json({ message: '邮箱与注册时不一致，请确认邮箱正确' });
    }

    const passwordHash = hashPassword(new_password);
    db.prepare('UPDATE students SET password_hash = ? WHERE id = ?').run(passwordHash, student.id);
    return res.json({ message: '密码已更新，请使用新密码登录' });
  } catch (error) {
    return next(error);
  }
});

router.post('/recharge', authenticate, (req, res, next) => {
  try {
    const { amount, channel } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid recharge amount' });
    }

    const update = db.prepare('UPDATE students SET balance = balance + ? WHERE id = ?');
    update.run(amount, req.user.id);
    const student = db
      .prepare('SELECT id, name, student_no, role, department, balance FROM students WHERE id = ?')
      .get(req.user.id);
    return res.json({ message: 'Recharge successful', user: student, type: 'student' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;


