const { db } = require('../db');
const { comparePassword } = require('../utils/password');

// 从命令行参数获取学号和密码
const args = process.argv.slice(2);
const studentNo = args[0];
const password = args[1];

if (!studentNo) {
  console.log('用法: node debugUser.js <学号> [密码]');
  console.log('示例: node debugUser.js 2023010001 password123');
  process.exit(1);
}

console.log('========================================');
console.log('   用户调试工具');
console.log('========================================\n');

try {
  // 查找学生
  const student = db
    .prepare('SELECT * FROM students WHERE student_no = ?')
    .get(studentNo);

  if (!student) {
    console.log(`❌ 未找到学号为 "${studentNo}" 的学生`);
    console.log('\n数据库中的所有学生：');
    const allStudents = db.prepare('SELECT id, name, student_no, email, role, balance FROM students').all();
    if (allStudents.length === 0) {
      console.log('  (数据库中没有学生)');
    } else {
      allStudents.forEach((s) => {
        console.log(`  - ${s.student_no}: ${s.name} (${s.role})`);
      });
    }
    process.exit(1);
  }

  console.log('✅ 找到用户：');
  console.log(`   ID: ${student.id}`);
  console.log(`   姓名: ${student.name}`);
  console.log(`   学号: ${student.student_no}`);
  console.log(`   邮箱: ${student.email || '未设置'}`);
  console.log(`   角色: ${student.role}`);
  console.log(`   余额: ¥${student.balance}`);
  console.log(`   创建时间: ${student.created_at}`);
  console.log(`   密码哈希: ${student.password_hash.substring(0, 20)}...`);

  if (password) {
    console.log('\n🔐 密码验证：');
    const isValid = comparePassword(password, student.password_hash);
    if (isValid) {
      console.log('   ✅ 密码正确！');
    } else {
      console.log('   ❌ 密码错误！');
      console.log(`   输入的密码: "${password}"`);
      console.log(`   存储的哈希: ${student.password_hash}`);
    }
  } else {
    console.log('\n💡 提示：提供密码参数可以验证密码');
    console.log('   示例: node debugUser.js 2023010001 password123');
  }

  console.log('\n========================================');
} catch (error) {
  console.error('❌ 错误：', error.message);
  process.exit(1);
}
