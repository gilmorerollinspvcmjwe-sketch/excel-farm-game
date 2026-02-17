
import React, { useMemo } from 'react';
import { GameState, CellType, BuildingCategory, RoadLevel } from '../../types';
import { calculateLogistics, LogisticsHub } from '../../systems/logisticsSystem';
import { BUILDINGS } from '../../data/gameData';
import { calculateCombatStats } from '../../systems/rpg/rpgSystem';
import { Truck, Warehouse, MapPin, AlertTriangle, ArrowRight, Activity, Zap, ShieldAlert, Flag, Factory, Move } from 'lucide-react';
import { DynamicIcon } from '../Icons';

interface LogisticsViewProps {
    state: GameState;
    onJumpToCell: (id: string) => void;
}

export const LogisticsView: React.FC<LogisticsViewProps> = ({ state, onJumpToCell }) => {
    
    // Recalculate strictly for visualization (read-only)
    // The game loop does the real calculation, but we want fresh stats here if UI opens
    const logisticsState = useMemo(() => calculateLogistics(state), [state.grid, state.workers]);
    const { grid } = logisticsState;
    
    // Extract Hubs & Producers
    const { hubs, producers } = useMemo(() => {
        const hubs: (LogisticsHub & { name: string })[] = [];
        const producers: { id: string, name: string, type: CellType, logistics: any, efficiency: number, status: string }[] = [];
        
        // Re-construct Hub list from calculateLogistics internal logic implicitly via grid + helper
        // Since we can't access `hubs` directly from the function return (it only returns state),
        // we simulate the extraction or we modify calculateLogistics to return metadata.
        // For now, let's re-use the logic locally to build the view model, matching the system logic.
        
        // Find Hubs in Grid to list them
        const hubCells = grid.flat().filter(c => 
            (c.type === CellType.WAREHOUSE || c.type === CellType.CAMP) && 
            c.ownerId === state.playerId && 
            (!c.mergeData || c.mergeData.isMaster)
        );

        hubCells.forEach(cell => {
             // Re-calc stats for display
             const children = grid.flat().filter(c => c.logistics?.hubId === cell.id);
             const currentLoad = children.reduce((sum, c) => sum + (c.logistics?.lastLoad || 0), 0);
             
             // Base Capacity
             const def = BUILDINGS[cell.type];
             // Simple cap estimate for UI
             const workers = state.workers.filter(w => w.assignedCellId === cell.id);

             // Recalculate attributes using combat stats system logic
             let totalStr = 0;
             let totalAgi = 0;
             let totalInt = 0;

             workers.forEach(w => {
                 const stats = calculateCombatStats(w.rpg || {} as any);
                 totalStr += stats.attributes.str;
                 totalAgi += stats.attributes.agi;
                 totalInt += stats.attributes.int;
             });

             const avgAgi = workers.length > 0 ? totalAgi / workers.length : 0;
             const agiBonus = Math.min(0.5, Math.floor(avgAgi) * 0.01); // Approx system logic: avgAgi * 1%
             const bufferMultiplier = 1.0 + (totalInt * 0.01);

             const baseCap = (def.transportCapacity || 200);
             const workerCap = workers.length * 200 + (totalStr * 50);
             const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
             const totalCapacity = (baseCap + workerCap) * mergeSize;
             const effectiveCapacity = totalCapacity * bufferMultiplier;
             
             const efficiency = totalCapacity > 0 ? Math.min(1.0, effectiveCapacity / (currentLoad || 1)) : 1.0;

             const range = [8, 12, 16][Math.min((cell.level||1), 3) - 1] || 8;

             hubs.push({
                 cellId: cell.id,
                 level: cell.level || 1,
                 range,
                 agiBonus,
                 bufferMultiplier,
                 totalCapacity,
                 effectiveCapacity,
                 currentLoad,
                 efficiency,
                 connectedCells: children.map(c => c.id),
                 name: def.name,
                 totalStr,
                 avgAgi,
                 totalInt
             });
        });
        
        // Find Producers
        grid.forEach(row => row.forEach(cell => {
            const def = BUILDINGS[cell.type];
            if (def && (def.category === BuildingCategory.FOOD || def.category === BuildingCategory.INDUSTRY || def.category === BuildingCategory.RESOURCE)) {
                if (cell.ownerId === state.playerId && (!cell.mergeData || cell.mergeData.isMaster)) {
                    producers.push({
                        id: cell.id,
                        name: def.name,
                        type: cell.type,
                        logistics: cell.logistics,
                        efficiency: cell.logistics?.efficiency ?? 0,
                        status: cell.logistics?.hubId ? 'CONNECTED' : 'DISCONNECTED'
                    });
                }
            }
        }));
        
        return { hubs, producers };
    }, [grid, state.workers, state.playerId]);

    // Network Stats
    const totalCapacity = hubs.reduce((a, b) => a + b.totalCapacity, 0);
    const totalLoad = hubs.reduce((a, b) => a + b.currentLoad, 0);
    const networkHealth = totalCapacity > 0 ? Math.min(100, Math.floor((totalCapacity / (totalLoad || 1)) * 100)) : 0;
    const disconnectedCount = producers.filter(p => p.status === 'DISCONNECTED').length;

    return (
        <div className="flex h-full bg-[#f3f4f6] font-sans overflow-hidden">
            {/* LEFT: Network Overview */}
            <div className="w-80 bg-white border-r border-gray-200 flex flex-col overflow-y-auto custom-scrollbar">
                <div className="p-6 border-b border-gray-100 bg-gray-50">
                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-1">
                        <Truck size={20} className="text-orange-600"/> 物流网络监控
                    </h2>
                    <div className="text-xs text-gray-500">Logistics Network Monitor</div>
                </div>

                <div className="p-4 grid grid-cols-2 gap-4 border-b border-gray-100">
                    <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                        <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">网络负载率</div>
                        <div className={`text-xl font-mono font-bold ${networkHealth < 100 ? 'text-red-500' : 'text-green-600'}`}>
                            {totalLoad > 0 ? Math.floor((totalLoad / totalCapacity) * 100) : 0}%
                        </div>
                        <div className="text-[10px] text-gray-400 mt-1">
                            {Math.floor(totalLoad)} / {Math.floor(totalCapacity)} 单位
                        </div>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                        <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">断连警报</div>
                        <div className={`text-xl font-mono font-bold ${disconnectedCount > 0 ? 'text-red-600 animate-pulse' : 'text-gray-600'}`}>
                            {disconnectedCount}
                        </div>
                        <div className="text-[10px] text-gray-400 mt-1">
                            个设施无法运输
                        </div>
                    </div>
                </div>

                <div className="flex-1 p-4 space-y-4">
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">转运枢纽 (Hubs)</div>
                    {hubs.length === 0 && <div className="text-center text-xs text-gray-400 py-4 italic">暂无物流中心</div>}
                    {hubs.map(hub => {
                        const usagePct = hub.totalCapacity > 0 ? (hub.currentLoad / hub.totalCapacity) * 100 : 100;
                        const isOverloaded = usagePct > 100;
                        return (
                            <div key={hub.cellId} className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:border-orange-300 transition-colors cursor-pointer" onClick={() => onJumpToCell(hub.cellId)}>
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-orange-50 text-orange-600 rounded">
                                            {hub.name.includes("仓库") ? <Warehouse size={14}/> : <Flag size={14}/>}
                                        </div>
                                        <div>
                                            <div className="font-bold text-xs text-gray-800">{hub.name} <span className="text-[9px] bg-gray-100 px-1 rounded text-gray-500 font-normal">Lv.{hub.level}</span></div>
                                            <div className="text-[10px] text-gray-400 font-mono">{hub.cellId}</div>
                                        </div>
                                    </div>
                                    <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${isOverloaded ? 'bg-red-50 text-red-600 border-red-200' : 'bg-green-50 text-green-600 border-green-200'}`}>
                                        {Math.floor(hub.efficiency * 100)}% 效率
                                    </div>
                                </div>
                                <div className="space-y-1 mb-2">
                                    <div className="flex justify-between text-[10px] text-gray-500">
                                        <span>负载: {Math.floor(hub.currentLoad)}</span>
                                        <span>容量: {Math.floor(hub.totalCapacity)}</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                        <div className={`h-full ${isOverloaded ? 'bg-red-500' : 'bg-orange-500'}`} style={{width: `${Math.min(100, usagePct)}%`}}></div>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center bg-gray-50 p-1.5 rounded text-[9px] text-gray-600">
                                    <div className="flex items-center gap-1" title="基础覆盖范围">
                                        <MapPin size={10}/> 范围: {hub.range}
                                    </div>
                                    <div className="flex items-center gap-1" title="敏捷带来的移动消耗减免">
                                        <Move size={10}/> 敏捷加成: <span className="font-bold text-blue-600">{(hub.agiBonus * 100).toFixed(0)}%</span>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* RIGHT: Production Nodes Detail */}
            <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
                <div className="mb-6 flex justify-between items-end">
                    <h3 className="font-bold text-gray-700 text-lg flex items-center gap-2">
                        <Activity size={18}/> 生产节点状态
                    </h3>
                    <div className="text-xs text-gray-400 flex gap-4">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> 正常</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span> 拥堵</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> 断连</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {producers.map(p => {
                        const isConnected = p.status === 'CONNECTED';
                        const dist = p.logistics?.distance || 0;
                        const eff = p.efficiency || 0;
                        const load = p.logistics?.lastLoad || 0;
                        const pathCost = p.logistics?.pathCost || 0;
                        
                        let statusColor = 'border-l-4 border-l-red-500';
                        if (isConnected) {
                            if (eff >= 1.0) statusColor = 'border-l-4 border-l-green-500';
                            else statusColor = 'border-l-4 border-l-orange-400';
                        }

                        return (
                            <div key={p.id} className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${statusColor} hover:shadow-md transition-shadow relative overflow-hidden group`}>
                                {/* Background Icon */}
                                <div className="absolute right-[-10px] bottom-[-10px] opacity-5 transform rotate-12 scale-150">
                                    <DynamicIcon name={BUILDINGS[p.type]?.iconName || 'Box'} size={64}/>
                                </div>

                                <div className="flex justify-between items-start mb-3 relative z-10">
                                    <div>
                                        <div className="font-bold text-sm text-gray-800">{p.name}</div>
                                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">{p.id}</div>
                                    </div>
                                    {isConnected ? (
                                        <div className="text-right">
                                            <div className="text-xs font-bold text-gray-600">{Math.floor(eff * 100)}%</div>
                                            <div className="text-[9px] text-gray-400">运转效率</div>
                                        </div>
                                    ) : (
                                        <div className="bg-red-100 text-red-600 p-1 rounded-full"><ShieldAlert size={16}/></div>
                                    )}
                                </div>

                                <div className="text-xs space-y-2 relative z-10">
                                    <div className="flex justify-between items-center py-1 border-b border-dashed border-gray-100">
                                        <span className="text-gray-500">连接状态</span>
                                        <span className={`font-bold ${isConnected ? 'text-green-600' : 'text-red-500'}`}>
                                            {isConnected ? '已入网' : '路网中断'}
                                        </span>
                                    </div>
                                    {isConnected ? (
                                        <>
                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-500 flex items-center gap-1"><MapPin size={10}/> 路径消耗</span>
                                                <span className="font-mono text-blue-600 font-bold">{pathCost.toFixed(1)}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-500 flex items-center gap-1"><Zap size={10}/> 物流负载</span>
                                                <span className="font-mono">{load}</span>
                                            </div>
                                            <div className="flex justify-between items-center text-[10px] text-gray-400 mt-2">
                                                <span>To: {p.logistics.hubId}</span>
                                                <ArrowRight size={10}/>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="bg-red-50 text-red-700 p-2 rounded text-[10px] mt-2">
                                            <div className="font-bold mb-1 flex items-center gap-1"><AlertTriangle size={10}/> 警告</div>
                                            无法连接至任何仓库。请检查道路连接或距离（需 &lt; 范围）。
                                            <div className="font-bold mt-1">效率惩罚: -50%</div>
                                        </div>
                                    )}
                                </div>
                                
                                <button 
                                    onClick={() => onJumpToCell(p.id)}
                                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white border border-gray-300 rounded p-1 hover:bg-gray-50 text-gray-500"
                                    title="定位"
                                >
                                    <MapPin size={12}/>
                                </button>
                            </div>
                        );
                    })}
                    {producers.length === 0 && (
                        <div className="col-span-3 text-center py-20 text-gray-400">
                            <Factory size={48} className="mx-auto mb-4 opacity-20"/>
                            <p className="text-sm">暂无生产设施。</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
