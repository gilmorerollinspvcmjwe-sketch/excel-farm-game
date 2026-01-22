
import React from 'react';
import { ResourceState } from '../../types';
import { Coins, Zap, Heart, Users, Package, Map } from 'lucide-react';

interface StatsBarProps {
    resources: ResourceState;
    landCount: number;
}

export const StatsBar: React.FC<StatsBarProps> = ({ resources, landCount }) => {
    return (
        <div className="h-8 bg-white border-b border-gray-300 flex items-center px-4 gap-6 text-xs shadow-[0_2px_4px_rgba(0,0,0,0.02)] z-30 shrink-0 overflow-hidden whitespace-nowrap">
            {/* Gold */}
            <div className="flex items-center gap-1.5 min-w-[80px]" title="资金">
                <Coins size={14} className="text-yellow-600" />
                <span className="font-mono font-bold text-gray-700">${resources.gold.toLocaleString()}</span>
            </div>

            <div className="w-[1px] h-4 bg-gray-200"></div>

            {/* Stamina */}
            <div className="flex items-center gap-1.5 min-w-[80px]" title="体力" id="stats-stamina">
                <Zap size={14} className="text-green-600 fill-green-100" />
                <span className="font-mono text-gray-700">{Math.floor(resources.stamina)} <span className="text-gray-400">/ {resources.maxStamina}</span></span>
            </div>

            <div className="w-[1px] h-4 bg-gray-200"></div>

            {/* Satisfaction */}
            <div className="flex items-center gap-1.5 min-w-[60px]" title="满意度">
                <Heart size={14} className="text-red-500 fill-red-50" />
                <span className="font-mono text-gray-700">{resources.satisfaction}%</span>
            </div>

            <div className="w-[1px] h-4 bg-gray-200"></div>

            {/* Population */}
            <div className="flex items-center gap-1.5 min-w-[60px]" title="人口 / 住房上限">
                <Users size={14} className="text-blue-500" />
                <span className="font-mono text-gray-700">{resources.population} <span className="text-gray-400">/ {resources.maxPopulation}</span></span>
            </div>

            <div className="w-[1px] h-4 bg-gray-200"></div>

            {/* Storage */}
            <div className="flex items-center gap-1.5 min-w-[80px]" title="仓库容量">
                <Package size={14} className="text-stone-500" />
                <span className="font-mono text-gray-700">{resources.storageUsed} <span className="text-gray-400">/ {resources.storageCapacity}</span></span>
            </div>

            <div className="w-[1px] h-4 bg-gray-200"></div>

            {/* Land */}
            <div className="flex items-center gap-1.5 min-w-[60px]" title="领地大小">
                <Map size={14} className="text-emerald-600" />
                <span className="font-mono text-gray-700">{landCount} 格</span>
            </div>
        </div>
    );
};
