
import React, { useState, useEffect } from 'react';
import { GamePhase, ItemType, BuildingCategory, CellType, ToolType, ItemCategory } from '../../types';
import { ITEMS } from '../../data/items';
import { BUILDINGS, TECHS } from '../../data/gameData';
import { 
  IconFarm, IconBarn, IconSeed, IconBuild,
  IconHouse, IconWarehouse, IconCompost, IconMarket, IconWell, IconSchool, IconClinic, IconPark,
  IconSawmill, IconWorkshop 
} from '../Icons';
import { Flag, Zap, CheckCircle2, MousePointer2, Hammer, Droplets, Wheat, Sprout, Axe, Lock } from 'lucide-react';

interface RibbonProps {
  gamePhase: GamePhase;
  resources: any;
  unlockedTechs: string[];
  resourceHistory: any[];
  workers: any[];
  maxPopulation: number;
  onPlant: (item: ItemType) => void;
  onHarvest: () => void;
  onBuild: (type: CellType) => void;
  onUnlockTech: (id: string) => void;
  onDevCheat: () => void; // New prop
  hasBase?: boolean;
}

export const Ribbon: React.FC<RibbonProps> = ({ 
    gamePhase, resources, unlockedTechs, resourceHistory, workers, maxPopulation,
    onPlant, onHarvest, onBuild, onUnlockTech, onDevCheat, hasBase = true
}) => {
  const [activeTab, setActiveTab] = useState<'build' | 'tech' | 'assets'>('build');
  const [cheatClickCount, setCheatClickCount] = useState(0);

  // Force Build tab if no base
  useEffect(() => {
    if (!hasBase) setActiveTab('build');
  }, [hasBase]);

  const handleTabClick = (tabId: 'build' | 'tech' | 'assets') => {
      setActiveTab(tabId);
      
      if (tabId === 'build') {
          const newCount = cheatClickCount + 1;
          setCheatClickCount(newCount);
          if (newCount === 3) {
              onDevCheat();
              setCheatClickCount(0);
          }
          // Reset if not clicked quickly enough? Or just keep it simple.
          // Simple is fine.
      } else {
          setCheatClickCount(0);
      }
  };

  const getBuildingIcon = (type: CellType) => {
    switch (type) {
        case CellType.FARM: return <IconFarm />;
        case CellType.BARN: return <IconBarn />;
        case CellType.HOUSE: return <IconHouse />;
        case CellType.WAREHOUSE: return <IconWarehouse />;
        case CellType.COMPOST: return <IconCompost />;
        case CellType.MARKET: return <IconMarket />;
        case CellType.WELL: return <IconWell />;
        case CellType.SCHOOL: return <IconSchool />;
        case CellType.CLINIC: return <IconClinic />;
        case CellType.PARK: return <IconPark />;
        case CellType.SAWMILL: return <IconSawmill />;
        case CellType.WORKSHOP: return <IconWorkshop />;
        case CellType.CAMP: return <Flag size={14} className="text-blue-600" />;
        default: return <IconBuild />;
    }
  };

  const renderContent = () => {
    if (gamePhase === GamePhase.SPAWN_SELECTION) {
        return (
             <div className="flex items-center text-blue-800 bg-blue-50 px-4 py-2 rounded w-full justify-center h-full border border-blue-200 mx-4 my-2">
                <Flag size={20} className="mr-3"/>
                <span className="font-bold text-sm">任务：确认农场位置 (点击可视区域)</span>
             </div>
        );
    }

    switch (activeTab) {
        case 'assets': // Inventory (Assets)
            const groupedInventory: Record<string, {item: ItemType, count: number}[]> = {};
            
            Object.keys(resources.inventory).forEach(key => {
                const itemType = key as ItemType;
                const count = resources.inventory[itemType];
                const def = ITEMS[itemType];
                if (!groupedInventory[def.category]) groupedInventory[def.category] = [];
                groupedInventory[def.category].push({ item: itemType, count });
            });

            // Order categories logic
            const catOrder = [ItemCategory.MATERIAL, ItemCategory.CRAFTED, ItemCategory.FOOD, ItemCategory.CROP, ItemCategory.SEED, ItemCategory.PRODUCT, ItemCategory.ANIMAL, ItemCategory.CONSUMABLE];

            return (
                 <div className="flex space-x-6 px-4 h-full items-center overflow-x-auto">
                     {catOrder.map(cat => {
                         const items = groupedInventory[cat];
                         if (!items || items.length === 0) return null;
                         return (
                             <div key={cat} className="flex flex-col h-full justify-center border-r border-gray-200 pr-4 last:border-0">
                                 <div className="flex space-x-2">
                                     {items.map(entry => (
                                         <div key={entry.item} className="flex flex-col items-center justify-center p-1 rounded w-[60px] bg-white border border-gray-200 shadow-sm">
                                             <span className="font-bold text-lg text-gray-800">{entry.count}</span>
                                             <span className="text-[10px] text-gray-500 truncate w-full text-center">{ITEMS[entry.item].name}</span>
                                         </div>
                                     ))}
                                 </div>
                                 <span className="text-[9px] text-gray-400 text-center mt-1">{cat}</span>
                             </div>
                         )
                     })}
                     {Object.keys(resources.inventory).length === 0 && (
                         <div className="text-gray-400 text-sm italic w-full text-center">暂无资产，请开始采集或生产。</div>
                     )}
                 </div>
            );
            
        case 'build': // Buildings
            const categories = {
                [BuildingCategory.FOOD]: "农业设施",
                [BuildingCategory.RESOURCE]: "资源设施",
                [BuildingCategory.INDUSTRY]: "加工制造", // New
                [BuildingCategory.INFRA]: "住房",
                [BuildingCategory.CIVIC]: "公共设施",
                [BuildingCategory.COMMERCIAL]: "商业"
            };
            
            // Special case for initialization
            if (!hasBase) {
                const campDef = BUILDINGS[CellType.CAMP];
                return (
                    <div className="flex items-center justify-center w-full h-full space-x-4">
                        <div className="text-red-600 font-bold text-sm animate-pulse flex items-center gap-2">
                            <Flag /> 请先建立基地
                        </div>
                        <button 
                            onClick={() => onBuild(CellType.CAMP)}
                            className="flex flex-col items-center justify-center p-2 rounded h-[70px] w-[80px] text-center bg-blue-50 border-2 border-blue-500 hover:bg-blue-100 shadow-md"
                        >
                            <div className="mb-1">{getBuildingIcon(CellType.CAMP)}</div>
                            <span className="text-[10px] font-bold text-blue-900">{campDef.name}</span>
                        </button>
                        <div className="text-xs text-gray-400 max-w-xs">
                             选址说明：请选择一块平原进行建设。这也将作为你的初始出生点。
                        </div>
                    </div>
                );
            }

            return (
                 <div className="flex space-x-6 px-4 h-full items-center overflow-x-auto">
                    {Object.keys(categories).map(cat => (
                        <div key={cat} className="flex flex-col h-full justify-center border-r border-gray-200 pr-4">
                            <div className="flex space-x-1">
                              {Object.values(BUILDINGS).filter(d => d.type !== CellType.CAMP && d.category === cat).map((def) => {
                                  const isLocked = def.requiredTech && !unlockedTechs.includes(def.requiredTech);
                                  return (
                                      <button 
                                          key={def.type}
                                          disabled={isLocked}
                                          onClick={() => onBuild(def.type)} 
                                          className={`flex flex-col items-center justify-center p-1 rounded h-[60px] w-[50px] text-center transition-all border border-transparent
                                              ${isLocked ? 'opacity-40 grayscale' : 'hover:bg-white hover:shadow-sm'}
                                          `}
                                          title={isLocked ? `未解锁` : `${def.description}\n造价: ${def.cost.gold}金币`}
                                      >
                                          <div className="mb-1">{getBuildingIcon(def.type)}</div>
                                          <span className="text-[9px] leading-tight text-gray-700 truncate w-full">{def.name}</span>
                                      </button>
                                  );
                              })}
                            </div>
                            <span className="text-[9px] text-gray-400 text-center mt-1">{categories[cat as BuildingCategory]}</span>
                        </div>
                    ))}
                 </div>
            );
        case 'tech': // Tech
            if (!hasBase) return <div className="flex items-center justify-center w-full h-full text-gray-400 italic">请先建立基地以解锁科技树。</div>;
            return (
                <div className="flex space-x-3 px-2 h-full items-center overflow-x-auto">
                    {Object.values(TECHS).map(tech => {
                        const isUnlocked = unlockedTechs.includes(tech.id);
                        const canUnlock = !isUnlocked && tech.prerequisites.every(p => unlockedTechs.includes(p)) && resources.gold >= tech.cost.gold && resources.wood >= tech.cost.wood;
                        
                        return (
                            <div key={tech.id} className={`flex flex-col justify-between p-2 rounded border h-[70px] w-[140px] text-xs relative shadow-sm flex-shrink-0 ${isUnlocked ? 'bg-green-50 border-green-300' : 'bg-white border-gray-300'}`}>
                                <div className="flex justify-between items-start">
                                    <span className="font-bold truncate" title={tech.name}>{tech.name}</span>
                                    {isUnlocked ? <CheckCircle2 size={12} className="text-green-600"/> : <Zap size={12} className={canUnlock ? "text-blue-500" : "text-gray-300"}/>}
                                </div>
                                <div className="text-[9px] text-gray-500 truncate" title={tech.description}>{tech.description}</div>
                                {!isUnlocked && (
                                    <button 
                                        disabled={!canUnlock}
                                        onClick={() => onUnlockTech(tech.id)}
                                        className={`mt-1 text-[9px] px-1 py-0.5 rounded border text-center w-full ${canUnlock ? 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700' : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}`}
                                    >
                                        {canUnlock ? `研发 ($${tech.cost.gold})` : '锁定'}
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
            );
        default: return null;
    }
  };

  return (
    <div className="flex flex-col bg-white border-b border-gray-300 flex-shrink-0">
      <div className="flex px-2 pt-1 space-x-1 bg-[#217346]">
        {[
          { id: 'build', label: '建筑' },
          { id: 'assets', label: '资产' }, // New tab
          { id: 'tech', label: '科技' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => handleTabClick(tab.id as any)}
            disabled={!hasBase && tab.id !== 'build'}
            className={`px-4 py-1 text-xs rounded-t-md transition-colors flex items-center gap-1
                ${activeTab === tab.id
                    ? 'bg-[#f3f2f1] text-[#217346] font-bold shadow-sm'
                    : 'text-white hover:bg-[#1e6b41]'
                }
                ${(!hasBase && tab.id !== 'build') ? 'opacity-50 cursor-not-allowed' : ''}
              `}
          >
            {(!hasBase && tab.id !== 'build') && <Lock size={10} />}
            {tab.label}
          </button>
        ))}
      </div>
      <div className="h-24 bg-[#f3f2f1] flex items-center overflow-x-auto whitespace-nowrap shadow-inner">
        {renderContent()}
      </div>
    </div>
  );
};
