
import React, { useState } from 'react';
import { CellData, VisibilityState, GamePhase, CellType, ItemType, ResourceState, ItemCategory, ZoneData, WorkerData, EnvironmentState, WeatherType, SeasonType } from '../../types';
import { BUILDINGS, ITEMS, TERRAINS } from '../../data/gameData';
import { TRAITS } from '../../data/traits';
import { BAIT_STATS } from '../../systems/fishingSystem';
import { Coins, Maximize, Map, Trash2, Info, Users, UserPlus, MinusCircle, Sprout, Pickaxe, Eye, ChevronRight, ChevronLeft, Lock, PlusCircle, Settings, Recycle, Beer, User, Anchor, Clock, Fish, HelpCircle, AlertTriangle, TrendingUp, Flame, CheckCircle } from 'lucide-react';

interface SidebarProps {
  selectedCell: { x: number; y: number } | null;
  selectedCells: { x: number; y: number }[];
  grid: CellData[][];
  zones: ZoneData[];
  gamePhase: GamePhase;
  resources: ResourceState;
  workers: any[];
  candidates?: WorkerData[]; 
  onAssignWorker: (cellId: string) => void;
  onRecruitWorker?: () => void;
  onHireWorker?: (id: string) => void;
  onBuyItem: (item: ItemType, amount: number) => void;
  onSellItem: (item: ItemType, amount: number) => void;
  onExplore?: (x: number, y: number) => void;
  onDemolish: () => void;
  onCreateZone: (name: string, color: string) => void;
  onUpdateZonePolicy: (id: string, policy: any) => void;
  onMergeBuildings: () => void;
  onBuyLand: (x: number, y: number) => void;
  onSetPreferredSeed: (cellId: string, seed: ItemType | undefined) => void;
  playerId: string;
  environment?: EnvironmentState; // New prop for detailed calculation
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    selectedCell, selectedCells, grid, gamePhase, resources, workers, candidates = [], playerId, environment,
    onAssignWorker, onRecruitWorker, onHireWorker, onBuyItem, onSellItem, onExplore, onDemolish,
    onMergeBuildings, onBuyLand, onSetPreferredSeed
}) => {
  const [marketTab, setMarketTab] = useState<'BUY' | 'SELL'>('BUY');
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (isCollapsed) {
      return (
          <div className="w-8 bg-gray-100 border-l border-gray-300 flex flex-col items-center py-4 cursor-pointer hover:bg-gray-200 transition-colors z-30 h-full shadow-md" onClick={() => setIsCollapsed(false)}>
              <Info size={16} className="text-gray-500"/>
              <div className="flex-1"></div>
              <ChevronLeft size={16} className="text-gray-400"/>
          </div>
      );
  }

  const handleSetPreferredSeed = (cellId: string, seed: ItemType | undefined) => {
      onSetPreferredSeed(cellId, seed);
  };

  const calculateGrowthModifiers = (cell: CellData) => {
      if (!environment || !cell.item) return null;
      
      const itemDef = ITEMS[cell.item];
      const weather = environment.currentWeather;
      const season = environment.currentSeason;
      
      const mods: { label: string, val: string, color: string }[] = [];
      let totalMult = 1.0;

      // Base: Fertility
      mods.push({ label: '基础肥力', val: `${(cell.fertility * 100).toFixed(0)}%`, color: 'text-gray-700' });
      totalMult *= cell.fertility;

      // Fertilizer
      if ((cell.fertilizerTurns || 0) > 0) {
          mods.push({ label: '化肥加成', val: '+80%', color: 'text-purple-600' });
          totalMult += 0.8;
      }

      // Weather
      let wMod = 0;
      if (weather === WeatherType.RAIN) wMod = 0.2;
      if (weather === WeatherType.SUNNY) wMod = 0.1;
      if (weather === WeatherType.CLOUDY) wMod = -0.1;
      if (weather === WeatherType.DROUGHT) wMod = -0.3;
      if (weather === WeatherType.SNOW) wMod = -1.0;
      
      if (wMod !== 0) {
          mods.push({ 
              label: `天气修正 (${weather})`, 
              val: wMod > 0 ? `+${wMod*100}%` : `${wMod*100}%`, 
              color: wMod > 0 ? 'text-green-600' : 'text-red-600' 
          });
          totalMult += wMod;
      }

      // Season
      let sMod = 0;
      if (season === SeasonType.SPRING) sMod = 0.1;
      if (season === SeasonType.SUMMER && itemDef.type === ItemType.CORN) sMod = 0.2;
      if (season === SeasonType.AUTUMN && itemDef.type === ItemType.WHEAT) sMod = 0.2;
      if (season === SeasonType.WINTER) sMod = -0.8;

      if (sMod !== 0) {
          mods.push({
              label: `季节修正 (${season})`,
              val: sMod > 0 ? `+${sMod*100}%` : `${sMod*100}%`, 
              color: sMod > 0 ? 'text-green-600' : 'text-amber-600'
          });
          totalMult += sMod;
      }

      return { mods, total: Math.max(0, totalMult) };
  };

  const getFishingCrowding = (x: number, y: number) => {
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const ny = y + dy;
              const nx = x + dx;
              if (grid[ny] && grid[ny][nx] && grid[ny][nx].type === CellType.FISHING_HUT) {
                  count++;
              }
          }
      }
      return count;
  };

  const renderCellDetails = (c: CellData) => {
    // 1. Explore Logic 
    if (c.visibility === VisibilityState.HIDDEN) {
         const neighbors = [{dx:0, dy:1}, {dx:0, dy:-1}, {dx:1, dy:0}, {dx:-1, dy:0}];
         let adjacentToVisible = false;
         for (const n of neighbors) {
             const ny = c.y + n.dy;
             const nx = c.x + n.dx;
             if (grid[ny] && grid[ny][nx] && grid[ny][nx].visibility === VisibilityState.VISIBLE) {
                 adjacentToVisible = true;
                 break;
             }
         }

         return (
            <div className="p-4 space-y-4">
                 <div className="text-sm text-gray-500 italic bg-gray-50 p-4 rounded-lg border border-gray-200 text-center">
                     <div className="font-bold mb-2 text-gray-700">未知区域</div>
                     <p className="text-xs">这片区域被迷雾覆盖。</p>
                 </div>
                 {onExplore && (
                     <button 
                        onClick={() => onExplore(c.x, c.y)} 
                        disabled={resources.stamina < 10 || !adjacentToVisible} 
                        className="w-full py-3 bg-indigo-600 text-white rounded shadow-md text-xs font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                         <Eye size={16} /> 派遣侦查 (消耗 10 体力)
                     </button>
                 )}
                 {!adjacentToVisible && <div className="text-center text-[10px] text-red-400">只能侦查可见区域周边的迷雾。</div>}
            </div>
        );
    }

    // 2. Unowned Land Logic
    if (c.ownerId !== playerId && c.type === CellType.EMPTY) {
         let adjacentToOwned = false;
         const neighbors = [{dx:0, dy:1}, {dx:0, dy:-1}, {dx:1, dy:0}, {dx:-1, dy:0}];
         for (const n of neighbors) {
             const ny = c.y + n.dy;
             const nx = c.x + n.dx;
             if (grid[ny] && grid[ny][nx] && grid[ny][nx].ownerId === playerId) {
                 adjacentToOwned = true;
                 break;
             }
         }

         return (
            <div className="p-6 space-y-6 text-center">
                 <div className="p-4 bg-gray-100 rounded-full mx-auto w-16 h-16 flex items-center justify-center">
                     <Lock size={32} className="text-gray-400"/>
                 </div>
                 <div>
                     <div className="font-bold text-gray-700">未开发土地</div>
                     <div className="text-xs text-gray-500 mt-1">这块土地目前归市政所有。</div>
                 </div>
                 {adjacentToOwned ? (
                     <button 
                        onClick={() => onBuyLand(c.x, c.y)}
                        disabled={resources.gold < 100}
                        className="w-full py-2 bg-[#217346] text-white rounded shadow-sm hover:bg-[#1a5c38] font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                         购买地契 ($100)
                     </button>
                 ) : (
                     <div className="text-xs text-red-500 bg-red-50 p-2 rounded">
                         必须先购买相邻的土地。
                     </div>
                 )}
            </div>
         );
    }

    if (c.type === CellType.MARKET) return <div className="p-4 h-full">{renderMarket()}</div>;
    
    // TAVERN
    if (c.type === CellType.TAVERN) {
        return (
            <div className="p-4 h-full flex flex-col bg-amber-50">
                <div className="flex items-center gap-2 mb-4 text-amber-900 font-bold border-b border-amber-200 pb-2">
                    <Beer size={18}/> 猎头酒馆
                </div>
                <div className="text-xs text-amber-700 mb-4 bg-amber-100 p-2 rounded">
                    每7天刷新3名可雇佣员工。
                </div>
                
                <div className="space-y-3 overflow-y-auto custom-scrollbar flex-1">
                    {candidates.length > 0 ? (
                        candidates.map(candidate => (
                            <div key={candidate.id} className="bg-white p-3 rounded shadow-sm border border-amber-200">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${candidate.gender === '男' ? 'bg-blue-400' : 'bg-pink-400'}`}>
                                            <User size={14}/>
                                        </div>
                                        <div>
                                            <div className="font-bold text-sm text-gray-800">{candidate.name}</div>
                                            <div className="text-[10px] text-gray-500">{candidate.age}岁 · {candidate.personality}</div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-amber-600 text-sm">${candidate.recruitCost}</div>
                                    </div>
                                </div>
                                
                                {candidate.traits && candidate.traits.length > 0 && (
                                    <div className="flex gap-1 flex-wrap mb-3">
                                        {candidate.traits.map(tid => {
                                            const t = TRAITS[tid];
                                            return t ? <span key={tid} className={`text-[9px] px-1.5 py-0.5 rounded border ${t.color}`}>{t.name}</span> : null;
                                        })}
                                    </div>
                                )}

                                <button
                                    onClick={() => onHireWorker && onHireWorker(candidate.id)}
                                    disabled={resources.gold < candidate.recruitCost || resources.population >= resources.maxPopulation}
                                    className="w-full py-1.5 bg-amber-600 text-white rounded text-xs font-bold hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                                >
                                    <UserPlus size={12}/> 雇佣
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="text-center text-gray-400 py-10 italic">
                            暂无求职者。<br/>请等待下周刷新。
                        </div>
                    )}
                </div>
            </div>
        );
    }

    const bDef = BUILDINGS[c.type];
    const terrainName = TERRAINS[c.terrain] ? TERRAINS[c.terrain].name : c.terrain;
    const label = bDef ? bDef.name : (c.item ? ITEMS[c.item].name : (c.type === CellType.EMPTY ? '空地' : c.type));
    const workerAssigned = workers.find(w => w.assignedCellId === c.id);

    return (
        <div className="text-xs space-y-4 p-4">
            {/* Header / Main Info */}
            <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                     <span className="font-bold text-lg text-gray-800">{label}</span>
                     <span className="text-[10px] font-mono text-gray-400 bg-gray-100 px-1 rounded">{c.id}</span>
                </div>
                <div className="text-gray-500 mb-2 flex items-center gap-1">
                     <Map size={12}/> {terrainName} ({c.biome})
                </div>
                {bDef && <div className="text-gray-600 italic border-l-2 border-blue-400 pl-2 my-2 text-[11px]">{bDef.description}</div>}
                
                {c.disasterType && (
                    <div className="bg-red-50 border border-red-200 p-2 rounded text-red-600 mb-2">
                        <div className="font-bold flex items-center gap-1"><Flame size={12} className="animate-bounce"/> 灾害警报: {c.disasterType}</div>
                        <div className="text-[10px]">强度: {c.disasterDurability || 1} (需连续处理)</div>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
                {c.type !== CellType.EMPTY && c.type !== CellType.CAMP && (
                    <button onClick={onDemolish} className="flex-1 py-2 bg-red-50 text-red-600 border border-red-200 rounded hover:bg-red-100 flex items-center justify-center gap-1 font-bold transition-colors">
                        <Trash2 size={14}/> 拆除建筑
                    </button>
                )}
            </div>

            {/* Merge Info */}
            {c.mergeData && (
                <div className="bg-purple-50 p-3 rounded-lg border border-purple-200 text-purple-800 shadow-sm">
                    <div className="font-bold flex items-center gap-2 mb-1"><Maximize size={14}/> 联合建筑群</div>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div>规模: <span className="font-bold">{c.mergeData.width}x{c.mergeData.height}</span></div>
                        <div>效率加成: <span className="font-bold text-purple-600">+{(c.mergeData.width * c.mergeData.height * 2)}%</span></div>
                    </div>
                </div>
            )}

            {/* Worker Panel */}
            {c.type !== CellType.TAVERN && c.type !== CellType.MARKET && (
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 shadow-sm">
                    <div className="flex justify-between items-center mb-3">
                        <span className="font-bold text-gray-700 flex items-center gap-1"><Users size={14}/> 人员分配</span>
                    </div>
                    {workerAssigned ? (
                        <div className="flex justify-between items-center bg-white p-2 rounded border border-gray-200 shadow-sm">
                            <div className="flex flex-col">
                                <span className="font-bold text-blue-700 flex items-center gap-1"><UserPlus size={12}/> {workerAssigned.name}</span>
                                <span className="text-[9px] text-gray-400">正在工作</span>
                            </div>
                            <button onClick={() => onAssignWorker(c.id)} className="text-red-500 hover:bg-red-50 p-1 rounded transition-colors" title="解雇/移除"><MinusCircle size={16}/></button>
                        </div>
                    ) : (
                        <button 
                            onClick={() => onAssignWorker(c.id)}
                            disabled={workers.filter(w => !w.assignedCellId).length === 0}
                            className={`w-full py-2 rounded text-[11px] border flex justify-center items-center gap-2 font-bold transition-all
                                ${workers.filter(w => !w.assignedCellId).length > 0 ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}
                            `}
                        >
                            <PlusCircle size={14}/> 分配空闲员工 ({workers.filter(w => !w.assignedCellId).length})
                        </button>
                    )}
                </div>
            )}

            {/* FISHING HUT INFO */}
            {c.type === CellType.FISHING_HUT && (
                <>
                {/* 1. Status */}
                <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg space-y-2 text-blue-900">
                    <div className="font-bold flex items-center gap-1"><Anchor size={14}/> 捕鱼状态</div>
                    {c.fishingData?.isFishing ? (
                        <>
                            <div className="flex justify-between text-[11px]">
                                <span>使用诱饵:</span>
                                <span className="font-bold">{c.fishingData.activeBait ? ITEMS[c.fishingData.activeBait].name : "未知"}</span>
                            </div>
                            <div className="flex justify-between text-[11px]">
                                <span>预计耗时:</span>
                                <span className="font-mono">{Math.ceil(c.fishingData.catchTimer)} 天</span>
                            </div>
                            <div className="mt-2 w-full bg-blue-200 h-1.5 rounded-full overflow-hidden">
                                <div className="bg-blue-600 h-full animate-pulse w-full"></div>
                            </div>
                        </>
                    ) : (
                         c.fishingData?.caughtItem ? (
                             <div className="flex items-center gap-2 font-bold text-green-600 animate-pulse">
                                 <Fish size={16}/> 收获就绪: {ITEMS[c.fishingData.caughtItem].name}
                             </div>
                         ) : (
                             <div className="text-[10px] text-blue-400 italic">空闲 - 请投放诱饵</div>
                         )
                    )}
                </div>
                
                {/* 2. Hidden Efficiency Data */}
                <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mt-2">
                    <div className="font-bold text-gray-700 flex items-center gap-2 mb-2">
                        <TrendingUp size={14} /> 效率分析 (隐性数据)
                    </div>
                    {(() => {
                        const neighbors = getFishingCrowding(c.x, c.y);
                        return neighbors > 0 ? (
                            <div className="text-[10px] text-red-500 flex gap-1 items-start bg-red-50 p-2 rounded">
                                <AlertTriangle size={12} className="flex-shrink-0 mt-0.5"/>
                                <div>
                                    <span className="font-bold">警告: 水域拥挤</span>
                                    <div>检测到 {neighbors} 个相邻捕鱼屋。效率降低50% (随机停滞)。</div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-[10px] text-green-600 flex gap-1 items-center">
                                <CheckCircle size={12}/> 水域开阔，效率正常。
                            </div>
                        )
                    })()}
                    
                    <div className="mt-2 pt-2 border-t border-gray-100">
                        <div className="text-[10px] text-gray-500 mb-1 font-bold">诱饵手册:</div>
                        <div className="grid grid-cols-3 gap-1 text-[9px] text-center">
                            {Object.entries(BAIT_STATS).map(([bid, stat]) => (
                                <div key={bid} className="bg-gray-50 p-1 rounded border border-gray-100">
                                    <div className="font-bold text-gray-700">{ITEMS[bid].name}</div>
                                    <div className="text-gray-400">{stat.duration}天</div>
                                    {/* Show highest prob catch */}
                                    <div className="text-blue-500 truncate">
                                        {ITEMS[Object.entries(stat.catchRates).sort((a,b)=>b[1]-a[1])[0][0]]?.name || '垃圾'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* 3. Preferences */}
                {workerAssigned && (
                     <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mt-2">
                         <div className="font-bold text-gray-700 flex items-center gap-2 mb-2">
                             <Settings size={14} /> 诱饵策略
                         </div>
                         <div className="grid grid-cols-2 gap-1">
                             {[ItemType.DOUGH_BAIT, ItemType.WORM_BAIT, ItemType.STINKY_BAIT].map(bait => (
                                 <button
                                    key={bait}
                                    onClick={() => handleSetPreferredSeed(c.id, bait)}
                                    className={`p-1.5 text-xs border rounded transition-colors ${c.preferredSeed === bait ? 'bg-blue-100 border-blue-500 text-blue-800 font-bold' : 'hover:bg-gray-50 text-gray-600'}`}
                                 >
                                     {ITEMS[bait].name}
                                 </button>
                             ))}
                             <button
                                onClick={() => handleSetPreferredSeed(c.id, undefined)}
                                className={`p-1.5 text-xs border rounded transition-colors ${!c.preferredSeed ? 'bg-gray-200 border-gray-400 text-gray-800 font-bold' : 'hover:bg-gray-50 text-gray-600'}`}
                             >
                                 自动选择
                             </button>
                         </div>
                     </div>
                )}
                </>
            )}


            {/* Farm/Stats Details with breakdown */}
             {c.type === CellType.FARM && (
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg space-y-2 text-emerald-900">
                    <div className="font-bold flex items-center gap-1"><Sprout size={14}/> 耕作状态</div>
                    
                    {/* Simplified View */}
                    <div className="flex justify-between text-[11px]">
                         <span>水分:</span>
                         <span className={c.isWatered ? "text-blue-600 font-bold" : "text-gray-500"}>{c.isWatered ? "湿润" : "干燥"}</span>
                    </div>

                    {/* Detailed Growth Breakdown */}
                    {c.item && environment && (
                        <div className="bg-white/50 p-2 rounded mt-2 text-[10px]">
                            <div className="font-bold text-gray-600 mb-1 border-b border-gray-200 pb-1">生长效率分析:</div>
                            {(() => {
                                const details = calculateGrowthModifiers(c);
                                if (!details) return null;
                                return (
                                    <>
                                        {details.mods.map((mod, idx) => (
                                            <div key={idx} className="flex justify-between">
                                                <span className="text-gray-500">{mod.label}</span>
                                                <span className={`font-mono font-bold ${mod.color}`}>{mod.val}</span>
                                            </div>
                                        ))}
                                        <div className="flex justify-between border-t border-gray-200 mt-1 pt-1">
                                            <span className="font-bold text-gray-700">总速率</span>
                                            <span className="font-mono font-bold text-emerald-700">{(details.total * 100).toFixed(0)}%</span>
                                        </div>
                                        {/* Estimate */}
                                        <div className="text-[9px] text-gray-400 mt-1 text-right">
                                            预计还需 {Math.ceil((100 - c.growth) / ((100 / (ITEMS[c.item].daysToGrow || 1)) * details.total))} 天成熟
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    )}

                    {c.item && !environment && (
                         <div className="mt-2 pt-2 border-t border-emerald-200">
                              <div className="font-bold text-emerald-800 mb-1">{ITEMS[c.item].name}</div>
                              <div className="w-full bg-emerald-200 h-2 rounded-full overflow-hidden">
                                  <div className="bg-emerald-600 h-full transition-all" style={{width: `${c.growth}%`}}></div>
                              </div>
                              <div className="text-right text-[10px] mt-0.5">{Math.floor(c.growth)}% 生长</div>
                         </div>
                    )}
                </div>
            )}
            
            {/* Preferences for Farm (Existing) */}
            {workerAssigned && c.type === CellType.FARM && (
                 <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mt-2">
                     <div className="font-bold text-gray-700 flex items-center gap-2 mb-2">
                         <Settings size={14} /> 生产计划
                     </div>
                     <div className="grid grid-cols-2 gap-1">
                         {[ItemType.WHEAT_SEED, ItemType.CORN_SEED, ItemType.CARROT_SEED].map(seed => (
                             <button
                                key={seed}
                                onClick={() => handleSetPreferredSeed(c.id, seed)}
                                className={`p-1.5 text-xs border rounded transition-colors ${c.preferredSeed === seed ? 'bg-green-100 border-green-500 text-green-800 font-bold' : 'hover:bg-gray-50 text-gray-600'}`}
                             >
                                 {ITEMS[seed].name}
                             </button>
                         ))}
                         <button
                            onClick={() => handleSetPreferredSeed(c.id, undefined)}
                            className={`p-1.5 text-xs border rounded transition-colors ${!c.preferredSeed ? 'bg-gray-200 border-gray-400 text-gray-800 font-bold' : 'hover:bg-gray-50 text-gray-600'}`}
                         >
                             自动选择
                         </button>
                     </div>
                 </div>
            )}

             {/* Resource Node */}
             {c.type === CellType.EMPTY && c.resourceAmount > 0 && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-amber-800 font-bold flex items-center gap-2"><Pickaxe size={14}/> 资源储量</span>
                        <span className="font-mono font-bold text-amber-900 text-lg">{c.resourceAmount}</span>
                    </div>
                    <div className="text-[10px] text-amber-700">派遣员工或使用采集工具进行开采。</div>
                </div>
            )}
        </div>
    );
  };
  
  const renderMarket = () => {
      // ... existing renderMarket code ...
      // Need to include existing renderMarket logic for minimal friction
      const buyableItems = Object.values(ITEMS).filter(i => (i.category === ItemCategory.SEED || i.category === ItemCategory.ANIMAL || i.category === ItemCategory.CONSUMABLE || i.category === ItemCategory.MATERIAL || i.category === ItemCategory.BAIT) && i.buyPrice < 999);
      const sellableInventory = Object.entries(resources.inventory).filter(([k, v]) => (v as number) > 0);

      return (
          <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gray-100 p-2 font-bold text-gray-700 text-sm flex items-center gap-2">
                  <Coins size={16} /> 交易市场
              </div>
              <div className="flex border-b border-gray-200">
                  <button onClick={() => setMarketTab('BUY')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'BUY' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}>买入</button>
                  <button onClick={() => setMarketTab('SELL')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'SELL' ? 'bg-green-50 text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:bg-gray-50'}`}>卖出</button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {marketTab === 'BUY' ? (
                      buyableItems.map(item => (
                          <div key={item.type} className="flex justify-between items-center p-2 border border-gray-200 rounded hover:border-blue-300 transition-all bg-white shadow-sm">
                              <div>
                                  <div className="font-bold text-xs">{item.name}</div>
                                  <div className="text-[10px] text-gray-500 line-clamp-1">{item.description}</div>
                              </div>
                              <button 
                                onClick={() => onBuyItem(item.type, 1)}
                                disabled={resources.gold < item.buyPrice || resources.storageUsed >= resources.storageCapacity}
                                className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50 flex flex-col items-center min-w-[60px]"
                              >
                                  <span>买入</span>
                                  <span className="text-[9px] opacity-80">${item.buyPrice}</span>
                              </button>
                          </div>
                      ))
                  ) : (
                      sellableInventory.length > 0 ? (
                        sellableInventory.map(([key, count]) => {
                            const item = ITEMS[key as ItemType];
                            return (
                                <div key={key} className="flex justify-between items-center p-2 border border-gray-200 rounded hover:border-green-300 transition-all bg-white shadow-sm">
                                    <div>
                                        <div className="font-bold text-xs">{item.name}</div>
                                        <div className="text-[10px] text-gray-500">库存: {count}</div>
                                    </div>
                                    <button 
                                        onClick={() => onSellItem(key as ItemType, 1)}
                                        className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex flex-col items-center min-w-[60px]"
                                    >
                                        <span>卖出</span>
                                        <span className="text-[9px] opacity-80">+${item.sellPrice}</span>
                                    </button>
                                </div>
                            );
                        })
                      ) : <div className="text-center text-xs text-gray-400 py-4">无物品可卖</div>
                  )}
              </div>
          </div>
      );
  };

  const renderMultiSelectActions = () => {
      // ... (Existing logic) ...
      return (
          <div className="p-4 space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg shadow-sm">
                  <div className="font-bold text-blue-800 text-sm mb-2 flex items-center gap-2"><Maximize size={16}/> 批量操作</div>
                  <div className="text-xs text-blue-600 mb-3 font-semibold">已选中 {selectedCells.length} 个地块</div>
                  
                  <button 
                    onClick={onDemolish}
                    className="w-full py-2 bg-red-100 text-red-600 border border-red-200 rounded text-xs hover:bg-red-200 flex items-center justify-center gap-2 mb-2 font-bold transition-colors"
                  >
                      <Trash2 size={14}/> 批量拆除 (返还50%)
                  </button>

                  {selectedCells.length > 1 && (
                      <button
                        onClick={onMergeBuildings}
                        className="w-full py-2 bg-purple-100 text-purple-600 border border-purple-200 rounded text-xs hover:bg-purple-200 flex items-center justify-center gap-2 mb-2 font-bold transition-colors"
                      >
                          <Maximize size={14}/> 合并建筑 (效率+2%/格)
                      </button>
                  )}
              </div>
          </div>
      );
  };

  return (
    <div className="w-[320px] bg-white border-l border-gray-300 flex flex-col shadow-xl z-30 h-full transition-all duration-300">
      {/* Title */}
      <div className="p-2 bg-[#f3f2f1] border-b border-gray-300 font-bold text-gray-700 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2"><Info size={16} className="text-[#217346]"/> 检查器</div>
          <button onClick={() => setIsCollapsed(true)} className="hover:bg-gray-200 p-1 rounded"><ChevronRight size={16} /></button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col custom-scrollbar bg-white">
        {selectedCells.length > 1 ? renderMultiSelectActions() : (
            selectedCell ? renderCellDetails(grid[selectedCell.y][selectedCell.x]) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 p-6 text-center space-y-4">
                    <div className="p-4 bg-gray-50 rounded-full border border-gray-100">
                        <Pickaxe size={32} className="opacity-20"/>
                    </div>
                    <div>
                        <div className="font-bold text-sm mb-1 text-gray-600">无选择</div>
                        <div className="text-xs">选择一个单元格以查看属性。</div>
                    </div>
                </div>
            )
        )}
      </div>
    </div>
  );
};
