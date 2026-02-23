import { ConsumerBuildingCategory, VisitorRarity } from '../../../../type/visitor';

// 统一简洁风格配置 - 所有建筑类型使用相同的灰色/白色风格
export const simpleThemeColors = {
  // 背景色
  bg: 'bg-gray-50',
  headerBg: 'bg-gray-100',
  headerBgLight: 'bg-gray-50',
  
  // 文字色
  text: 'text-gray-700',
  textLight: 'text-gray-600',
  textMuted: 'text-gray-500',
  
  // 边框
  border: 'border-gray-200',
  borderStrong: 'border-gray-300',
  
  // 进度条
  progressBg: 'bg-gray-200',
  progressFill: 'bg-gray-500',
  
  // 按钮
  button: 'bg-gray-600 hover:bg-gray-700',
  buttonLight: 'bg-gray-100 hover:bg-gray-200 text-gray-700',
  
  // 图标
  iconColor: 'text-gray-500',
};

// 获取统一风格配置（不再区分建筑类型）
export const getThemeColors = (_category?: ConsumerBuildingCategory) => {
  return simpleThemeColors;
};

// 游客稀有度样式配置 - 简化版本
export const visitorRarityStyles: Record<VisitorRarity, {
  badge: string;
}> = {
  R: {
    badge: 'bg-gray-100 text-gray-600',
  },
  SR: {
    badge: 'bg-blue-50 text-blue-600',
  },
  SSR: {
    badge: 'bg-purple-50 text-purple-600',
  },
  UR: {
    badge: 'bg-yellow-50 text-yellow-700',
  },
};

// 获取库存状态颜色（仅保留红黄绿状态指示）
export const getInventoryStatusColor = (percentage: number): string => {
  if (percentage >= 60) return 'bg-green-500';
  if (percentage >= 30) return 'bg-yellow-500';
  return 'bg-red-500';
};

// 获取库存状态文本
export const getInventoryStatusText = (percentage: number): string => {
  if (percentage >= 60) return '充足';
  if (percentage >= 30) return '正常';
  return '不足';
};

// 获取入住率颜色（仅保留红黄绿状态指示）
export const getOccupancyColor = (rate: number): string => {
  if (rate >= 80) return 'bg-green-500';
  if (rate >= 50) return 'bg-yellow-500';
  return 'bg-red-500';
};

// 获取满意度颜色（仅保留红黄绿状态指示）
export const getSatisfactionColor = (satisfaction: number): string => {
  if (satisfaction >= 80) return 'text-green-600';
  if (satisfaction >= 60) return 'text-yellow-600';
  return 'text-red-600';
};

// 获取建筑类别名称
export const getCategoryName = (category: ConsumerBuildingCategory): string => {
  switch (category) {
    case 'ACCOMMODATION':
      return '住宿';
    case 'FOOD':
      return '餐饮';
    case 'SHOPPING':
      return '购物';
    default:
      return '其他';
  }
};

// 格式化数字
export const formatNumber = (num: number, decimals: number = 0): string => {
  return num.toFixed(decimals);
};
