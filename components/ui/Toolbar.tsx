
import React, { useState, useEffect } from 'react';
import { ToolType, ItemType, ItemCategory, NetworkState } from '../../types';
import { ITEMS } from '../../data/items';
import { 
    MousePointer2, Hammer, Droplets, Sprout, Axe, ArrowRight, Hand, Cookie, 
    ZapOff, FlaskConical, Pickaxe, HardHat, Anchor, Plus, X, Package, Trash2,
    Check, Clock, Layers
} from 'lucide-react';
import { IconBarn, DynamicIcon } from '../Icons';
import { useGameState } from '../../hooks/useGameState'; 

interface ToolbarProps {
  selectedTool: ToolType;
  selectedSeed: ItemType | null;
  onSelectTool: (tool: ToolType) => void;
  onSelectSeed: (item: ItemType) => void;
  onNextDay: () => void;
  hotbar: (string | null)[];
  onSetHotbarSlot: (index: number, itemId: string | null) => void;
  inventory: Partial<Record<ItemType, number>>;
  isGuest?: boolean; // Legacy flag, we use networkState now for cleaner logic if available
  networkState?: NetworkState; // NEW: To access voting data
  playerId?: string; // NEW
}

export const Toolbar: React.FC<ToolbarProps> = ({ 
    selectedTool, selectedSeed, onSelectTool, onSelectSeed, onNextDay, hotbar, onSetHotbarSlot, inventory, isGuest = false, networkState, playerId
}) => {
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [selectorTab, setSelectorTab] = useState<'TOOLS' | 'SEEDS' | 'CONSUMABLES'>('TOOLS');
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const handleSlotClick = (index: number) => {
      const id = hotbar[index];
      
      // UX Fix: Clicking empty slot opens selector immediately
      if (!id) {
          setEditingSlot(index);
          return;
      }

      // Check if Tool or Item
      if (Object.values(ToolType).includes(id as any)) {
          onSelectTool(id as ToolType);
      } else if (ITEMS[id]) {
          const cat = ITEMS[id].category;
          if (cat === ItemCategory.SEED || cat === ItemCategory.ANIMAL || cat === ItemCategory.BAIT) {
              onSelectSeed(id as ItemType);
              onSelectTool(ToolType.SEED); 
          } else if (cat === ItemCategory.CONSUMABLE) {
              if (id === ItemType.FERTILIZER) onSelectTool(ToolType.FERTILIZE);
              else if (id === ItemType.FEED) onSelectTool(ToolType.FEED);
          }
      }
  };

  // Keyboard Shortcuts (1-8 and Q/E)
  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          // Safety: Do not trigger if user is typing in an input
          const target = e.target as HTMLElement;
          if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

          const key = e.key.toLowerCase();
          const numKey = parseInt(key);

          // 1-8 Numbers
          if (!isNaN(numKey) && numKey >= 1 && numKey <= 8) {
              handleSlotClick(numKey - 1);
              return;
          }

          // Q / E Cycling
          if (key === 'q' || key === 'e') {
              // Find current active index
              let currentIndex = -1;
              
              // Helper to check match
              const isMatch = (slotId: string | null) => {
                  if (!slotId) return false;
                  if (slotId === selectedTool) return true;
                  if (selectedTool === ToolType.SEED && slotId === selectedSeed) return true;
                  if ((selectedTool === ToolType.FEED || selectedTool === ToolType.FERTILIZE) && slotId === selectedSeed) return true; // Actually seed var is reused for item context sometimes? Or need separate selectedItem?
                  // In existing logic, seed variable is used for "held item"
                  return false;
              };

              // Scan hotbar
              for(let i=0; i<hotbar.length; i++) {
                  if (isMatch(hotbar[i])) {
                      currentIndex = i;
                      break;
                  }
              }

              if (currentIndex === -1) currentIndex = 0; // Default to first if unknown

              let nextIndex = currentIndex;
              if (key === 'q') {
                  nextIndex = currentIndex - 1;
                  if (nextIndex < 0) nextIndex = hotbar.length - 1;
              } else {
                  nextIndex = currentIndex + 1;
                  if (nextIndex >= hotbar.length) nextIndex = 0;
              }
              
              handleSlotClick(nextIndex);
          }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hotbar, selectedTool, selectedSeed]);

  // Timer logic for force start
  useEffect(() => {
      if (networkState?.turnState?.forceTimerStart) {
          const interval = setInterval(() => {
              const start = new Date(networkState.turnState!.forceTimerStart!).getTime();
              const end = start + 60000;
              const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
              setTimeLeft(remaining);
              if (remaining <= 0) clearInterval(interval);
          }, 1000);
          return () => clearInterval(interval);
      } else {
          setTimeLeft(null);
      }
  }, [networkState?.turnState?.forceTimerStart]);

  const getIconForId = (id: string, size = 18) => {
      // Tools
      if (id === ToolType.CURSOR) return <MousePointer2 size={size} />;
      if (id === ToolType.HOE) return <Hammer size={size} className="text-stone-600"/>;
      if (id === ToolType.WATER) return <Droplets size={size} className="text-blue-500"/>;
      if (id === ToolType.HARVEST) return <Axe size={size} className="text-orange-600"/>;
      if (id === ToolType.GATHER) return <Pickaxe size={size} className="text-stone-700"/>;
      if (id === ToolType.BUILD) return <HardHat size={size} className="text-yellow-600"/>;
      if (id === ToolType.DESTROY) return <ZapOff size={size} className="text-red-600"/>;
      if (id === ToolType.FEED) return <Cookie size={size} className="text-amber-600"/>;
      if (id === ToolType.INTERACT) return <Hand size={size} className="text-pink-500"/>;
      if (id === ToolType.FERTILIZE) return <FlaskConical size={size} className="text-purple-500"/>;
      if (id === ToolType.ZONE) return <Layers size={size} className="text-indigo-600"/>;

      // Items
      if (ITEMS[id]) {
          const item = ITEMS[id];
          if (item.iconName) return <DynamicIcon name={item.iconName} size={size + 2} className={item.category === 'SEED' ? "text-green-600" : "text-amber-700"}/>;
          if (item.category === 'SEED') return <Sprout size={size} className="text-green-600"/>;
          if (item.isAnimal) return <IconBarn />;
          if (item.category === 'BAIT') return <Anchor size={size} className="text-blue-600"/>;
      }
      return <div className="text-[10px]">{id}</div>;
  };

  const getLabelForId = (id: string) => {
      const toolMap: Record<string, string> = {
          [ToolType.CURSOR]: '选择', [ToolType.HOE]: '耕地', [ToolType.WATER]: '浇水',
          [ToolType.HARVEST]: '收获', [ToolType.GATHER]: '采集', [ToolType.BUILD]: '建造',
          [ToolType.DESTROY]: '铲除', [ToolType.FEED]: '喂食', [ToolType.INTERACT]: '互动',
          [ToolType.FERTILIZE]: '施肥', [ToolType.ZONE]: '区域'
      };
      if (toolMap[id]) return toolMap[id];
      if (ITEMS[id]) return ITEMS[id].name;
      return id;
  };

  const handleRightClick = (e: React.MouseEvent, index: number) => {
      e.preventDefault();
      setEditingSlot(index);
  };

  const clearSlot = (e: React.MouseEvent, index: number) => {
      e.stopPropagation();
      onSetHotbarSlot(index, null);
  };

  const setSlotAndSelect = (slotIndex: number, id: string | null) => {
      onSetHotbarSlot(slotIndex, id);
      setEditingSlot(null);
      // Automatically activate new tool
      if (id) {
          // Delay slightly to allow state update or just call direct
          // Since onSetHotbarSlot is async via parent state, we can't rely on hotbar[index] being updated yet.
          // But handleSlotClick logic relies on `hotbar`.
          // We can simulate the selection logic directly here.
          if (Object.values(ToolType).includes(id as any)) {
              onSelectTool(id as ToolType);
          } else if (ITEMS[id]) {
              const cat = ITEMS[id].category;
              if (cat === ItemCategory.SEED || cat === ItemCategory.ANIMAL || cat === ItemCategory.BAIT) {
                  onSelectSeed(id as ItemType);
                  onSelectTool(ToolType.SEED); 
              } else if (cat === ItemCategory.CONSUMABLE) {
                  if (id === ItemType.FERTILIZER) onSelectTool(ToolType.FERTILIZE);
                  else if (id === ItemType.FEED) onSelectTool(ToolType.FEED);
              }
          }
      }
  };

  // --- SLOT SELECTOR MODAL ---
  const renderSelector = () => {
      if (editingSlot === null) return null;

      const availableTools = [
          ToolType.CURSOR, ToolType.HOE, ToolType.WATER, ToolType.HARVEST, 
          ToolType.GATHER, ToolType.BUILD, ToolType.DESTROY, ToolType.FEED, 
          ToolType.INTERACT, ToolType.FERTILIZE, ToolType.ZONE
      ];

      const allItems = Object.keys(ITEMS);
      const seedAnimals = allItems.filter(k => {
          const cat = ITEMS[k].category;
          return (cat === ItemCategory.SEED || cat === ItemCategory.ANIMAL || cat === ItemCategory.BAIT);
      });
      const consumables = allItems.filter(k => {
          const cat = ITEMS[k].category;
          return (cat === ItemCategory.CONSUMABLE || k === ItemType.FERTILIZER || k === ItemType.FEED);
      });

      return (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-white border border-gray-300 shadow-2xl rounded-lg overflow-hidden z-[60] w-[340px] animate-in slide-in-from-bottom-2 flex flex-col">
              {/* Header */}
              <div className="flex justify-between items-center px-3 py-2 bg-gray-100 border-b border-gray-200">
                  <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
                      配置栏位 {editingSlot + 1}
                  </span>
                  <button onClick={() => setEditingSlot(null)} className="text-gray-400 hover:text-black hover:bg-gray-200 rounded p-1"><X size={14}/></button>
              </div>

              {/* Tabs */}
              <div className="flex text-[10px] font-bold border-b border-gray-200 bg-gray-50">
                  <button onClick={() => setSelectorTab('TOOLS')} className={`flex-1 py-2 ${selectorTab === 'TOOLS' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>工具</button>
                  <button onClick={() => setSelectorTab('SEEDS')} className={`flex-1 py-2 ${selectorTab === 'SEEDS' ? 'bg-white text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:text-gray-700'}`}>种子/生物</button>
                  <button onClick={() => setSelectorTab('CONSUMABLES')} className={`flex-1 py-2 ${selectorTab === 'CONSUMABLES' ? 'bg-white text-amber-600 border-b-2 border-amber-600' : 'text-gray-500 hover:text-gray-700'}`}>消耗品</button>
              </div>
              
              {/* Content */}
              <div className="p-2 h-[180px] overflow-y-auto custom-scrollbar bg-white">
                  {selectorTab === 'TOOLS' && (
                      <div className="grid grid-cols-5 gap-1">
                          {availableTools.map(t => (
                              <button key={t} onClick={() => setSlotAndSelect(editingSlot, t)} className="flex flex-col items-center justify-center p-2 hover:bg-blue-50 border border-transparent hover:border-blue-200 rounded group transition-colors">
                                  <div className="group-hover:scale-110 transition-transform">{getIconForId(t)}</div>
                                  <span className="text-[9px] mt-1 text-gray-600">{getLabelForId(t)}</span>
                              </button>
                          ))}
                      </div>
                  )}

                  {selectorTab === 'SEEDS' && (
                      <div className="grid grid-cols-5 gap-1">
                          {seedAnimals.map(i => {
                              const count = inventory[i as ItemType] || 0;
                              return (
                                <button key={i} onClick={() => setSlotAndSelect(editingSlot, i)} className={`flex flex-col items-center justify-center p-1.5 border rounded relative transition-all ${count > 0 ? 'hover:bg-green-50 border-gray-200 hover:border-green-300' : 'bg-gray-50 opacity-60 border-transparent hover:opacity-100 hover:border-gray-300'}`}>
                                    {getIconForId(i)}
                                    <span className="text-[8px] mt-1 truncate w-full text-center leading-none">{ITEMS[i].name}</span>
                                    <span className={`absolute top-0 right-0 text-[8px] px-1 rounded-bl ${count > 0 ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-600'}`}>{count}</span>
                                </button>
                              );
                          })}
                      </div>
                  )}

                  {selectorTab === 'CONSUMABLES' && (
                      <div className="grid grid-cols-5 gap-1">
                          {consumables.map(i => {
                              const count = inventory[i as ItemType] || 0;
                              return (
                                <button key={i} onClick={() => setSlotAndSelect(editingSlot, i)} className={`flex flex-col items-center justify-center p-1.5 border rounded relative transition-all ${count > 0 ? 'hover:bg-amber-50 border-gray-200 hover:border-amber-300' : 'bg-gray-50 opacity-60 border-transparent hover:opacity-100 hover:border-gray-300'}`}>
                                    {getIconForId(i)}
                                    <span className="text-[8px] mt-1 truncate w-full text-center leading-none">{ITEMS[i].name}</span>
                                    <span className={`absolute top-0 right-0 text-[8px] px-1 rounded-bl ${count > 0 ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-600'}`}>{count}</span>
                                </button>
                              );
                          })}
                      </div>
                  )}
              </div>

              {/* Footer */}
              <div className="p-2 border-t border-gray-200 bg-gray-50">
                  <button onClick={() => { onSetHotbarSlot(editingSlot, null); setEditingSlot(null); }} className="w-full py-1.5 bg-white border border-red-200 text-red-600 text-xs rounded hover:bg-red-50 flex items-center justify-center gap-1 shadow-sm">
                      <Trash2 size={12}/> 清空此栏位
                  </button>
              </div>
          </div>
      );
  };

  const getNextDayButtonContent = () => {
      // Single Player
      if (!networkState || !networkState.isConnected) {
          return <ArrowRight size={24} strokeWidth={3} />;
      }

      const votes = networkState.turnState?.votes || [];
      const total = networkState.activePlayers.length;
      const hasVoted = playerId && votes.includes(playerId);
      const isTimerRunning = !!networkState.turnState?.forceTimerStart;

      if (isTimerRunning && timeLeft !== null) {
          return (
              <div className="flex flex-col items-center">
                  <Clock size={16} className="animate-pulse text-yellow-300"/>
                  <span className="text-[9px] font-mono font-bold mt-0.5">{timeLeft}s</span>
              </div>
          );
      }

      if (hasVoted) {
          return (
              <div className="flex flex-col items-center">
                  <Check size={20} className="text-green-200"/>
                  <span className="text-[8px] font-bold">{votes.length}/{total}</span>
              </div>
          );
      }

      return (
          <div className="flex flex-col items-center">
              <ArrowRight size={20} />
              <span className="text-[8px] font-bold">{votes.length}/{total}</span>
          </div>
      );
  };

  return (
    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-end gap-4 z-50 select-none">
        
        {renderSelector()}

        {/* Belt Container */}
        <div className="flex bg-white/95 backdrop-blur-md border border-gray-400 shadow-2xl rounded-xl p-1.5 gap-1.5 items-end relative ring-1 ring-black/5">
            {hotbar.map((slotId, index) => {
                let isSelected = false;
                if (slotId === selectedTool) {
                    isSelected = true;
                } else if (selectedTool === ToolType.SEED && slotId === selectedSeed) {
                    isSelected = true;
                } else if ((selectedTool === ToolType.FEED || selectedTool === ToolType.FERTILIZE) && slotId === selectedSeed) {
                    isSelected = true;
                }

                const count = (slotId && ITEMS[slotId]) ? (inventory[slotId as ItemType] || 0) : null;
                const isOutOfStock = count !== null && count === 0;

                return (
                    <div key={index} className="relative group">
                        {/* Clear Button (Visible on Hover) */}
                        {slotId && (
                            <button 
                                onClick={(e) => clearSlot(e, index)}
                                className="absolute -top-2 -right-2 z-20 bg-red-500 text-white rounded-full p-[2px] opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:scale-110 hover:bg-red-600"
                                title="清空"
                            >
                                <X size={10} strokeWidth={3} />
                            </button>
                        )}

                        <button
                            onClick={() => handleSlotClick(index)}
                            onContextMenu={(e) => handleRightClick(e, index)}
                            className={`w-12 h-12 flex flex-col items-center justify-center rounded-lg border transition-all relative overflow-hidden
                                ${isSelected 
                                    ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-400/50 translate-y-[-4px] shadow-lg z-10' 
                                    : 'bg-gradient-to-b from-white to-gray-50 border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                                }
                                ${isOutOfStock ? 'grayscale opacity-80' : ''}
                            `}
                        >
                            {/* Number Key */}
                            <span className="absolute top-0.5 left-1 text-[8px] font-mono text-gray-400 font-bold">{index + 1}</span>
                            
                            {slotId ? (
                                <>
                                    <div className={`scale-90 transition-transform ${isSelected ? 'scale-100' : ''}`}>{getIconForId(slotId)}</div>
                                    <span className={`text-[8px] truncate max-w-full leading-none mt-0.5 px-1 rounded ${isSelected ? 'font-bold text-blue-800' : 'text-gray-600'}`}>
                                        {getLabelForId(slotId)}
                                    </span>
                                    {count !== null && (
                                        <span className={`absolute top-0 right-0 text-[9px] px-1 font-bold rounded-bl shadow-sm
                                            ${count === 0 ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-800'}
                                        `}>
                                            {count}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <Plus size={12} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                            )}
                        </button>
                        
                        {/* Hover Hint */}
                        {!editingSlot && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                                {slotId ? (isOutOfStock ? "库存不足" : getLabelForId(slotId)) : "点击配置"}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>

        {/* Next Day Button (Unified) */}
        <button 
            onClick={onNextDay}
            className={`flex flex-col items-center justify-center w-14 h-14 rounded-full text-white shadow-[0_4px_0_#1a5c38] transition-all border-2 border-[#1e6b41]
                ${playerId && networkState?.turnState?.votes.includes(playerId) 
                    ? 'bg-[#1a5c38] border-[#13442a] translate-y-[2px] shadow-[0_2px_0_#13442a]' 
                    : 'bg-[#217346] hover:shadow-[0_2px_0_#1a5c38] hover:translate-y-[2px] active:translate-y-[4px] active:shadow-none'
                }
                ${networkState?.turnState?.forceTimerStart ? 'animate-pulse' : ''}
            `}
            title={networkState?.isConnected ? "准备就绪" : "结束这一天 (Space)"}
        >
            {getNextDayButtonContent()}
        </button>
    </div>
  );
};
