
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
  
  // Layout State
  const [leftPanelWidth, setLeftPanelWidth] = useState(300); // px
  const [bottomPanelHeight, setBottomPanelHeight] = useState(200); // px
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
              if (newWidth > 200 && newWidth < 600) setLeftPanelWidth(newWidth);
          }
          if (isResizingBottom) {
              // Height = Total Window Height - Mouse Y - Bottom Padding (16)
              // This is a bit tricky due to absolute positioning.
              // Easier: Mouse Y is top of bottom panel.
              // Total Height of Container ~ Window Height - Top Bar - Ribbon.
              // Let's assume the container is roughly the window size minus margins.
              const containerH = document.getElementById('staff-view-container')?.getBoundingClientRect().height || 600;
              const newHeight = containerH - (e.clientY - 130); // 130 is rough offset of TopBar+Ribbon
              // Alternatively, stick to simple delta if possible, but absolute coords are more robust here.
              // Let's rely on Flexbox: Bottom Height is fixed, Top part takes remainder.
              // Actually, e.clientY is absolute. The bottom edge of container is window.innerHeight - 16.
              const bottomEdge = window.innerHeight - 16;
              const newH = bottomEdge - e.clientY;
              if (newH > 100 && newH < 500) setBottomPanelHeight(newH);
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

  // Trigger Modal instead of window.confirm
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
        <div className="absolute inset-4 bg-white shadow-lg border border-gray-300 flex rounded-sm overflow-hidden">
            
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
                            className={`p-3 border-b border-gray-200 cursor-pointer flex items-center justify-between transition-colors
                                ${selectedWorkerId === worker.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-white'}
                            `}
                        >
                            <div className="flex items-center gap-3 overflow-hidden">
                                <div className="flex-shrink-0 relative w-[36px] h-[36px]">
                                    <WorkerAvatar worker={worker} size={36} className="bg-white" />
                                    <div className="fallback-icon hidden absolute inset-0 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-gray-200">
                                         <User size={20} className="text-gray-400" />
                                    </div>
                                    {worker.status !== 'ACTIVE' && (
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg z-10">
                                            <Thermometer size={16} className="text-white"/>
                                        </div>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="font-bold text-sm text-gray-800 flex items-center gap-2 truncate">
                                        {worker.name}
                                        {worker.health < 50 && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"/>}
                                    </div>
                                    <div className="text-[10px] text-gray-500 flex items-center gap-1 truncate">
                                        <Briefcase size={10} /> {getJobName(worker)}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-1 w-16 flex-shrink-0">
                                <div className="w-full flex items-center gap-1" title={`健康: ${worker.health.toFixed(0)}`}>
                                    <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                        <div className={`h-full ${getBarColor(worker.health, worker.maxHealth || 100)}`} style={{width: `${(worker.health/(worker.maxHealth||100))*100}%`}}></div>
                                    </div>
                                    <Heart size={8} className="text-red-400" />
                                </div>
                                <div className="w-full flex items-center gap-1" title={`心情: ${worker.mood.toFixed(0)}`}>
                                    <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                        <div className={`h-full ${getBarColor(worker.mood || 50, 100)}`} style={{width: `${(worker.mood/100)*100}%`}}></div>
                                    </div>
                                    <Smile size={8} className="text-yellow-500" />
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
            <div className="flex-1 flex flex-col bg-white overflow-hidden">
                {selectedWorker ? (
                    <div className="flex flex-col h-full overflow-hidden">
                        {/* Profile Header */}
                        <div className="p-6 border-b border-gray-200 flex gap-6 items-start bg-gradient-to-r from-gray-50 to-white relative flex-shrink-0">
                            {/* ... (Existing Profile Header Content) ... */}
                            <div className="relative group w-[96px] h-[96px]">
                                <WorkerAvatar worker={selectedWorker} size={96} className="bg-white shadow-sm" />
                                <div className="fallback-icon hidden absolute inset-0 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-gray-200">
                                     <User size={48} className="text-gray-400" />
                                </div>
                                <div className="absolute bottom-0 w-full text-center text-[10px] bg-white/80 text-gray-600 rounded-b-lg backdrop-blur-sm border-t border-gray-100 z-10">
                                    {selectedWorker.age}岁
                                </div>
                            </div>
                            
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-col gap-1 w-full">
                                        <div className="flex items-center gap-2 h-9">
                                            {isEditingName ? (
                                                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2">
                                                    <input 
                                                        autoFocus
                                                        type="text" 
                                                        value={editNameValue} 
                                                        onChange={(e) => setEditNameValue(e.target.value)}
                                                        onKeyDown={(e) => { if(e.key === 'Enter') saveName(); if(e.key === 'Escape') cancelEditing(); }}
                                                        className="text-xl font-bold border-b-2 border-blue-500 focus:outline-none bg-transparent w-40"
                                                    />
                                                    <button onClick={saveName} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200"><CheckCircle size={16}/></button>
                                                    <button onClick={cancelEditing} className="p-1 bg-gray-100 text-gray-500 rounded hover:bg-gray-200"><X size={16}/></button>
                                                </div>
                                            ) : (
                                                <>
                                                    <h2 className="text-2xl font-bold text-gray-800">{selectedWorker.name}</h2>
                                                    <button onClick={startEditing} className="text-gray-400 hover:text-blue-600 p-1 rounded hover:bg-blue-50 transition-colors" title="修改名字">
                                                        <Edit3 size={16} />
                                                    </button>
                                                </>
                                            )}
                                            
                                            <span className={`text-xs px-2 py-0.5 rounded font-bold border ml-2
                                                ${selectedWorker.status === 'ACTIVE' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}
                                            `}>
                                                {selectedWorker.status === 'ACTIVE' ? '健康' : (selectedWorker.status === 'SICK' ? '生病' : '住院中')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <button onClick={handlePraise} className="flex items-center gap-1 px-3 py-1.5 bg-yellow-100 text-yellow-700 rounded text-xs hover:bg-yellow-200 font-bold border border-yellow-200 shadow-sm active:scale-95 transition-all" title="消耗5体力, +5心情">
                                            <Smile size={14}/> 夸奖
                                        </button>
                                        <button onClick={handleFireClick} className="flex items-center gap-1 px-3 py-1.5 bg-white text-red-600 rounded text-xs hover:bg-red-50 font-bold border border-red-200 shadow-sm active:scale-95 transition-all" title="解雇该员工">
                                            <UserX size={14}/> 解雇
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="text-xs text-gray-500 mt-2 flex gap-4 items-center">
                                    <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded" title="性别"><User size={12}/> {selectedWorker.gender}</span>
                                    <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded" title="身高"><Ruler size={12}/> {selectedWorker.height}cm</span>
                                    <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded" title="体重"><Weight size={12}/> {selectedWorker.weight}kg</span>
                                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-400 inline-block"/> 发色: {selectedWorker.hairColor}</span>
                                </div>

                                <div className="text-sm text-gray-600 mt-3 flex gap-4 items-center">
                                    <span className="flex items-center gap-1 font-bold text-blue-800 bg-blue-50 px-2 py-1 rounded border border-blue-100" title="员工性格"><Smile size={14}/> {selectedWorker.personality}</span>
                                    <span className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100"><Heart size={14} className="fill-red-100"/> 最爱: {ITEMS[selectedWorker.favoriteFood]?.name || "无"}</span>
                                </div>

                                {selectedWorker.traits && selectedWorker.traits.length > 0 && (
                                    <div className="mt-3 flex gap-2">
                                        {selectedWorker.traits.map(tid => {
                                            const t = TRAITS[tid];
                                            return t ? (
                                                <div 
                                                    key={tid} 
                                                    className={`text-[10px] px-2 py-0.5 rounded border shadow-sm cursor-help hover:scale-105 transition-transform ${t.color}`}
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
                        <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 border-b border-gray-200 flex-shrink-0">
                             <div className="bg-white p-3 border border-gray-200 rounded shadow-sm space-y-4">
                                {/* ... Stats Bars ... */}
                                <div>
                                    <div className="text-xs text-gray-500 mb-1 flex justify-between font-bold">
                                        <span className="flex items-center gap-1"><Heart size={12} className="text-red-500"/> 健康 (Health)</span>
                                        <span>{selectedWorker.health.toFixed(0)} / {selectedWorker.maxHealth}</span>
                                    </div>
                                    <div className="relative w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                        <div className={`h-full transition-all duration-500 ${getBarColor(selectedWorker.health, selectedWorker.maxHealth||100)}`} style={{width: `${(selectedWorker.health/(selectedWorker.maxHealth||100))*100}%`}}></div>
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 mb-1 flex justify-between font-bold">
                                        <span className="flex items-center gap-1"><Smile size={12} className="text-yellow-500"/> 心情 (Mood)</span>
                                        <span>{selectedWorker.mood.toFixed(0)}%</span>
                                    </div>
                                    <div className="relative w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                        <div className={`h-full transition-all duration-500 ${getBarColor(selectedWorker.mood, 100)}`} style={{width: `${selectedWorker.mood}%`}}></div>
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 mb-1 flex justify-between font-bold">
                                        <span className="flex items-center gap-1"><Utensils size={12} className="text-orange-500"/> 饱食 (Satiety)</span>
                                        <span>{selectedWorker.satiety.toFixed(1)} / {selectedWorker.maxSatiety}</span>
                                    </div>
                                    <div className="relative w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                        <div className="absolute top-0 bottom-0 w-[2px] bg-red-400 z-10" style={{left: `${(HUNGER_THRESHOLD / selectedWorker.maxSatiety) * 100}%`}} title="饥饿线"/>
                                        <div className={`h-full transition-all duration-500 ${getBarColor(selectedWorker.satiety, selectedWorker.maxSatiety)}`} style={{width: `${(selectedWorker.satiety/selectedWorker.maxSatiety)*100}%`}}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white p-3 border border-gray-200 rounded shadow-sm flex flex-col justify-between">
                                <div>
                                    <div className="text-xs text-gray-400 mb-1 uppercase font-bold tracking-wider">当前状态</div>
                                    <div className="font-bold text-sm text-gray-700 flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${selectedWorker.assignedCellId ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                                        {getJobName(selectedWorker)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 mt-2 p-2 bg-gray-50 rounded border border-gray-100">
                                        <div>连续工作: <span className="font-mono font-bold text-gray-800">{selectedWorker.consecutiveWorkDays || 0} 天</span></div>
                                        { (selectedWorker.consecutiveWorkDays || 0) > 7 && <div className="text-red-500 text-[10px] mt-1 flex items-center gap-1"><Frown size={10}/> 过劳状态 (Mood -20/day)</div> }
                                    </div>
                                    {selectedWorker.status === 'HOSPITALIZED' && <div className="text-red-600 font-bold text-xs mt-2 bg-red-50 p-2 rounded border border-red-100 flex items-center gap-2"><Thermometer size={14}/> 需在医疗站治疗！</div>}
                                </div>
                            </div>
                        </div>

                        {/* Diary Section */}
                        <div className="flex-1 p-4 overflow-hidden flex flex-col min-h-0 bg-white">
                            <h3 className="font-bold text-gray-700 mb-2 flex items-center gap-2 text-xs uppercase tracking-wide text-gray-400">
                                <BookOpen size={14} /> 个人日志
                            </h3>
                            <div className="flex-1 overflow-y-auto custom-scrollbar bg-gray-50 border border-gray-200 rounded p-4 space-y-3">
                                {selectedWorker.diaryHistory.length > 0 ? (
                                    selectedWorker.diaryHistory.map((entry, idx) => (
                                        <div key={idx} className="flex gap-3 text-sm group">
                                            <div className="w-16 flex-shrink-0 text-gray-400 font-mono text-xs pt-0.5 border-r border-gray-200">
                                                Day {entry.day}
                                            </div>
                                            <div className="text-gray-700 italic">
                                                "{entry.content}"
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-gray-400 italic">暂无日记记录。</div>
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
                    className="border-t border-gray-300 bg-gray-50 p-4 flex flex-col relative flex-shrink-0"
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
                                className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-all ${actionMode === 'POLICY' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <Ban size={12}/> 配给管控 (Policy)
                            </button>
                            <button 
                                onClick={() => setActionMode('FEED')} 
                                disabled={!selectedWorker}
                                className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-all ${actionMode === 'FEED' ? 'bg-blue-600 shadow text-white' : 'text-gray-500 hover:text-gray-700 disabled:opacity-50'}`}
                            >
                                <Utensils size={12}/> 投喂/治疗 (Interact)
                            </button>
                        </div>
                        {actionMode === 'FEED' && selectedWorker && <div className="text-xs text-blue-600 animate-pulse flex items-center gap-1"><ArrowRight size={12}/> 点击下方物品直接使用</div>}
                        {actionMode === 'POLICY' && <div className="text-xs text-gray-500">点击食物切换是否允许食用 (全局设置)</div>}
                    </div>

                    <div className={`flex-1 overflow-y-auto custom-scrollbar border rounded bg-white p-2 transition-colors ${actionMode === 'FEED' ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-200'}`}>
                        <div className="grid grid-cols-4 lg:grid-cols-6 gap-2">
                            {/* Medicine First if Feed Mode */}
                            {actionMode === 'FEED' && allMedicines.map(med => {
                                const count = resources.inventory[med.type] || 0;
                                return (
                                    <button 
                                        key={med.type}
                                        onClick={() => handleFoodClick(med.type)}
                                        className={`flex items-center gap-2 p-2 rounded border text-left transition-all relative overflow-hidden group
                                            ${count > 0 ? 'bg-red-50 border-red-200 hover:bg-red-100 hover:border-red-400 cursor-pointer' : 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed'}
                                        `}
                                    >
                                        <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 bg-white border border-red-100`}>
                                            <DynamicIcon name={med.iconName} size={16} className="text-red-500"/>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs font-bold truncate text-red-800">{med.name}</div>
                                            <div className="text-[10px] text-gray-500">库存: {count}</div>
                                        </div>
                                    </button>
                                );
                            })}

                            {allFoods.map(food => {
                                const isAllowed = resources.foodAllowList[food.type] !== false; // Default true
                                const count = resources.inventory[food.type] || 0;
                                const isFav = selectedWorker && selectedWorker.favoriteFood === food.type;
                                
                                return (
                                    <button 
                                        key={food.type}
                                        onClick={() => handleFoodClick(food.type)}
                                        className={`flex items-center gap-2 p-2 rounded border text-left transition-all relative overflow-hidden group
                                            ${actionMode === 'POLICY' 
                                                ? (isAllowed ? 'bg-white border-green-200 hover:border-green-400' : 'bg-red-50 border-red-200 opacity-80')
                                                : (count > 0 ? 'bg-white border-blue-200 hover:bg-blue-50 hover:border-blue-400 cursor-pointer' : 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed')
                                            }
                                        `}
                                    >
                                        <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 ${isAllowed && actionMode === 'POLICY' ? 'bg-gray-100' : (actionMode === 'POLICY' ? 'bg-red-100' : 'bg-blue-50')}`}>
                                            {food.iconName ? <DynamicIcon name={food.iconName} size={16} /> : <Utensils size={16} />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className={`text-xs font-bold truncate ${!isAllowed && actionMode === 'POLICY' ? 'text-red-700 line-through' : 'text-gray-700'}`}>{food.name}</div>
                                            <div className="text-[10px] text-gray-500">库存: {count}</div>
                                        </div>
                                        
                                        {/* Status Icons */}
                                        <div className="absolute top-1 right-1 flex gap-1">
                                            {isFav && <Heart size={10} className="text-red-500 fill-red-500"/>}
                                            {actionMode === 'POLICY' && !isFav && (isAllowed ? <CheckCircle size={10} className="text-green-500"/> : <Ban size={10} className="text-red-500"/>)}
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
