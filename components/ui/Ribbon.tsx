
import React, { useState, useEffect } from 'react';
import { GamePhase, ItemType, BuildingCategory, CellType, ToolType, ItemCategory, ResourceState } from '../../types';
import { ITEMS } from '../../data/items';
import { BUILDINGS, TECHS } from '../../data/gameData';
import { 
  IconFarm, IconBarn, IconHouse, IconWarehouse, IconCompost, IconMarket, IconWell,
  IconBuild
} from '../Icons';
import { Flag, CheckCircle2, Zap, Battery, Users, Heart, Coins, Trees, Package, Landmark } from 'lucide-react';
import { DynamicIcon } from '../Icons';

interface RibbonProps {
  gamePhase: GamePhase;
  resources: ResourceState;
  unlockedTechs: string[];
  resourceHistory: any[];
  workers: any[];
  maxPopulation: number;
  onPlant: (item: ItemType) => void;
  onHarvest: () => void;
  onBuild: (type: CellType) => void;
  onUnlockTech: (id: string) => void;
  onDevCheat: () => void; 
  hasBase?: boolean;
  onViewChange: (view: 'MAP' | 'STAFF' | 'MANAGEMENT') => void;
  activeView: string;
}

export const Ribbon: React.FC<RibbonProps> = ({ 
    gamePhase, resources, unlockedTechs, resourceHistory, workers, maxPopulation,
    onPlant, onHarvest, onBuild, onUnlockTech, onDevCheat, hasBase = true,
    onViewChange, activeView
}) => {
  const [activeTab, setActiveTab] = useState<'home' | 'build' | 'stats' | 'tech'>('home');
  const [cheatClickCount, setCheatClickCount] = useState(0);

  useEffect(() => {
    if (!hasBase) setActiveTab('build');
  }, [hasBase]);

  const handleTabClick = (tabId: 'home' | 'build' | 'stats' | 'tech') => {
      onViewChange('MAP');
      setActiveTab(tabId);
      
      if (tabId === 'build') {
          const newCount = cheatClickCount + 1;
          setCheatClickCount(newCount);
          if (newCount === 5) {
              onDevCheat();
              setCheatClickCount(0);
          }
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
        case CellType.CAMP: return <Flag size={14} className="text-blue-600" />;
        case CellType.MUSEUM: return <Landmark size={14} className="text-amber-600" />;
        default: return <IconBuild />;
    }
  };

  const getCategoryNameCN = (cat: string) => {
      const map: Record<string, string> = {
          [ItemCategory.CROP]: '农作物',
          [ItemCategory.PRODUCT]: '副产品',
          [ItemCategory.FOOD]: '食物',
          [ItemCategory.MATERIAL]: '材料',
          [ItemCategory.SEED]: '种子',
          [ItemCategory.ANIMAL]: '动物',
          [ItemCategory.CONSUMABLE]: '消耗品',
          [ItemCategory.ARTIFACT]: '奇珍',
      };
      return map[cat] || cat;
  };

  const getRarityStyle = (rarity?: string) => {
      switch(rarity) {
          case 'LEGENDARY': return 'border-amber-400 bg-amber-50 shadow-[0_0_10px_rgba(251,191,36,0.5)]';
          case 'RARE': return 'border-blue-400 bg-blue-50 shadow-[0_0_8px_rgba(96,165,250,0.4)]';
          case 'UNCOMMON': return 'border-emerald-400 bg-emerald-50';
          default: return 'border-gray-200 bg-white';
      }
  };

  const renderContent = () => {
    if (activeView === 'STAFF') {
        return (
            <div className="flex items-center px-6 h-full text-gray-500 italic text-sm">
                正在管理员工档案... (点击上方其他选项卡返回地图)
            </div>
        );
    }

    if (activeView === 'MANAGEMENT') {
        return (
            <div className="flex items-center px-6 h-full text-gray-500 italic text-sm">
                正在管理农场资产与设施... (点击上方其他选项卡返回地图)
            </div>
        );
    }

    if (gamePhase === GamePhase.SPAWN_SELECTION) {
        return (
             <div className="flex items-center text-blue-800 bg-blue-50 px-4 py-2 rounded w-full justify-center h-full border border-blue-200 mx-4 my-2">
                <Flag size={20} className="mr-3"/>
                <span className="font-bold text-sm">任务：确认农场位置 (点击可视区域)</span>
             </div>
        );
    }

    switch (activeTab) {
        case 'home': 
            const groupedInventory: Record<string, {item: ItemType, count: number}[]> = {};
            
            Object.keys(resources.inventory).forEach(key => {
                const itemType = key as ItemType;
                const count = resources.inventory[itemType] || 0;
                if (count > 0 && ITEMS[itemType]) {
                    const def = ITEMS[itemType];
                    if (!groupedInventory[def.category]) groupedInventory[def.category] = [];
                    groupedInventory[def.category].push({ item: itemType, count });
                }
            });

            const categoryOrder: string[] = [
                ItemCategory.ARTIFACT,
                ItemCategory.CROP,
                ItemCategory.PRODUCT,
                ItemCategory.FOOD,
                ItemCategory.MATERIAL,
                ItemCategory.CONSUMABLE,
                ItemCategory.SEED,
                ItemCategory.ANIMAL
            ];

            const sortedCategories = Object.keys(groupedInventory).sort((a, b) => {
                let idxA = categoryOrder.indexOf(a);
                let idxB = categoryOrder.indexOf(b);
                if (idxA === -1) idxA = 99;
                if (idxB === -1) idxB = 99;
                return idxA - idxB;
            });

            return (
                 <div className="flex space-x-6 px-4 h-full items-center overflow-x-auto custom-scrollbar">
                     <div className="flex flex-col h-full justify-center border-r border-gray-300 pr-4 flex-shrink-0">
                         <div className="flex gap-4">
                             <div className="flex flex-col items-center min-w-[50px]">
                                <span className="font-bold text-lg text-yellow-600 flex items-center gap-1"><Coins size={16}/>{resources.gold}</span>
                                <span className="text-[10px] text-gray-500">资金</span>
                             </div>
                             <div className="flex flex-col items-center min-w-[50px]">
                                <span className="font-bold text-lg text-amber-700 flex items-center gap-1"><Trees size={16}/>{resources.wood}</span>
                                <span className="text-[10px] text-gray-500">木材</span>
                             </div>
                         </div>
                         <span className="text-[9px] text-gray-400 text-center mt-1">基础资源</span>
                     </div>

                     {sortedCategories.map((cat) => (
                         <div key={cat} className="flex flex-col h-full justify-center border-r border-gray-300 pr-4 last:border-0 flex-shrink-0">
                             <div className="flex space-x-2">
                                 {groupedInventory[cat].map(entry => {
                                     const itemDef = ITEMS[entry.item];
                                     const rarityStyle = getRarityStyle(itemDef.rarity);
                                     
                                     return (
                                        <div key={entry.item} className={`flex flex-col items-center justify-center p-1 rounded w-[50px] h-[50px] border shadow-sm relative group hover:scale-105 transition-all ${rarityStyle}`} title={`${itemDef.name}\n${itemDef.description || ''}`}>
                                            {itemDef.iconName ? (
                                                <div className="absolute top-1 right-1 opacity-20 group-hover:opacity-100 transition-all">
                                                    <DynamicIcon name={itemDef.iconName} size={16} className="text-gray-600"/>
                                                </div>
                                            ) : (
                                                <div className="absolute top-1 right-1 opacity-10">
                                                    <Package size={14} />
                                                </div>
                                            )}
                                            
                                            <span className="font-bold text-lg text-gray-800 leading-none z-10">{entry.count}</span>
                                            <span className="text-[9px] text-gray-500 truncate w-full text-center scale-90 z-10">{itemDef.name}</span>
                                        </div>
                                     );
                                 })}
                             </div>
                             <span className="text-[9px] text-gray-500 text-center mt-1 font-bold bg-gray-100 rounded px-1">{getCategoryNameCN(cat)}</span>
                         </div>
                     ))}
                     {Object.keys(groupedInventory).length === 0 && (
                         <div className="text-gray-400 text-sm italic p-4">暂无库存资产</div>
                     )}
                 </div>
            );
            
        case 'build': 
            const categories = {
                [BuildingCategory.FOOD]: "生产",
                [BuildingCategory.RESOURCE]: "资源",
                [BuildingCategory.INFRA]: "设施",
                [BuildingCategory.COMMERCIAL]: "商业",
                [BuildingCategory.CIVIC]: "文化"
            };
            
            if (!hasBase) {
                const campDef = BUILDINGS[CellType.CAMP];
                return (
                    <div className="flex items-center justify-center w-full h-full space-x-4">
                        <div className="text-red-600 font-bold text-sm animate-pulse flex items-center gap-2">
                            <Flag /> 需建立基地
                        </div>
                        <button 
                            onClick={() => onBuild(CellType.CAMP)}
                            className="flex flex-col items-center justify-center p-2 rounded h-[70px] w-[80px] text-center bg-blue-50 border-2 border-blue-500 hover:bg-blue-100 shadow-md"
                        >
                            <div className="mb-1">{getBuildingIcon(CellType.CAMP)}</div>
                            <span className="text-[10px] font-bold text-blue-900">{campDef.name}</span>
                        </button>
                    </div>
                );
            }

            return (
                 <div className="flex space-x-6 px-4 h-full items-center overflow-x-auto custom-scrollbar">
                    {Object.keys(categories).map(cat => (
                        <div key={cat} className="flex flex-col h-full justify-center border-r border-gray-300 pr-4 flex-shrink-0">
                            <div className="flex space-x-1">
                              {Object.values(BUILDINGS).filter(d => d.type !== CellType.CAMP && d.category === cat).map((def) => {
                                  const isLocked = def.requiredTech && !unlockedTechs.includes(def.requiredTech);
                                  return (
                                      <button 
                                          key={def.type}
                                          disabled={isLocked}
                                          onClick={() => onBuild(def.type)} 
                                          className={`flex flex-col items-center justify-center p-1 rounded h-[60px] w-[50px] text-center transition-all border border-transparent
                                              ${isLocked ? 'opacity-40 grayscale' : 'hover:bg-white hover:shadow-sm hover:border-gray-200'}
                                          `}
                                          title={isLocked ? `需要科技: ${TECHS[def.requiredTech!].name}` : `${def.description}\n造价: ${def.cost.gold}G, ${def.cost.wood}W`}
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

        case 'stats':
            const stats = [
                { label: '体力', val: resources.stamina, max: resources.maxStamina, icon: <Battery size={16} className="text-green-600"/>, color: 'bg-green-500' },
                { label: '人口', val: resources.population, max: resources.maxPopulation, icon: <Users size={16} className="text-blue-600"/>, color: 'bg-blue-500' },
                { label: '满意度', val: resources.satisfaction, max: 100, icon: <Heart size={16} className="text-red-500"/>, color: 'bg-red-500' },
            ];

            return (
                <div className="flex space-x-8 px-8 h-full items-center">
                    {stats.map(s => (
                        <div key={s.label} className="flex flex-col w-32">
                             <div className="flex justify-between items-center mb-1 text-xs text-gray-700 font-bold">
                                 <span className="flex items-center gap-2">{s.icon} {s.label}</span>
                                 <span>{s.val} / {s.max}</span>
                             </div>
                             <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                 <div className={`h-full ${s.color}`} style={{ width: `${Math.min(100, (s.val / s.max) * 100)}%` }}></div>
                             </div>
                        </div>
                    ))}
                </div>
            );

        case 'tech': 
            if (!hasBase) return <div className="flex items-center justify-center w-full h-full text-gray-400 italic">请先建立基地以解锁科技树。</div>;
            return (
                <div className="flex space-x-3 px-2 h-full items-center overflow-x-auto custom-scrollbar">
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
                                        className={`mt-1 text-[9px] px-1 py-0.5 rounded border text-center w-full ${canUnlock ? 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700' : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'} transition-colors`}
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
    <div className="flex flex-col bg-white border-b border-gray-300 flex-shrink-0 shadow-sm z-40">
      <div className="flex px-4 pt-1 space-x-1 bg-[#217346] text-white">
        {[
          { id: 'home', label: '资产 (Home)' },
          { id: 'build', label: '建设 (Build)' },
          { id: 'stats', label: '数据 (Data)' },
          { id: 'tech', label: '科技 (Tech)' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => handleTabClick(tab.id as any)}
            className={`px-4 py-1 text-xs rounded-t transition-colors
                ${activeTab === tab.id && activeView === 'MAP'
                    ? 'bg-[#f3f2f1] text-[#217346] font-bold'
                    : 'text-white/90 hover:bg-[#1e6b41]'
                }
              `}
          >
            {tab.label}
          </button>
        ))}

        <button
            onClick={() => onViewChange('MANAGEMENT')}
            className={`px-4 py-1 text-xs rounded-t transition-colors ml-4
                ${activeView === 'MANAGEMENT'
                    ? 'bg-[#f3f2f1] text-[#217346] font-bold'
                    : 'text-white/90 hover:bg-[#1e6b41]'
                }
            `}
        >
            设施 (Facilities)
        </button>

        <button
            onClick={() => onViewChange('STAFF')}
            className={`px-4 py-1 text-xs rounded-t transition-colors ml-1
                ${activeView === 'STAFF'
                    ? 'bg-[#f3f2f1] text-[#217346] font-bold'
                    : 'text-white/90 hover:bg-[#1e6b41]'
                }
            `}
        >
            员工 (Staff)
        </button>
      </div>
      
      <div className="h-24 bg-[#f3f2f1] flex items-center overflow-x-auto whitespace-nowrap shadow-inner border-b border-gray-300 custom-scrollbar">
        {renderContent()}
      </div>
    </div>
  );
};
