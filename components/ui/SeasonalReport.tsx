
import React, { useEffect, useState } from 'react';
import { X, Stamp, Feather, TrendingUp, TrendingDown, Sun, Cloud, CloudRain, Snowflake } from 'lucide-react';
import { SeasonType, WeatherType } from '../../types';
import { generateNewspaperContent } from '../../services/geminiService';
import { getSeasonName, getWeatherName } from '../../systems/environmentSystem';

interface SeasonalReportProps {
    season: SeasonType;
    nextSeason: SeasonType;
    day: number;
    profit: number;
    totalGold: number;
    onClose: () => void;
    aiProvider: any;
    reportData?: { headline: string, gossip: string, luckyTip: string }; // Optional pre-fetched data
}

export const SeasonalReport: React.FC<SeasonalReportProps> = ({ season, nextSeason, day, profit, totalGold, onClose, aiProvider, reportData }) => {
    const [content, setContent] = useState(reportData || {
        headline: "正在排版中...",
        gossip: "记者正在前线采访...",
        luckyTip: "正在夜观天象..."
    });
    const [isLoading, setIsLoading] = useState(!reportData);

    useEffect(() => {
        if (!reportData) {
            const fetchContent = async () => {
                const data = await generateNewspaperContent(season, day, profit, aiProvider);
                setContent(data);
                setIsLoading(false);
            };
            fetchContent();
        }
    }, [reportData, season, day, profit, aiProvider]);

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
            <div className="relative w-[700px] h-[550px] bg-[#fdfbf7] shadow-2xl transform rotate-1 rounded-sm overflow-hidden flex flex-col font-serif-sc border border-[#e3dcd0]">
                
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
                <div className="border-b-2 border-black/80 m-6 mb-2 pb-2 flex justify-between items-end relative z-10">
                    <div className="flex flex-col">
                        <h1 className="text-5xl font-calligraphy text-black tracking-widest leading-none mb-2">摸鱼日报</h1>
                        <div className="text-[10px] text-gray-500 uppercase tracking-[0.3em] font-sans">Fish Toucher Daily · Internal Use Only</div>
                    </div>
                    <div className="text-right flex flex-col items-end">
                        <div className="font-bold text-lg">{getSeasonName(season)}季刊</div>
                        <div className="text-xs text-gray-500 font-mono">第 {Math.ceil(day / 10)} 期</div>
                    </div>
                </div>

                {/* Main Grid */}
                <div className="flex-1 px-6 pb-6 grid grid-cols-3 gap-4 relative z-10">
                    
                    {/* LEFT COLUMN (2/3) */}
                    <div className="col-span-2 flex flex-col gap-4">
                        
                        {/* HEADLINE */}
                        <div className="border-b border-black/20 pb-4">
                            <h2 className="text-2xl font-bold text-gray-900 leading-snug mb-2 font-serif-sc">
                                {isLoading ? <span className="animate-pulse bg-gray-200 text-transparent rounded">Loading Headline...</span> : content.headline}
                            </h2>
                            <p className="text-xs text-gray-500 italic">
                                —— 本报特约 AI 评论员
                            </p>
                        </div>

                        {/* GOSSIP */}
                        <div className="flex-1 bg-[#f4f1ea] p-4 border border-gray-300 relative">
                            <div className="absolute -top-2 left-2 bg-black text-white text-[10px] px-2 py-0.5 font-bold uppercase">Office Gossip</div>
                            <h3 className="font-bold text-sm mb-2 flex items-center gap-2"><Feather size={14}/> 茶水间传闻</h3>
                            <p className="text-sm text-gray-700 leading-relaxed font-serif-sc">
                                {isLoading ? "正在偷听..." : content.gossip}
                            </p>
                        </div>

                        {/* FOOTER QUOTE */}
                        <div className="border-t border-black/10 pt-2 text-center">
                            <p className="text-xs text-gray-400 italic font-serif-sc">
                                “工作再忙，也要记得给老板画饼。” —— 摸鱼守则第 101 条
                            </p>
                        </div>
                    </div>

                    {/* RIGHT COLUMN (1/3) */}
                    <div className="col-span-1 flex flex-col gap-4 border-l border-black/10 pl-4">
                        
                        {/* FINANCIALS */}
                        <div className="bg-white border border-gray-300 p-3 shadow-sm relative overflow-hidden">
                            {/* STAMP */}
                            <div className={`absolute top-8 right-2 w-20 h-20 border-4 ${color} rounded-full flex flex-col items-center justify-center transform rotate-[-20deg] opacity-80 mix-blend-multiply mask-image`}>
                                <div className={`text-2xl font-black ${color} tracking-tighter`}>{grade}</div>
                                <div className={`text-[10px] font-bold ${color} border-t border-current px-1 mt-[-2px]`}>{stamp}</div>
                            </div>

                            <div className="text-[10px] font-bold uppercase text-gray-400 mb-2 border-b border-gray-100 pb-1">KPI Report</div>
                            <div className="space-y-2 mb-4 relative z-10">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-gray-600">本季净利</span>
                                    <span className={`font-mono font-bold ${profit >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {profit >= 0 ? '+' : ''}{profit}G
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-xs text-gray-600">总资产</span>
                                    <span className="font-mono font-bold text-gray-800">{totalGold}G</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-gray-400 justify-center border-t border-gray-100 pt-2">
                                {profit > 0 ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                                <span>{profit > 0 ? "稳中向好" : "需去库存"}</span>
                            </div>
                        </div>

                        {/* FORECAST */}
                        <div className="flex-1 flex flex-col">
                            <div className="border-t-2 border-black mb-1"></div>
                            <div className="border-t border-black mb-2"></div>
                            <h3 className="font-bold text-sm mb-2 text-center">下季运势</h3>
                            
                            <div className="flex flex-col items-center bg-blue-50/50 p-2 rounded border border-blue-100 mb-2">
                                {getSeasonIcon(nextSeason)}
                                <span className="font-bold text-xs mt-1 text-blue-800">{getSeasonName(nextSeason)}</span>
                            </div>

                            <div className="bg-yellow-50 p-2 border border-yellow-200 text-xs text-yellow-800 leading-tight rounded relative">
                                <span className="absolute -top-1.5 -left-1 text-lg">❝</span>
                                {isLoading ? "..." : content.luckyTip}
                                <span className="absolute -bottom-2 -right-1 text-lg leading-none">❞</span>
                            </div>
                        </div>

                        {/* QR Code Placeholder */}
                        <div className="mt-auto flex flex-col items-center opacity-60">
                            <div className="w-16 h-16 bg-gray-200 border border-gray-300 flex items-center justify-center text-[8px] text-gray-500">
                                摸鱼码
                            </div>
                            <span className="text-[8px] mt-1 text-gray-400">扫码加入工会</span>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};
