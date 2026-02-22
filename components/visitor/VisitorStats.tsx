
import React from 'react';
import { Users, Coins, Heart, UserPlus } from 'lucide-react';
import { VisitorEconomyState } from '../../type/visitor';

interface VisitorStatsProps {
  totalVisitors: number;
  todayRevenue: number;
  averageSatisfaction: number;
  recruitableCount: number;
}

export const VisitorStats: React.FC<VisitorStatsProps> = ({
  totalVisitors,
  todayRevenue,
  averageSatisfaction,
  recruitableCount
}) => {
  const getSatisfactionColor = (value: number) => {
    if (value >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (value >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getSatisfactionIconColor = (value: number) => {
    if (value >= 80) return 'text-green-500';
    if (value >= 50) return 'text-yellow-500';
    return 'text-red-500';
  };

  const stats = [
    {
      label: '当前游客数',
      value: `${totalVisitors}人`,
      icon: Users,
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      iconColor: 'text-blue-500'
    },
    {
      label: '今日收入',
      value: `${todayRevenue}G`,
      icon: Coins,
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      iconColor: 'text-amber-500'
    },
    {
      label: '平均满意度',
      value: `${averageSatisfaction.toFixed(0)}%`,
      icon: Heart,
      color: getSatisfactionColor(averageSatisfaction),
      iconColor: getSatisfactionIconColor(averageSatisfaction)
    },
    {
      label: '可招募人数',
      value: `${recruitableCount}人`,
      icon: UserPlus,
      color: 'text-purple-600 bg-purple-50 border-purple-200',
      iconColor: 'text-purple-500'
    }
  ];

  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={`p-4 rounded-lg border ${stat.color} transition-all hover:shadow-md`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium opacity-80 mb-1">{stat.label}</p>
              <p className="text-2xl font-bold">{stat.value}</p>
            </div>
            <stat.icon size={24} className={stat.iconColor} />
          </div>
        </div>
      ))}
    </div>
  );
};
