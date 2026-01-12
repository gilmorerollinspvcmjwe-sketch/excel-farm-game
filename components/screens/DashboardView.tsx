
import React from 'react';
import { ResourceState, EnvironmentState, SeasonType } from '../../types';
import { TrendingUp, Users, DollarSign, Activity, PieChart, Calendar, Briefcase } from 'lucide-react';
import { SEASON_DURATION, getSeasonName } from '../../systems/environmentSystem';

interface DashboardViewProps {
    resources: ResourceState;
    environment: EnvironmentState;
    day: number;
    playerCount: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ resources, environment, day, playerCount }) => {
    // Simulated chart data (CSS bars)
    const historyData = [30, 45, 40, 55, 70, 65, 80, 75, 90, 85]; 

    return (
        <div className="flex-1 bg-white p-8 overflow-y-auto font-sans">
            {/* Header */}
            <div className="flex justify-between items-end mb-8 border-b border-gray-200 pb-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <PieChart className="text-[#217346]" /> 
                        主要数据概览 (Dashboard)
                    </h1>
                    <div className="text-gray-500 text-sm mt-1">FY2024 - Q{Math.ceil(environment.seasonDay/3)} 运营报告</div>
                </div>
                <div className="text-right">
                    <div className="text-xs text-gray-400 uppercase tracking-widest font-bold">CURRENT STATUS</div>
                    <div className="text-lg font-mono font-bold text-green-700">ONLINE ({playerCount})</div>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-4 gap-6 mb-8">
                <div className="bg-gray-50 p-4 rounded border border-gray-200 shadow-sm">
                    <div className="text-xs text-gray-500 font-bold uppercase mb-2 flex items-center gap-1">
                        <DollarSign size={14}/> 总资产 (Total Assets)
                    </div>
                    <div className="text-2xl font-mono font-bold text-gray-800">
                        ${(resources.gold).toLocaleString()}
                    </div>
                    <div className="text-xs text-green-600 mt-1 flex items-center gap-1">
                        <TrendingUp size={12}/> +12% vs 上周
                    </div>
                </div>

                <div className="bg-gray-50 p-4 rounded border border-gray-200 shadow-sm">
                    <div className="text-xs text-gray-500 font-bold uppercase mb-2 flex items-center gap-1">
                        <Users size={14}/> 员工总数 (Headcount)
                    </div>
                    <div className="text-2xl font-mono font-bold text-gray-800">
                        {resources.population} / {resources.maxPopulation}
                    </div>
                    <div className="text-xs text-blue-600 mt-1">
                        满意度: {resources.satisfaction}%
                    </div>
                </div>

                <div className="bg-gray-50 p-4 rounded border border-gray-200 shadow-sm">
                    <div className="text-xs text-gray-500 font-bold uppercase mb-2 flex items-center gap-1">
                        <Calendar size={14}/> 季度进度 (Timeline)
                    </div>
                    <div className="text-2xl font-mono font-bold text-gray-800">
                        Day {environment.seasonDay}
                    </div>
                    <div className="text-xs text-amber-600 mt-1">
                        {getSeasonName(environment.currentSeason)} (剩余 {SEASON_DURATION - environment.seasonDay} 天)
                    </div>
                </div>

                <div className="bg-gray-50 p-4 rounded border border-gray-200 shadow-sm">
                    <div className="text-xs text-gray-500 font-bold uppercase mb-2 flex items-center gap-1">
                        <Activity size={14}/> 生产力 (Productivity)
                    </div>
                    <div className="text-2xl font-mono font-bold text-gray-800">
                        98.2%
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                        系统运行正常
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-3 gap-6 h-[400px]">
                {/* Big Chart (Mockup) */}
                <div className="col-span-2 bg-white border border-gray-300 rounded p-6 shadow-sm flex flex-col">
                    <h3 className="font-bold text-gray-700 mb-6 flex items-center gap-2">
                        <TrendingUp size={16}/> 营收趋势分析 (Revenue Trend)
                    </h3>
                    <div className="flex-1 flex items-end justify-between gap-2 px-4 pb-4 border-b border-l border-gray-200">
                        {historyData.map((val, i) => (
                            <div key={i} className="w-full bg-blue-100 hover:bg-blue-200 transition-colors relative group rounded-t-sm" style={{height: `${val}%`}}>
                                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-[10px] text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {val * 10}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-2 px-2">
                        <span>Day 1</span>
                        <span>Day 5</span>
                        <span>Day 10</span>
                    </div>
                </div>

                {/* Task/Notice List */}
                <div className="bg-white border border-gray-300 rounded p-6 shadow-sm flex flex-col">
                    <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                        <Briefcase size={16}/> 待办事项 (Action Items)
                    </h3>
                    <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar">
                        {[
                            { text: "审查Q3库存报表", urgent: true },
                            { text: "批准新的土地采购案", urgent: false },
                            { text: "员工绩效评估", urgent: false },
                            { text: "市场价格波动分析", urgent: false },
                            { text: "修复西区灌溉系统", urgent: true },
                        ].map((item, i) => (
                            <div key={i} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded border border-transparent hover:border-gray-100 transition-colors cursor-pointer">
                                <div className={`w-3 h-3 border rounded-sm ${item.urgent ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}></div>
                                <span className={`text-sm ${item.urgent ? 'text-red-700 font-bold' : 'text-gray-600'}`}>{item.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
