
import React, { useState, useEffect, useRef } from 'react';
import { WorkerData, ResourceState, ItemType, ItemCategory, GameState } from '../../types';
import { ITEMS } from '../../data/items';
import { TRAITS } from '../../data/traits';
import { BUILDINGS } from '../../data/gameData';
import { User, Heart, Battery, BookOpen, Ban, CheckCircle, Utensils, Smile, Briefcase, Ruler, Weight, UserX, Edit3, ArrowRight, ToggleLeft, ToggleRight, HelpCircle, Thermometer, Frown, Plus, Save, X, AlertTriangle } from 'lucide-react';
import { DynamicIcon } from '../Icons';
import { HUNGER_THRESHOLD } from '../../systems/workerSystem';

// --- Avatar Component ---
const WorkerAvatar: React.FC<{ worker: WorkerData, size?: number, className?: string }> = ({ worker, size = 48, className = "" }) => {
    const avatarUrl = worker.avatarRef 
        ? `https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/Excel/${worker.avatarRef}.jpg` 
        : null;
    
    if (avatarUrl) {
        return (
            <img 
                src={avatarUrl} 
                alt={worker.name} 
                className={`object-cover rounded-lg border-2 border-gray-100 ${className}`}
                style={{ width: size, height: size }}
                onError={(e) => { 
                    (e.target as HTMLImageElement).style.display = 'none'; 
                    const fallback = (e.target as HTMLImageElement).parentElement?.querySelector('.fallback-icon');
                    if (fallback) fallback.classList.remove('hidden');
                }}
            />
        );
    }

    return (
        <div 
            className={`bg-gray-100 rounded-lg flex items-center justify-center border-2 border-gray-200 text-gray-400 ${className}`}
            style={{ width: size, height: size }}
        >
            <User size={size * 0.6} className={worker.gender === '男' ? "text-blue-400" : "text-pink-400"} />
        </div>
    );
};

export const StaffView: React.FC<any> = ({ workers, resources, grid, onToggleFoodPolicy, onClose, onRenameWorker, onFireWorker, onManualFeed, onPraiseWorker }) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(workers.length > 0 ? workers[0].id : null);
  const [actionMode, setActionMode] = useState<'POLICY' | 'FEED'>('POLICY'); 
  
  // Layout State - Adjusted defaults for better proportions
  const [leftPanelWidth, setLeftPanelWidth] = useState(240); // px (slightly smaller list)
  const [bottomPanelHeight, setBottomPanelHeight] = useState(180); // px
  const [isResizingLeft, setIsResizingLeft] = useState(false);
  const [isResizingBottom, setIsResizingBottom] = useState(false);

  // Edit State
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");

  // Modal & Tooltip State
  const [showFireConfirm, setShowFireConfirm] = useState(false);
  const [tooltip, setTooltip] = useState<{text: string, x: number, y: number} | null>(null);

  const selectedWorker = workers.find(w => w.id === selectedWorkerId);

  // --- RESIZING HANDLERS ---
  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (isResizingLeft) {
              const newWidth = e.clientX - 16; // Offset by outer padding
              if (newWidth > 180 && newWidth < 400) setLeftPanelWidth(newWidth);
          }
          if (isResizingBottom) {
              const containerH = document.getElementById('staff-view-container')?.getBoundingClientRect().height || 600;
              // Adjusted calculation logic
              const newHeight = containerH - (e.clientY - 130); 
              if (newHeight > 100 && newHeight < 400) setBottomPanelHeight(newHeight);
          }
      };

      const handleMouseUp = () => {
          setIsResizingLeft(false);
          setIsResizingBottom(false);
      };

      if (isResizingLeft || isResizingBottom) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
          document.body.style.cursor = isResizingLeft ? 'col-resize' : 'row-resize';
      } else {
          document.body.style.cursor = 'default';
      }

      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
          document.body.style.cursor = 'default';
      };
  }, [isResizingLeft, isResizingBottom]);


  // Helper to get job name
  const getJobName = (worker: WorkerData) => {
      if (!worker.assignedCellId) return "空闲中";
      for (const row of grid) {
          for (const cell of row) {
              if (cell.id === worker.assignedCellId) {
                  return `${BUILDINGS[cell.type]?.name || cell.type} (${cell.id})`;
              }
          }
      }
      return "未知岗位";
  };

  // Helper for Trait Tooltips
  const getTraitTooltip = (trait: any) => {
      if (!trait) return "";
      let effects = [];
      if (trait.effects.maxSatietyMod) effects.push(`饱食上限: ${trait.effects.maxSatietyMod > 0 ? '+' : ''}${trait.effects.maxSatietyMod}`);
      if (trait.effects.consumptionMod) effects.push(`食物消耗: x${trait.effects.consumptionMod}`);
      if (trait.effects.happinessMod) effects.push(`心情修正: ${trait.effects.happinessMod > 0 ? '+' : ''}${trait.effects.happinessMod}`);
      if (trait.effects.workSpeedMod) effects.push(`工作效率: x${trait.effects.workSpeedMod}`);
      
      return `${trait.name}\n---\n${trait.description}\n\n[具体效果]\n${effects.join('\n') || "无特殊数值修正"}`;
  };

  const getBarColor = (val: number, max: number, isReverse: boolean = false) => {
      const pct = val / max;
      if (pct >= 0.7) return "bg-green-500";
      if (pct > 0.3) return "bg-yellow-500";
      return "bg-red-500";
  };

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

  const cancelEditing = () => {
      setIsEditingName(false);
  };

  const handleFireClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (selectedWorker) setShowFireConfirm(true);
  };

  const confirmFire = () => {
      if (!selectedWorker) return;
      const idx = workers.findIndex(w => w.id === selectedWorker.id);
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
      } else {
          if (selectedWorker) {
              onManualFeed(selectedWorker.id, itemType);
          }
      }
  };

  const handlePraise = () => {
      if (selectedWorker && onPraiseWorker) {
          onPraiseWorker(selectedWorker.id);
      }
  }

  const allFoods = Object.values(ITEMS).filter(i => 
    (i.category === ItemCategory.FOOD || i.category === ItemCategory.CROP || i.category === ItemCategory.PRODUCT) && (i.nutrition || 0) > 0
  );
  const allMedicines = Object.values(ITEMS).filter(i => i.category === ItemCategory.MEDICINE);

  return (
    <div className="flex flex-1 h-full bg-[#f3f2f1] overflow-hidden relative" id="staff-view-container">
        <div className="absolute inset-2 bg-white shadow-lg border border-gray-300 flex rounded-sm overflow-hidden mb-8"> {/* Added mb-8 for global log visibility */}
            
            {/* LEFT: ROSTER LIST */}
            <div 
                className="border-r border-gray-200 flex flex-col bg-gray-50 relative flex-shrink-0"
                style={{ width: leftPanelWidth }}
            >
                <div className="p-3 border-b border-gray-200 bg-gray-100 font-bold text-gray-700 text-sm flex justify-between items-center">
                    <span>员工名册 ({workers.length})</span>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {workers.map(worker => (
                        <div 
                            key={worker.id}
                            onClick={() => { setSelectedWorkerId(worker.id); setIsEditingName(false); }}
                            className={`p-2 border-b border-gray-200 cursor-pointer flex items-center justify-between transition-colors
                                ${selectedWorkerId === worker.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-white'}
                            `}
                        >
                            <div className="flex items-center gap-2 overflow-hidden">
                                <div className="flex-shrink-0 relative w-[32px] h-[32px]">
                                    <WorkerAvatar worker={worker} size={32} className="bg-white" />
                                    {worker.status !== 'ACTIVE' && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg z-10">
                                            <Thermometer size={14} className="text-white"/>
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="font-bold text-xs text-gray-800 flex items-center gap-2 truncate">
                                        {worker.name}
                                        {worker.health < 50 && <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"/>}
                                    </div>
                                    <div className="text-[9px] text-gray-500 flex items-center gap-1 truncate">
                                        {getJobName(worker)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                
                {/* Drag Handle Right */}
                <div 
                    className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-400 transition-colors z-10"
                    onMouseDown={(e) => { e.preventDefault(); setIsResizingLeft(true); }}
                ></div>
            </div>

            {/* RIGHT: DETAILS & PANTRY */}
            <div className="flex-1 flex flex-col bg-white overflow-hidden min-w-0">
                {selectedWorker ? (
                    <div className="flex flex-col h-full overflow-hidden">
                        {/* Profile Header */}
                        <div className="p-4 border-b border-gray-200 flex gap-4 items-start bg-gradient-to-r from-gray-50 to-white relative flex-shrink-0">
                            <div className="relative group w-[72px] h-[72px]">
                                <WorkerAvatar worker={selectedWorker} size={72} className="bg-white shadow-sm" />
                                <div className="absolute bottom-0 w-full text-center text-[9px] bg-white/80 text-gray-600 rounded-b-lg backdrop-blur-sm border-t border-gray-100 z-10">
                                    {selectedWorker.age}岁
                                </div>
                            </div>
                            
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-col gap-0.5 w-full">
                                        <div className="flex items-center gap-2 h-7">
                                            {isEditingName ? (
                                                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2">
                                                    <input 
                                                        autoFocus
                                                        type="text" 
                                                        value={editNameValue} 
                                                        onChange={(e) => setEditNameValue(e.target.value)}
                                                        onKeyDown={(e) => { if(e.key === 'Enter') saveName(); if(e.key === 'Escape') cancelEditing(); }}
                                                        className="text-lg font-bold border-b-2 border-blue-500 focus:outline-none bg-transparent w-32"
                                                    />
                                                    <button onClick={saveName} className="p-0.5 bg-green-100 text-green-700 rounded hover:bg-green-200"><CheckCircle size={14}/></button>
                                                    <button onClick={cancelEditing} className="p-0.5 bg-gray-100 text-gray-500 rounded hover:bg-gray-200"><X size={14}/></button>
                                                </div>
                                            ) : (
                                                <>
                                                    <h2 className="text-lg font-bold text-gray-800 truncate">{selectedWorker.name}</h2>
                                                    <button onClick={startEditing} className="text-gray-400 hover:text-blue-600 p-0.5 rounded hover:bg-blue-50 transition-colors" title="修改名字">
                                                        <Edit3 size={12} />
                                                    </button>
                                                </>
                                            )}
                                            
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ml-2
                                                ${selectedWorker.status === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}
                                            `}>
                                                {selectedWorker.status === 'ACTIVE' ? '健康' : (selectedWorker.status === 'SICK' ? '生病' : '住院中')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <button onClick={handlePraise} className="flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded text-[10px] hover:bg-yellow-200 font-bold border border-yellow-200 shadow-sm active:scale-95 transition-all" title="消耗5体力, +5心情">
                                            <Smile size={12}/> 夸奖
                                        </button>
                                        <button onClick={handleFireClick} className="flex items-center gap-1 px-2 py-1 bg-white text-red-600 rounded text-[10px] hover:bg-red-50 font-bold border border-red-200 shadow-sm active:scale-95 transition-all" title="解雇该员工">
                                            <UserX size={12}/> 解雇
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="text-[10px] text-gray-500 mt-1 flex gap-2 items-center flex-wrap">
                                    <span className="flex items-center gap-1 bg-gray-100 px-1.5 py-0.5 rounded" title="性别"><User size={10}/> {selectedWorker.gender}</span>
                                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-gray-400 inline-block"/> 发色: {selectedWorker.hairColor}</span>
                                    <span className="flex items-center gap-1 font-bold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100" title="员工性格"><Smile size={10}/> {selectedWorker.personality}</span>
                                    <span className="flex items-center gap-1 text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100"><Heart size={10} className="fill-red-100"/> 最爱: {ITEMS[selectedWorker.favoriteFood]?.name || "无"}</span>
                                </div>

                                {selectedWorker.traits && selectedWorker.traits.length > 0 && (
                                    <div className="mt-2 flex gap-1">
                                        {selectedWorker.traits.map(tid => {
                                            const t = TRAITS[tid];
                                            return t ? (
                                                <div 
                                                    key={tid} 
                                                    className={`text-[9px] px-1.5 py-0.5 rounded border shadow-sm cursor-help hover:scale-105 transition-transform ${t.color}`}
                                                    onMouseEnter={(e) => setTooltip({text: getTraitTooltip(t), x: e.clientX, y: e.clientY})}
                                                    onMouseLeave={() => setTooltip(null)}
                                                >
                                                    {t.name}
                                                </div>
                                            ) : null;
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 border-b border-gray-200 flex-shrink-0">
                             <div className="bg-white p-2 border border-gray-200 rounded shadow-sm space-y-2">
                                {/* ... Stats Bars ... */}
                                <div>
                                    <div className="text-[10px] text-gray-500 mb-0.5 flex justify-between font-bold">
                                        <span className="flex items-center gap-1"><Heart size={10} className="text-red-500"/> 健康</span>
                                        <span>{selectedWorker.health.toFixed(0)} / {selectedWorker.maxHealth}</span>
                                    </div>
                                    <div className="relative w-full h-1.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                        <div className={`h-full transition-all duration-500 ${getBarColor(selectedWorker.health, selectedWorker.maxHealth||100)}`} style={{width: `${(selectedWorker.health/(selectedWorker.maxHealth||100))*100}%`}}></div>
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-gray-500 mb-0.5 flex justify-between font-bold">
                                        <span className="flex items-center gap-1"><Smile size={10} className="text-yellow-500"/> 心情</span>
                                        <span>{selectedWorker.mood.toFixed(0)}%</span>
                                    </div>
                                    <div className="relative w-full h-1.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                        <div className={`h-full transition-all duration-500 ${getBarColor(selectedWorker.mood, 100)}`} style={{width: `${selectedWorker.mood}%`}}></div>
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[10px] text-gray-500 mb-0.5 flex justify-between font-bold">
                                        <span className="flex items-center gap-1"><Utensils size={10} className="text-orange-500"/> 饱食</span>
                                        <span>{selectedWorker.satiety.toFixed(1)} / {selectedWorker.maxSatiety}</span>
                                    </div>
                                    <div className="relative w-full h-1.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                        <div className="absolute top-0 bottom-0 w-[1px] bg-red-400 z-10" style={{left: `${(HUNGER_THRESHOLD / selectedWorker.maxSatiety) * 100}%`}} title="饥饿线"/>
                                        <div className={`h-full transition-all duration-500 ${getBarColor(selectedWorker.satiety, selectedWorker.maxSatiety)}`} style={{width: `${(selectedWorker.satiety/selectedWorker.maxSatiety)*100}%`}}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-2 border border-gray-200 rounded shadow-sm flex flex-col justify-between text-[10px]">
                                <div>
                                    <div className="text-gray-400 mb-1 uppercase font-bold">当前状态</div>
                                    <div className="font-bold text-gray-700 flex items-center gap-2 truncate">
                                        <div className={`w-1.5 h-1.5 rounded-full ${selectedWorker.assignedCellId ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                                        {getJobName(selectedWorker)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-gray-500 mt-1 p-1 bg-gray-50 rounded border border-gray-100">
                                        <div>连续工作: <span className="font-mono font-bold text-gray-800">{selectedWorker.consecutiveWorkDays || 0} 天</span></div>
                                        { (selectedWorker.consecutiveWorkDays || 0) > 7 && <div className="text-red-500 mt-0.5 flex items-center gap-1"><Frown size={10}/> 过劳状态</div> }
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Diary Section */}
                        <div className="flex-1 p-3 overflow-hidden flex flex-col min-h-0 bg-white">
                            <h3 className="font-bold text-gray-700 mb-1 flex items-center gap-2 text-[10px] uppercase tracking-wide text-gray-400">
                                <BookOpen size={12} /> 个人日志
                            </h3>
                            <div className="flex-1 overflow-y-auto custom-scrollbar bg-gray-50 border border-gray-200 rounded p-2 space-y-2">
                                {selectedWorker.diaryHistory.length > 0 ? (
                                    selectedWorker.diaryHistory.map((entry, idx) => (
                                        <div key={idx} className="flex gap-2 text-xs group border-b border-gray-100 pb-1 last:border-0 last:pb-0">
                                            <div className="w-10 flex-shrink-0 text-gray-400 font-mono text-[10px] pt-0.5">
                                                Day {entry.day}
                                            </div>
                                            <div className="text-gray-700 italic">
                                                "{entry.content}"
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-gray-400 italic text-xs">暂无日记记录。</div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-2">
                        <User size={48} className="text-gray-200"/>
                        <div>选择一名员工查看详情</div>
                    </div>
                )}
            
                {/* BOTTOM: ACTION AREA (Pantry vs Feeding) */}
                <div 
                    className="border-t border-gray-300 bg-gray-50 p-3 flex flex-col relative flex-shrink-0"
                    style={{ height: bottomPanelHeight }}
                >
                    {/* Resizer Handle Top */}
                    <div 
                        className="absolute top-0 left-0 w-full h-1 cursor-row-resize hover:bg-blue-400 transition-colors z-10"
                        onMouseDown={(e) => { e.preventDefault(); setIsResizingBottom(true); }}
                    ></div>

                    <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center bg-gray-200 rounded-full p-0.5">
                            <button 
                                onClick={() => setActionMode('POLICY')} 
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${actionMode === 'POLICY' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <Ban size={10}/> 配给政策
                            </button>
                            <button 
                                onClick={() => setActionMode('FEED')} 
                                disabled={!selectedWorker}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${actionMode === 'FEED' ? 'bg-blue-600 shadow text-white' : 'text-gray-500 hover:text-gray-700 disabled:opacity-50'}`}
                            >
                                <Utensils size={10}/> 投喂/治疗
                            </button>
                        </div>
                        {actionMode === 'FEED' && selectedWorker && <div className="text-[10px] text-blue-600 flex items-center gap-1"><ArrowRight size={10}/> 点击物品使用 (隐藏无库存)</div>}
                        {actionMode === 'POLICY' && <div className="text-[10px] text-gray-500">点击切换全局允许状态</div>}
                    </div>

                    <div className={`flex-1 overflow-y-auto custom-scrollbar border rounded bg-white p-2 transition-colors ${actionMode === 'FEED' ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-200'}`}>
                        <div className="grid grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                            {/* Medicine First if Feed Mode */}
                            {actionMode === 'FEED' && allMedicines.map(med => {
                                const count = resources.inventory[med.type] || 0;
                                // Filter out 0 stock items in FEED mode
                                if (count <= 0) return null;

                                return (
                                    <button 
                                        key={med.type}
                                        onClick={() => handleFoodClick(med.type)}
                                        className={`flex items-center gap-2 p-1.5 rounded border text-left transition-all relative overflow-hidden group
                                            ${count > 0 ? 'bg-red-50 border-red-200 hover:bg-red-100 hover:border-red-400 cursor-pointer' : 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed'}
                                        `}
                                    >
                                        <div className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 bg-white border border-red-100`}>
                                            <DynamicIcon name={med.iconName} size={14} className="text-red-500"/>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-[10px] font-bold truncate text-red-800">{med.name}</div>
                                            <div className="text-[9px] text-gray-500">x{count}</div>
                                        </div>
                                    </button>
                                );
                            })}

                            {allFoods.map(food => {
                                const isAllowed = resources.foodAllowList[food.type] !== false; // Default true
                                const count = resources.inventory[food.type] || 0;
                                const isFav = selectedWorker && selectedWorker.favoriteFood === food.type;
                                
                                // Filter out 0 stock items in FEED mode
                                if (actionMode === 'FEED' && count <= 0) return null;

                                return (
                                    <button 
                                        key={food.type}
                                        onClick={() => handleFoodClick(food.type)}
                                        className={`flex items-center gap-2 p-1.5 rounded border text-left transition-all relative overflow-hidden group
                                            ${actionMode === 'POLICY' 
                                                ? (isAllowed ? 'bg-white border-green-200 hover:border-green-400' : 'bg-red-50 border-red-200 opacity-80')
                                                : (count > 0 ? 'bg-white border-blue-200 hover:bg-blue-50 hover:border-blue-400 cursor-pointer' : 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed')
                                            }
                                        `}
                                    >
                                        <div className={`w-6 h-6 rounded flex items-center justify-center flex-shrink-0 ${isAllowed && actionMode === 'POLICY' ? 'bg-gray-100' : (actionMode === 'POLICY' ? 'bg-red-100' : 'bg-blue-50')}`}>
                                            {food.iconName ? <DynamicIcon name={food.iconName} size={14} /> : <Utensils size={14} />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className={`text-[10px] font-bold truncate ${!isAllowed && actionMode === 'POLICY' ? 'text-red-700 line-through' : 'text-gray-700'}`}>{food.name}</div>
                                            <div className="text-[9px] text-gray-500">x{count}</div>
                                        </div>
                                        
                                        {/* Status Icons */}
                                        <div className="absolute top-1 right-1 flex gap-1">
                                            {isFav && <Heart size={8} className="text-red-500 fill-red-500"/>}
                                            {actionMode === 'POLICY' && !isFav && (isAllowed ? <CheckCircle size={8} className="text-green-500"/> : <Ban size={8} className="text-red-500"/>)}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* CUSTOM MODAL FOR FIRING CONFIRMATION */}
        {showFireConfirm && selectedWorker && (
            <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-white p-6 rounded-lg shadow-xl border-2 border-red-100 max-w-sm w-full mx-4 flex flex-col items-center text-center animate-in zoom-in-95 duration-200">
                    <div className="p-3 bg-red-100 rounded-full text-red-600 mb-4">
                        <AlertTriangle size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 mb-2">确认解雇</h3>
                    <p className="text-sm text-gray-600 mb-6">
                        您确定要解雇 <span className="font-bold text-gray-900 text-base">{selectedWorker.name}</span> 吗？
                        <br/>
                        <span className="text-xs text-red-500 mt-2 block">此操作不可撤销，该员工将永久离开农场。</span>
                    </p>
                    <div className="flex gap-3 w-full">
                        <button 
                            onClick={() => setShowFireConfirm(false)} 
                            className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 font-bold text-sm transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={confirmFire} 
                            className="flex-1 py-2.5 bg-red-600 text-white rounded-md hover:bg-red-700 font-bold text-sm shadow-md transition-colors"
                        >
                            确认解雇
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* CUSTOM HOVER TOOLTIP */}
        {tooltip && (
            <div 
                className="fixed z-[60] bg-gray-900/95 text-white text-[11px] p-2.5 rounded-md shadow-xl pointer-events-none whitespace-pre-wrap leading-relaxed border border-gray-700"
                style={{ top: tooltip.y + 12, left: tooltip.x + 12, maxWidth: '220px' }}
            >
                {tooltip.text}
            </div>
        )}
    </div>
  );
};
