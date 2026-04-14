const { db } = require('../db');

// 图片：已复制到 frontend/public/menu-images/img01.png ~ img31.png
// 前端直接通过 /menu-images/imgXX.png 访问（Vite public 路由）
const imageUrlFor = (idx) => `/menu-images/img${String(idx).padStart(2, '0')}.png`;

// 你给的映射：index -> 菜名
// 注意：早餐两餐厅都会插入同名菜单项，因此这里按 name 更新全部匹配行。
const mapping = {
  0: '小食堂烧腊拼盘',
  1: '小食堂三菜一汤套餐',
  2: '小食堂闽南卤肉饭',
  3: '炒冷面',
  4: '包子',
  5: '汉堡',
  6: '烧麦',
  8: '豆浆',
  9: '面包',
  10: '面条',
  11: '馒头',
  12: '鸡肉卷',
  13: '柳州螺蛳粉',
  14: '朝鲜族冷面',
  15: '兰州牛肉面',
  17: '宫保鸡丁',
  18: '红烧肉',
  19: '重庆小面',
  20: '鱼香肉丝',
  21: '麻婆豆腐',
  22: '大食堂石锅拌饭',
  23: '北京烤鸭',
  24: '重庆火锅',
  25: '清蒸武昌鱼',
  26: '白切鸡',
  27: '清蒸鲈鱼',
  28: '大食堂果蔬轻食碗',
  29: '大食堂麻辣香锅',
  30: '黄焖鸡米饭',
};

/**
 * 按菜名写入 menu_items.image（与 sampleData 种子数据配套）。
 * @returns {number} 受影响的行数合计
 */
function applyMenuImageMappings() {
  let totalUpdatedRows = 0;
  Object.entries(mapping).forEach(([idxStr, name]) => {
    const idx = Number(idxStr);
    const url = imageUrlFor(idx);
    const info = db.prepare('UPDATE menu_items SET image = ? WHERE name = ?').run(url, name);
    totalUpdatedRows += info.changes;
    console.log(`[img${String(idx).padStart(2, '0')}] ${name} -> ${url} | rows=${info.changes}`);
  });
  return totalUpdatedRows;
}

function main() {
  const total = applyMenuImageMappings();
  console.log(`Done. totalUpdatedRows=${total}`);
}

if (require.main === module) {
  main();
}

module.exports = { applyMenuImageMappings, mapping, imageUrlFor };
