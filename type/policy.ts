/**
 * 政策系统类型定义
 */

export type PolicyCategory = 
  | 'AGRICULTURE'  // 农业
  | 'INDUSTRIAL'   // 工业
  | 'COMMERCIAL'   // 商业
  | 'RESIDENTIAL'  // 居住
  | 'ENVIRONMENT'; // 环境

export type ZoneType = 
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'INDUSTRIAL'
  | 'AGRICULTURAL'
  | 'CULTURAL';

export type EffectOperation = 'multiply' | 'add';

export interface PolicyEffect {
  stat: string;
  value: number;
  operation: EffectOperation;
}

export interface Policy {
  id: string;
  name: string;
  description: string;
  category: PolicyCategory;
  cost: number;
  effect: PolicyEffect;
  targetZone: ZoneType;
  prerequisite?: string;
  icon: string;
}

export interface ZonePolicy {
  zoneId: string;
  policyId: string;
  appliedAt: number;
}

export interface ActivePolicy {
  policyId: string;
  zoneId: string;
  activatedAt: number;
}

export const CATEGORY_NAMES: Record<PolicyCategory, string> = {
  AGRICULTURE: '农业政策',
  INDUSTRIAL: '工业政策',
  COMMERCIAL: '商业政策',
  RESIDENTIAL: '居住政策',
  ENVIRONMENT: '环境政策'
};

export const CATEGORY_ICONS: Record<PolicyCategory, string> = {
  AGRICULTURE: '🌾',
  INDUSTRIAL: '🏭',
  COMMERCIAL: '💰',
  RESIDENTIAL: '🏠',
  ENVIRONMENT: '🌿'
};

export const ZONE_NAMES: Record<ZoneType, string> = {
  RESIDENTIAL: '居住区',
  COMMERCIAL: '商业区',
  INDUSTRIAL: '工业区',
  AGRICULTURAL: '农业区',
  CULTURAL: '文化区'
};
