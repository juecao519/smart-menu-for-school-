const { db } = require('../db');

console.log('========================================');
console.log('   教师信息数据库查看工具');
console.log('========================================\n');

try {
  // 检查表是否存在
  const tableExists = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='teachers'
  `).get();

  if (!tableExists) {
    console.log('❌ 错误：teachers 表不存在，请先运行 npm run test 初始化数据库');
    process.exit(1);
  }

  // 获取所有教师信息
  const teachers = db.prepare(`
    SELECT id, name, teacher_no, email, department, balance, created_at 
    FROM teachers 
    ORDER BY id
  `).all();

  if (teachers.length === 0) {
    console.log('📭 数据库中没有教师信息');
    console.log('💡 提示：运行 npm run test 初始化示例数据');
  } else {
    console.log(`📊 共找到 ${teachers.length} 位教师：\n`);

    teachers.forEach((teacher, index) => {
      console.log(`[${index + 1}] 教师信息：`);
      console.log(`   ID: ${teacher.id}`);
      console.log(`   姓名: ${teacher.name}`);
      console.log(`   工号: ${teacher.teacher_no}`);
      console.log(`   邮箱: ${teacher.email || '未设置'}`);
      console.log(`   部门: ${teacher.department || '未设置'}`);
      console.log(`   余额: ¥${teacher.balance.toFixed(2)}`);
      console.log(`   创建时间: ${teacher.created_at}`);
      console.log('');
    });

    // 统计信息
    const totalBalance = teachers.reduce((sum, t) => sum + t.balance, 0);
    const departments = [...new Set(teachers.map(t => t.department).filter(Boolean))];

    console.log('========================================');
    console.log('📈 统计信息：');
    console.log(`   教师总数: ${teachers.length} 位`);
    console.log(`   总余额: ¥${totalBalance.toFixed(2)}`);
    if (departments.length > 0) {
      console.log(`   涉及部门: ${departments.join(', ')}`);
    }
    console.log('========================================');
  }
} catch (error) {
  console.error('❌ 错误：', error.message);
  console.error('\n💡 提示：请确保数据库文件存在：backend/data/smart-dining.db');
  process.exit(1);
}
