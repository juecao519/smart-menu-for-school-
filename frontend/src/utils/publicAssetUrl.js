/**
 * 将数据库里存的静态路径（如 /menu-images/xx.png）转为带 Vite base 的完整路径，
 * 避免部署在子路径时图片 404。
 */
export function publicAssetUrl(path) {
  if (!path || typeof path !== 'string') return '';
  const trimmed = path.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const rel = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
  return `${normalizedBase}${rel}`;
}
