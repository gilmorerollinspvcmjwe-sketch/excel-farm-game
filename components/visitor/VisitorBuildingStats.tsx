import React from 'react';
import { CellData, GameState } from '../../types';
import { VisitorData } from '../../type/visitor';
import { getConsumerBuildingDef, calculateBuildingCapacity, calculateBuildingQuality } from '../../data/consumerBuildings';
import { RARITY_CONFIG } from '../../config/visitorConfig';
import { 
  Coins, Users, TrendingUp, Star, Heart, 
  ArrowUp, ArrowDown, Minus, Building
} from 'lucide-react';

interface VisitorBuildingStatsProps {
  cell: CellData;
  state: GameState;
  visitors: VisitorData[];
}

// 统计卡片组件
const StatCard: React.FC<{
  title: string;
  value: string | number;
  suffix?: string;
  trend?: 'up' | 'down' | 'stable';
  icon: React.ElementType;
}> = ({ title, value, suffix, trend, icon: Icon }) => (
  <div className="bg-white rounded-lg border border-gray-200 p-4">
    <div className="flex items-center justify-between mb-2">
      <span className="text-xs text-gray-500">{title}</span>
      <Icon size={16} className="text-gray-400" />
    </div>
    <div className="flex items-baseline gap-1">
      <span className="text-2xl font-bold text-gray-800">{value}</span>
      {suffix && <span className="text-sm text-gray-500">{suffix}</span>}
      {trend && (
        <span className={`ml-2 ${
          trend === 'up' ? 'text-green-500' : 
          trend === 'down' ? 'text-red-500' : 'text-gray-400'
        }`}>
          {trend === 'up' && <ArrowUp size={14} className="inline" />}
          {trend === 'down' && <ArrowDown size={14} className="inline" />}
          {trend === 'stable' && <Minus size={14} className="inline" />}
        </span>
      )}
    </div>
  </div>
);

// 信息行组件
const InfoRow: React.FC<{ label: string; value: string | number; suffix?: string }> = ({ 
  label, value, suffix 
}) => (
  <div className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
    <span className="text-sm text-gray-600">{label}</span>
    <span className="text-sm font-medium text-gray-800">
      {value}{suffix && <span className="text-gray-500 text-xs ml-1">{suffix}</span>}
    </span>
  </div>
);

export const VisitorBuildingStats: React.FC<VisitorBuildingStatsProps> = ({
  cell,
  state,
  visitors
}) => {
  const def = getConsumerBuildingDef(cell.type as any);
  if (!def) return null;

  const level = cell.level || 1;
  const capacity = calculateBuildingCapacity(cell.type as any, level);
  const quality = calculateBuildingQuality(cell.type as any, level);
  
  // 获取当前建筑中的游客
  const visitorsInBuilding = visitors.filter(v => v.currentLocation === cell.id);
  const currentVisitors = visitorsInBuilding.length;
  const occupancyRate = capacity > 0 ? (currentVisitors / capacity) * 100 : 0;

  // 计算今日收入
  const todayRevenue = visitorsInBuilding.reduce((sum, v) => {
    const basePrice = def.basePrice;
    const rarityMultiplier = RARITY_CONFIG[v.rarity]?.baseMultiplier || 1;
    return sum + Math.floor(basePrice * rarityMultiplier * level * 0.1);
  }, 0);

  // 计算平均满意度
  const averageSatisfaction = visitorsInBuilding.length > 0
    ? visitorsInBuilding.reduce((sum, v) => sum + v.satisfaction, 0) / visitorsInBuilding.length
    : 0;

  // 计算本周收入（模拟数据）
  const weeklyRevenue = todayRevenue * 7 * (0.8 + Math.random() * 0.4);
  
  // 计算收入趋势
  const revenueTrend = todayRevenue > 0 ? 'up' : 'stable';

  // 游客稀有度分布
  const rarityDistribution = {
    R: visitorsInBuilding.filter(v => v.rarity === 'R').length,
    SR: visitorsInBuilding.filter(v => v.rarity === 'SR').length,
    SSR: visitorsInBuilding.filter(v => v.rarity === 'SSR').length,
    UR: visitorsInBuilding.filter(v => v.rarity === 'UR').length,
  };

  return (
    <div className="space-y-6">
      {/* 建筑基本信息 */}
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-white rounded-lg border border-gray-200">
            <Building size={24} className="text-gray-600" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-gray-800">{def.name}</h3>
            <p className="text-sm text-gray-500">等级 {level} · {def.category}</p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border border-gray-200">
          <InfoRow label="建筑类型" value={def.name} />
          <InfoRow label="当前等级" value={level} />
          <InfoRow label="最大等级" value="3" />
          <InfoRow label="服务质量" value={quality} />
          <InfoRow label="维护成本" value={def.maintenanceCost} suffix="G/天" />
        </div>
      </div>

      {/* 关键指标卡片 */}
      <div>
        <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
          <TrendingUp size={16} />
          经营数据
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <StatCard 
            title="今日收入" 
            value={todayRevenue} 
            suffix="G" 
            trend={revenueTrend}
            icon={Coins}
          />
          <StatCard 
            title="本周预估" 
            value={Math.floor(weeklyRevenue)} 
            suffix="G"
            icon={Coins}
          />
          <StatCard 
            title="入住率" 
            value={occupancyRate.toFixed(0)} 
            suffix="%"
            icon={Users}
          />
          <StatCard 
            title="平均满意度" 
            value={averageSatisfaction.toFixed(0)} 
            suffix="%"
            trend={averageSatisfaction >= 80 ? 'up' : averageSatisfaction >= 60 ? 'stable' : 'down'}
            icon={Heart}
          />
        </div>
      </div>

      {/* 入住详情 */}
      <div>
        <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
          <Users size={16} />
          入住详情
        </h4>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-800">{currentVisitors}</div>
              <div className="text-xs text-gray-500">当前入住</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-800">{capacity}</div>
              <div className="text-xs text-gray-500">最大容量</div>
            </div>
          </div>
          
          {/* 入住率进度条 */}
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">入住率</span>
              <span className="font-medium text-gray-800">{occupancyRate.toFixed(0)}%</span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  occupancyRate >= 80 ? 'bg-green-500' : 
                  occupancyRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${Math.min(100, occupancyRate)}%` }}
              />
            </div>
          </div>

          {/* 游客稀有度分布 */}
          {currentVisitors > 0 && (
            <div className="pt-3 border-t border-gray-100">
              <div className="text-sm text-gray-600 mb-2">游客稀有度分布</div>
              <div className="flex gap-2">
                {rarityDistribution.R > 0 && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                    R: {rarityDistribution.R}
                  </span>
                )}
                {rarityDistribution.SR > 0 && (
                  <span className="px-2 py-1 bg-blue-50 text-blue-600 text-xs rounded">
                    SR: {rarityDistribution.SR}
                  </span>
                )}
                {rarityDistribution.SSR > 0 && (
                  <span className="px-2 py-1 bg-purple-50 text-purple-600 text-xs rounded">
                    SSR: {rarityDistribution.SSR}
                  </span>
                )}
                {rarityDistribution.UR > 0 && (
                  <span className="px-2 py-1 bg-yellow-50 text-yellow-700 text-xs rounded">
                    UR: {rarityDistribution.UR}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 定价信息 */}
      <div>
        <h4 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
          <Star size={16} />
          定价信息
        </h4>
        <div className="bg-white rounded-lg border border-gray-200">
          <InfoRow label="基础价格" value={def.basePrice} suffix="G/人" />
          <InfoRow label="等级加成" value={`${(level - 1) * 20}%`} />
          <InfoRow label="实际单价" value={Math.floor(def.basePrice * (1 + (level - 1) * 0.2))} suffix="G/人" />
        </div>
      </div>

      {/* 经营建议 */}
      {currentVisitors > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-800 mb-2">经营分析</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            {occupancyRate < 50 && (
              <li>• 入住率较低，建议通过营销吸引更多游客</li>
            )}
            {occupancyRate >= 90 && (
              <li>• 入住率很高，建议考虑升级建筑以扩大容量</li>
            )}
            {averageSatisfaction < 60 && (
              <li>• 游客满意度较低，建议检查库存和服务质量</li>
            )}
            {averageSatisfaction >= 80 && (
              <li>• 游客满意度很高，建筑经营状况良好</li>
            )}
            {todayRevenue < def.maintenanceCost && (
              <li>• 今日收入低于维护成本，需要吸引更多游客</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
