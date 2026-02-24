/**
 * 科技节点卡片组件
 * 
 * 游戏风格的节点卡片
 */

import React from 'react';
import { TechNode } from '../../../type/systems';
import { Check, Clock, Lightbulb, Lock } from 'lucide-react';

export type TechStatus = 'unlocked' | 'researching' | 'available' | 'locked';

interface TechNodeCardProps {
  tech: TechNode;
  status: TechStatus;
  progress?: number;
  isSelected: boolean;
  onClick: () => void;
}

const STATUS_CONFIG = {
  unlocked: {
    borderColor: 'border-green-500',
    bgColor: 'bg-gradient-to-br from-green-50 to-green-100',
    iconColor: 'text-green-600',
    badgeColor: 'bg-green-500',
    badgeText: 'text-white',
    icon: Check,
    label: '已解锁'
  },
  researching: {
    borderColor: 'border-yellow-500',
    bgColor: 'bg-gradient-to-br from-yellow-50 to-yellow-100',
    iconColor: 'text-yellow-600',
    badgeColor: 'bg-yellow-500',
    badgeText: 'text-white',
    icon: Clock,
    label: '研究中'
  },
  available: {
    borderColor: 'border-blue-500',
    bgColor: 'bg-gradient-to-br from-blue-50 to-blue-100',
    iconColor: 'text-blue-600',
    badgeColor: 'bg-blue-500',
    badgeText: 'text-white',
    icon: Lightbulb,
    label: '可研究'
  },
  locked: {
    borderColor: 'border-gray-300',
    bgColor: 'bg-gradient-to-br from-gray-50 to-gray-100',
    iconColor: 'text-gray-400',
    badgeColor: 'bg-gray-400',
    badgeText: 'text-white',
    icon: Lock,
    label: '锁定'
  }
};

const TECH_ICONS: Record<string, string> = {
  'AGRICULTURE_1': '🐄',
  'AGRICULTURE_2': '🐑',
  'AGRICULTURE_3': '🐟',
  'CROP_1': '🌾',
  'CROP_2': '🏡',
  'CROP_3': '🧬',
  'SUSTAINABILITY_1': '♻️',
  'INDUSTRY_1': '🔨',
  'INDUSTRY_2': '⚒️',
  'INDUSTRY_3': '⚙️',
  'INDUSTRY_4': '🤖',
  'LOGISTICS_1': '📦',
  'LOGISTICS_2': '🚚',
  'LOGISTICS_3': '🏙️',
  'ENERGY_1': '💨',
  'ENERGY_2': '⚡',
  'COMMERCE_1': '🏪',
  'COMMERCE_2': '🌐',
  'COMMERCE_3': '🏦',
  'TOURISM_1': '🏨',
  'TOURISM_2': '🎭',
  'CULTURE_1': '🏛️',
  'CULTURE_2': '🎓',
  'CULTURE_3': '🎪',
  'SOCIAL_1': '🤝',
  'SOCIAL_2': '📜',
  'EXPLORATION_1': '🧭',
  'EXPLORATION_2': '🏰',
  'EXPLORATION_3': '🗺️',
  'COMBAT_1': '⚔️',
  'COMBAT_2': '🛡️'
};

export const TechNodeCard: React.FC<TechNodeCardProps> = ({
  tech,
  status,
  progress = 0,
  isSelected,
  onClick
}) => {
  const config = STATUS_CONFIG[status];
  const StatusIcon = config.icon;
  const icon = TECH_ICONS[tech.id] || '🔬';

  return (
    <div
      onClick={onClick}
      className={`
        relative w-36 p-3 rounded-xl border-2 cursor-pointer transition-all duration-200
        ${config.borderColor} ${config.bgColor}
        ${isSelected ? 'ring-4 ring-indigo-500/30 ring-offset-2 shadow-xl' : 'hover:shadow-lg hover:-translate-y-1'}
        ${status === 'locked' ? 'opacity-60 grayscale' : ''}
      `}
    >
      {/* 状态徽章 */}
      <div className={`
        absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1
        ${config.badgeColor} ${config.badgeText}
      `}>
        <StatusIcon size={10} />
        {config.label}
      </div>

      {/* 图标 */}
      <div className="text-2xl text-center mb-1">
        {icon}
      </div>

      {/* 科技名称 */}
      <h4 className="font-bold text-sm text-gray-900 text-center truncate mb-1">
        {tech.name}
      </h4>

      {/* 研究时长或进度 */}
      <div className="text-xs text-gray-500 text-center">
        {status === 'researching' ? (
          <div className="space-y-1">
            <div>进度: {progress}%</div>
            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-yellow-500 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div>⏱️ {tech.researchDuration}天</div>
        )}
      </div>

      {/* 研究点数成本 */}
      {status === 'available' && tech.cost.researchPoints && (
        <div className="text-xs text-blue-600 text-center mt-1 font-medium">
          💡 {tech.cost.researchPoints}点
        </div>
      )}
    </div>
  );
};

export default TechNodeCard;
