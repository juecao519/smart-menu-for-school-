/**
 * 批量更新指定学生信息（按用户提供的列表）
 */
const { db } = require('../db');

const updates = [
  { id: 1, name: '张三', student_no: '202125555021', email: '1@qq.com', role: 'student', balance: 300 },
  { id: 2, name: '李四', student_no: '202125555022', email: '2@qq.com', role: 'student', balance: 300 },
  { id: 3, name: '食堂管理员', student_no: '9999999999', email: '3@qq.com', role: 'admin', balance: 300 },
  { id: 4, name: '马草', student_no: '202221332063', email: '4@qq.com', role: 'student', balance: 200 },
];

const stmt = db.prepare(
  `UPDATE students SET name = ?, student_no = ?, email = ?, role = ?, balance = ? WHERE id = ?`
);

updates.forEach((u) => {
  stmt.run(u.name, u.student_no, u.email, u.role, u.balance, u.id);
  console.log(`已更新 ID ${u.id}: ${u.name} (${u.student_no})`);
});

console.log('\n共更新 4 条学生记录。');
