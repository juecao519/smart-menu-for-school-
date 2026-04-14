const { db } = require('../db');

console.log('========================================');
console.log('   学生信息数据库查看工具');
console.log('========================================\n');

try {
  // 检查表是否存在
  const tableExists = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='students'
  `).get();

  if (!tableExists) {
    console.log('❌ 错误：students 表不存在，请先运行 npm run test 初始化数据库');
    process.exit(1);
  }

  // 获取所有学生信息
  const students = db.prepare(`
    SELECT id, name, student_no, email, role, balance, created_at 
    FROM students 
    ORDER BY id
  `).all();

  if (students.length === 0) {
    console.log('📭 数据库中没有学生信息');
    console.log('💡 提示：运行 npm run test 初始化示例数据');
  } else {
    console.log(`📊 共找到 ${students.length} 个账户：\n`);

    students.forEach((student, index) => {
      console.log(`[${index + 1}] 账户信息：`);
      console.log(`   ID: ${student.id}`);
      console.log(`   姓名: ${student.name}`);
      console.log(`   学号: ${student.student_no}`);
      console.log(`   邮箱: ${student.email || '未设置'}`);
      console.log(`   角色: ${student.role === 'admin' ? '👨‍💼 管理员' : '👨‍🎓 学生'}`);
      console.log(`   余额: ¥${student.balance.toFixed(2)}`);
      console.log(`   创建时间: ${student.created_at}`);
      console.log('');
    });

    // 统计信息
    const studentCount = students.filter(s => s.role === 'student').length;
    const adminCount = students.filter(s => s.role === 'admin').length;
    const totalBalance = students.reduce((sum, s) => sum + s.balance, 0);

    console.log('========================================');
    console.log('📈 统计信息：');
    console.log(`   学生账户: ${studentCount} 个`);
    console.log(`   管理员账户: ${adminCount} 个`);
    console.log(`   总余额: ¥${totalBalance.toFixed(2)}`);
    console.log('========================================');
  }
} catch (error) {
  console.error('❌ 错误：', error.message);
  console.error('\n💡 提示：请确保数据库文件存在：backend/data/smart-dining.db');
  process.exit(1);
}
