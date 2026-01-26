
import React, { useState, useEffect, useMemo } from 'react';
import { WorkerData, ResourceState, ItemType, ItemCategory, CellType, WorkerEquipment, EquipmentInstance } from '../../types';
import { ITEMS } from '../../data/items';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { TRAITS } from '../../data/traits';
import { FOOD_TAGS } from '../../data/recipes';
import { BUILDINGS } from '../../data/gameData';
import { SKILLS } from '../../data/skills';
import { User, Heart, BookOpen, Ban, CheckCircle, Utensils, Smile, UserX, Edit3, X, AlertTriangle, Filter, Sword, Shield, Crown, Shirt, Star, Backpack, Zap } from 'lucide-react';
import { DynamicIcon } from '../Icons';
import { Avatar } from '../ui/Avatar'; 
import { calculateCombatStats, createInitialRPGData } from '../../systems/rpg/rpgSystem';
import { equipItem, unequipItem } from '../../systems/rpg/equipmentSystem';

type FoodTab = 'ALL' | 'RAW' | 'DISH' | 'MED';

export const StaffView: React.FC<any> = ({ 
    workers = [], resources, grid, 
    onToggleFoodPolicy, onRenameWorker, onFireWorker, onManualFeed, onPraiseWorker, onJumpToCell,
    onEquipItem, onUnequipItem
}) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(workers.length > 0 ? workers[0].id : null);
  const [actionMode, setActionMode] = useState<'POLICY' | 'FEED'>('POLICY'); 
  const [foodTab, setFoodTab] = useState<FoodTab>('ALL');
  
  const [leftPanelWidth, setLeftPanelWidth] = useState(260); // Slightly wider for more info
  const [bottomPanelHeight, setBottomPanelHeight] = useState(240); 
  const [isResizingLeft, setIsResizingLeft] = useState(false);
  const [isResizingBottom, setIsResizingBottom] = useState(false);

  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [showFireConfirm, setShowFireConfirm] = useState(false);
  const [showDiaryModal, setShowDiaryModal] = useState(false); // New Diary Modal State
  const [tooltip, setTooltip] = useState<{text: string, x: number, y: number} | null>(null);

  // Equipment Selection State
  const [selectedSlot, setSelectedSlot] = useState<keyof WorkerEquipment | null>(null);

  // Sync selection
  useEffect(() => {
      if (!selectedWorkerId && workers.length > 0) {
          setSelectedWorkerId(workers[0].id);
          return;
      }
      if (selectedWorkerId && !workers.find((w: WorkerData) => w.id === selectedWorkerId)) {
          setSelectedWorkerId(workers.length > 0 ? workers[0].id : null);
      }
  }, [workers, selectedWorkerId]);

  const selectedWorker = workers.find((w: WorkerData) => w.id === selectedWorkerId);

  // Resize Handlers
  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (isResizingLeft) {
              const newWidth = e.clientX - 16; 
              if (newWidth > 200 && newWidth < 450) setLeftPanelWidth(newWidth);
          }
          if (isResizingBottom) {
              const containerH = document.getElementById('staff-view-container')?.getBoundingClientRect().height || 600;
              const newHeight = containerH - (e.clientY - 130); 
              if (newHeight > 120 && newHeight < 450) setBottomPanelHeight(newHeight);
          }
      };
      const handleMouseUp = () => {
          setIsResizingLeft(false);
          setIsResizingBottom(false);
      };
      if (isResizingLeft || isResizingBottom) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
      }
      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
      };
  }, [isResizingLeft, isResizingBottom]);

  // Logic Handlers
  const startEditing = () => {
      if (selectedWorker) {
          setEditNameValue(selectedWorker.name);
          setIsEditingName(true);
      }
  };

  const saveName = () => {
      if (selectedWorker && editNameValue.trim()) {
          onRenameWorker(selectedWorker.id, editNameValue.trim());
      }
      setIsEditingName(false);
  };

  const confirmFire = () => {
      if (!selectedWorker) return;
      const idx = workers.findIndex((w: WorkerData) => w.id === selectedWorker.id);
      let nextId = null;
      if (workers.length > 1) {
          const nextIdx = idx === workers.length - 1 ? idx - 1 : idx + 1;
          if (workers[nextIdx]) nextId = workers[nextIdx].id;
      }
      onFireWorker(selectedWorker.id);
      setSelectedWorkerId(nextId);
      setShowFireConfirm(false);
  };

  const handleFoodClick = (itemType: ItemType) => {
      if (actionMode === 'POLICY') {
          onToggleFoodPolicy(itemType);
      } else if (selectedWorker && actionMode === 'FEED') {
          onManualFeed(selectedWorker.id, itemType);
      }
  };

  const getJobName = (worker: WorkerData) => {
      if (!worker.assignedCellId) return "待命 (Idle)";
      for (const row of grid) {
          for (const cell of row) {
              if (cell.id === worker.assignedCellId) {
                  return `${BUILDINGS[cell.type]?.name || '野外'} (${cell.id})`;
              }
          }
      }
      return "未知岗位";
  };

  const getBarColor = (val: number, max: number) => {
      const pct = val / (max || 100);
      if (pct >= 0.7) return "bg-green-500";
      if (pct > 0.3) return "bg-yellow-500";
      return "bg-red-500";
  };

  const getTraitTooltip = (trait: any) => {
      if (!trait) return "";
      let effects = [];
      if (trait.effects.maxSatietyMod) effects.push(`饱食上限: ${trait.effects.maxSatietyMod > 0 ? '+' : ''}${trait.effects.maxSatietyMod}`);
      if (trait.effects.consumptionMod) effects.push(`食物消耗: x${trait.effects.consumptionMod}`);
      if (trait.effects.happinessMod) effects.push(`心情修正: ${trait.effects.happinessMod > 0 ? '+' : ''}${trait.effects.happinessMod}`);
      if (trait.effects.workSpeedMod) effects.push(`工作效率: x${trait.effects.workSpeedMod}`);
      return `${trait.name}\n---\n${trait.description}\n\n[效果]\n${effects.join('\n') || "无特殊数值修正"}`;
  };

  const getRarityName = (r: string) => {
        switch(r) {
            case 'COMMON': return '普通';
            case 'UNCOMMON': return '优选';
            case 'RARE': return '稀有';
            case 'EPIC': return '史诗';
            case 'LEGENDARY': return '传说';
            default: return '未知';
        }
  };

  const getRPGData = (worker: WorkerData) => {
      if (worker.rpg) return worker.rpg;
      return createInitialRPGData('NOVICE');
  };

  const handleEquip = (equipUid: string) => {
      if (selectedWorker && selectedSlot && onEquipItem) {
          onEquipItem(selectedWorker.id, equipUid, selectedSlot);
      }
  };

  const handleUnequip = (slot: keyof WorkerEquipment) => {
      if (selectedWorker && onUnequipItem) {
          onUnequipItem(selectedWorker.id, slot);
      }
  };

  const getSlotIcon = (slot: string) => {
      switch(slot) {
          case 'mainHand': return <Sword size={16} className="opacity-20"/>;
          case 'offHand': return <Shield size={16} className="opacity-20"/>;
          case 'head': return <Crown size={16} className="opacity-20"/>;
          case 'body': return <Shirt size={16} className="opacity-20"/>;
          case 'accessory1': 
          case 'accessory2': return <Star size={16} className="opacity-20"/>;
          default: return null;
      }
  };

  const getSlotName = (slot: string) => {
      const names: Record<string, string> = {
          mainHand: '主手', offHand: '副手', head: '头部', body: '身体', accessory1: '饰品1', accessory2: '饰品2'
      };
      return names[slot] || slot;
  };

  const filterVaultForSlot = (slot: string) => {
      return (resources.equipment || []).filter((item: EquipmentInstance) => {
          const def = EQUIPMENT_DEFS[item.defId];
          if (!def) return false;
          if (slot === 'mainHand' && def.slot === 'MAIN_HAND') return true;
          if (slot === 'offHand' && def.slot === 'OFF_HAND') return true;
          if (slot === 'head' && def.slot === 'HEAD') return true;
          if (slot === 'body' && def.slot === 'BODY') return true;
          if ((slot === 'accessory1' || slot === 'accessory2') && def.slot === 'ACC') return true;
          return false;
      });
  };

  const displayItems = useMemo(() => {
      return Object.values(ITEMS).filter(item => {
          // Must provide nutrition or be medicine to be in this list
          if ((!item.nutrition || item.nutrition <= 0) && item.category !== ItemCategory.MEDICINE) return false;

          // Inventory Check Logic:
          // Filter out items with 0 stock for BOTH Feed AND Policy modes (as requested)
          if ((resources.inventory[item.type] || 0) <= 0) return false;

          // Filter logic
          if (foodTab === 'MED') return item.category === ItemCategory.MEDICINE;
          if (foodTab === 'DISH') return item.category === ItemCategory.CUISINE;
          if (foodTab === 'RAW') return item.category === ItemCategory.FOOD || item.category === ItemCategory.CROP || item.category === ItemCategory.PRODUCT;

          return item.category === ItemCategory.FOOD || item.category === ItemCategory.CROP || item.category === ItemCategory.PRODUCT || item.category === ItemCategory.CUISINE || item.category === ItemCategory.MEDICINE;
      }).sort((a, b) => {
          const stockA = resources.inventory[a.type] || 0;
          const stockB = resources.inventory[b.type] || 0;
          if (stockA !== stockB) return stockB - stockA;
          return (a.tier || 1) - (b.tier || 1);
      });
  }, [foodTab, resources.inventory]);

  // RPG Data Helper
  const currentRPG = selectedWorker ? getRPGData(selectedWorker) : null;
  const currentStats = currentRPG ? calculateCombatStats(currentRPG) : null;

  return (
    <div className="flex flex-1 h-full bg-[#f3f2f1] overflow-hidden relative" id="staff-view-container">
        <div className="absolute inset-2 bg-white shadow-lg border border-gray-300 flex rounded-sm overflow-hidden mb-8">
            
            {/* 1. LEFT: ROSTER LIST (Enhanced) */}
            <div className="border-r border-gray-200 flex flex-col bg-gray-50 relative flex-shrink-0" style={{ width: leftPanelWidth }}>
                <div className="p-3 border-b border-gray-200 bg-gray-100 font-bold text-gray-700 text-sm flex justify-between items-center">
                    <span>员工名册 ({workers.length})</span>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {workers.length > 0 ? (
                        workers.map((worker: WorkerData, index: number) => {
                            const wRpg = getRPGData(worker);
                            const jobName = wRpg.jobId === 'NOVICE' ? '新手' : wRpg.jobId;
                            
                            return (
                                <div 
                                    key={worker.id}
                                    id={`staff-list-item-${index}`}
                                    onClick={() => { setSelectedWorkerId(worker.id); setIsEditingName(false); setSelectedSlot(null); }}
                                    className={`p-2 border-b border-gray-200 cursor-pointer flex items-center justify-between transition-colors
                                        ${selectedWorkerId === worker.id ? 'bg-blue-50 border-l-4 border-l-blue-600 shadow-inner' : 'hover:bg-white'}
                                    `}
                                >
                                    <div className="flex items-center gap-3 overflow-hidden w-full">
                                        <Avatar worker={worker} size={40} className="bg-white flex-shrink-0" showStatus={true} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex justify-between items-center">
                                                <div className="font-bold text-xs text-gray-800 truncate">
                                                    {worker.name}
                                                </div>
                                                {worker.health < 50 && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" title="健康告急"/>}
                                            </div>
                                            
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-[10px] bg-gray-200 px-1.5 rounded text-gray-600 font-mono">Lv.{wRpg.level}</span>
                                                <span className="text-[10px] text-blue-600 font-bold">{jobName}</span>
                                            </div>
                                            
                                            <div className="text-[9px] text-gray-400 mt-0.5 truncate flex justify-between items-center">
                                                <span>{getJobName(worker)}</span>
                                                {(worker.consecutiveWorkDays || 0) > 0 && (
                                                    <span className={`${worker.consecutiveWorkDays > 7 ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                                                        连勤 {worker.consecutiveWorkDays} 天
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="p-10 text-center text-gray-400 italic text-xs">
                             当前没有任何雇员
                        </div>
                    )}
                </div>
                <div className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-400 transition-colors z-10" onMouseDown={(e) => { e.preventDefault(); setIsResizingLeft(true); }}></div>
            </div>

            {/* RIGHT: DETAILS */}
            <div className="flex-1 flex flex-col bg-white overflow-hidden min-w-0 relative">
                {selectedWorker && currentRPG && currentStats ? (
                    <div className="flex flex-col h-full overflow-hidden">
                        
                        {/* 2. HEADER */}
                        <div className="p-3 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white flex gap-3 items-start flex-shrink-0 relative">
                            {/* Avatar */}
                            <div className="relative group w-[56px] h-[56px] flex-shrink-0">
                                <Avatar worker={selectedWorker} size={56} className="bg-white shadow-sm" />
                                <div className="absolute -bottom-1 w-full text-center text-[8px] bg-white/90 text-gray-600 rounded-full border border-gray-200 shadow-sm">{selectedWorker.age}岁</div>
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0 flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    {isEditingName ? (
                                        <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2">
                                            <input 
                                                autoFocus 
                                                type="text" 
                                                value={editNameValue} 
                                                onChange={(e) => setEditNameValue(e.target.value)} 
                                                onKeyDown={(e) => { if(e.key === 'Enter') saveName(); if(e.key === 'Escape') setIsEditingName(false); }} 
                                                className="text-sm font-bold border-b-2 border-blue-500 focus:outline-none bg-transparent w-24" 
                                            />
                                            <button onClick={saveName} className="p-0.5 bg-green-100 text-green-700 rounded"><CheckCircle size={12}/></button>
                                            <button onClick={() => setIsEditingName(false)} className="p-0.5 bg-gray-100 text-gray-500 rounded"><X size={12}/></button>
                                        </div>
                                    ) : (
                                        <h2 className="text-base font-bold text-gray-800 truncate flex items-center gap-1">
                                            {selectedWorker.name}
                                            <button onClick={startEditing} className="text-gray-400 hover:text-blue-600 p-0.5 rounded transition-colors"><Edit3 size={10} /></button>
                                        </h2>
                                    )}
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold border ${selectedWorker.status === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}`}>
                                        {selectedWorker.status === 'ACTIVE' ? '健康' : (selectedWorker.status === 'SICK' ? '生病' : '重症')}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-gray-500">
                                    <span>{selectedWorker.gender}</span>
                                    <span>{selectedWorker.personality}</span>
                                    {selectedWorker.traits && selectedWorker.traits.map((tid: string) => {
                                        const t = TRAITS[tid];
                                        return t ? <span key={tid} className={`px-1 rounded border ${t.color} cursor-help`} title={getTraitTooltip(t)}>{t.name}</span> : null;
                                    })}
                                </div>
                                
                                {/* Preferences */}
                                <div className="flex flex-wrap gap-1 mt-1 text-[9px] items-center">
                                    <span className="text-gray-400 mr-1">偏好:</span>
                                    {selectedWorker.favoriteFood && ITEMS[selectedWorker.favoriteFood] && (
                                       <div className="flex items-center gap-1 bg-yellow-50 px-1.5 py-0.5 rounded border border-yellow-100 text-yellow-700" title="最爱食物">
                                           <Heart size={8} className="fill-yellow-500 text-yellow-500"/>
                                           {ITEMS[selectedWorker.favoriteFood].name}
                                       </div>
                                    )}
                                    {selectedWorker.likedTags && selectedWorker.likedTags.map((t: string) => (
                                        <span key={t} className="px-1 py-0.5 bg-green-50 text-green-700 border border-green-100 rounded">
                                            {FOOD_TAGS[t]?.name || t}
                                        </span>
                                    ))}
                                    {selectedWorker.dislikedTags && selectedWorker.dislikedTags.map((t: string) => (
                                        <span key={t} className="px-1 py-0.5 bg-red-50 text-red-700 border border-red-100 rounded line-through decoration-red-300">
                                            {FOOD_TAGS[t]?.name || t}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex flex-col items-end gap-2">
                                <button 
                                    onClick={() => setShowDiaryModal(true)} 
                                    className="px-3 py-1.5 bg-white border border-gray-300 rounded text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2 shadow-sm"
                                >
                                    <BookOpen size={14} className="text-blue-500"/> 员工日记
                                </button>
                                
                                <div className="flex items-center gap-1">
                                    <button onClick={() => onPraiseWorker(selectedWorker.id)} className="p-1.5 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded hover:bg-yellow-100 transition-colors" title="夸奖"><Smile size={14}/></button>
                                    <button onClick={() => setShowFireConfirm(true)} className="p-1.5 bg-white text-red-600 border border-red-200 rounded hover:bg-red-50 transition-colors" title="解雇"><UserX size={14}/></button>
                                </div>
                            </div>
                        </div>

                        {/* 3. STATS ROW */}
                        <div id="staff-stats-panel" className="flex border-b border-gray-200 bg-gray-50/50 p-2 gap-4 flex-shrink-0 text-[10px] items-center">
                            <div className="flex-1">
                                <div className="flex justify-between mb-0.5"><span className="font-bold text-gray-500">健康</span><span>{selectedWorker.health.toFixed(0)}</span></div>
                                <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden"><div className={`h-full ${getBarColor(selectedWorker.health, selectedWorker.maxHealth||100)}`} style={{width: `${(selectedWorker.health/(selectedWorker.maxHealth||100))*100}%`}}></div></div>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between mb-0.5"><span className="font-bold text-gray-500">饱食</span><span>{selectedWorker.satiety.toFixed(1)}</span></div>
                                <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden"><div className={`h-full ${getBarColor(selectedWorker.satiety, selectedWorker.maxSatiety)}`} style={{width: `${(selectedWorker.satiety/selectedWorker.maxSatiety)*100}%`}}></div></div>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between mb-0.5"><span className="font-bold text-gray-500">心情</span><span>{selectedWorker.mood.toFixed(0)}</span></div>
                                <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-purple-500" style={{width: `${selectedWorker.mood}%`}}></div></div>
                            </div>
                        </div>

                        {/* 4. MAIN CONTENT (RPG STATS & EQUIPMENT - Permanent) */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 flex gap-6 bg-white">
                            {/* Left: Paper Doll & Base Stats */}
                            <div className="w-[200px] flex-shrink-0 flex flex-col gap-4">
                                {/* Paper Doll */}
                                <div className="relative w-full aspect-[3/4] bg-gray-50 border border-gray-200 rounded-lg flex flex-col items-center justify-center p-2 gap-2 shadow-inner">
                                    <div className="text-[10px] font-bold text-gray-400 absolute top-1 left-2">Lv.{currentRPG.level} {currentRPG.jobId === 'NOVICE' ? '新手' : currentRPG.jobId}</div>
                                    <div className="grid grid-cols-2 gap-3 w-full px-2 mt-4">
                                        <div className="col-span-2 flex justify-center">
                                            <button onClick={() => setSelectedSlot('head')} className={`w-10 h-10 border rounded flex items-center justify-center ${selectedSlot === 'head' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                                                {currentRPG.equipment.head ? <DynamicIcon name={EQUIPMENT_DEFS[currentRPG.equipment.head.defId].iconName} size={20}/> : getSlotIcon('head')}
                                            </button>
                                        </div>
                                        <button onClick={() => setSelectedSlot('mainHand')} className={`w-10 h-10 border rounded flex items-center justify-center ${selectedSlot === 'mainHand' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                                            {currentRPG.equipment.mainHand ? <DynamicIcon name={EQUIPMENT_DEFS[currentRPG.equipment.mainHand.defId].iconName} size={20}/> : getSlotIcon('mainHand')}
                                        </button>
                                        <button onClick={() => setSelectedSlot('offHand')} className={`w-10 h-10 border rounded flex items-center justify-center ${selectedSlot === 'offHand' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                                            {currentRPG.equipment.offHand ? <DynamicIcon name={EQUIPMENT_DEFS[currentRPG.equipment.offHand.defId].iconName} size={20}/> : getSlotIcon('offHand')}
                                        </button>
                                        <div className="col-span-2 flex justify-center">
                                            <button onClick={() => setSelectedSlot('body')} className={`w-10 h-10 border rounded flex items-center justify-center ${selectedSlot === 'body' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                                                {currentRPG.equipment.body ? <DynamicIcon name={EQUIPMENT_DEFS[currentRPG.equipment.body.defId].iconName} size={20}/> : getSlotIcon('body')}
                                            </button>
                                        </div>
                                        <button onClick={() => setSelectedSlot('accessory1')} className={`w-10 h-10 border rounded flex items-center justify-center ${selectedSlot === 'accessory1' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                                            {currentRPG.equipment.accessory1 ? <DynamicIcon name={EQUIPMENT_DEFS[currentRPG.equipment.accessory1.defId].iconName} size={20}/> : getSlotIcon('accessory1')}
                                        </button>
                                        <button onClick={() => setSelectedSlot('accessory2')} className={`w-10 h-10 border rounded flex items-center justify-center ${selectedSlot === 'accessory2' ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                                            {currentRPG.equipment.accessory2 ? <DynamicIcon name={EQUIPMENT_DEFS[currentRPG.equipment.accessory2.defId].iconName} size={20}/> : getSlotIcon('accessory2')}
                                        </button>
                                    </div>
                                </div>

                                {/* Attributes */}
                                <div className="bg-white border border-gray-200 rounded p-2 text-[10px]">
                                    <div className="font-bold text-gray-500 mb-2 border-b pb-1">基础属性</div>
                                    <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                                        <div className="flex justify-between"><span className="text-gray-600">力量</span> <span className="font-mono font-bold">{currentStats.attributes.str}</span></div>
                                        <div className="flex justify-between"><span className="text-gray-600">体质</span> <span className="font-mono font-bold">{currentStats.attributes.vit}</span></div>
                                        <div className="flex justify-between"><span className="text-gray-600">灵巧</span> <span className="font-mono font-bold">{currentStats.attributes.dex}</span></div>
                                        <div className="flex justify-between"><span className="text-gray-600">敏捷</span> <span className="font-mono font-bold">{currentStats.attributes.agi}</span></div>
                                        <div className="flex justify-between"><span className="text-gray-600">智力</span> <span className="font-mono font-bold">{currentStats.attributes.int}</span></div>
                                        <div className="flex justify-between"><span className="text-gray-600">幸运</span> <span className="font-mono font-bold">{currentStats.attributes.luk}</span></div>
                                    </div>
                                </div>
                            </div>

                            {/* Center: Stats & Equipment Selector & Skills */}
                            <div className="flex-1 flex flex-col gap-4">
                                <div className="bg-gray-50 border border-gray-200 rounded p-3 text-[10px]">
                                    <div className="font-bold text-gray-500 mb-2 border-b pb-1">战斗面板</div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">生命</span> <span className="font-mono text-green-600 text-sm font-bold">{currentStats.hp}/{currentStats.maxHp}</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">技力</span> <span className="font-mono text-blue-600 text-sm font-bold">100/100</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">攻击</span> <span className="font-mono text-red-600 font-bold">{currentStats.atk}</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">防御</span> <span className="font-mono text-blue-600 font-bold">{currentStats.def}</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">魔攻</span> <span className="font-mono text-purple-600 font-bold">{currentStats.matk}</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">魔防</span> <span className="font-mono text-indigo-600 font-bold">{currentStats.mdef}</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">速度</span> <span className="font-mono text-yellow-600 font-bold">{currentStats.spd}</span></div>
                                        <div className="bg-white p-2 rounded border flex justify-between items-center"><span className="text-gray-600 font-bold">暴击</span> <span className="font-mono text-orange-600 font-bold">{currentStats.critRate}%</span></div>
                                    </div>
                                </div>

                                {/* Skills Section (NEW) */}
                                <div className="bg-indigo-50 border border-indigo-200 rounded p-3 text-[10px]">
                                    <div className="font-bold text-indigo-800 mb-2 border-b border-indigo-200 pb-1 flex justify-between">
                                        <span>已习得技能</span>
                                        <span>{currentRPG.activeSkills.length}/4</span>
                                    </div>
                                    <div className="flex gap-2 flex-wrap">
                                        {currentRPG.activeSkills.length > 0 ? (
                                            currentRPG.activeSkills.map(skillId => {
                                                const skill = SKILLS[skillId];
                                                return (
                                                    <div key={skillId} className="group relative">
                                                        <div className="px-2 py-1 bg-white border border-indigo-200 rounded flex items-center gap-1 cursor-help hover:border-indigo-400 transition-colors">
                                                            <div className="p-0.5 bg-indigo-100 rounded text-indigo-600"><Zap size={10}/></div>
                                                            <span className="font-bold text-indigo-900">{skill ? skill.name : skillId}</span>
                                                        </div>
                                                        {/* Tooltip */}
                                                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-gray-900 text-white p-2 rounded text-[10px] opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                                                            <div className="font-bold mb-1 border-b border-gray-700 pb-1">{skill ? skill.name : skillId}</div>
                                                            <div className="text-gray-300 mb-1">{skill?.description}</div>
                                                            <div className="flex gap-2 font-mono text-blue-300">
                                                                <span>消耗: {skill?.cost} TP</span>
                                                                {skill?.cooldown && <span>CD: {skill.cooldown}</span>}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="text-gray-400 italic">暂无技能，请前往训练场学习。</div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex-1 flex flex-col border border-gray-200 rounded-lg bg-white overflow-hidden">
                                    <div className="p-2 bg-gray-100 border-b border-gray-200 font-bold text-xs text-gray-600 flex justify-between items-center">
                                        <span>{selectedSlot ? `更换装备: ${getSlotName(selectedSlot)}` : '请点击左侧装备槽位'}</span>
                                        {selectedSlot && currentRPG.equipment[selectedSlot] && (
                                            <button onClick={() => handleUnequip(selectedSlot!)} className="text-[10px] text-red-500 hover:underline">卸下</button>
                                        )}
                                    </div>
                                    <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                                        {selectedSlot ? (
                                            <>
                                                {filterVaultForSlot(selectedSlot).length > 0 ? (
                                                    filterVaultForSlot(selectedSlot).map(item => {
                                                        const def = EQUIPMENT_DEFS[item.defId];
                                                        return (
                                                            <button 
                                                                key={item.uid} 
                                                                onClick={() => handleEquip(item.uid)}
                                                                className="w-full flex items-center gap-3 p-2 bg-white border border-gray-200 rounded hover:border-blue-400 hover:shadow-sm transition-all text-left group"
                                                            >
                                                                <div className={`w-8 h-8 rounded flex-shrink-0 flex items-center justify-center bg-gray-50 border border-gray-100`}>
                                                                    <DynamicIcon name={def.iconName} size={16} />
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="font-bold text-xs text-gray-800 flex justify-between">
                                                                        <span>{def.name}</span>
                                                                        {def.rarity !== 'COMMON' && <span className="text-[8px] px-1 rounded bg-yellow-100 text-yellow-700">{getRarityName(def.rarity)}</span>}
                                                                    </div>
                                                                    <div className="text-[9px] text-gray-500 flex gap-2 mt-0.5 flex-wrap">
                                                                        {def.baseStats.atk ? <span className="text-red-500">攻+{def.baseStats.atk}</span> : ''}
                                                                        {def.baseStats.def ? <span className="text-blue-500">防+{def.baseStats.def}</span> : ''}
                                                                        {def.baseStats.matk ? <span className="text-purple-500">魔攻+{def.baseStats.matk}</span> : ''}
                                                                        {def.baseStats.mdef ? <span className="text-indigo-500">魔防+{def.baseStats.mdef}</span> : ''}
                                                                        {def.baseStats.spd ? <span className="text-yellow-600">速+{def.baseStats.spd}</span> : ''}
                                                                        
                                                                        {def.bonusStats?.str ? <span className="text-gray-600 font-bold">力+{def.bonusStats.str}</span> : ''}
                                                                        {def.bonusStats?.vit ? <span className="text-gray-600 font-bold">体+{def.bonusStats.vit}</span> : ''}
                                                                        {def.bonusStats?.dex ? <span className="text-gray-600 font-bold">灵+{def.bonusStats.dex}</span> : ''}
                                                                        {def.bonusStats?.agi ? <span className="text-gray-600 font-bold">敏+{def.bonusStats.agi}</span> : ''}
                                                                        {def.bonusStats?.int ? <span className="text-gray-600 font-bold">智+{def.bonusStats.int}</span> : ''}
                                                                        {def.bonusStats?.luk ? <span className="text-gray-600 font-bold">运+{def.bonusStats.luk}</span> : ''}
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        );
                                                    })
                                                ) : (
                                                    <div className="text-center text-gray-400 text-xs py-10">
                                                        <Backpack size={24} className="mx-auto mb-2 opacity-20"/>
                                                        库存中没有适合该槽位的装备
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="text-center text-gray-400 text-xs py-10">
                                                <Sword size={24} className="mx-auto mb-2 opacity-20"/>
                                                点击左侧装备栏位进行更换
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-10 text-center">
                        <User size={48} className="text-gray-200 mb-4 mx-auto"/>
                        <p>请在左侧列表中选择一名员工查看详情</p>
                    </div>
                )}
            
                {/* 5. BOTTOM: ACTION AREA (Reduced tabs, filtered view) */}
                <div className="border-t border-gray-300 bg-gray-50 p-3 flex flex-col relative flex-shrink-0" style={{ height: bottomPanelHeight }}>
                    <div className="absolute -top-1.5 left-0 w-full h-3 cursor-row-resize hover:bg-blue-400/20 z-10 flex justify-center items-center group" onMouseDown={(e) => { e.preventDefault(); setIsResizingBottom(true); }}>
                        <div className="w-10 h-1 bg-gray-300 rounded-full group-hover:bg-blue-400 transition-colors"></div>
                    </div>
                    
                    <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center bg-gray-200 rounded-full p-0.5 shadow-inner">
                            <button onClick={() => setActionMode('POLICY')} className={`px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${actionMode === 'POLICY' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}><Ban size={10}/> 配给政策</button>
                            <button onClick={() => setActionMode('FEED')} disabled={!selectedWorker} className={`px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${actionMode === 'FEED' ? 'bg-blue-600 shadow text-white' : 'text-gray-500 hover:text-gray-700 disabled:opacity-30'}`}><Utensils size={10}/> 投喂/治疗</button>
                        </div>
                        
                        <div className="flex gap-1">
                            {[{ id: 'ALL', label: '全部' }, { id: 'RAW', label: '生鲜' }, { id: 'DISH', label: '料理' }, { id: 'MED', label: '医药' }].map(tab => (
                                <button key={tab.id} onClick={() => setFoodTab(tab.id as FoodTab)} className={`text-[9px] px-3 py-1 rounded border transition-colors ${foodTab === tab.id ? 'bg-white border-blue-300 text-blue-700 font-bold shadow-sm' : 'bg-transparent border-transparent text-gray-500 hover:bg-gray-200'}`}>
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <>
                        <div className="text-[10px] text-gray-400 italic mb-2 px-1 flex justify-between">
                            <span>{actionMode === 'POLICY' ? "点击物资以全局禁用/启用自动消耗" : (selectedWorker ? `正在为 ${selectedWorker.name} 挑选补给` : "请先选择员工")}</span>
                            <span className="flex items-center gap-1"><Filter size={10}/> 过滤: {foodTab}</span>
                        </div>
                        <div className={`flex-1 overflow-y-auto custom-scrollbar border rounded bg-white p-2 shadow-inner transition-all ${actionMode === 'FEED' ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-200'}`}>
                            {displayItems.length > 0 ? (
                                <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
                                    {displayItems.map(food => {
                                        const isAllowed = resources.foodAllowList[food.type] !== false;
                                        const count = resources.inventory[food.type] || 0;
                                        const isFav = selectedWorker && selectedWorker.favoriteFood === food.type;
                                        let tagMatchScore = 0;
                                        if (selectedWorker && food.tags) {
                                            food.tags.forEach(t => {
                                                if (selectedWorker.likedTags?.includes(t)) tagMatchScore += 1;
                                                if (selectedWorker.dislikedTags?.includes(t)) tagMatchScore -= 1;
                                            });
                                        }
                                        const isMed = food.category === ItemCategory.MEDICINE;
                                        const bgClass = isMed 
                                            ? (actionMode === 'FEED' ? 'bg-red-50 border-red-200 hover:bg-red-100' : 'bg-white border-red-100') 
                                            : (actionMode === 'POLICY' 
                                                ? (isAllowed ? 'bg-white border-green-200' : 'bg-red-50 border-red-200 grayscale opacity-70') 
                                                : (tagMatchScore > 0 ? 'bg-green-50 border-green-300' : (tagMatchScore < 0 ? 'bg-gray-100 border-gray-300 opacity-80' : 'bg-white border-blue-200')));

                                        return (
                                            <button key={food.type} onClick={() => handleFoodClick(food.type)} className={`flex items-center gap-2 p-1.5 rounded border transition-all relative hover:scale-[1.02] active:scale-95 ${bgClass}`}>
                                                <div className={`w-6 h-6 rounded flex items-center justify-center shadow-inner ${isMed ? 'bg-white border border-red-100' : 'bg-gray-100'}`}><DynamicIcon name={food.iconName} size={14} className={isMed ? "text-red-500" : ""} /></div>
                                                <div className="min-w-0 flex-1 text-left">
                                                    <div className={`text-[10px] font-bold truncate ${!isAllowed && actionMode === 'POLICY' ? 'text-red-700 line-through' : 'text-gray-700'}`}>{food.name}</div>
                                                    <div className="text-[9px] text-gray-500 font-mono flex justify-between"><span>x{count}</span>{actionMode === 'FEED' && (<span className={tagMatchScore > 0 ? "text-green-600 font-bold" : "text-gray-400"}>{tagMatchScore > 0 ? "推荐" : ""}</span>)}</div>
                                                </div>
                                                {isFav && <Heart size={8} className="absolute top-1 right-1 text-red-500 fill-red-500 animate-pulse"/>}
                                                {actionMode === 'POLICY' && !isAllowed && <X size={10} className="absolute top-0.5 right-0.5 text-red-600"/>}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex h-full items-center justify-center text-gray-400 text-xs italic">
                                    没有符合条件的库存物品。
                                </div>
                            )}
                        </div>
                    </>
                </div>
            </div>
        </div>

        {/* --- DIARY MODAL (NEW) --- */}
        {showDiaryModal && selectedWorker && (
            <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200" onClick={() => setShowDiaryModal(false)}>
                <div className="bg-white w-[500px] max-h-[70vh] rounded-lg shadow-2xl flex flex-col animate-in zoom-in-95 border-2 border-gray-300" onClick={(e) => e.stopPropagation()}>
                    <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-lg">
                        <div className="flex items-center gap-3">
                            <Avatar worker={selectedWorker} size={40} className="bg-white border-2 border-white shadow-sm"/>
                            <div>
                                <h3 className="font-bold text-gray-800">{selectedWorker.name}的日记</h3>
                                <div className="text-[10px] text-gray-500 italic">"每一天都是新的挑战..."</div>
                            </div>
                        </div>
                        <button onClick={() => setShowDiaryModal(false)}><X size={20} className="text-gray-400 hover:text-red-500"/></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-[#fcfbf9]">
                        {selectedWorker.diaryHistory.length > 0 ? (
                            selectedWorker.diaryHistory.map((entry: any, idx: number) => (
                                <div key={idx} className="relative pl-6 pb-6 border-l-2 border-gray-200 last:border-0 last:pb-0">
                                    <div className="absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full bg-blue-400 ring-4 ring-white"></div>
                                    <div className="text-xs font-bold text-gray-400 mb-1 font-mono">Day {entry.day}</div>
                                    <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm text-sm text-gray-700 italic relative">
                                        <div className="absolute -left-1 top-3 w-2 h-2 bg-white border-b border-l border-gray-200 transform rotate-45"></div>
                                        "{entry.content}"
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center text-gray-400 italic py-10">暂无日记记录。</div>
                        )}
                    </div>
                </div>
            </div>
        )}

        {showFireConfirm && selectedWorker && (
            <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white p-6 rounded-lg shadow-2xl border-2 border-red-100 max-w-sm w-full mx-4 text-center transform animate-in zoom-in-95">
                    <div className="p-3 bg-red-100 rounded-full text-red-600 mb-4 w-fit mx-auto shadow-inner"><AlertTriangle size={32} /></div>
                    <h3 className="text-lg font-bold mb-2 text-gray-800">确认解雇?</h3>
                    <p className="text-sm text-gray-600 mb-6 leading-relaxed">确定要解雇 <span className="font-bold text-gray-900 border-b border-red-300">{selectedWorker.name}</span> 吗？</p>
                    <div className="flex gap-3">
                        <button onClick={() => setShowFireConfirm(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md font-bold hover:bg-gray-200 transition-colors">取消</button>
                        <button onClick={confirmFire} className="flex-1 py-2.5 bg-red-600 text-white rounded-md font-bold hover:bg-red-700 shadow-md active:scale-95 transition-all">确认解除劳动合同</button>
                    </div>
                </div>
            </div>
        )}

        {tooltip && (
            <div className="fixed z-[120] bg-gray-900/95 text-white text-[11px] p-2.5 rounded-md shadow-2xl pointer-events-none whitespace-pre-wrap border border-gray-700 animate-in fade-in slide-in-from-top-1" style={{ top: tooltip.y + 12, left: tooltip.x + 12, maxWidth: '220px' }}>{tooltip.text}</div>
        )}
    </div>
  );
};
