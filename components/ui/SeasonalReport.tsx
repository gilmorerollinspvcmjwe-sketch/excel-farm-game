
import React, { useEffect, useState, useMemo } from 'react';
import { X, TrendingUp, TrendingDown, Sun, Cloud, CloudRain, Snowflake, Pickaxe, User, Sprout, Egg, Fish, Coins, Anvil, Mountain, Wheat, ChevronRight, ChevronDown, Hammer, Tent, MessageSquareQuote } from 'lucide-react';
import { SeasonType, SeasonalStats, ItemCategory, FoodTag, WorkerData } from '../../types';
import { generateNewspaperContent } from '../../services/geminiService';
import { getSeasonName } from '../../systems/environmentSystem';
import { ITEMS } from '../../data/items';
import { DynamicIcon } from '../Icons';
import { Avatar } from './Avatar';

interface SeasonalReportProps {
    season: SeasonType;
    nextSeason: SeasonType;
    day: number;
    profit: number;
    totalGold: number;
    onClose: () => void;
    aiProvider: any;
    reportData?: { headline: string, gossip: string, luckyTip: string, stats: SeasonalStats, employeeVoices?: {name: string, quote: string}[] };
    workers: WorkerData[]; // Added workers prop
}

export const SeasonalReport: React.FC<SeasonalReportProps> = ({ season, nextSeason, day, profit, totalGold, onClose, aiProvider, reportData, workers }) => {
    const [content, setContent] = useState(reportData || {
        headline: "正在排版中...",
        gossip: "记者正在前线采访...",
        luckyTip: "正在夜观天象...",
        employeeVoices: [] as {name: string, quote: string}[]
    });
    
    const stats = (reportData as any)?.stats as SeasonalStats || {
        season: 0, buildingsConstructed: 0, buildingsDemolished: 0, landExpanded: 0,
        workersHired: 0, workersFired: 0, tier1Crops: 0, tier2Crops: 0, tier3Crops: 0,
        agricultureYield: 0, husbandryYield: 0, fishingYield: 0, miningYield: 0,
        tradeRevenue: 0, tradeExpense: 0, itemProduction: {}
    };

    const [isLoading, setIsLoading] = useState(!reportData?.headline);
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
        'AGRI': true,
        'HUSBANDRY': false,
        'FISH': false,
        'MINING': false
    });

    // --- RANDOM WORKER CHATTER ---
    const randomWorkers = useMemo(() => {
        if (!workers || workers.length === 0) return [];
        // Shuffle and pick 3
        const shuffled = [...workers].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, 3);
    }, [workers]); // Only run once on mount

    useEffect(() => {
        if (!reportData?.headline) {
            const fetchContent = async () => {
                const data = await generateNewspaperContent(season, day, profit, stats, aiProvider, randomWorkers);
                setContent(data);
                setIsLoading(false);
            };
            fetchContent();
        }
    }, [reportData, season, day, profit, aiProvider, stats, randomWorkers]);

    // --- DATA PROCESSING FOR TREE VIEW ---
    const categorizedItems = useMemo(() => {
        const cats = {
            AGRI: [] as {id: string, count: number}[],
            HUSBANDRY: [] as {id: string, count: number}[],
            FISH: [] as {id: string, count: number}[],
            MINING: [] as {id: string, count: number}[], // Includes Foraging
        };

        Object.entries(stats.itemProduction || {}).forEach(([id, count]) => {
            const def = ITEMS[id];
            if (!def) return;
            
            // Check for Artifacts that are actually crops (Tier 3)
            const isCropArtifact = def.category === ItemCategory.ARTIFACT && def.baseItem && ITEMS[def.baseItem]?.category === ItemCategory.CROP;

            if (def.category === ItemCategory.CROP || isCropArtifact) {
                cats.AGRI.push({id, count});
            } else if (def.category === ItemCategory.PRODUCT || def.category === ItemCategory.ANIMAL) {
                cats.HUSBANDRY.push({id, count});
            } else if (def.tags?.includes(FoodTag.SEAFOOD)) {
                cats.FISH.push({id, count});
            } else {
                cats.MINING.push({id, count});
            }
        });

        Object.values(cats).forEach(list => list.sort((a, b) => b.count - a.count));
        return cats;
    }, [stats.itemProduction]);

    const toggleSection = (sec: string) => {
        setExpandedSections(prev => ({...prev, [sec]: !prev[sec]}));
    };

    // Determine Grade & Style
    const getGrade = () => {
        // Simple logic for now
        if (profit > 2000) return { grade: 'S', color: 'text-red-600 border-red-600', stamp: '业绩神话', bg: 'bg-red-50' };
        if (profit > 1000) return { grade: 'A', color: 'text-red-500 border-red-500', stamp: '优秀', bg: 'bg-red-50' };
        if (profit > 0) return { grade: 'B', color: 'text-blue-600 border-blue-600', stamp: '合格', bg: 'bg-blue-50' };
        return { grade: 'C', color: 'text-gray-500 border-gray-500', stamp: '整改', bg: 'bg-gray-100' };
    };

    const { grade, color, stamp, bg } = getGrade();

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            
            {/* Paper Container */}
            <div className="relative w-[900px] max-h-[85vh] h-[680px] bg-[#fdfbf7] shadow-2xl transform rotate-1 rounded-sm overflow-hidden flex flex-col font-serif-sc border border-[#e3dcd0]">
                
                {/* Paper Texture Overlay */}
                <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-multiply bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]"></div>
                <div className="absolute inset-0 pointer-events-none opacity-10 bg-gradient-to-br from-yellow-100 via-transparent to-gray-200"></div>

                {/* Animated Stamp (Absolute) */}
                <div className={`absolute top-20 right-20 z-50 pointer-events-none animate-stamp`}>
                    <div className={`w-32 h-32 border-8 ${color} rounded-full flex flex-col items-center justify-center opacity-80 mix-blend-multiply bg-white/50 backdrop-blur-sm shadow-xl`}>
                        <div className={`text-6xl font-black ${color.split(' ')[0]} tracking-tighter`}>{grade}</div>
                        <div className={`text-sm font-bold ${color.split(' ')[0]} border-t-2 border-current px-2 mt-1 tracking-widest`}>{stamp}</div>
                    </div>
                </div>

                {/* Close Button */}
                <button 
                    onClick={onClose} 
                    className="absolute top-2 right-2 z-50 text-gray-400 hover:text-red-500 transition-colors p-2"
                >
                    <X size={24} />
                </button>

                {/* Header Section */}
                <div className="border-b-4 border-double border-black/80 m-6 mb-2 pb-2 flex justify-between items-end relative z-10 flex-shrink-0">
                    <div className="flex flex-col">
                        <h1 className="text-6xl font-calligraphy text-black tracking-widest leading-none mb-2">摸鱼月报</h1>
                        <div className="text-[10px] text-gray-500 uppercase tracking-[0.3em] font-sans">内部参考资料 · 绝密</div>
                    </div>
                    
                    {/* SLACKERS SKETCH */}
                    <div className="absolute right-0 top-0 w-32 h-16 opacity-70 pointer-events-none">
                        <svg viewBox="0 0 100 50" className="w-full h-full text-gray-600 fill-transparent stroke-current" strokeWidth="1.5">
                            <circle cx="15" cy="20" r="3" />
                            <path d="M15 23 L15 35 L20 40 M15 35 L10 40 M15 28 L20 30" strokeLinecap="round"/>
                            <circle cx="45" cy="20" r="3" />
                            <path d="M45 23 L45 35 L40 40 M45 35 L50 40 M45 28 L55 25" strokeLinecap="round"/>
                            <path d="M55 25 L65 15 L65 30" strokeDasharray="2 1" strokeWidth="0.5"/>
                            <circle cx="80" cy="35" r="3" />
                            <path d="M80 38 L90 38" strokeLinecap="round"/>
                            <path d="M85 38 L85 35 L90 30" strokeLinecap="round"/>
                            <text x="85" y="25" fontSize="8" stroke="none" fill="gray">Zzz</text>
                        </svg>
                        <div className="text-[8px] text-gray-400 text-right mt-1 font-mono">第 {Math.ceil(day / 10)} 期</div>
                    </div>
                </div>

                {/* Main Grid */}
                <div className="flex-1 px-6 pb-6 grid grid-cols-12 gap-6 relative z-10 overflow-hidden min-h-0">
                    
                    {/* LEFT COLUMN: Gossip & Basic Stats */}
                    <div className="col-span-4 flex flex-col gap-4 border-r border-black/10 pr-6 overflow-y-auto custom-scrollbar">
                        {/* Headline & Abstract */}
                        <div className="border-b border-black/20 pb-4">
                            <h2 className="text-xl font-bold text-gray-900 leading-snug mb-2 font-serif-sc">
                                {isLoading ? <span className="animate-pulse bg-gray-200 text-transparent rounded">Loading...</span> : content.headline}
                            </h2>
                            <p className="text-xs text-gray-500 italic text-right">—— 特约评论员 AI</p>
                        </div>

                        <div className="bg-[#f4f1ea] p-3 border border-gray-300 relative text-justify">
                            <div className="font-bold text-sm mb-2 text-gray-800 border-b border-gray-300 pb-1">【本季综述】</div>
                            <p className="text-sm text-gray-700 leading-relaxed font-serif-sc indent-6">
                                {isLoading ? "正在生成..." : content.gossip}
                            </p>
                        </div>

                        {/* Quirky Stats */}
                        <div className="border-t-2 border-black pt-2 font-sans mt-2">
                            <div className="text-center font-bold text-sm mb-2">经营数据统计</div>
                            
                            <div className="mb-3">
                                <h4 className="text-xs font-bold text-gray-600 flex items-center gap-1 mb-1"><Hammer size={12}/> 基建处报告</h4>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs border-l-2 border-gray-300 pl-2">
                                    <div className="flex justify-between"><span>新增违章建筑</span> <span className="font-mono font-bold">{stats.buildingsConstructed}</span></div>
                                    <div className="flex justify-between text-red-600"><span>拆除钉子户</span> <span className="font-mono font-bold">{stats.buildingsDemolished}</span></div>
                                    <div className="flex justify-between text-blue-700"><span>圈地运动</span> <span className="font-mono font-bold">{stats.landExpanded} 格</span></div>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-xs font-bold text-gray-600 flex items-center gap-1 mb-1"><User size={12}/> 人力资源部</h4>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs border-l-2 border-gray-300 pl-2">
                                    <div className="flex justify-between"><span>入职冤大头</span> <span className="font-mono font-bold">{stats.workersHired}</span></div>
                                    <div className="flex justify-between text-red-600"><span>优化毕业</span> <span className="font-mono font-bold">{stats.workersFired}</span></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* MIDDLE COLUMN: Production Stats */}
                    <div className="col-span-5 flex flex-col gap-2 font-sans border-r border-black/10 pr-6 overflow-hidden">
                        <div className="text-center font-bold text-sm border-b-2 border-black mb-3 pb-1 flex-shrink-0">生产部门报告</div>
                        
                        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2 min-h-0">
                            
                            {/* 1. Agriculture Tree */}
                            <div className="border border-gray-300 rounded bg-white overflow-hidden flex-shrink-0">
                                <div 
                                    className="bg-green-50 p-2 flex items-center justify-between cursor-pointer hover:bg-green-100 transition-colors"
                                    onClick={() => toggleSection('AGRI')}
                                >
                                    <div className="flex items-center gap-2 font-bold text-green-800 text-sm">
                                        {expandedSections['AGRI'] ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                                        <Wheat size={14}/> 农业
                                    </div>
                                    <div className="font-mono font-bold text-green-900">
                                        {categorizedItems.AGRI.reduce((acc, curr) => acc + curr.count, 0)}
                                    </div>
                                </div>
                                
                                {expandedSections['AGRI'] && (
                                    <div className="p-2 border-t border-gray-200 bg-gray-50/50 text-xs animate-in slide-in-from-top-1">
                                        {/* Sub-summary for Tiers */}
                                        <div className="flex gap-2 mb-2 pb-2 border-b border-gray-200 justify-around">
                                            <div className="text-center"><div className="text-[9px] text-gray-500">普通</div><div className="font-mono font-bold text-gray-700">{stats.tier1Crops}</div></div>
                                            <div className="text-center"><div className="text-[9px] text-blue-500 font-bold">优选</div><div className="font-mono font-bold text-blue-600">{stats.tier2Crops}</div></div>
                                            <div className="text-center"><div className="text-[9px] text-amber-500 font-bold">传说</div><div className="font-mono font-bold text-amber-600">{stats.tier3Crops}</div></div>
                                        </div>
                                        {/* Item List */}
                                        <div className="space-y-1">
                                            {categorizedItems.AGRI.length > 0 ? categorizedItems.AGRI.map(({id, count}) => (
                                                <div key={id} className="flex justify-between pl-6 pr-2 py-0.5 hover:bg-gray-100 rounded">
                                                    <span className="flex items-center gap-1 text-gray-600">
                                                        <span className="w-1 h-1 bg-green-400 rounded-full"></span>
                                                        {ITEMS[id].name}
                                                    </span>
                                                    <span className="font-mono text-gray-800">{count}</span>
                                                </div>
                                            )) : <div className="text-center text-gray-400 italic py-2">无产出</div>}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. Husbandry Tree */}
                            <div className="border border-gray-300 rounded bg-white overflow-hidden flex-shrink-0">
                                <div 
                                    className="bg-orange-50 p-2 flex items-center justify-between cursor-pointer hover:bg-orange-100 transition-colors"
                                    onClick={() => toggleSection('HUSBANDRY')}
                                >
                                    <div className="flex items-center gap-2 font-bold text-orange-800 text-sm">
                                        {expandedSections['HUSBANDRY'] ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                                        <Egg size={14}/> 畜牧
                                    </div>
                                    <div className="font-mono font-bold text-orange-900">
                                        {categorizedItems.HUSBANDRY.reduce((acc, curr) => acc + curr.count, 0)}
                                    </div>
                                </div>
                                
                                {expandedSections['HUSBANDRY'] && (
                                    <div className="p-2 border-t border-gray-200 bg-gray-50/50 text-xs animate-in slide-in-from-top-1">
                                        <div className="space-y-1">
                                            {categorizedItems.HUSBANDRY.length > 0 ? categorizedItems.HUSBANDRY.map(({id, count}) => (
                                                <div key={id} className="flex justify-between pl-6 pr-2 py-0.5 hover:bg-gray-100 rounded">
                                                    <span className="flex items-center gap-1 text-gray-600">
                                                        <span className="w-1 h-1 bg-orange-400 rounded-full"></span>
                                                        {ITEMS[id].name}
                                                    </span>
                                                    <span className="font-mono text-gray-800">{count}</span>
                                                </div>
                                            )) : <div className="text-center text-gray-400 italic py-2">无产出</div>}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 3. Fishing Tree */}
                            <div className="border border-gray-300 rounded bg-white overflow-hidden flex-shrink-0">
                                <div 
                                    className="bg-blue-50 p-2 flex items-center justify-between cursor-pointer hover:bg-blue-100 transition-colors"
                                    onClick={() => toggleSection('FISH')}
                                >
                                    <div className="flex items-center gap-2 font-bold text-blue-800 text-sm">
                                        {expandedSections['FISH'] ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                                        <Fish size={14}/> 渔业
                                    </div>
                                    <div className="font-mono font-bold text-blue-900">
                                        {categorizedItems.FISH.reduce((acc, curr) => acc + curr.count, 0)}
                                    </div>
                                </div>
                                
                                {expandedSections['FISH'] && (
                                    <div className="p-2 border-t border-gray-200 bg-gray-50/50 text-xs animate-in slide-in-from-top-1">
                                        <div className="space-y-1">
                                            {categorizedItems.FISH.length > 0 ? categorizedItems.FISH.map(({id, count}) => (
                                                <div key={id} className="flex justify-between pl-6 pr-2 py-0.5 hover:bg-gray-100 rounded">
                                                    <span className="flex items-center gap-1 text-gray-600">
                                                        <span className="w-1 h-1 bg-blue-400 rounded-full"></span>
                                                        {ITEMS[id].name}
                                                    </span>
                                                    <span className="font-mono text-gray-800">{count}</span>
                                                </div>
                                            )) : <div className="text-center text-gray-400 italic py-2">无产出</div>}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 4. Mining/Gathering Tree */}
                            <div className="border border-gray-300 rounded bg-white overflow-hidden flex-shrink-0">
                                <div 
                                    className="bg-stone-50 p-2 flex items-center justify-between cursor-pointer hover:bg-stone-100 transition-colors"
                                    onClick={() => toggleSection('MINING')}
                                >
                                    <div className="flex items-center gap-2 font-bold text-stone-700 text-sm">
                                        {expandedSections['MINING'] ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                                        <Mountain size={14}/> 采集
                                    </div>
                                    <div className="font-mono font-bold text-stone-800">
                                        {categorizedItems.MINING.reduce((acc, curr) => acc + curr.count, 0)}
                                    </div>
                                </div>
                                
                                {expandedSections['MINING'] && (
                                    <div className="p-2 border-t border-gray-200 bg-gray-50/50 text-xs animate-in slide-in-from-top-1">
                                        <div className="space-y-1">
                                            {categorizedItems.MINING.length > 0 ? categorizedItems.MINING.map(({id, count}) => (
                                                <div key={id} className="flex justify-between pl-6 pr-2 py-0.5 hover:bg-gray-100 rounded">
                                                    <span className="flex items-center gap-1 text-gray-600">
                                                        <span className="w-1 h-1 bg-stone-400 rounded-full"></span>
                                                        {ITEMS[id].name}
                                                    </span>
                                                    <span className="font-mono text-gray-800">{count}</span>
                                                </div>
                                            )) : <div className="text-center text-gray-400 italic py-2">无产出</div>}
                                        </div>
                                    </div>
                                )}
                            </div>

                        </div>
                    </div>

                    {/* RIGHT COLUMN: Financials & Employee Gossip */}
                    <div className="col-span-3 flex flex-col gap-4 h-full overflow-hidden">
                        
                        {/* 1. FINANCIALS (Moved Top) */}
                        <div className="bg-white border-2 border-black/10 py-3 shadow-sm relative flex-shrink-0">
                            <div className="text-[10px] font-bold uppercase text-gray-400 mb-1 flex items-center gap-1 px-3">
                                <Coins size={10}/> 本季净利
                            </div>
                            <div className={`text-2xl font-mono font-bold text-center ${profit >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {profit >= 0 ? '+' : ''}{profit.toLocaleString()}G
                            </div>
                            <div className="flex flex-col gap-1 mt-2 px-3 border-t border-dashed border-gray-200 pt-2">
                                <div className="flex justify-between text-[10px] text-gray-500">
                                    <span>营收</span>
                                    <span className="font-mono">{stats.tradeRevenue.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-[10px] text-gray-500">
                                    <span>支出</span>
                                    <span className="font-mono">-{stats.tradeExpense.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        {/* 2. EMPLOYEE VOICES (Gossip) - New Section */}
                        <div className="flex-1 flex flex-col overflow-hidden bg-[#f9f9f7] border border-gray-300 p-2 min-h-0">
                            <h3 className="font-bold text-xs mb-2 text-center border-b border-gray-300 pb-1 flex items-center justify-center gap-1 text-gray-600 flex-shrink-0">
                                <MessageSquareQuote size={12}/> 员工心声墙
                            </h3>
                            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-1">
                                {content.employeeVoices && content.employeeVoices.length > 0 ? (
                                    content.employeeVoices.map((voice, idx) => {
                                        // Match worker to get personality if available
                                        const worker = workers.find(w => w.name === voice.name);
                                        return (
                                            <div key={idx} className="bg-white p-2 rounded border border-gray-200 shadow-sm">
                                                <div className="flex items-center gap-2 mb-1">
                                                    {/* Simple Avatar Placeholder or Component if available */}
                                                    <div className="w-6 h-6 rounded bg-gray-200 flex items-center justify-center text-[10px]">
                                                        {voice.name[0]}
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="font-bold text-[10px] text-gray-800 truncate">{voice.name}</span>
                                                        <span className="text-[8px] text-gray-400 truncate">{worker?.personality || "匿名"}</span>
                                                    </div>
                                                </div>
                                                <div className="text-[10px] text-gray-600 italic bg-gray-50 p-1.5 rounded relative font-serif-sc">
                                                    <span className="absolute -top-1 left-2 text-gray-300 text-xs">“</span>
                                                    {voice.quote}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="text-center text-[10px] text-gray-400 py-4">
                                        {isLoading ? "正在采访员工..." : "这里空荡荡的..."}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 3. FORECAST */}
                        <div className="flex-shrink-0">
                            <h3 className="font-bold text-xs mb-1 text-center border-b border-black pb-1">下季运势</h3>
                            <div className="bg-yellow-50 p-3 border border-yellow-200 text-xs text-yellow-800 leading-relaxed rounded relative mt-1 text-center font-serif-sc">
                                {isLoading ? "..." : content.luckyTip}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
