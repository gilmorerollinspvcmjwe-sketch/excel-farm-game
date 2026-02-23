import React from 'react';
import { VisitorData } from '../../../../type/visitor';
import { visitorRarityStyles, getSatisfactionColor } from './utils';
import { Heart, Clock } from 'lucide-react';

interface VisitorCardProps {
  visitor: VisitorData;
}

export const VisitorCard: React.FC<VisitorCardProps> = ({ visitor }) => {
  const styles = visitorRarityStyles[visitor.rarity];
  const satisfactionColor = getSatisfactionColor(visitor.satisfaction);

  return (
    <div className="p-3 rounded-lg bg-white border border-gray-200">
      <div className="flex items-center justify-between">
        {/* 左侧：姓名和稀有度 */}
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm text-gray-800">{visitor.name}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded ${styles.badge}`}>
            {visitor.rarity}
          </span>
        </div>

        {/* 右侧：停留天数 */}
        <div className="flex items-center gap-1 text-gray-400">
          <Clock size={12} />
          <span className="text-xs">第{visitor.stayDays}天</span>
        </div>
      </div>

      {/* 满意度 */}
      <div className="mt-2">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1">
            <Heart size={12} className={`${satisfactionColor}`} />
            <span className={`text-xs ${satisfactionColor}`}>
              满意度 {visitor.satisfaction.toFixed(0)}%
            </span>
          </div>
        </div>
        {/* 灰色满意度进度条 */}
        <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gray-500 rounded-full transition-all"
            style={{ width: `${Math.min(100, visitor.satisfaction)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
