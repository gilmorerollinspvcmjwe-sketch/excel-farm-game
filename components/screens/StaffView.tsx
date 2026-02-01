
import React, { useState, useEffect, useMemo } from 'react';
import { WorkerData, ResourceState, ItemType, ItemCategory, CellType, WorkerEquipment, EquipmentInstance, BaseStats, WorkerRarity } from '../../types';
import { ITEMS } from '../../data/items';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { TRAITS, PERSONALITY_DEFS } from '../../data/traits';
import { FOOD_TAGS } from '../../data/recipes';
import { BUILDINGS } from '../../data/gameData';
import { SKILLS } from '../../data/skills';
import { 
    User, Users, Plus, Heart, BookOpen, Ban, CheckCircle, Utensils, Smile, UserX, Edit3, X, 
    AlertTriangle, Filter, Sword, Shield, Crown, Shirt, Star, Backpack, Zap, 
    Trophy, Briefcase, Home, Navigation, ChevronRight, BarChart3, Package, Settings2,
    Dna, Swords, History, TrendingUp, Activity, PlusCircle, Coins, MapPin, Tag, MessageSquare,
    FileText, Quote, Key, Search, Loader2, Lock
} from 'lucide-react';
import { DynamicIcon } from '../Icons';
import { Avatar } from '../ui/Avatar'; 
import { calculateCombatStats, createInitialRPGData } from '../../systems/rpg/rpgSystem';
import { getNextLevelXp } from '../../systems/rpg/levelingSystem';
import { calculateWorkerSalary } from '../../systems/workers/utils';

type OpsTab = 'SUPPLY' | 'EQUIP' | 'LOGS' | 'RESUME';
type LogsSubTab = 'ATTR' | 'DIARY';
type FoodTab = '全部' | '食材' | '料理' | '药品';

const ATTRIBUTE_MAP: Record<string, { label: string, formula: string }> = {
    str: { label: '力量', formula: '每5点-1重体活消耗 / 每点+2攻击' },
    vit: { label: '体质', formula: '每2点+1体力上限 / 每点+10生命' },
    dex: { label: '技巧', formula: '每5点-1精细活消耗 / 每点+0.5命中' },
    agi: { label: '敏捷', formula: '每点 +1.5 行动速度 / +0.5 闪避' },
    int: { label: '智力', formula: '每点 +2 魔法攻击 / +1 魔法防御' },
    luk: { label: '幸运', formula: '每点 +0.1 暴击 / +0.1 闪避' }
};

const ATTR_NAME_CN: Record<string, string> = {
    str: '力量', vit: '体质', dex: '技巧', agi: '敏捷', int: '智力', luk: '幸运',
    hp: '生命', maxHp: '生命上限', atk: '攻击力', def: '防御力', matk: '魔法攻击', mdef: '魔法防御',
    spd: '行动速度', hitRate: '命中率', dodgeRate: '闪避率'
};

const RARITY_COLORS: Record<WorkerRarity, string> = {
    'R': 'bg-green-100 text-green-700 border-green-200',
    'SR': 'bg-purple-100 text-purple-700 border-purple-200',
    'SSR': 'bg-yellow-100 text-yellow-700 border-yellow-200 ring-1 ring-yellow-300',
    'UR': 'bg-red-100 text-red-700 border-red-200 ring-1 ring-red-300 shadow-sm'
};

export const StaffView: React.FC<any> = ({ 
    workers = [], resources, grid, 
    onToggleFoodPolicy, onRenameWorker, onFireWorker, onManualFeed, onPraiseWorker, onJumpToCell,
    onEquipItem, onUnequipItem, onAllocateAttribute, onInvestigateWorker
}) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(workers.length > 0 ? workers[0].id : null);
  const [opsTab, setOpsTab] = useState<OpsTab>('EQUIP'); 
  const [logsSubTab, setLogsSubTab] = useState<LogsSubTab>('ATTR');
  const [actionMode, setActionMode] = useState<'POLICY' | 'FEED'>('POLICY'); 
  const [foodTab, setFoodTab] = useState<FoodTab>('全部');
  
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");
  const [showFireConfirm, setShowFireConfirm] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<keyof WorkerEquipment | null>(null);
  
  // Loading state for resume generation
  const [isLoadingResume, setIsLoadingResume] = useState(false);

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

  // Auto-load resume when tab is selected and no bio exists
  useEffect(() => {
      if (opsTab === 'RESUME' && selectedWorker && !selectedWorker.profile?.bio && !isLoadingResume) {
          setIsLoadingResume(true);
          onInvestigateWorker(selectedWorker.id).then(() => {
              setIsLoadingResume(false);
          });
      }
  }, [opsTab, selectedWorkerId, selectedWorker?.profile?.bio]);

  // Reset loading when worker changes
  useEffect(() => {
      setIsLoadingResume(false);
  }, [selectedWorkerId]);

  const startEditing = () => { if (selectedWorker) { setEditNameValue(selectedWorker.name); setIsEditingName(true); } };
  const saveName = () => { if (selectedWorker && editNameValue.trim()) { onRenameWorker(selectedWorker.id, editNameValue.trim()); } setIsEditingName(false); };
  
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
      if (actionMode === 'POLICY') onToggleFoodPolicy(itemType);
      else if (selectedWorker && actionMode === 'FEED') onManualFeed(selectedWorker.id, itemType);
  };

  const getJobName = (worker: WorkerData) => {
      if (!worker.assignedCellId) return "待命";
      if (worker.assignedCellId === 'EXPEDITION') return "探险中";
      for (const row of grid) {
          for (const cell of row) {
              if (cell.id === worker.assignedCellId) return BUILDINGS[cell.type]?.name || '野外';
          }
      }
      return "未知岗位";
  };

  const getHomeName = (worker: WorkerData) => {
      if (!worker.homeCellId) return "露宿荒野";
      for (const row of grid) {
          for (const cell of row) {
              if (cell.id === worker.homeCellId) return BUILDINGS[cell.type]?.name || '未知建筑';
          }
      }
      return "未知";
  };

  const getStatusLight = (worker: WorkerData) => {
      if (worker.status !== 'ACTIVE' || worker.health < 30 || worker.satiety < 3) return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]';
      if (worker.stamina < 3 || worker.satiety < 8 || worker.mood < 40) return 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]';
      return 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]';
  };

  const getBarColor = (val: number, max: number) => {
      const pct = val / (max || 1);
      if (pct >= 0.7) return "bg-green-500";
      if (pct > 0.3) return "bg-amber-500";
      return "bg-red-500";
  };

  const currentRPG = selectedWorker ? (selectedWorker.rpg || createInitialRPGData('NOVICE')) : null;
  const currentStats = currentRPG ? calculateCombatStats(currentRPG) : null;
  const nextLevelXp = currentRPG ? getNextLevelXp(currentRPG.level) : 100;
  const xpPct = currentRPG ? Math.min(100, (currentRPG.exp / nextLevelXp) * 100) : 0;

  const displayItems = useMemo(() => {
      return Object.values(ITEMS).filter(item => {
          if ((!item.nutrition || item.nutrition <= 0) && item.category !== ItemCategory.MEDICINE) return false;
          if ((resources.inventory[item.type] || 0) <= 0) return false;
          if (foodTab === '药品') return item.category === ItemCategory.MEDICINE;
          if (foodTab === '料理') return item.category === ItemCategory.CUISINE;
          if (foodTab === '食材') return item.category === ItemCategory.FOOD || item.category === ItemCategory.CROP || item.category === ItemCategory.PRODUCT;
          return [ItemCategory.FOOD, ItemCategory.CROP, ItemCategory.PRODUCT, ItemCategory.CUISINE, ItemCategory.MEDICINE].includes(item.category as any);
      }).sort((a, b) => (resources.inventory[b.type] || 0) - (resources.inventory[a.type] || 0));
  }, [foodTab, resources.inventory]);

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

  const mockAttributeLogs = useMemo(() => {
    if (!selectedWorker) return [];
    const logs = [];
    if (currentRPG) {
        (Object.values(currentRPG.equipment) as (EquipmentInstance | null)[]).forEach(eq => {
            if (eq) {
                const def = EQUIPMENT_DEFS[eq.defId];
                const statsStr = Object.entries(def.baseStats)
                    .map(([k,v]) => `${ATTR_NAME_CN[k] || k}+${v}`)
                    .join(', ');
                const bonusStr = def.bonusStats ? Object.entries(def.bonusStats)
                    .map(([k,v]) => `${ATTR_NAME_CN[k] || k}+${v}`)
                    .join(', ') : '';
                
                logs.push({ 
                    day: '当前', 
                    type: 'EQUIP', 
                    msg: `装备了 ${def.name}`, 
                    detail: `属性加成: ${[statsStr, bonusStr].filter(Boolean).join('; ')}` 
                });
            }
        });
    }
    
    if (selectedWorker.satiety < 5) logs.push({ day: '今日', type: 'NEGATIVE', msg: '极度饥饿', detail: '因缺少补给，全属性减损 20%，健康下降' });
    if (selectedWorker.mood > 80) logs.push({ day: '昨日', type: 'POSITIVE', msg: '心情愉悦', detail: '由于近期工作顺心，生产效率提升' });
    if (!selectedWorker.homeCellId) logs.push({ day: '今日', type: 'NEGATIVE', msg: '风餐露宿', detail: '由于没有分配住所，体力恢复速度减慢，心情下降' });

    return logs;
  }, [selectedWorker, currentRPG]);

  return (
    <div className="flex h-full bg-slate-50 font-sans text-slate-800 overflow-hidden" id="staff-view-container">
        
        {/* --- 第一栏：员工名册 --- */}
        <div className="w-72 border-r border-slate-200 bg-white flex flex-col shrink-0 shadow-sm z-10">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
                    <Briefcase size={16} className="text-indigo-600"/> 员工目录
                </h2>
                <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-bold">{workers.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {workers.map((w: WorkerData) => (
                    <button 
                        key={w.id}
                        id={`staff-list-item-${w.id === selectedWorkerId ? '0' : w.id}`}
                        onClick={() => { setSelectedWorkerId(w.id); setIsEditingName(false); setSelectedSlot(null); }}
                        className={`w-full p-4 flex items-center gap-4 transition-all border-b border-slate-50 relative
                            ${selectedWorkerId === w.id ? 'bg-indigo-50/50 after:absolute after:left-0 after:top-0 after:bottom-0 after:w-1 after:bg-indigo-600' : 'hover:bg-slate-50'}
                        `}
                    >
                        <div className="relative">
                            <Avatar worker={w} size={42} className="rounded-full border border-slate-200 bg-white" />
                            <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${getStatusLight(w)}`}></div>
                        </div>
                        <div className="min-w-0 flex-1 text-left">
                            <div className="font-bold text-sm truncate text-slate-800 flex items-center gap-1">
                                {w.name}
                                {w.rarity && <span className={`text-[8px] px-1 rounded border font-mono ${RARITY_COLORS[w.rarity] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>{w.rarity}</span>}
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium flex items-center gap-2 mt-0.5">
                                <span className="bg-slate-100 px-1 rounded">Lv.{w.rpg?.level || 1}</span>
                                <span className="truncate opacity-80">{getJobName(w)}</span>
                            </div>
                        </div>
                        {selectedWorkerId === w.id && <ChevronRight size={14} className="text-indigo-400" />}
                    </button>
                ))}
            </div>
        </div>

        {/* --- 第二栏：核心指标控制台 --- */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50/30 overflow-y-auto custom-scrollbar p-6 space-y-4">
            {selectedWorker && currentRPG && currentStats ? (
                <>
                    {/* 重新设计的员工档案卡 */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        
                        {/* Split Grid Layout */}
                        <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
                            
                            {/* 1. IDENTITY COLUMN (Modified Layout) */}
                            <div className="flex gap-4 items-start lg:border-r lg:border-slate-100 lg:pr-6">
                                <div className="relative shrink-0">
                                    <Avatar worker={selectedWorker} size={64} className="rounded-2xl shadow-md ring-4 ring-slate-50" />
                                    <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${getStatusLight(selectedWorker)}`}></div>
                                </div>
                                
                                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                                    <div className="flex items-center gap-1">
                                        {isEditingName ? (
                                            <div className="flex items-center gap-1">
                                                <input autoFocus value={editNameValue} onChange={e => setEditNameValue(e.target.value)} className="text-sm font-bold border-b border-indigo-500 w-20 outline-none bg-transparent" />
                                                <button onClick={saveName} className="text-green-600"><CheckCircle size={14}/></button>
                                            </div>
                                        ) : (
                                            <div className="group flex items-center gap-1">
                                                <h2 className="text-lg font-black text-slate-800 truncate">{selectedWorker.name}</h2>
                                                <button onClick={startEditing} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-indigo-600 transition-all"><Edit3 size={12}/></button>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {selectedWorker.rarity && (
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded border font-mono font-bold shadow-sm ${RARITY_COLORS[selectedWorker.rarity]}`}>{selectedWorker.rarity}</span>
                                        )}
                                        {/* REPLACED Level with MBTI */}
                                        {selectedWorker.profile?.mbti && (
                                            <span className="bg-indigo-600 text-white px-1.5 py-0.5 rounded text-[9px] font-bold shadow-sm font-mono tracking-wider">
                                                {selectedWorker.profile.mbti}
                                            </span>
                                        )}
                                    </div>

                                    {/* Action Buttons (Moved Here) */}
                                    <div className="flex gap-2 mt-1">
                                        <button 
                                            id="staff-praise-btn"
                                            onClick={() => onPraiseWorker(selectedWorker.id)}
                                            className="p-1.5 bg-amber-50 text-amber-600 rounded border border-amber-200 hover:bg-amber-100 transition-colors"
                                            title="肯定工作 (Praise)"
                                        >
                                            <Smile size={14}/>
                                        </button>
                                        <button 
                                            onClick={() => setShowFireConfirm(true)}
                                            className="p-1.5 bg-rose-50 text-rose-600 rounded border border-rose-200 hover:bg-rose-100 transition-colors"
                                            title="解除合同 (Fire)"
                                        >
                                            <UserX size={14}/>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* 2. BASIC INFO */}
                            <div className="space-y-4">
                                <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest flex items-center gap-1.5 border-b border-slate-100 pb-2">
                                    <User size={12}/> 基础档案
                                </h4>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-500">年龄 / 性别</span>
                                        <span className="font-bold text-slate-700">{selectedWorker.age}岁 · {selectedWorker.gender}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-500">每日薪资</span>
                                        <span className="font-bold text-amber-600 flex items-center gap-1"><Coins size={12}/> ${calculateWorkerSalary(selectedWorker)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-500">已工作时长</span>
                                        <span className="font-bold text-slate-700">{selectedWorker.daysEmployed || 0} 天</span>
                                    </div>
                                </div>
                            </div>

                            {/* 3. ASSIGNMENT */}
                            <div className="space-y-4">
                                <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest flex items-center gap-1.5 border-b border-slate-100 pb-2">
                                    <MapPin size={12}/> 编制与定位
                                </h4>
                                <div className="space-y-2">
                                    <div onClick={() => onJumpToCell(selectedWorker.assignedCellId)} className="group cursor-pointer">
                                        <div className="text-[10px] text-slate-400 mb-1">当前岗位</div>
                                        <div className="flex items-center gap-2 p-2 bg-indigo-50/50 rounded border border-indigo-100 group-hover:bg-indigo-50 group-hover:border-indigo-200 transition-colors">
                                            <div className="p-1 bg-white rounded text-indigo-500 shadow-sm"><Briefcase size={12}/></div>
                                            <span className="text-xs font-bold text-indigo-800 truncate">{getJobName(selectedWorker)}</span>
                                        </div>
                                    </div>
                                    <div onClick={() => onJumpToCell(selectedWorker.homeCellId)} className="group cursor-pointer">
                                        <div className="text-[10px] text-slate-400 mb-1">居住地</div>
                                        <div className="flex items-center gap-2 p-2 bg-rose-50/50 rounded border border-rose-100 group-hover:bg-rose-50 group-hover:border-rose-200 transition-colors">
                                            <div className="p-1 bg-white rounded text-rose-500 shadow-sm"><Home size={12}/></div>
                                            <span className="text-xs font-bold text-rose-800 truncate">{getHomeName(selectedWorker)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 4. TRAITS (Including Personality) */}
                            <div className="space-y-4">
                                <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest flex items-center gap-1.5 border-b border-slate-100 pb-2">
                                    <Tag size={12}/> 特征与特质
                                </h4>
                                
                                <div className="space-y-4">
                                    {/* Personality Row */}
                                    <div>
                                        <div className="text-[10px] text-slate-400 mb-1.5">性格倾向</div>
                                        <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-bold border border-slate-200 shadow-sm">
                                            {PERSONALITY_DEFS[selectedWorker.personality]?.name || selectedWorker.personality}
                                        </span>
                                    </div>

                                    {/* Traits Row */}
                                    <div>
                                        <div className="text-[10px] text-slate-400 mb-1.5">天赋特质</div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {selectedWorker.traits && selectedWorker.traits.length > 0 ? (
                                                selectedWorker.traits.map((tid: string) => {
                                                    const t = TRAITS[tid];
                                                    return t ? (
                                                        <span key={tid} className={`px-2 py-0.5 rounded text-[10px] font-bold border shadow-sm ${t.color}`} title={t.description}>
                                                            {t.name}
                                                        </span>
                                                    ) : null;
                                                })
                                            ) : (
                                                <span className="text-[10px] text-slate-300 italic">无特殊体质</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </div>
                        {/* Footer Removed */}
                    </div>

                    {/* 生存与情绪面板 */}
                    <div className="grid grid-cols-2 gap-4" id="staff-stats-panel">
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><Heart size={12} className="text-rose-500"/> 生存与健康</h3>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]"><span className="font-bold text-slate-600">健康度</span><span className="font-mono font-bold">{selectedWorker.health.toFixed(0)}%</span></div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50"><div className={`h-full transition-all duration-1000 ${getBarColor(selectedWorker.health, 100)}`} style={{width: `${selectedWorker.health}%`}}></div></div>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]"><span className="font-bold text-slate-600">饱食度</span><span className="font-mono font-bold">{selectedWorker.satiety.toFixed(1)}/{selectedWorker.maxSatiety}</span></div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50"><div className={`h-full transition-all duration-1000 ${getBarColor(selectedWorker.satiety, selectedWorker.maxSatiety)}`} style={{width: `${(selectedWorker.satiety/selectedWorker.maxSatiety)*100}%`}}></div></div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><Zap size={12} className="text-amber-500"/> 精力与情绪</h3>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]"><span className="font-bold text-slate-600">体力值</span><span className="font-mono font-bold">{selectedWorker.stamina.toFixed(0)}/{selectedWorker.maxStamina}</span></div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50"><div className={`h-full transition-all duration-1000 ${getBarColor(selectedWorker.stamina, selectedWorker.maxStamina)}`} style={{width: `${(selectedWorker.stamina/selectedWorker.maxStamina)*100}%`}}></div></div>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex justify-between text-[10px]"><span className="font-bold text-slate-600">心情指数</span><span className="font-mono font-bold">{selectedWorker.mood.toFixed(0)}%</span></div>
                                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50"><div className="h-full bg-indigo-500 transition-all duration-1000" style={{width: `${selectedWorker.mood}%`}}></div></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RPG 能力矩阵 */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-3">
                                <div className="text-sm font-black text-slate-800">等级 {currentRPG.level}</div>
                                <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded border border-indigo-100 text-[10px] font-bold">{currentRPG.jobId === 'NOVICE' ? '新手' : currentRPG.jobId}</span>
                                {(currentRPG.pendingPoints || 0) > 0 && (
                                    <span className="animate-bounce bg-red-500 text-white px-2 py-0.5 rounded text-[10px] font-black shadow-sm ring-2 ring-red-100">
                                        有 {currentRPG.pendingPoints} 点属性未分配
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                                <span>经验: {currentRPG.exp} / {nextLevelXp}</span>
                                <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                                    <div className="h-full bg-indigo-500" style={{width: `${xpPct}%`}}></div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
                            <div className="space-y-1.5">
                                <h4 className="text-[10px] font-black text-indigo-600 uppercase flex items-center gap-1.5 mb-1 opacity-70">
                                    <Dna size={10}/> 基础潜能
                                </h4>
                                {Object.entries(currentStats.attributes).map(([k, v]) => (
                                    <div key={k} className="group relative flex items-center justify-between py-1 border-b border-slate-50 last:border-0 hover:bg-slate-50/80 transition-colors">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[11px] font-bold text-slate-500 w-8">{ATTRIBUTE_MAP[k]?.label || k}</span>
                                            <span className="text-[11px] font-mono font-black text-slate-800">{v as any}</span>
                                            {(currentRPG.pendingPoints || 0) > 0 && (
                                                <button 
                                                    onClick={() => onAllocateAttribute(selectedWorker.id, k)}
                                                    className="p-0.5 text-indigo-500 hover:text-indigo-700 hover:scale-110 transition-all"
                                                    title="增加该属性"
                                                >
                                                    <PlusCircle size={14}/>
                                                </button>
                                            )}
                                        </div>
                                        <span className="text-[9px] text-slate-400 italic opacity-0 group-hover:opacity-100 transition-opacity">
                                            {ATTRIBUTE_MAP[k]?.formula}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-1.5">
                                <h4 className="text-[10px] font-black text-rose-600 uppercase flex items-center gap-1.5 mb-1 opacity-70">
                                    <Swords size={10}/> 战斗评估
                                </h4>
                                {/* HP Row */}
                                <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                                    <span className="text-slate-500 font-bold">生命上限</span>
                                    <span className="font-bold text-green-600 font-mono">{currentStats.maxHp}</span>
                                </div>

                                {/* Atk Row */}
                                <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                                    <span className="text-slate-500 font-bold">物理/魔法攻击</span>
                                    <div className="font-mono text-right">
                                        <span className="font-bold text-rose-600">{currentStats.atk}</span>
                                        <span className="text-slate-300 mx-1">/</span>
                                        <span className="font-bold text-purple-600">{currentStats.matk}</span>
                                    </div>
                                </div>

                                {/* Def Row */}
                                <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                                    <span className="text-slate-500 font-bold">物理/魔法防御</span>
                                    <div className="font-mono text-right">
                                        <span className="font-bold text-blue-600">{currentStats.def}</span>
                                        <span className="text-slate-300 mx-1">/</span>
                                        <span className="font-bold text-cyan-600">{currentStats.mdef}</span>
                                    </div>
                                </div>

                                {/* Hit/Dodge Row */}
                                <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                                    <span className="text-slate-500 font-bold">命中/闪避</span>
                                    <div className="font-mono text-right">
                                        <span className="font-bold text-emerald-600">{currentStats.hitRate}%</span>
                                        <span className="text-slate-300 mx-1">/</span>
                                        <span className="font-bold text-indigo-500">{currentStats.dodgeRate}%</span>
                                    </div>
                                </div>

                                {/* Crit/Spd Row */}
                                <div className="flex justify-between text-[11px] py-1 border-b border-slate-50 last:border-0">
                                    <span className="text-slate-500 font-bold">暴击/速度</span>
                                    <div className="font-mono text-right">
                                        <span className="font-bold text-orange-600">{currentStats.critRate}%</span>
                                        <span className="text-slate-300 mx-1">/</span>
                                        <span className="font-bold text-amber-600">{currentStats.spd}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 行为特征与偏好报告 */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">行为特征与偏好报告</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
                                <div className="text-[9px] font-bold text-slate-400 mb-1.5 flex items-center gap-1"><Trophy size={10}/> 最爱补给</div>
                                <div className="flex items-center gap-2">
                                    <div className="p-1 bg-white rounded border border-slate-200 shadow-sm"><DynamicIcon name={ITEMS[selectedWorker.favoriteFood]?.iconName} size={14}/></div>
                                    <span className="text-[10px] font-bold text-slate-700 truncate">{ITEMS[selectedWorker.favoriteFood]?.name || "无"}</span>
                                </div>
                            </div>
                            <div className="p-2 bg-emerald-50/50 rounded-lg border border-emerald-100">
                                <div className="text-[9px] font-bold text-emerald-600 mb-1.5 flex items-center gap-1"><CheckCircle size={10}/> 积极标签</div>
                                <div className="flex flex-wrap gap-1">
                                    {selectedWorker.likedTags.map((t: any) => <span key={t} className="text-[8px] bg-white text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">{FOOD_TAGS[t]?.name || t}</span>)}
                                </div>
                            </div>
                            <div className="p-2 bg-rose-50/50 rounded-lg border border-rose-100">
                                <div className="text-[9px] font-bold text-rose-600 mb-1.5 flex items-center gap-1"><X size={10}/> 消极标签</div>
                                <div className="flex flex-wrap gap-1">
                                    {selectedWorker.dislikedTags.map((t: any) => <span key={t} className="text-[8px] bg-white text-rose-700 px-1.5 py-0.5 rounded border border-rose-200 line-through decoration-rose-200">{FOOD_TAGS[t]?.name || t}</span>)}
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                    <Users size={64} strokeWidth={1} className="mb-4 opacity-20"/>
                    <p className="text-sm font-medium">请从左侧选择一名员工以查阅详细档案</p>
                </div>
            )}
        </div>

        {/* --- 第三栏：操作与详细档案 --- */}
        <div className="w-[380px] border-l border-slate-200 bg-white flex flex-col shrink-0 shadow-xl z-20">
            <div className="flex border-b border-slate-200">
                <button onClick={() => setOpsTab('EQUIP')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 ${opsTab === 'EQUIP' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-slate-50 text-slate-400 border-transparent hover:text-slate-600'}`}>资产装备</button>
                <button onClick={() => setOpsTab('SUPPLY')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 ${opsTab === 'SUPPLY' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-slate-50 text-slate-400 border-transparent hover:text-slate-600'}`}>补给管理</button>
                <button onClick={() => setOpsTab('LOGS')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 ${opsTab === 'LOGS' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-slate-50 text-slate-400 border-transparent hover:text-slate-600'}`}>状态溯源</button>
                <button onClick={() => setOpsTab('RESUME')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 ${opsTab === 'RESUME' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-slate-50 text-slate-400 border-transparent hover:text-slate-600'}`}>履历档案</button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
                {selectedWorker && currentRPG && currentStats ? (
                    <>
                        {/* 资产装备页 */}
                        {opsTab === 'EQUIP' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="flex flex-col gap-3">
                                        {[
                                            { s: 'head', l: '头部' },
                                            { s: 'mainHand', l: '主手' },
                                            { s: 'offHand', l: '副手' },
                                            { s: 'body', l: '身体' },
                                            { s: 'accessory1', l: '饰品一' },
                                            { s: 'accessory2', l: '饰品二' }
                                        ].map(slot => {
                                            const item = currentRPG.equipment[slot.s as keyof WorkerEquipment];
                                            const isSelected = selectedSlot === slot.s;
                                            return (
                                                <button 
                                                    key={slot.s} 
                                                    onClick={() => setSelectedSlot(slot.s as any)}
                                                    className={`p-2 rounded-xl border flex items-center gap-3 transition-all text-left
                                                        ${isSelected ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-100 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}
                                                    `}
                                                >
                                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${item ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-50 border-slate-100 border-dashed'}`}>
                                                        {item ? <DynamicIcon name={EQUIPMENT_DEFS[item.defId].iconName} size={20}/> : <Plus size={16} className="text-slate-300"/>}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-[9px] text-slate-400 font-black uppercase tracking-tighter">{slot.l}</div>
                                                        <div className="text-[11px] font-bold text-slate-700 truncate">{item ? EQUIPMENT_DEFS[item.defId].name : '未装备'}</div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="flex flex-col border border-slate-200 rounded-xl bg-slate-50/50 overflow-hidden min-h-[400px]">
                                        <div className="p-3 border-b border-slate-200 bg-white font-bold text-[10px] text-slate-500 flex justify-between items-center">
                                            <span>更换列表</span>
                                            {selectedSlot && currentRPG.equipment[selectedSlot] && <button onClick={() => onUnequipItem(selectedWorker.id, selectedSlot)} className="text-rose-500 hover:underline">卸下</button>}
                                        </div>
                                        <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                                            {selectedSlot ? (
                                                filterVaultForSlot(selectedSlot).length > 0 ? (
                                                    filterVaultForSlot(selectedSlot).map(item => {
                                                        const def = EQUIPMENT_DEFS[item.defId];
                                                        return (
                                                            <button key={item.uid} onClick={() => onEquipItem(selectedWorker.id, item.uid, selectedSlot)} className="w-full p-2 bg-white border border-slate-200 rounded-lg hover:border-indigo-400 transition-all text-left shadow-sm group">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <div className="w-6 h-6 bg-slate-50 rounded flex items-center justify-center"><DynamicIcon name={def.iconName} size={14}/></div>
                                                                    <span className="text-[10px] font-bold text-slate-700 truncate">{def.name}</span>
                                                                </div>
                                                                <div className="flex flex-wrap gap-1">
                                                                    {Object.entries(def.baseStats).map(([stat, val]) => {
                                                                        if (typeof val !== 'number') return null;
                                                                        return (
                                                                            <span key={stat} className="text-[8px] px-1 bg-slate-100 text-slate-500 rounded">{ATTR_NAME_CN[stat] || stat}:{val}</span>
                                                                        );
                                                                    })}
                                                                    {def.bonusStats && Object.entries(def.bonusStats).map(([stat, val]) => (
                                                                        <span key={stat} className="text-[8px] px-1 bg-indigo-50 text-indigo-500 rounded">{ATTR_NAME_CN[stat] || stat}+{val}</span>
                                                                    ))}
                                                                </div>
                                                            </button>
                                                        );
                                                    })
                                                ) : <div className="text-center py-20 text-[10px] text-slate-300 italic px-4">装备库中没有适合此槽位的资产</div>
                                            ) : <div className="text-center py-20 text-[10px] text-slate-300 italic px-4">请点击左侧槽位进行更换</div>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 补给管理页 */}
                        {opsTab === 'SUPPLY' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                                <div className="flex items-center bg-slate-100 rounded-lg p-1">
                                    <button id="staff-mode-policy" onClick={() => setActionMode('POLICY')} className={`flex-1 py-2 rounded-md text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${actionMode === 'POLICY' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}><Ban size={12}/> 配给政策</button>
                                    <button id="staff-mode-feed" onClick={() => setActionMode('FEED')} className={`flex-1 py-2 rounded-md text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${actionMode === 'FEED' ? 'bg-indigo-600 shadow text-white' : 'text-slate-500 hover:text-slate-700'}`}><Utensils size={12}/> 手动投喂</button>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-3">
                                        <span className="text-[10px] font-black text-slate-400 uppercase">库存补给清单</span>
                                        <div className="flex gap-1">
                                            {['全部','食材','料理','药品'].map((t:any) => (
                                                <button key={t} onClick={() => setFoodTab(t)} className={`px-2 py-0.5 rounded text-[9px] font-bold border ${foodTab === t ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}`}>{t}</button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {displayItems.map(item => {
                                            const isAllowed = resources.foodAllowList[item.type] !== false;
                                            const count = resources.inventory[item.type] || 0;
                                            const isMed = item.category === ItemCategory.MEDICINE;
                                            return (
                                                <button 
                                                    key={item.type} 
                                                    id={`staff-item-${item.type}`}
                                                    onClick={() => handleFoodClick(item.type)}
                                                    className={`group p-2 rounded-lg border text-left transition-all relative overflow-hidden
                                                        ${actionMode === 'POLICY' ? (isAllowed ? 'bg-white border-slate-200' : 'bg-rose-50 border-rose-100 opacity-60') : 'bg-white border-slate-200 hover:border-indigo-400 hover:shadow-sm'}
                                                    `}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <div className={`p-1 rounded ${isMed ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-600'}`}><DynamicIcon name={item.iconName} size={14}/></div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className={`text-[10px] font-bold truncate ${!isAllowed && actionMode === 'POLICY' ? 'text-rose-700 line-through' : 'text-slate-700'}`}>{item.name}</div>
                                                            <div className="text-[9px] text-slate-400 font-mono">数量:{count}</div>
                                                        </div>
                                                    </div>
                                                    {actionMode === 'POLICY' && !isAllowed && <X size={10} className="absolute top-1 right-1 text-rose-500"/>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 变动履历页 */}
                        {opsTab === 'LOGS' && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-right-2">
                                {/* Sub-Tabs Switcher */}
                                <div className="flex p-1 bg-slate-100 rounded-lg">
                                    <button 
                                        onClick={() => setLogsSubTab('ATTR')} 
                                        className={`flex-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${logsSubTab === 'ATTR' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        <Activity size={12} className="inline mr-1"/> 属性变动
                                    </button>
                                    <button 
                                        onClick={() => setLogsSubTab('DIARY')} 
                                        className={`flex-1 py-1.5 rounded-md text-[10px] font-bold transition-all ${logsSubTab === 'DIARY' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
                                    >
                                        <MessageSquare size={12} className="inline mr-1"/> 管理日志
                                    </button>
                                </div>

                                <div className="space-y-3 h-[450px] overflow-y-auto custom-scrollbar pr-1">
                                    {logsSubTab === 'ATTR' ? (
                                        <>
                                            {mockAttributeLogs.map((log, idx) => (
                                                <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl relative overflow-hidden">
                                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${log.type === 'POSITIVE' ? 'bg-green-500' : (log.type === 'NEGATIVE' ? 'bg-red-500' : 'bg-blue-500')}`}></div>
                                                    <div className="flex justify-between items-start mb-1">
                                                        <span className="text-[10px] font-black text-slate-400 uppercase font-mono">{log.day}</span>
                                                        <span className={`text-[9px] font-bold px-1.5 rounded-full ${log.type === 'POSITIVE' ? 'bg-green-100 text-green-700' : (log.type === 'NEGATIVE' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700')}`}>
                                                            {log.type === 'EQUIP' ? '资产变动' : (log.type === 'POSITIVE' ? '增益' : '损耗')}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs font-bold text-slate-700">{log.msg}</div>
                                                    <div className="text-[10px] text-slate-500 mt-1 leading-relaxed italic">“{log.detail}”</div>
                                                </div>
                                            ))}
                                            {mockAttributeLogs.length === 0 && (
                                                <div className="text-center py-20 text-slate-300 italic text-xs">尚无显著属性变动记录</div>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            {selectedWorker.diaryHistory.length > 0 ? (
                                                selectedWorker.diaryHistory.map((entry: any, idx: number) => (
                                                    <div key={idx} className="relative pl-6 pb-6 last:pb-0 group">
                                                        <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-200 group-last:bg-transparent"></div>
                                                        <div className="absolute left-[-3px] top-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 ring-2 ring-white"></div>
                                                        <div className="text-[9px] font-black text-slate-400 mb-1 font-mono">第 {entry.day} 天</div>
                                                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-600 leading-relaxed shadow-sm italic relative">
                                                            <div className="absolute left-[-5px] top-2.5 w-2.5 h-2.5 bg-slate-50 border-b border-l border-slate-100 transform rotate-45"></div>
                                                            “{entry.content}”
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-center text-slate-300 italic py-20 text-xs">暂无日志记录</div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* 履历档案页 (Resume) */}
                        {opsTab === 'RESUME' && (
                            <div className="space-y-6 animate-in fade-in slide-in-from-right-2 p-1 relative min-h-[300px]">
                                {isLoadingResume ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 z-10 text-slate-400">
                                        <Loader2 size={32} className="animate-spin mb-2 text-indigo-400"/>
                                        <div className="text-xs font-medium">正在调取背调档案...</div>
                                    </div>
                                ) : selectedWorker.profile?.bio ? (
                                    <>
                                        {/* Motto */}
                                        <div className="italic text-slate-500 border-l-2 border-indigo-300 pl-3 py-1 text-xs">
                                            <Quote size={12} className="inline mr-1 -mt-1 text-indigo-400"/>
                                            {selectedWorker.profile.bio.motto}
                                        </div>

                                        {/* Jobs */}
                                        <div>
                                            <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><Briefcase size={12}/> 过往履历</h3>
                                            <div className="space-y-3 relative border-l border-slate-200 ml-1 pl-3">
                                                {selectedWorker.profile.bio.pastJobs.map((job, idx) => (
                                                    <div key={idx} className="relative">
                                                        <div className="absolute -left-[17px] top-1 w-2 h-2 rounded-full bg-slate-300 border-2 border-white"></div>
                                                        <div className="flex justify-between items-start">
                                                            <span className="text-xs font-bold text-slate-700">{job.company}</span>
                                                            <span className="text-[10px] text-slate-400 bg-slate-100 px-1 rounded">{job.duration}</span>
                                                        </div>
                                                        <div className="text-[10px] text-indigo-600 font-bold mb-0.5">{job.title}</div>
                                                        <div className="text-[10px] text-slate-500 leading-tight">{job.desc}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Leave Reason */}
                                        <div>
                                            <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center gap-1"><FileText size={12}/> 离职原因</h3>
                                            <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">{selectedWorker.profile.bio.leaveReason}</p>
                                        </div>

                                        {/* Secrets with Lock Mechanic */}
                                        <div>
                                            <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><Key size={12}/> 小秘密</h3>
                                            <div className="space-y-2">
                                                {selectedWorker.profile.bio.secrets && selectedWorker.profile.bio.secrets.map((secret, sIdx) => {
                                                    // Unlock logic: 1 secret per 10 days of employment. 
                                                    // Day 0-9: Locked. Day 10: 1st unlocked.
                                                    // Actually let's make 1st one unlock at day 10? Or maybe 1st one is free? 
                                                    // Prompt: "work every 10 days... unlock one secret" -> implies gradual unlock.
                                                    // Let's assume unlocking starts at 10 days for the first one.
                                                    // Or maybe index 0 unlocks at day 10, index 1 at day 20.
                                                    const requiredDays = (sIdx + 1) * 10;
                                                    const isUnlocked = (selectedWorker.daysEmployed || 0) >= requiredDays;
                                                    
                                                    return (
                                                        <div key={sIdx} className={`p-2 rounded border relative overflow-hidden ${isUnlocked ? 'bg-purple-50 border-purple-100' : 'bg-gray-50 border-gray-200'}`}>
                                                            {isUnlocked ? (
                                                                <p className="text-xs text-slate-700 leading-relaxed">{secret}</p>
                                                            ) : (
                                                                <div className="flex items-center justify-between text-gray-400">
                                                                    <div className="flex items-center gap-2 text-[10px]">
                                                                        <Lock size={10}/>
                                                                        <span>需工作满 {requiredDays} 天解锁</span>
                                                                    </div>
                                                                    <div className="h-1.5 w-16 bg-gray-200 rounded-full overflow-hidden">
                                                                        <div className="h-full bg-purple-400" style={{width: `${Math.min(100, ((selectedWorker.daysEmployed || 0) / requiredDays) * 100)}%`}}></div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                                {(!selectedWorker.profile.bio.secrets || selectedWorker.profile.bio.secrets.length === 0) && (
                                                    <div className="text-xs text-gray-400 italic">暂无秘密</div>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center py-10 text-slate-300 flex flex-col items-center">
                                        <Search size={32} className="mb-2 opacity-20"/>
                                        <p className="text-xs">暂无详细简历数据</p>
                                        <p className="text-[10px] mt-1">系统正在自动调取...</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-300 p-8 text-center">
                        <Settings2 size={48} strokeWidth={1} className="mb-4 opacity-20"/>
                        <p className="text-xs font-medium leading-relaxed">请选择员工以进行高级配置</p>
                    </div>
                )}
            </div>
        </div>

        {/* --- 浮层与模态框 --- */}
        {showFireConfirm && selectedWorker && (
            <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
                <div className="bg-white p-8 rounded-2xl shadow-2xl border border-rose-100 max-w-sm w-full mx-4 text-center transform animate-in zoom-in-95">
                    <div className="p-4 bg-rose-50 rounded-2xl text-rose-500 mb-6 w-fit mx-auto shadow-inner"><AlertTriangle size={40} /></div>
                    <h3 className="text-xl font-black mb-2 text-slate-800">解聘确认</h3>
                    <p className="text-sm text-slate-500 mb-8 leading-relaxed">确定要终止与员工 <span className="font-black text-rose-600 border-b-2 border-rose-100">{selectedWorker.name}</span> 的聘用关系吗？<br/><span className="text-[10px] opacity-60">此操作不可撤销。</span></p>
                    <div className="flex gap-3">
                        <button onClick={() => setShowFireConfirm(false)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors">保留职位</button>
                        <button onClick={confirmFire} className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 active:scale-95 transition-all">执行解聘</button>
                    </div>
                </div>
            </div>
        )}

    </div>
  );
};
