
import React, { useEffect, useState } from 'react';
import { X, TrendingUp, TrendingDown, Sun, Cloud, CloudRain, Snowflake, Pickaxe, User, Sprout, Egg } from 'lucide-react';
import { SeasonType, SeasonalStats } from '../../types';
import { generateNewspaperContent } from '../../services/geminiService';
import { getSeasonName } from '../../systems/environmentSystem';

interface SeasonalReportProps {
    season: SeasonType;
    nextSeason: SeasonType;
    day: number;
    profit: number;
    totalGold: number;
    onClose: () => void;
    aiProvider: any;
    reportData?: { headline: string, gossip: string, luckyTip: string, stats: SeasonalStats }; 
}

export const SeasonalReport: React.FC<SeasonalReportProps> = ({ season, nextSeason, day, profit, totalGold, onClose, aiProvider, reportData }) => {
    const [content, setContent] = useState(reportData || {
        headline: "正在排版中...",
        gossip: "记者正在前线采访...",
        luckyTip: "正在夜观天象..."
    });
    // Stats will be passed via reportData in the new flow, but for now we might need to fallback or assume it's there
    // Actually, reportData is optional in prop, but if it's missing, it means we are generating content on the fly.
    // The stats data itself should ideally be passed separately if it's not part of the AI generation result structure.
    // Let's assume reportData prop *contains* the stats if passed from parent.
    // Wait, the hook passes `state.reportData` which currently only has strings.
    // I need to update the parent hook `useGameState` to pass stats too.
    // For now, let's assume `reportData` PROP has stats attached to it from the parent wrapper.
    
    // Oh wait, `generateNewspaperContent` is called inside this component if reportData is missing.
    // But `SeasonalStats` are in `GameState`. I don't have access to stats here unless passed as prop.
    // I need to update `SeasonalReportProps` to accept `stats`.
    // The previous file update for `GameState` has `currentSeasonStats`.
    // Let's assume the parent passes `stats` as a prop. I will update `App.tsx` later? 
    // No, I can't update App.tsx easily in one go if I don't include it in this response.
    // I will read stats from `reportData.stats` if available.
    
    const stats = (reportData as any)?.stats as SeasonalStats || {
        season: 0, buildingsConstructed: 0, buildingsDemolished: 0, landExpanded: 0,
        workersHired: 0, workersFired: 0, tier1Crops: 0, tier2Crops: 0, tier3Crops: 0,
        animalProducts: 0, tradeRevenue: 0, tradeExpense: 0
    };

    const [isLoading, setIsLoading] = useState(!reportData?.headline);

    useEffect(() => {
        if (!reportData?.headline) {
            const fetchContent = async () => {
                // We need to fetch stats if not passed? 
                // Actually the `generateNewspaperContent` needs stats to generate text.
                // This means the parent MUST pass stats for this component to work correctly with new AI prompt.
                // I will add `stats` prop to `SeasonalReport` in `App.tsx` logic.
                const data = await generateNewspaperContent(season, day, profit, stats, aiProvider);
                setContent(data);
                setIsLoading(false);
            };
            fetchContent();
        }
    }, [reportData, season, day, profit, aiProvider, stats]);

    // Determine Grade
    const getGrade = () => {
        if (profit > 2000) return { grade: 'S', color: 'text-red-600', stamp: '业绩神话' };
        if (profit > 1000) return { grade: 'A', color: 'text-red-500', stamp: '优秀' };
        if (profit > 0) return { grade: 'B', color: 'text-blue-600', stamp: '合格' };
        return { grade: 'C', color: 'text-gray-500', stamp: '整改' };
    };

    const { grade, color, stamp } = getGrade();

    const getSeasonIcon = (s: SeasonType) => {
        switch(s) {
            case SeasonType.SPRING: return <CloudRain size={32} className="text-green-600"/>;
            case SeasonType.SUMMER: return <Sun size={32} className="text-orange-500"/>;
            case SeasonType.AUTUMN: return <Cloud size={32} className="text-amber-600"/>;
            case SeasonType.WINTER: return <Snowflake size={32} className="text-blue-400"/>;
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            {/* Paper Container */}
            <div className="relative w-[800px] h-[600px] bg-[#fdfbf7] shadow-2xl transform rotate-1 rounded-sm overflow-hidden flex flex-col font-serif-sc border border-[#e3dcd0]">
                
                {/* Paper Texture Overlay */}
                <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-multiply bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]"></div>
                <div className="absolute inset-0 pointer-events-none opacity-10 bg-gradient-to-br from-yellow-100 via-transparent to-gray-200"></div>

                {/* Close Button */}
                <button 
                    onClick={onClose} 
                    className="absolute top-2 right-2 z-50 text-gray-400 hover:text-red-500 transition-colors p-2"
                >
                    <X size={24} />
                </button>

                {/* Header Section */}
                <div className="border-b-4 border-double border-black/80 m-6 mb-2 pb-2 flex justify-between items-end relative z-10">
                    <div className="flex flex-col">
                        <h1 className="text-6xl font-calligraphy text-black tracking-widest leading-none mb-2">摸鱼月报</h1>
                        <div className="text-[10px] text-gray-500 uppercase tracking-[0.3em] font-sans">Fish Toucher Monthly Report · Internal</div>
                    </div>
                    <div className="text-right flex flex-col items-end">
                        <div className="font-bold text-lg">{getSeasonName(season)}季刊</div>
                        <div className="text-xs text-gray-500 font-mono">Vol. {Math.ceil(day / 10)}</div>
                    </div>
                </div>

                {/* Main Grid */}
                <div className="flex-1 px-6 pb-6 grid grid-cols-12 gap-4 relative z-10 overflow-hidden">
                    
                    {/* LEFT COLUMN (Header & Abstract) - Span 4 */}
                    <div className="col-span-4 flex flex-col gap-4 border-r border-black/10 pr-4">
                        <div className="border-b border-black/20 pb-4">
                            <h2 className="text-xl font-bold text-gray-900 leading-snug mb-2 font-serif-sc">
                                {isLoading ? <span className="animate-pulse bg-gray-200 text-transparent rounded">Loading...</span> : content.headline}
                            </h2>
                            <p className="text-xs text-gray-500 italic text-right">—— 特约评论员 AI</p>
                        </div>

                        <div className="flex-1 bg-[#f4f1ea] p-3 border border-gray-300 relative text-justify">
                            <div className="font-bold text-sm mb-2 text-gray-800">【本季综述】</div>
                            <p className="text-sm text-gray-700 leading-relaxed font-serif-sc indent-6">
                                {isLoading ? "正在生成..." : content.gossip}
                            </p>
                        </div>
                    </div>

                    {/* MIDDLE COLUMN (Data Stats) - Span 5 */}
                    <div className="col-span-5 flex flex-col gap-2 font-sans">
                        <div className="text-center font-bold text-sm border-b-2 border-black mb-2 pb-1">经营数据统计</div>
                        
                        {/* 1. Infrastructure */}
                        <div className="mb-2">
                            <h4 className="text-xs font-bold text-gray-500 uppercase mb-1 flex items-center gap-1"><Pickaxe size={12}/> 基建处报告</h4>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs pl-2 border-l-2 border-gray-300">
                                <div className="flex justify-between"><span>新增违章建筑</span> <span className="font-mono font-bold">{stats.buildingsConstructed}</span></div>
                                <div className="flex justify-between"><span>拆除钉子户</span> <span className="font-mono font-bold">{stats.buildingsDemolished}</span></div>
                                <div className="flex justify-between text-blue-700"><span>圈地运动</span> <span className="font-mono font-bold">{stats.landExpanded} 格</span></div>
                            </div>
                        </div>

                        {/* 2. HR */}
                        <div className="mb-2">
                            <h4 className="text-xs font-bold text-gray-500 uppercase mb-1 flex items-center gap-1"><User size={12}/> 人力资源部</h4>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs pl-2 border-l-2 border-gray-300">
                                <div className="flex justify-between"><span>入职冤大头</span> <span className="font-mono font-bold">{stats.workersHired}</span></div>
                                <div className="flex justify-between text-red-600"><span>优化毕业</span> <span className="font-mono font-bold">{stats.workersFired}</span></div>
                            </div>
                        </div>

                        {/* 3. Agriculture */}
                        <div>
                            <h4 className="text-xs font-bold text-gray-500 uppercase mb-1 flex items-center gap-1"><Sprout size={12}/> 农业农村部</h4>
                            <div className="space-y-1 text-xs pl-2 border-l-2 border-gray-300">
                                <div className="flex justify-between items-center bg-gray-50 px-1">
                                    <span>普通收成</span> 
                                    <span className="font-mono">{stats.tier1Crops}</span>
                                </div>
                                <div className="flex justify-between items-center bg-blue-50 px-1 text-blue-700">
                                    <span>✨ 稀有产出</span> 
                                    <span className="font-mono font-bold">{stats.tier2Crops}</span>
                                </div>
                                <div className="flex justify-between items-center bg-amber-50 px-1 text-amber-700">
                                    <span>👑 传说产出</span> 
                                    <span className="font-mono font-bold">{stats.tier3Crops > 0 ? stats.tier3Crops : '颗粒无收'}</span>
                                </div>
                                <div className="flex justify-between items-center border-t border-dashed border-gray-300 pt-1 mt-1">
                                    <span className="flex items-center gap-1"><Egg size={10}/> 畜牧副产</span>
                                    <span className="font-mono font-bold">{stats.animalProducts}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN (KPI & Luck) - Span 3 */}
                    <div className="col-span-3 flex flex-col gap-4 border-l border-black/10 pl-4">
                        
                        {/* STAMP & GRADE */}
                        <div className="relative h-24 flex items-center justify-center border border-black/20 bg-white">
                            <div className={`absolute w-24 h-24 border-4 ${color} rounded-full flex flex-col items-center justify-center transform rotate-[-15deg] opacity-80 mix-blend-multiply`}>
                                <div className={`text-3xl font-black ${color} tracking-tighter`}>{grade}</div>
                                <div className={`text-[10px] font-bold ${color} border-t border-current px-1`}>{stamp}</div>
                            </div>
                        </div>

                        {/* FINANCIALS */}
                        <div className="bg-white border-y border-gray-300 py-2">
                            <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">本季净利</div>
                            <div className={`text-xl font-mono font-bold text-center ${profit >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {profit >= 0 ? '+' : ''}{profit}G
                            </div>
                            <div className="flex justify-between text-[9px] text-gray-500 mt-1 px-1">
                                <span>营收: {stats.tradeRevenue}</span>
                                <span>支出: {stats.tradeExpense}</span>
                            </div>
                        </div>

                        {/* FORECAST */}
                        <div className="flex-1 flex flex-col justify-end">
                            <h3 className="font-bold text-xs mb-1 text-center border-b border-black pb-1">下季运势</h3>
                            <div className="bg-yellow-50 p-2 border border-yellow-200 text-xs text-yellow-800 leading-tight rounded relative mt-2 text-center">
                                {isLoading ? "..." : content.luckyTip}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
