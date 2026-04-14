const { initializeDatabase, db } = require('../db');
const { hashPassword } = require('../utils/password');

function dropTables() {
  db.pragma('foreign_keys = OFF');
  const tables = [
    'feedback',
    'order_items',
    'orders',
    'daily_menu_schedule',
    'menu_items',
    'dining_halls',
    'students',
  ];
  tables.forEach((table) => {
    try {
      db.exec(`DROP TABLE IF EXISTS ${table}`);
    } catch (error) {
      console.log(`Warning: Could not drop table ${table}:`, error.message);
    }
  });
  db.pragma('foreign_keys = ON');
}

function resetTables() {
  const tables = [
    'feedback',
    'order_items',
    'orders',
    'daily_menu_schedule',
    'menu_items',
    'dining_halls',
    'students',
  ];
  tables.forEach((table) => {
    try {
      db.prepare(`DELETE FROM ${table}`).run();
    } catch (error) {
      // 忽略表不存在的错误
      console.log(`Warning: Could not delete from table ${table}:`, error.message);
    }
  });
  db.exec('VACUUM');
}

function seed() {
  console.warn(
    '\n【重要】本脚本会删除数据库内全部业务数据（用户、订单、留言、菜单等），再写入演示数据。\n' +
      '若你自行注册过账号或发表过留言，执行后都会丢失。保留数据请不要运行：npm run test\n' +
      '数据库文件位置：backend/data/smart-dining.db\n',
  );
  // 先删除旧表，然后重新创建
  console.log('Dropping existing tables...');
  dropTables();
  
  console.log('Initializing database with latest schema...');
  initializeDatabase();
  
  console.log('Resetting tables...');
  resetTables();

  const users = [
    { name: '张三', student_no: '202125555021', role: 'student', email: '1@qq.com', balance: 300 },
    { name: '李四', student_no: '202125555022', role: 'student', email: '2@qq.com', balance: 300 },
    { name: '食堂管理员', student_no: '9999999999', role: 'admin', email: '3@qq.com', balance: 300 },
    { name: '马草', student_no: '202221332063', role: 'student', email: '4@qq.com', balance: 200 },
  ];

  const studentStmt = db.prepare(
    `INSERT INTO students (name, student_no, email, password_hash, role, balance)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  users.forEach((user) => {
    studentStmt.run(
      user.name,
      user.student_no,
      user.email,
      hashPassword('password123'),
      user.role,
      user.balance,
    );
  });

  const halls = [
    { name: '小食堂', location: '', capacity: 800, tags: '学生套餐,小炒，早餐，本地特色饮食' },
    { name: '大食堂', location: '大学主校区', capacity: 10000, tags: '窗口众多,全国各地特色，烧烤' },
  ];

  const hallStmt = db.prepare(
    `INSERT INTO dining_halls (name, location, capacity, tags)
     VALUES (?, ?, ?, ?)`,
  );

  const hallIds = halls.map((hall) => hallStmt.run(hall.name, hall.location, hall.capacity, hall.tags).lastInsertRowid);

  const menuStmt = db.prepare(
    `INSERT INTO menu_items (hall_id, name, description, price, calories, category, tags)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  const menuItemIds = [];
  hallIds.forEach((hallId, index) => {
    if (index === 0) {
      // 小食堂：闽南风味 + 学生套餐
      menuItemIds.push(menuStmt.run(hallId, '小食堂闽南卤肉饭', '招牌卤肉配时蔬，适合快餐', 15, 680, '主食', '闽南风味,学生套餐').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '小食堂三菜一汤套餐', '自选三菜一汤，营养均衡', 12, 720, '套餐', '经济实惠,热门').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '小食堂烧腊拼盘', '叉烧+烧鸭+时蔬', 20, 860, '主食', '烧腊,人气').lastInsertRowid);
      // 小食堂新增菜品
      menuItemIds.push(menuStmt.run(hallId, '兰州牛肉面', '一清二白三红四绿，汤鲜面劲', 16, 620, '面食', '西北,人气').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '柳州螺蛳粉', '酸辣鲜爽，螺蛳汤底', 18, 580, '粉面', '广西,辣').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '炒冷面', '东北风味，酸甜软糯', 14, 550, '小吃', '东北,人气').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '朝鲜族冷面', '冰爽酸甜，荞麦面', 17, 480, '面食', '朝鲜族,清凉').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '重庆小面', '麻辣鲜香，碱水面', 15, 560, '面食', '川渝,辣').lastInsertRowid);
      // 小食堂早餐固定供应
      menuItemIds.push(menuStmt.run(hallId, '馒头', '松软白馒头', 1.5, 180, '早餐', '主食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '面包', '软欧/吐司', 5, 280, '早餐', '主食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '包子', '鲜肉/豆沙包', 3, 220, '早餐', '主食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '面条', '汤面/拌面', 8, 420, '早餐', '面食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '豆浆', '现磨豆浆', 3, 120, '早餐', '饮品').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '烧麦', '鲜肉烧麦', 6, 320, '早餐', '点心').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '鸡肉卷', '卷饼+鸡肉', 10, 450, '早餐', '快餐').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '汉堡', '早餐汉堡', 12, 520, '早餐', '快餐').lastInsertRowid);
    } else {
      // 大食堂：窗口多，菜系多
      menuItemIds.push(menuStmt.run(hallId, '大食堂麻辣香锅', '支持自选配菜，微辣可调', 22, 780, '麻辣香锅', '自选,热门').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '大食堂石锅拌饭', '韩式风味石锅拌饭', 20, 650, '日韩料理', '石锅,拌饭').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '大食堂果蔬轻食碗', '控制热量，适合减脂', 18, 430, '轻食', '低卡,营养').lastInsertRowid);
      // 大食堂新增菜品
      menuItemIds.push(menuStmt.run(hallId, '北京烤鸭', '京味烤鸭，皮脆肉嫩', 38, 920, '特色菜', '京菜,人气').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '麻婆豆腐', '川味经典，麻辣鲜香', 18, 520, '川菜', '下饭,辣').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '红烧肉', '肥瘦相间，软烂入味', 28, 850, '家常菜', '江浙,热门').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '清蒸武昌鱼', '湖北名菜，鲜嫩少刺', 32, 480, '蒸菜', '湖北,清淡').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '宫保鸡丁', '经典川菜，酸甜微辣', 22, 620, '川菜', '下饭,人气').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '清蒸鲈鱼', '鲜嫩鲈鱼，原汁原味', 35, 450, '蒸菜', '粤式,清淡').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '黄焖鸡米饭', '鸡肉软烂，汤汁浓郁', 20, 720, '套餐', '人气,快餐').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '白切鸡', '粤式白切，皮爽肉滑', 26, 580, '粤菜', '清淡,蘸料').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '鱼香肉丝', '鱼香味浓，下饭首选', 22, 650, '川菜', '下饭,经典').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '重庆火锅', '麻辣锅底，自选涮菜', 45, 0, '火锅', '川渝,多人').lastInsertRowid);
      // 大食堂早餐固定供应
      menuItemIds.push(menuStmt.run(hallId, '馒头', '松软白馒头', 1.5, 180, '早餐', '主食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '面包', '软欧/吐司', 5, 280, '早餐', '主食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '包子', '鲜肉/豆沙包', 3, 220, '早餐', '主食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '面条', '汤面/拌面', 8, 420, '早餐', '面食').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '豆浆', '现磨豆浆', 3, 120, '早餐', '饮品').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '烧麦', '鲜肉烧麦', 6, 320, '早餐', '点心').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '鸡肉卷', '卷饼+鸡肉', 10, 450, '早餐', '快餐').lastInsertRowid);
      menuItemIds.push(menuStmt.run(hallId, '汉堡', '早餐汉堡', 12, 520, '早餐', '快餐').lastInsertRowid);
    }
  });

  // 添加每日菜谱数据
  console.log('Adding daily menu schedules...');
  const dailyMenuStmt = db.prepare(`
    INSERT INTO daily_menu_schedule (hall_id, menu_item_id, date, meal_type, is_available)
    VALUES (?, ?, ?, ?, ?)
  `);

  // 为未来7天创建菜谱（仅午餐、晚餐；早餐两餐厅固定供应，不写入 schedule）
  const today = new Date();
  const mealTypes = ['lunch', 'dinner'];

  for (let day = 0; day < 7; day++) {
    const date = new Date(today);
    date.setDate(today.getDate() + day);
    const dateStr = date.toISOString().split('T')[0];

    const hallStartIndices = [0, 16];
    hallIds.forEach((hallId, hallIndex) => {
      mealTypes.forEach((mealType) => {
        const itemsPerMeal = hallIndex === 0 ? 2 : 3;
        const startIndex = hallStartIndices[hallIndex];
        for (let i = 0; i < itemsPerMeal && (startIndex + i) < menuItemIds.length; i++) {
          try {
            dailyMenuStmt.run(
              hallId,
              menuItemIds[startIndex + i],
              dateStr,
              mealType,
              1, // 默认可用
            );
          } catch (error) {
            // 忽略重复键错误
            if (!error.message.includes('UNIQUE constraint')) {
              console.log(`Warning: Could not add menu schedule:`, error.message);
            }
          }
        }
      });
    });
  }

  // 菜谱留言板示例
  const feedbackStmt = db.prepare(
    `INSERT INTO feedback (student_id, menu_item_id, rating, comment, is_anonymous)
     VALUES (?, ?, ?, ?, ?)`,
  );
  feedbackStmt.run(1, menuItemIds[0], 5, '卤肉饭很香，推荐！', 0);
  feedbackStmt.run(2, menuItemIds[0], 4, '味道不错', 1);
  feedbackStmt.run(1, menuItemIds[1], 5, '套餐实惠', 0);

  const { applyMenuImageMappings } = require('./updateMenuImages');
  const imageRowUpdates = applyMenuImageMappings();

  console.log('Sample data generated successfully.');
  console.log(`- ${users.length} students`);
  console.log(`- ${halls.length} dining halls`);
  console.log(`- ${menuItemIds.length} menu items`);
  console.log(`- Menu images (row updates): ${imageRowUpdates}`);
  console.log('- Daily menu schedules for 7 days');
  console.log('- Sample feedback (菜谱留言)');
}

seed();


