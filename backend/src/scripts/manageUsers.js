/**
 * 用户信息管理脚本 - 修改、删除数据库中的学生/教师
 * 用法见下方或 用户管理说明.md
 */

const { db } = require('../db');
const { hashPassword } = require('../utils/password');

const args = process.argv.slice(2);
const command = args[0]; // list-students | list-teachers | delete-student | delete-teacher | update-student | update-teacher

function showUsage() {
  console.log(`
用户管理脚本用法：

  1. 查看列表
     node manageUsers.js list-students
     node manageUsers.js list-teachers

  2. 删除用户（按学号/工号或 ID）
     node manageUsers.js delete-student <学号或ID>
     node manageUsers.js delete-teacher <工号或ID>
     示例: node manageUsers.js delete-student 2023010002
     示例: node manageUsers.js delete-teacher T2023003

  3. 修改用户信息
     node manageUsers.js update-student <学号或ID> <字段> <新值>
     node manageUsers.js update-teacher <工号或ID> <字段> <新值>
     学生可改字段: name, email, role, balance, password
     教师可改字段: name, email, department, balance, password
     示例: node manageUsers.js update-student 2023010001 name 王五
     示例: node manageUsers.js update-student 2023010001 balance 500
     示例: node manageUsers.js update-student 2023010001 password 新密码123
`);
}

function getStudentByIdOrNo(idOrNo) {
  const byId = db.prepare('SELECT * FROM students WHERE id = ?').get(idOrNo);
  if (byId) return byId;
  return db.prepare('SELECT * FROM students WHERE student_no = ?').get(idOrNo);
}

function getTeacherByIdOrNo(idOrNo) {
  const byId = db.prepare('SELECT * FROM teachers WHERE id = ?').get(idOrNo);
  if (byId) return byId;
  return db.prepare('SELECT * FROM teachers WHERE teacher_no = ?').get(idOrNo);
}

function listStudents() {
  const rows = db.prepare('SELECT id, name, student_no, email, role, balance FROM students ORDER BY id').all();
  console.log('\n=== 学生列表 ===\n');
  if (rows.length === 0) {
    console.log('(无)');
    return;
  }
  rows.forEach((r) => {
    console.log(`ID: ${r.id}  学号: ${r.student_no}  姓名: ${r.name}  角色: ${r.role}  余额: ${r.balance}`);
  });
  console.log('');
}

function listTeachers() {
  const rows = db.prepare('SELECT id, name, teacher_no, email, department, balance FROM teachers ORDER BY id').all();
  console.log('\n=== 教师列表 ===\n');
  if (rows.length === 0) {
    console.log('(无)');
    return;
  }
  rows.forEach((r) => {
    console.log(`ID: ${r.id}  工号: ${r.teacher_no}  姓名: ${r.name}  部门: ${r.department}  余额: ${r.balance}`);
  });
  console.log('');
}

function deleteStudent(idOrNo) {
  const user = getStudentByIdOrNo(idOrNo);
  if (!user) {
    console.log('未找到该学生（学号或ID不存在）');
    process.exit(1);
  }
  // 先删除依赖该学生的订单、预约、反馈等（若表有外键 ON DELETE CASCADE 可能自动删）
  db.prepare('DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE student_id = ?)').run(user.id);
  db.prepare('DELETE FROM orders WHERE student_id = ?').run(user.id);
  db.prepare('DELETE FROM reservations WHERE student_id = ?').run(user.id);
  db.prepare('DELETE FROM feedback WHERE student_id = ?').run(user.id);
  db.prepare('DELETE FROM students WHERE id = ?').run(user.id);
  console.log(`已删除学生: ${user.name} (${user.student_no})`);
}

function deleteTeacher(idOrNo) {
  const user = getTeacherByIdOrNo(idOrNo);
  if (!user) {
    console.log('未找到该教师（工号或ID不存在）');
    process.exit(1);
  }
  db.prepare('DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE teacher_id = ?)').run(user.id);
  db.prepare('DELETE FROM orders WHERE teacher_id = ?').run(user.id);
  db.prepare('DELETE FROM reservations WHERE teacher_id = ?').run(user.id);
  db.prepare('DELETE FROM feedback WHERE teacher_id = ?').run(user.id);
  db.prepare('DELETE FROM teachers WHERE id = ?').run(user.id);
  console.log(`已删除教师: ${user.name} (${user.teacher_no})`);
}

function updateStudent(idOrNo, field, value) {
  const user = getStudentByIdOrNo(idOrNo);
  if (!user) {
    console.log('未找到该学生');
    process.exit(1);
  }
  const allowed = ['name', 'email', 'role', 'balance', 'password'];
  if (!allowed.includes(field)) {
    console.log('学生可修改字段: name, email, role, balance, password');
    process.exit(1);
  }
  if (field === 'password') {
    const hash = hashPassword(value);
    db.prepare('UPDATE students SET password_hash = ? WHERE id = ?').run(hash, user.id);
    console.log(`已修改学生 ${user.student_no} 的密码`);
  } else if (field === 'balance') {
    const num = parseFloat(value);
    if (Number.isNaN(num)) {
      console.log('余额请输入数字');
      process.exit(1);
    }
    db.prepare('UPDATE students SET balance = ? WHERE id = ?').run(num, user.id);
    console.log(`已修改学生 ${user.student_no} 的余额为 ${num}`);
  } else {
    db.prepare(`UPDATE students SET ${field} = ? WHERE id = ?`).run(value, user.id);
    console.log(`已修改学生 ${user.student_no} 的 ${field} 为 ${value}`);
  }
}

function updateTeacher(idOrNo, field, value) {
  const user = getTeacherByIdOrNo(idOrNo);
  if (!user) {
    console.log('未找到该教师');
    process.exit(1);
  }
  const allowed = ['name', 'email', 'department', 'balance', 'password'];
  if (!allowed.includes(field)) {
    console.log('教师可修改字段: name, email, department, balance, password');
    process.exit(1);
  }
  if (field === 'password') {
    const hash = hashPassword(value);
    db.prepare('UPDATE teachers SET password_hash = ? WHERE id = ?').run(hash, user.id);
    console.log(`已修改教师 ${user.teacher_no} 的密码`);
  } else if (field === 'balance') {
    const num = parseFloat(value);
    if (Number.isNaN(num)) {
      console.log('余额请输入数字');
      process.exit(1);
    }
    db.prepare('UPDATE teachers SET balance = ? WHERE id = ?').run(num, user.id);
    console.log(`已修改教师 ${user.teacher_no} 的余额为 ${num}`);
  } else {
    db.prepare(`UPDATE teachers SET ${field} = ? WHERE id = ?`).run(value, user.id);
    console.log(`已修改教师 ${user.teacher_no} 的 ${field} 为 ${value}`);
  }
}

try {
  if (!command || command === 'help' || command === '-h' || command === '--help') {
    showUsage();
    process.exit(0);
  }

  switch (command) {
    case 'list-students':
      listStudents();
      break;
    case 'list-teachers':
      listTeachers();
      break;
    case 'delete-student':
      if (!args[1]) {
        console.log('请指定学号或ID，例如: delete-student 2023010002');
        process.exit(1);
      }
      deleteStudent(args[1]);
      break;
    case 'delete-teacher':
      if (!args[1]) {
        console.log('请指定工号或ID，例如: delete-teacher T2023003');
        process.exit(1);
      }
      deleteTeacher(args[1]);
      break;
    case 'update-student': {
      if (!args[1] || !args[2] || args[3] === undefined) {
        console.log('用法: update-student <学号或ID> <字段> <新值>');
        process.exit(1);
      }
      const value = args.slice(3).join(' ');
      updateStudent(args[1], args[2], value);
      break;
    }
    case 'update-teacher': {
      if (!args[1] || !args[2] || args[3] === undefined) {
        console.log('用法: update-teacher <工号或ID> <字段> <新值>');
        process.exit(1);
      }
      const value = args.slice(3).join(' ');
      updateTeacher(args[1], args[2], value);
      break;
    }
    default:
      console.log('未知命令，可用: list-students, list-teachers, delete-student, delete-teacher, update-student, update-teacher');
      showUsage();
      process.exit(1);
  }
} catch (err) {
  console.error('执行出错:', err.message);
  process.exit(1);
}
