
import React, { useState } from 'react';
import { CellData, VisibilityState, GamePhase, CellType, DiscoveryType, ItemType, ResourceState, ItemCategory } from '../../types';
import { BUILDINGS, ITEMS, TERRAINS } from '../../data/gameData';
import { Coins, Package, Sprout, Database, Pickaxe, Info, Users, Briefcase, PlusCircle, MinusCircle, UserPlus, Eye, Battery } from 'lucide-react';
import { getPotentialDrops } from '../../systems/farmingSystem';

interface SidebarProps {
  selectedCell: { x: number; y: number } | null;
  grid: CellData[][];
  gamePhase: GamePhase;
  resources: ResourceState;
  workers: any[];
  logs: any[];
  tickCount: number;
  onAssignWorker: (cellId: string) => void;
  onRecruitWorker?: () => void;
  onBuyItem: (item: ItemType, amount: number) => void;
  onSellItem: (item: ItemType, amount: number) => void;
  onExplore?: (x: number, y: number) => void; // New prop
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    selectedCell, grid, gamePhase, resources, workers, logs, tickCount, onAssignWorker, onRecruitWorker, onBuyItem, onSellItem, onExplore 
}) => {
  const [marketTab, setMarketTab] = useState<'BUY' | 'SELL'>('BUY');

  const checkAdjacency = (x: number, y: number): boolean => {
      const neighbors = [
          { dx: 0, dy: -1 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 1, dy: 0 }
      ];
      for (const n of neighbors) {
          const nx = x + n.dx;
          const ny = y + n.dy;
          if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length) {
              if (grid[ny][nx].visibility === VisibilityState.VISIBLE) return true;
          }
      }
      return false;
  };

  const renderMarket = () => {
      // Filter items for buying/selling
      const buyableItems = Object.values(ITEMS).filter(i => (i.category === ItemCategory.SEED || i.category === ItemCategory.ANIMAL || i.category === ItemCategory.CONSUMABLE || i.category === ItemCategory.MATERIAL) && i.buyPrice < 999);
      const sellableInventory = Object.entries(resources.inventory).filter(([k, v]) => (v as number) > 0);

      return (
          <div className="flex flex-col h-full bg-white">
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
                                  <div className="text-[10px] text-gray-500">{item.description}</div>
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

  const renderCellDetails = (c: CellData) => {
    if (c.visibility === VisibilityState.HIDDEN && gamePhase !== GamePhase.SPAWN_SELECTION) {
        // Check if adjacent to explore
        const canExplore = checkAdjacency(c.x, c.y);

        return (
            <div className="p-4 space-y-4">
                 <div className="text-xs text-gray-400 italic bg-gray-50 p-2 rounded border border-gray-200">
                     <div className="font-bold mb-1">未知区域</div>
                     此地块被迷雾覆盖，未连接到公司网络。
                 </div>
                 {canExplore && onExplore && (
                     <button 
                        onClick={() => onExplore(c.x, c.y)}
                        disabled={resources.stamina < 10}
                        className="w-full py-2 bg-indigo-600 text-white rounded text-xs flex items-center justify-center gap-2 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                         <Eye size={14} /> 派遣侦查 (消耗 10 体力)
                     </button>
                 )}
            </div>
        );
    }

    if (c.type === CellType.MARKET) {
        return renderMarket();
    }

    const bDef = BUILDINGS[c.type];
    const iDef = c.item ? ITEMS[c.item] : null;
    const terrainName = TERRAINS[c.terrain] ? TERRAINS[c.terrain].name : c.terrain;
    const label = BUILDINGS[c.type] ? BUILDINGS[c.type].name : (c.item ? ITEMS[c.item].name : (c.type === CellType.EMPTY ? '空地' : c.type));

    const potentialDrops = getPotentialDrops(c);
    const workerAssigned = workers.find(w => w.assignedCellId === c.id);

    return (
        <div className="text-xs space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2 text-gray-600 border-b border-gray-100 pb-2">
            <span>坐标:</span> <span className="font-mono text-black">{c.id}</span>
            <span>地形:</span> <span className="font-mono text-black">{terrainName}</span>
            <span>类型:</span> <span className="font-bold text-black">{label}</span>
            </div>

            {/* HR / Worker Assignment Panel */}
            <div className="bg-gray-100 p-2 rounded border border-gray-300">
                <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-gray-700 flex items-center gap-1"><Users size={12}/> 人员分配</span>
                </div>
                {workerAssigned ? (
                     <div className="flex justify-between items-center bg-white p-2 rounded border border-gray-200">
                         <div className="flex flex-col">
                             <span className="font-bold text-blue-700">{workerAssigned.name} ({workerAssigned.id})</span>
                             <span className="text-[9px] text-gray-500">正在工作</span>
                         </div>
                         <button 
                            onClick={() => onAssignWorker(c.id)}
                            className="text-red-600 hover:bg-red-50 p-1 rounded" title="撤回员工"
                         >
                             <MinusCircle size={16}/>
                         </button>
                     </div>
                ) : (
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-400 italic">当前无人值守</span>
                        <button 
                            onClick={() => onAssignWorker(c.id)}
                            disabled={workers.filter(w => !w.assignedCellId).length === 0}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] border
                                ${workers.filter(w => !w.assignedCellId).length > 0 
                                    ? 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700' 
                                    : 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed'}
                            `}
                        >
                            <PlusCircle size={10}/> 分配员工
                        </button>
                    </div>
                )}
                {/* Automation Hint */}
                <div className="mt-2 text-[9px] text-gray-500 border-t border-gray-200 pt-1">
                    {c.type === CellType.FARM && "自动化: 浇水 (未收获时)"}
                    {c.type === CellType.BARN && "自动化: 喂食 (消耗饲料)"}
                    {(c.type === CellType.EMPTY && c.resourceAmount > 0) && "自动化: 每日采集资源"}
                    {!(c.type === CellType.FARM || c.type === CellType.BARN || (c.type === CellType.EMPTY && c.resourceAmount > 0)) && "该区域无法执行自动化工作。"}
                </div>
            </div>

            {/* Terrain Metadata Stats */}
            <div className="grid grid-cols-2 gap-2 bg-gray-50 p-2 rounded border border-gray-100">
                 <div className="flex flex-col">
                     <span className="text-[10px] text-gray-400 flex items-center gap-1"><Sprout size={10}/> 肥力</span>
                     <span className={`font-mono font-bold ${c.fertility > 1 ? 'text-green-600' : (c.fertility < 1 ? 'text-amber-600' : 'text-gray-700')}`}>
                         {(c.fertility * 100).toFixed(0)}%
                     </span>
                 </div>
                 <div className="flex flex-col">
                     <span className="text-[10px] text-gray-400 flex items-center gap-1"><Database size={10}/> 丰富度</span>
                     <span className={`font-mono font-bold ${c.resourceValue > 100 ? 'text-purple-600' : 'text-gray-700'}`}>
                         {c.resourceValue}
                     </span>
                 </div>
            </div>

            {/* Resource Info for Empty/Nature Cells */}
            {c.type === CellType.EMPTY && c.resourceAmount > 0 && (
                <div className="bg-amber-50 border border-amber-200 p-2 rounded space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-amber-800 font-bold flex items-center gap-1"><Pickaxe size={12}/> 可采集资源</span>
                        <span className="font-mono font-bold text-amber-900">{c.resourceAmount}</span>
                    </div>
                    {potentialDrops.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                            {potentialDrops.map(drop => (
                                <div key={drop.item} className="bg-white px-2 py-0.5 rounded border border-amber-100 text-[10px] text-gray-600 flex items-center gap-1" title={`概率: ${drop.chance}`}>
                                    <span>{ITEMS[drop.item].name}</span>
                                    <span className="text-[9px] text-gray-400">({drop.chance})</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
            
            {c.type === CellType.EMPTY && c.resourceAmount <= 0 && (
                 <div className="text-gray-400 italic text-[10px] flex items-center gap-1"><Info size={10}/> 此地块资源枯竭</div>
            )}

            {/* Farm Specifics */}
            {c.type === CellType.FARM && (
                <div className="text-[10px] text-gray-500">
                    <div>化肥时效: {(c.fertilizerTurns || 0) > 0 ? <span className="text-purple-600 font-bold">{c.fertilizerTurns} 天</span> : "无"}</div>
                </div>
            )}

            {/* Animal/Crop Info */}
            {iDef && (
            <div className="bg-gray-50 p-2 rounded">
                <div className="font-bold mb-1">{iDef.name}</div>
                {iDef.isAnimal && (
                    <>
                        <div className="flex justify-between text-gray-500 mb-1">
                            <span>消耗饲料:</span>
                            <span>{iDef.feedConsumption}/天</span>
                        </div>
                        <div className="flex justify-between text-gray-500 mb-1">
                            <span>心情:</span>
                            <span className={(c.happiness || 0) > 80 ? 'text-green-600' : 'text-gray-600'}>{Math.round(c.happiness || 0)}</span>
                        </div>
                    </>
                )}
                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                <div className="bg-green-500 h-full" style={{ width: `${c.growth}%` }}></div>
                </div>
                <div className="text-right mt-1 text-[10px] text-gray-500">成长进度: {Math.floor(c.growth)}%</div>
            </div>
            )}
            
            {c.productReady && c.item && (
                <div className="bg-green-50 p-2 rounded border border-green-200 text-green-700 font-bold flex items-center gap-2">
                    <Package size={14} />
                    <span>产出就绪 ({c.productCount}个)</span>
                </div>
            )}
        </div>
    );
  };

  return (
    <div className="w-80 bg-white border-l border-gray-300 flex flex-col shadow-xl z-30">
      <div className="flex-1 overflow-y-auto flex flex-col">
        {selectedCell ? (
             (() => {
                 const c = grid[selectedCell.y][selectedCell.x];
                 return renderCellDetails(c);
             })()
        ) : (
             <div className="p-4 text-xs text-gray-400 italic">在左侧网格中选择一个单元格以查看详情。</div>
        )}
      </div>

      {/* Stats Summary Panel */}
      <div className="p-4 bg-gray-50 border-t border-b border-gray-200">
           <div className="text-xs font-bold text-gray-500 mb-2 flex justify-between items-center">
               <span>公司概况</span>
               {onRecruitWorker && (
                   <button 
                    onClick={onRecruitWorker}
                    title="招募新员工 ($100)"
                    disabled={resources.gold < 100 || resources.population >= resources.maxPopulation}
                    className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded flex items-center gap-1 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                   >
                       <UserPlus size={10}/> 招聘
                   </button>
               )}
           </div>
           
           {/* Stamina Bar */}
           <div className="mb-2 bg-white border border-gray-200 rounded p-1">
               <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                   <span className="flex items-center gap-1"><Battery size={10} /> 体力</span>
                   <span>{resources.stamina}/{resources.maxStamina}</span>
               </div>
               <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                   <div 
                        className={`h-full transition-all ${resources.stamina < 20 ? 'bg-red-500' : 'bg-green-500'}`} 
                        style={{ width: `${(resources.stamina / resources.maxStamina) * 100}%` }}
                   ></div>
               </div>
           </div>

           <div className="grid grid-cols-3 gap-2">
               <div className="bg-white border border-gray-200 p-2 rounded flex flex-col items-center">
                   <span className="text-lg font-bold text-black">{resources.gold}</span>
                   <span className="text-[9px] text-gray-500">流动资金</span>
               </div>
               <div className="bg-white border border-gray-200 p-2 rounded flex flex-col items-center">
                   <span className={`text-lg font-bold ${resources.storageUsed >= resources.storageCapacity ? 'text-red-600' : 'text-green-600'}`}>
                       {resources.storageUsed}/{resources.storageCapacity}
                   </span>
                   <span className="text-[9px] text-gray-500">仓储占用</span>
               </div>
               <div className="bg-white border border-gray-200 p-2 rounded flex flex-col items-center">
                   <span className={`text-lg font-bold ${resources.population >= resources.maxPopulation ? 'text-orange-600' : 'text-blue-600'}`}>
                       {resources.population}/{resources.maxPopulation}
                   </span>
                   <span className="text-[9px] text-gray-500">在职员工</span>
               </div>
           </div>
           <div className="mt-2 text-[9px] text-gray-400 flex justify-between">
               <span>满意度: {resources.satisfaction}%</span>
               <span>每日消耗: {resources.population} 食物</span>
           </div>
      </div>

      {/* Logs */}
      <div className="h-48 flex flex-col border-t border-gray-300 bg-white">
        <div className="p-2 bg-gray-100 border-b border-gray-200 text-xs font-bold text-gray-500 flex justify-between">
          <span>系统日志</span>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-[11px]">
          {logs.map((log) => (
            <div key={log.id} className="text-gray-600 truncate flex hover:bg-gray-50">
              <span className="text-gray-400 mr-2 flex-shrink-0">[{log.timestamp}]</span>
              <span className="truncate" title={log.message}>{log.message}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#f3f2f1] border-t border-gray-300 px-2 py-1 text-[10px] text-gray-500 flex justify-between">
        <span>{gamePhase === GamePhase.PLAYING ? "运行中" : "就绪"}</span>
        <span>Tick: {tickCount}</span>
      </div>
    </div>
  );
};
