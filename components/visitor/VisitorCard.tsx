
import React from 'react';
import { VisitorData } from '../../type/visitor';
import { RARITY_CONFIG } from '../../config/visitorConfig';
import { getConsumerBuildingDef } from '../../data/consumerBuildings';
import { Star, MapPin, Clock, Heart, Coins, Sparkles } from 'lucide-react';

interface VisitorCardProps {
  visitor: VisitorData;
  onRecruit?: (visitorId: string) => void;
  canRecruit?: boolean;
}

export const VisitorCard: React.FC<VisitorCardProps> = ({
  visitor,
  onRecruit,
  canRecruit = false
}) => {
  const rarityConfig = RARITY_CONFIG[visitor.rarity];
  
  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'text-yellow-600 bg-yellow-50 border-yellow-300';
      case 'SSR': return 'text-purple-600 bg-purple-50 border-purple-300';
      case 'SR': return 'text-blue-600 bg-blue-50 border-blue-300';
      default: return 'text-gray-600 bg-gray-50 border-gray-300';
    }
  };

  const getRarityStarColor = (rarity: string) => {
    switch (rarity) {
      case 'UR': return 'text-yellow-500';
      case 'SSR': return 'text-purple-500';
      case 'SR': return 'text-blue-500';
      default: return 'text-gray-400';
    }
  };

  const getSatisfactionColor = (value: number) => {
    if (value >= 80) return 'bg-green-500';
    if (value >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getActivityLabel = (activity: string) => {
    const labels: Record<string, string> = {
      'ARRIVING': '到达中',
      'EXPLORING': '探索中',
      'EATING': '就餐中',
      'SHOPPING': '购物中',
      'STAYING': '住宿中',
      'INTERACTING': '互动中',
      'LEAVING': '离开中'
    };
    return labels[activity] || activity;
  };

  const getLocationName = (locationId: string | null) => {
    if (!locationId) return '游荡中';
    // 这里简化处理，实际应该从grid中查找建筑名称
    return '消费中';
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-all">
      {/* 头部：头像和基本信息 */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-xl">
          {visitor.gender === '男' ? '👨' : '👩'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-900 truncate">{visitor.name}</h3>
            <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getRarityColor(visitor.rarity)}`}>
              <Star size={10} className={`inline mr-1 ${getRarityStarColor(visitor.rarity)}`} />
              {visitor.rarity}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            {visitor.age}岁 · {visitor.gender}
          </p>
        </div>
      </div>

      {/* 满意度进度条 */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-gray-600 flex items-center gap-1">
            <Heart size={12} className="text-red-400" />
            满意度
          </span>
          <span className="font-medium">{visitor.satisfaction.toFixed(0)}%</span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${getSatisfactionColor(visitor.satisfaction)}`}
            style={{ width: `${visitor.satisfaction}%` }}
          />
        </div>
      </div>

      {/* 状态信息 */}
      <div className="space-y-2 text-xs text-gray-600 mb-3">
        <div className="flex items-center gap-2">
          <Clock size={12} className="text-blue-400" />
          <span>已停留 {visitor.stayDays}/{visitor.maxStayDays} 天</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin size={12} className="text-green-400" />
          <span>{getLocationName(visitor.currentLocation)}</span>
          <span className="text-gray-400">·</span>
          <span className="text-blue-600">{getActivityLabel(visitor.currentActivity)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Coins size={12} className="text-amber-400" />
          <span>已消费 {visitor.moneySpent}G</span>
        </div>
      </div>

      {/* 特质标签 */}
      {visitor.traits.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {visitor.traits.slice(0, 2).map((trait, index) => (
            <span
              key={index}
              className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs"
            >
              {trait}
            </span>
          ))}
          {visitor.traits.length > 2 && (
            <span className="px-2 py-0.5 bg-gray-100 text-gray-400 rounded text-xs">
              +{visitor.traits.length - 2}
            </span>
          )}
        </div>
      )}

      {/* 招募按钮 */}
      {canRecruit && visitor.isRecruitable && (
        <button
          onClick={() => onRecruit?.(visitor.id)}
          className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
        >
          <Sparkles size={14} />
          招募为员工
        </button>
      )}
    </div>
  );
};
