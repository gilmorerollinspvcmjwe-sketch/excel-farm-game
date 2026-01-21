
import React from 'react';
import { NetworkState, MapOverlay } from '../../types';
import { ChevronLeft, ChevronRight, Plus, Check, Loader2, PieChart, LayoutGrid, ArrowRightLeft, Bot, ZoomIn, ZoomOut, Minus, Map as MapIcon, Layers, Sprout, Pickaxe, Shield, Box } from 'lucide-react';

export type SheetView = 'DASHBOARD' | 'MAP' | 'EXCHANGE' | 'MANAGEMENT';

interface SheetTabsProps {
    activeView: SheetView;
    onViewChange: (view: SheetView) => void;
    networkState: NetworkState;
    playerId?: string;
    onNextDay: () => void;
    zoomLevel: number;
    onZoomChange: (level: number) => void;
    overlayMode: MapOverlay;
    setOverlayMode: (mode: MapOverlay) => void;
}

export const SheetTabs: React.FC<SheetTabsProps> = ({ 
    activeView, onViewChange, networkState, playerId, onNextDay, zoomLevel, onZoomChange, overlayMode, setOverlayMode
}) => {
    // Determine Voting Status
    const votes = networkState.turnState?.votes || [];
    const total = networkState.activePlayers.length || 1; 
    const hasVoted = playerId && votes.includes(playerId);
    const isTimerRunning = !!networkState.turnState?.forceTimerStart;
    
    // Voting Tab Style
    let votingTabClass = "text-gray-500 hover:text-gray-700 hover:bg-gray-100";
    if (networkState.isConnected) {
        if (hasVoted) {
            votingTabClass = "bg-green-100 text-green-700 font-bold border-green-300";
        } else {
            votingTabClass = "bg-amber-100 text-amber-700 font-bold border-amber-300 animate-pulse";
        }
    }

    const renderTab = (view: SheetView, label: string, icon: React.ReactNode, color: string) => (
        <button 
            onClick={() => onViewChange(view)}
            className={`
                px-4 py-1 text-xs rounded-t-md border-t border-x relative top-[1px] font-bold flex items-center gap-2 transition-colors
                ${activeView === view 
                    ? `bg-white border-gray-300 ${color} shadow-sm z-10` 
                    : 'bg-transparent border-transparent text-gray-600 hover:bg-gray-200'
                }
            `}
        >
            {icon}
            {label}
        </button>
    );

    return (
        <div className="h-9 bg-[#f3f2f1] border-t border-gray-300 flex items-center px-2 select-none relative z-50 shadow-[0_-2px_5px_rgba(0,0,0,0.05)]">
            {/* Navigation Arrows (Visual) */}
            <div className="flex items-center text-gray-400 mr-2">
                <button className="hover:text-gray-600 disabled:opacity-30"><ChevronLeft size={14}/></button>
                <button className="hover:text-gray-600 disabled:opacity-30"><ChevronRight size={14}/></button>
            </div>

            {/* Tabs Container */}
            <div className="flex items-end gap-1 h-full pt-1">
                {renderTab('DASHBOARD', 'Sheet1 (报表)', <PieChart size={12} />, 'text-blue-700')}
                {renderTab('MAP', 'Sheet2 (世界)', <LayoutGrid size={12} />, 'text-[#217346]')}
                {renderTab('EXCHANGE', 'Sheet3 (市场)', <ArrowRightLeft size={12} />, 'text-amber-700')}
                
                {/* Multiplayer / Status Tab */}
                {networkState.isConnected && (
                    <button 
                        onClick={onNextDay}
                        className={`
                            px-4 py-1 text-xs rounded-t-md border-t border-x relative top-[1px] flex items-center gap-2 transition-all ml-4
                            ${votingTabClass}
                        `}
                        title="点击结束这一天 / 投票"
                    >
                        {hasVoted ? <Check size={12}/> : (isTimerRunning ? <Loader2 size={12} className="animate-spin"/> : null)}
                        {hasVoted ? "已就绪" : "下一天"} 
                        <span className="font-mono text-[10px] opacity-80">({votes.length}/{total})</span>
                    </button>
                )}

                <button className="p-1 rounded-full hover:bg-gray-300 text-gray-500 ml-1">
                    <Plus size={14}/>
                </button>
            </div>

            {/* Spacer */}
            <div className="flex-1"></div>

            {/* Map Overlay Controls (Moved Here) */}
            {activeView === 'MAP' && (
                <div className="flex gap-1 mr-4 bg-gray-200/50 px-2 py-0.5 rounded-full items-center">
                    <button 
                        onClick={() => setOverlayMode(overlayMode === MapOverlay.NONE ? MapOverlay.NONE : MapOverlay.NONE)} 
                        className={`p-1 rounded hover:bg-white ${overlayMode === MapOverlay.NONE ? 'text-black font-bold bg-white shadow-sm' : 'text-gray-500'}`}
                        title="默认视图"
                    >
                        <MapIcon size={12}/>
                    </button>
                    <button 
                        onClick={() => setOverlayMode(overlayMode === MapOverlay.ELEVATION ? MapOverlay.NONE : MapOverlay.ELEVATION)} 
                        className={`p-1 rounded hover:bg-white ${overlayMode === MapOverlay.ELEVATION ? 'text-purple-600 font-bold bg-white shadow-sm' : 'text-gray-500'}`}
                        title="海拔视图 (2.5D)"
                    >
                        <Box size={12}/>
                    </button>
                    <button 
                        onClick={() => setOverlayMode(overlayMode === MapOverlay.ZONES ? MapOverlay.NONE : MapOverlay.ZONES)} 
                        className={`p-1 rounded hover:bg-white ${overlayMode === MapOverlay.ZONES ? 'text-indigo-600 font-bold bg-white shadow-sm' : 'text-gray-500'}`}
                        title="显示区划"
                    >
                        <Layers size={12}/>
                    </button>
                    <button 
                        onClick={() => setOverlayMode(overlayMode === MapOverlay.FERTILITY ? MapOverlay.NONE : MapOverlay.FERTILITY)} 
                        className={`p-1 rounded hover:bg-white ${overlayMode === MapOverlay.FERTILITY ? 'text-green-600 font-bold bg-white shadow-sm' : 'text-gray-500'}`}
                        title="显示肥力"
                    >
                        <Sprout size={12}/>
                    </button>
                    <button 
                        onClick={() => setOverlayMode(overlayMode === MapOverlay.RICHNESS ? MapOverlay.NONE : MapOverlay.RICHNESS)} 
                        className={`p-1 rounded hover:bg-white ${overlayMode === MapOverlay.RICHNESS ? 'text-amber-600 font-bold bg-white shadow-sm' : 'text-gray-500'}`}
                        title="显示资源"
                    >
                        <Pickaxe size={12}/>
                    </button>
                    <button 
                        onClick={() => setOverlayMode(overlayMode === MapOverlay.OWNERSHIP ? MapOverlay.NONE : MapOverlay.OWNERSHIP)} 
                        className={`p-1 rounded hover:bg-white ${overlayMode === MapOverlay.OWNERSHIP ? 'text-blue-600 font-bold bg-white shadow-sm' : 'text-gray-500'}`}
                        title="显示领地"
                    >
                        <Shield size={12}/>
                    </button>
                </div>
            )}

            {/* Zoom Controls */}
            <div className="flex items-center gap-2 mr-4 bg-gray-200/50 px-2 py-0.5 rounded-full">
                <button 
                    onClick={() => onZoomChange(Math.max(0.5, zoomLevel - 0.1))} 
                    className="p-0.5 hover:bg-gray-300 rounded text-gray-600"
                    title="缩小"
                >
                    <Minus size={12} />
                </button>
                <div className="w-16 h-1 bg-gray-300 rounded-full mx-1 relative flex items-center">
                    <div 
                        className="w-2 h-2 bg-gray-500 rounded-full absolute"
                        style={{ left: `${((zoomLevel - 0.5) / 1.0) * 100}%` }}
                    ></div>
                </div>
                <button 
                    onClick={() => onZoomChange(Math.min(1.5, zoomLevel + 0.1))} 
                    className="p-0.5 hover:bg-gray-300 rounded text-gray-600"
                    title="放大"
                >
                    <Plus size={12} />
                </button>
                <span className="text-[10px] font-mono text-gray-600 min-w-[32px] text-right">
                    {(zoomLevel * 100).toFixed(0)}%
                </span>
            </div>

            {/* Status Info */}
            <div className="flex items-center gap-4 text-gray-500 px-2">
                <div className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider opacity-60">
                    {networkState.isConnected ? '已连接' : '本地模式'}
                </div>
            </div>
        </div>
    );
};
