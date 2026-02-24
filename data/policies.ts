/**
 * 政策数据配置
 */

import { Policy, PolicyCategory, ZoneType } from '../type/policy';

export const POLICIES: Record<string, Policy> = {
  // ==================== 农业政策 ====================
  'AGR_INTENSIVE': {
    id: 'AGR_INTENSIVE',
    name: '精耕细作',
    description: '农业区域产出+10%，提高土地利用效率',
    category: 'AGRICULTURE',
    cost: 50,
    effect: { stat: 'production', value: 0.1, operation: 'multiply' },
    targetZone: 'AGRICULTURAL',
    icon: '🌾'
  },
  'AGR_SUBSIDY': {
    id: 'AGR_SUBSIDY',
    name: '农业补贴',
    description: '农民工作效率+15%，激励农民积极性',
    category: 'AGRICULTURE',
    cost: 60,
    effect: { stat: 'workerEfficiency', value: 0.15, operation: 'multiply' },
    targetZone: 'AGRICULTURAL',
    prerequisite: 'AGR_INTENSIVE',
    icon: '💰'
  },
  'AGR_ROTATION': {
    id: 'AGR_ROTATION',
    name: '轮作制度',
    description: '作物生长速度+10%，优化种植结构',
    category: 'AGRICULTURE',
    cost: 70,
    effect: { stat: 'growthSpeed', value: 0.1, operation: 'multiply' },
    targetZone: 'AGRICULTURAL',
    prerequisite: 'AGR_SUBSIDY',
    icon: '🌱'
  },

  // ==================== 工业政策 ====================
  'IND_SAFETY': {
    id: 'IND_SAFETY',
    name: '安全生产',
    description: '工业事故率-50%，保障工人安全',
    category: 'INDUSTRIAL',
    cost: 50,
    effect: { stat: 'accidentRate', value: -0.5, operation: 'add' },
    targetZone: 'INDUSTRIAL',
    icon: '🛡️'
  },
  'IND_INNOVATION': {
    id: 'IND_INNOVATION',
    name: '技术革新',
    description: '工业产出+15%，提升生产效率',
    category: 'INDUSTRIAL',
    cost: 60,
    effect: { stat: 'production', value: 0.15, operation: 'multiply' },
    targetZone: 'INDUSTRIAL',
    prerequisite: 'IND_SAFETY',
    icon: '⚙️'
  },
  'IND_LABOR': {
    id: 'IND_LABOR',
    name: '劳工保护',
    description: '工人满意度+10%，减少流失率',
    category: 'INDUSTRIAL',
    cost: 70,
    effect: { stat: 'satisfaction', value: 0.1, operation: 'multiply' },
    targetZone: 'INDUSTRIAL',
    prerequisite: 'IND_INNOVATION',
    icon: '🤝'
  },

  // ==================== 商业政策 ====================
  'COM_TRADE': {
    id: 'COM_TRADE',
    name: '自由贸易',
    description: '交易税-20%，促进商品流通',
    category: 'COMMERCIAL',
    cost: 50,
    effect: { stat: 'tradeTax', value: -0.2, operation: 'add' },
    targetZone: 'COMMERCIAL',
    icon: '📈'
  },
  'COM_PROMOTION': {
    id: 'COM_PROMOTION',
    name: '商业促销',
    description: '游客消费+15%，刺激经济增长',
    category: 'COMMERCIAL',
    cost: 60,
    effect: { stat: 'visitorSpending', value: 0.15, operation: 'multiply' },
    targetZone: 'COMMERCIAL',
    prerequisite: 'COM_TRADE',
    icon: '🏪'
  },
  'COM_INTEGRITY': {
    id: 'COM_INTEGRITY',
    name: '诚信经营',
    description: '游客满意度+10%，建立良好口碑',
    category: 'COMMERCIAL',
    cost: 70,
    effect: { stat: 'visitorSatisfaction', value: 0.1, operation: 'multiply' },
    targetZone: 'COMMERCIAL',
    prerequisite: 'COM_PROMOTION',
    icon: '⭐'
  },

  // ==================== 居住政策 ====================
  'RES_PLANNING': {
    id: 'RES_PLANNING',
    name: '城市规划',
    description: '人口上限+20%，扩大居住容量',
    category: 'RESIDENTIAL',
    cost: 50,
    effect: { stat: 'populationCap', value: 0.2, operation: 'multiply' },
    targetZone: 'RESIDENTIAL',
    icon: '🏙️'
  },
  'RES_HOUSING': {
    id: 'RES_HOUSING',
    name: '住房补贴',
    description: '新员工入职速度+25%，吸引人才',
    category: 'RESIDENTIAL',
    cost: 60,
    effect: { stat: 'recruitSpeed', value: 0.25, operation: 'multiply' },
    targetZone: 'RESIDENTIAL',
    prerequisite: 'RES_PLANNING',
    icon: '🏠'
  },
  'RES_COMMUNITY': {
    id: 'RES_COMMUNITY',
    name: '社区建设',
    description: '员工忠诚度+15%，减少离职率',
    category: 'RESIDENTIAL',
    cost: 70,
    effect: { stat: 'loyalty', value: 0.15, operation: 'multiply' },
    targetZone: 'RESIDENTIAL',
    prerequisite: 'RES_HOUSING',
    icon: '❤️'
  },

  // ==================== 环境政策 ====================
  'ENV_GREEN': {
    id: 'ENV_GREEN',
    name: '绿色生产',
    description: '环境指数+10%，可持续发展',
    category: 'ENVIRONMENT',
    cost: 50,
    effect: { stat: 'environmentIndex', value: 0.1, operation: 'multiply' },
    targetZone: 'CULTURAL',
    icon: '🌿'
  },
  'ENV_TOURISM': {
    id: 'ENV_TOURISM',
    name: '生态旅游',
    description: '游客满意度+15%，吸引环保游客',
    category: 'ENVIRONMENT',
    cost: 60,
    effect: { stat: 'visitorSatisfaction', value: 0.15, operation: 'multiply' },
    targetZone: 'CULTURAL',
    prerequisite: 'ENV_GREEN',
    icon: '🏞️'
  },
  'ENV_RECYCLE': {
    id: 'ENV_RECYCLE',
    name: '资源回收',
    description: '资源消耗-10%，循环利用',
    category: 'ENVIRONMENT',
    cost: 70,
    effect: { stat: 'resourceConsumption', value: -0.1, operation: 'add' },
    targetZone: 'CULTURAL',
    prerequisite: 'ENV_TOURISM',
    icon: '♻️'
  }
};

export function getPoliciesByCategory(category: PolicyCategory): Policy[] {
  return Object.values(POLICIES).filter(p => p.category === category);
}

export function getPolicy(policyId: string): Policy | undefined {
  return POLICIES[policyId];
}

export function getAllPolicies(): Policy[] {
  return Object.values(POLICIES);
}

export function getAvailablePolicies(unlockedPolicies: string[]): Policy[] {
  return Object.values(POLICIES).filter(p => {
    if (unlockedPolicies.includes(p.id)) return false;
    if (p.prerequisite && !unlockedPolicies.includes(p.prerequisite)) return false;
    return true;
  });
}
