
import React, { useState } from 'react';
import { WorkerData, ResourceState, ItemType, ItemCategory, GameState } from '../../types';
import { ITEMS } from '../../data/items';
import { TRAITS } from '../../data/traits';
import { BUILDINGS } from '../../data/gameData';
import { User, Heart, Battery, BookOpen, Ban, CheckCircle, Utensils, Smile, Briefcase, Ruler, Weight, UserX, Edit3, ArrowRight, ToggleLeft, ToggleRight, HelpCircle } from 'lucide-react';
import { DynamicIcon } from '../Icons';
import { HUNGER_THRESHOLD } from '../../systems/workerSystem';

export const StaffView: React.FC<any> = ({ workers, resources, grid, onToggleFoodPolicy, onClose, onRenameWorker, onFireWorker, onManualFeed }) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(workers.length > 0 ? workers[0].id : null);
  const [actionMode, setActionMode] = useState<'POLICY' | 'FEED'>('POLICY'); // Toggle between Pantry Control and Feeding

  const selectedWorker = workers.find(w => w.id === selectedWorkerId);

  // Helper to get job name
  const getJobName = (worker: WorkerData) => {
      if (!worker.assignedCellId) return "空闲中";
      // Find cell
      for (const row of grid) {
          for (const cell of row) {
              if (cell.id === worker.assignedCellId) {
                  return `${BUILDINGS[cell.type]?.name || cell.type} (${cell.id})`;
              }
          }
      }
      return "未知岗位";
  };

  // Helper for Satiety Color
  const getSatietyColor = (val: number, max: number) => {
      const pct = val / max;
      if (pct >= 0.5) return "bg-green-500";
      if (pct > 0.15) return "bg-yellow-500";
      return "bg-red-500";
  };

  const handleRename = () => {
      if (!selectedWorker) return;
      const newName = prompt("请输入新名字:", selectedWorker.name);
      if (newName && newName.trim()) {
          onRenameWorker(selectedWorker.id, newName.trim());
      }
  };

  const handleFire = () => {
      if (!selectedWorker) return;
      if (confirm(`确定要解雇 ${selectedWorker.name} 吗？此操作不可撤销。`)) {
          onFireWorker(selectedWorker.id);
          setSelectedWorkerId(null);
      }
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

  // Get all food items definition
  const allFoods = Object.values(ITEMS).filter(i => 
    (i.category === ItemCategory.FOOD || i.category === ItemCategory.CROP || i.category === ItemCategory.PRODUCT) && (i.nutrition || 0) > 0
  );

  return (
    <div className="flex flex-1 h-full bg-[#f3f2f1] overflow-hidden relative">
        <div className="absolute inset-4 bg-white shadow-lg border border-gray-300 flex rounded-sm overflow-hidden">
            
            {/* LEFT: ROSTER LIST */}
            <div className="w-1/3 border-r border-gray-200 flex flex-col bg-gray-50">
                <div className="p-3 border-b border-gray-200 bg-gray-100 font-bold text-gray-700 text-sm flex justify-between items-center">
                    <span>员工名册 ({workers.length})</span>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {workers.map(worker => (
                        <div 
                            key={worker.id}
                            onClick={() => setSelectedWorkerId(worker.id)}
                            className={`p-3 border-b border-gray-200 cursor-pointer flex items-center justify-between transition-colors
                                ${selectedWorkerId === worker.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : 'hover:bg-white'}
                            `}
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 overflow-hidden border border-gray-300">
                                    {/* Simple Avatar based on gender */}
                                    <User size={20} className={worker.gender === '男' ? "text-blue-400" : "text-pink-400"} />
                                </div>
                                <div>
                                    <div className="font-bold text-sm text-gray-800">{worker.name}</div>
                                    <div className="text-[10px] text-gray-500 flex items-center gap-1">
                                        <Briefcase size={10} /> {getJobName(worker)}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <div className="flex items-center gap-1" title={`饱食度: ${worker.satiety.toFixed(1)}/${worker.maxSatiety}`}>
                                    {worker.satiety <= 3 ? <Utensils size={12} className="text-red-500 animate-pulse"/> : <Utensils size={12} className="text-gray-400"/>}
                                    <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden relative">
                                        <div className={`h-full ${getSatietyColor(worker.satiety, worker.maxSatiety)}`} style={{width: `${(worker.satiety/worker.maxSatiety)*100}%`}}></div>
                                    </div>
                                </div>
                                <div className="text-[10px] text-gray-400">{worker.personality}</div>
                            </div>
                        </div>
                    ))}
                    {workers.length === 0 && (
                        <div className="p-8 text-center text-gray-400 italic">暂无员工，请在侧边栏招聘。</div>
                    )}
                </div>
            </div>

            {/* RIGHT: DETAILS & PANTRY */}
            <div className="w-2/3 flex flex-col bg-white">
                {selectedWorker ? (
                    <div className="flex flex-col h-full">
                        {/* Profile Header */}
                        <div className="p-6 border-b border-gray-200 flex gap-6 items-start bg-gradient-to-r from-gray-50 to-white relative">
                            <div className="w-24 h-24 bg-white rounded-lg border-2 border-gray-100 flex items-center justify-center shadow-sm overflow-hidden relative group">
                                <User size={48} className={selectedWorker.gender === '男' ? "text-blue-500" : "text-pink-500"} />
                                <div className="absolute bottom-0 w-full text-center text-[10px] bg-gray-100 text-gray-500">
                                    {selectedWorker.age}岁
                                </div>
                            </div>
                            
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                                        {selectedWorker.name}
                                        <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded font-normal border border-gray-200">{selectedWorker.id}</span>
                                    </h2>
                                    <div className="flex gap-2">
                                        <button onClick={handleRename} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="改名">
                                            <Edit3 size={16} />
                                        </button>
                                        <button onClick={handleFire} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="解雇">
                                            <UserX size={16} />
                                        </button>
                                    </div>
                                </div>
                                
                                {/* Bio Row */}
                                <div className="text-xs text-gray-500 mt-2 flex gap-4 items-center">
                                    <span className="flex items-center gap-1" title="性别"><User size={12}/> {selectedWorker.gender}</span>
                                    <span className="flex items-center gap-1" title="身高"><Ruler size={12}/> {selectedWorker.height}cm</span>
                                    <span className="flex items-center gap-1" title="体重"><Weight size={12}/> {selectedWorker.weight}kg</span>
                                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-400 inline-block"/> 发色: {selectedWorker.hairColor}</span>
                                </div>

                                {/* Personality & Fav */}
                                <div className="text-sm text-gray-600 mt-3 flex gap-4">
                                    <span className="flex items-center gap-1 font-bold text-blue-800"><Smile size={14}/> {selectedWorker.personality}</span>
                                    <span className="flex items-center gap-1"><Heart size={14} className="text-red-500"/> 最爱: {ITEMS[selectedWorker.favoriteFood]?.name || "无"}</span>
                                </div>

                                {/* Traits Badges */}
                                {selectedWorker.traits && selectedWorker.traits.length > 0 && (
                                    <div className="mt-3 flex gap-2">
                                        {selectedWorker.traits.map(tid => {
                                            const t = TRAITS[tid];
                                            if (!t) return null;
                                            
                                            // Construct Detailed Description based on Effects
                                            const effectDetails = [];
                                            if (t.effects.maxSatietyMod) effectDetails.push(`饱食上限 ${t.effects.maxSatietyMod > 0 ? '+' : ''}${t.effects.maxSatietyMod}`);
                                            if (t.effects.consumptionMod) effectDetails.push(`消耗 x${t.effects.consumptionMod}`);
                                            if (t.effects.workSpeedMod) effectDetails.push(`效率 x${t.effects.workSpeedMod}`);
                                            
                                            const detailStr = effectDetails.join(', ');

                                            return (
                                                <div key={tid} className={`text-[10px] px-2 py-0.5 rounded border ${t.color} flex flex-col group relative cursor-help`}>
                                                    <span>{t.name}</span>
                                                    {/* Tooltip */}
                                                    <div className="absolute top-full left-0 mt-1 hidden group-hover:block bg-gray-800 text-white p-2 rounded z-50 whitespace-nowrap shadow-xl">
                                                        <div className="font-bold">{t.name}</div>
                                                        <div className="text-gray-300">{t.description}</div>
                                                        <div className="text-blue-300 mt-1 text-[9px] font-mono">{detailStr}</div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Status & Stats Grid */}
                        <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 border-b border-gray-200">
                             <div className="bg-white p-2 border border-gray-200 rounded shadow-sm">
                                <div className="text-xs text-gray-500 mb-1 flex justify-between">
                                    <span>饱食度 (Satiety)</span>
                                    <span className={selectedWorker.satiety < 5 ? "text-red-500 font-bold" : "text-green-600"}>{selectedWorker.satiety.toFixed(1)} / {selectedWorker.maxSatiety}</span>
                                </div>
                                <div className="relative w-full h-3 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                                    {/* Hunger Threshold Marker */}
                                    <div 
                                        className="absolute top-0 bottom-0 w-px bg-red-400 z-10" 
                                        style={{left: `${(HUNGER_THRESHOLD / selectedWorker.maxSatiety) * 100}%`}} 
                                        title="饥饿阈值 (会自动进食)" 
                                    />
                                    <div className={`h-full transition-all duration-500 ${getSatietyColor(selectedWorker.satiety, selectedWorker.maxSatiety)}`} style={{width: `${(selectedWorker.satiety/selectedWorker.maxSatiety)*100}%`}}></div>
                                </div>
                                <div className="flex justify-between mt-1 text-[9px] text-gray-400">
                                    <span>0</span>
                                    <span>{HUNGER_THRESHOLD} (饿)</span>
                                    <span>{selectedWorker.maxSatiety}</span>
                                </div>
                                {selectedWorker.starvationDays > 0 && (
                                    <div className="text-[10px] text-red-500 mt-1 flex items-center gap-1"><Ban size={10}/> 已挨饿 {selectedWorker.starvationDays} 天!</div>
                                )}
                            </div>
                            <div className="bg-white p-2 border border-gray-200 rounded shadow-sm flex items-center justify-between">
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">当前岗位</div>
                                    <div className="font-bold text-sm text-gray-700">{getJobName(selectedWorker)}</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-[10px] text-gray-400">工作效率</div>
                                    <div className="font-mono text-xs text-blue-600">100%</div>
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
                    <div className="flex-1 flex items-center justify-center text-gray-400">选择一名员工查看详情</div>
                )}
            
                {/* BOTTOM: ACTION AREA (Pantry vs Feeding) */}
                <div className="h-48 border-t border-gray-300 bg-gray-50 p-4 flex flex-col">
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
                                <Utensils size={12}/> 投喂模式 (Feed)
                            </button>
                        </div>
                        {actionMode === 'FEED' && selectedWorker && <div className="text-xs text-blue-600 animate-pulse">点击食物进行投喂</div>}
                        {actionMode === 'POLICY' && <div className="text-xs text-gray-500">点击食物切换是否允许食用</div>}
                    </div>

                    <div className={`flex-1 overflow-y-auto custom-scrollbar border rounded bg-white p-2 transition-colors ${actionMode === 'FEED' ? 'border-blue-300 ring-2 ring-blue-100' : 'border-gray-200'}`}>
                        <div className="grid grid-cols-4 lg:grid-cols-6 gap-2">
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
    </div>
  );
};
