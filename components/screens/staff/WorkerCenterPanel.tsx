
import React, { useState, useMemo } from 'react';
import { WorkerData, CellData, BaseStats, WorkerEquipment, EquipmentInstance } from '../../../types';
import { ITEMS } from '../../../data/items';
import { PERSONALITY_DEFS, TRAITS } from '../../../data/traits';
import { FOOD_TAGS } from '../../../data/recipes';
import { BUILDINGS } from '../../../data/gameData';
import { getSeasonName } from '../../../systems/environmentSystem';
import { calculateCombatStats, createInitialRPGData } from '../../../systems/rpg/rpgSystem';
import { getNextLevelXp } from '../../../systems/rpg/levelingSystem';
import { calculateWorkerSalary } from '../../../systems/workers/utils';
import { 
    User, Edit3, CheckCircle, Smile, UserX, MapPin, Briefcase, Home, Tag, 
    Heart, Zap, Gauge, Thermometer, Dna, PlusCircle, Swords, Trophy, X
} from 'lucide-react';
import { Avatar } from '../../ui/Avatar';
import { DynamicIcon } from '../../Icons';
import { getStatusLight, getJobName, getBarColor, RARITY_COLORS, ATTRIBUTE_MAP } from './staffUtils';

interface WorkerCenterPanelProps {
    selectedWorker: WorkerData;
    grid: CellData[][];
    onRenameWorker: (id: string, name: string) => void;
    onPraiseWorker: (id: string) => void;
    onFireWorker: (id: string) => void;
    onJumpToCell: (id: string | null) => void;
    onAllocateAttribute: (id: string, attr: keyof BaseStats) => void;
}

export const WorkerCenterPanel: React.FC<WorkerCenterPanelProps> = ({ 
    selectedWorker, grid, onRenameWorker, onPraiseWorker, onFireWorker, onJumpToCell, onAllocateAttribute 
}) => {
    const [isEditingName, setIsEditingName] = useState(false);
    const [editNameValue, setEditNameValue] = useState("");
    const [showFireConfirm, setShowFireConfirm] = useState(false);

    const startEditing = () => { setEditNameValue(selectedWorker.name); setIsEditingName(true); };
    const saveName = () => { if (editNameValue.trim()) onRenameWorker(selectedWorker.id, editNameValue.trim()); setIsEditingName(false); };
    
    const confirmFire = () => {
        onFireWorker(selectedWorker.id);
        setShowFireConfirm(false);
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

    const currentRPG = selectedWorker.rpg || createInitialRPGData('NOVICE');
    const currentStats = calculateCombatStats(currentRPG);
    const nextLevelXp = getNextLevelXp(currentRPG.level);
    const xpPct = Math.min(100, (currentRPG.exp / nextLevelXp) * 100);
    
    // Calculate current efficiency & warmth
    const currentEfficiency = useMemo(() => {
        if (!currentRPG?.equipment?.mainHand) return 0.5; // Bare hands
        return currentRPG.equipment.mainHand.efficiency || 1.0;
    }, [currentRPG]);

    const totalWarmth = useMemo(() => {
        let w = 0;
        Object.values(currentRPG.equipment).forEach((item) => {
            const equip = item as EquipmentInstance | null;
            if (equip && equip.warmth) w += equip.warmth;
        });
        return w;
    }, [currentRPG]);

    return (
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50/30 overflow-y-auto custom-scrollbar p-6 space-y-4">
            
            {/* Header Card (Identity) */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
                    
                    {/* 1. IDENTITY */}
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
                                {selectedWorker.profile?.mbti && (
                                    <span className="bg-indigo-600 text-white px-1.5 py-0.5 rounded text-[9px] font-bold shadow-sm font-mono tracking-wider">
                                        {selectedWorker.profile.mbti}
                                    </span>
                                )}
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex gap-2 mt-1">
                                <button 
                                    onClick={() => onPraiseWorker(selectedWorker.id)}
                                    className="p-1.5 bg-amber-50 text-amber-600 rounded border border-amber-200 hover:bg-amber-100 transition-colors"
                                    title="肯定工作"
                                >
                                    <Smile size={14}/>
                                </button>
                                <button 
                                    onClick={() => setShowFireConfirm(true)}
                                    className="p-1.5 bg-rose-50 text-rose-600 rounded border border-rose-200 hover:bg-rose-100 transition-colors"
                                    title="解除合同"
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
                            {selectedWorker.birthday && (
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">生日</span>
                                    <span className="font-bold text-pink-600 flex items-center gap-1">
                                        {getSeasonName(selectedWorker.birthday.season)} {selectedWorker.birthday.day}日
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">每日薪资</span>
                                <span className="font-bold text-amber-600 flex items-center gap-1">${calculateWorkerSalary(selectedWorker)}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">已工作时长</span>
                                <span className="font-bold text-slate-700">{selectedWorker.daysEmployed || 0} 天</span>
                            </div>
                        </div>
                    </div>
                    
                    {/* 3. LOCATION */}
                    <div className="space-y-4">
                        <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest flex items-center gap-1.5 border-b border-slate-100 pb-2">
                            <MapPin size={12}/> 编制与定位
                        </h4>
                        <div className="space-y-2">
                            <div onClick={() => selectedWorker.assignedCellId && onJumpToCell(selectedWorker.assignedCellId)} className="group cursor-pointer">
                                <div className="text-[10px] text-slate-400 mb-1">当前岗位</div>
                                <div className="flex items-center gap-2 p-2 bg-indigo-50/50 rounded border border-indigo-100 group-hover:bg-indigo-50 group-hover:border-indigo-200 transition-colors">
                                    <div className="p-1 bg-white rounded text-indigo-500 shadow-sm"><Briefcase size={12}/></div>
                                    <span className="text-xs font-bold text-indigo-800 truncate">{getJobName(selectedWorker, grid)}</span>
                                </div>
                            </div>
                            <div onClick={() => selectedWorker.homeCellId && onJumpToCell(selectedWorker.homeCellId)} className="group cursor-pointer">
                                <div className="text-[10px] text-slate-400 mb-1">居住地</div>
                                <div className="flex items-center gap-2 p-2 bg-rose-50/50 rounded border border-rose-100 group-hover:bg-rose-50 group-hover:border-rose-200 transition-colors">
                                    <div className="p-1 bg-white rounded text-rose-500 shadow-sm"><Home size={12}/></div>
                                    <span className="text-xs font-bold text-rose-800 truncate">{getHomeName(selectedWorker)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 4. TRAITS */}
                    <div className="space-y-4">
                        <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest flex items-center gap-1.5 border-b border-slate-100 pb-2">
                            <Tag size={12}/> 特征与特质
                        </h4>
                        
                        <div className="space-y-4">
                            <div>
                                <div className="text-[10px] text-slate-400 mb-1.5">性格倾向</div>
                                <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-bold border border-slate-200 shadow-sm">
                                    {PERSONALITY_DEFS[selectedWorker.personality]?.name || selectedWorker.personality}
                                </span>
                            </div>

                            <div>
                                <div className="text-[10px] text-slate-400 mb-1.5">天赋特质</div>
                                <div className="flex flex-wrap gap-1.5">
                                    {selectedWorker.traits && selectedWorker.traits.length > 0 ? (
                                        selectedWorker.traits.map((tid: string) => {
                                            const t = TRAITS[tid];
                                            return t ? (
                                                <span key={tid} className={`text-[10px] px-2 py-0.5 rounded border font-bold ${t.color}`} title={t.description}>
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
            </div>
            
            {/* Stats Panel (Health/Mood/Stamina) */}
            <div className="grid grid-cols-2 gap-4">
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
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><Zap size={12} className="text-amber-500"/> 精力与效能</h3>
                    <div className="space-y-3">
                        <div className="flex justify-between gap-2">
                            <div className="space-y-1 flex-1">
                                <div className="flex justify-between text-[10px]"><span className="font-bold text-slate-600">体力值</span><span className="font-mono font-bold">{selectedWorker.stamina.toFixed(0)}/{selectedWorker.maxStamina}</span></div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50"><div className={`h-full transition-all duration-1000 ${getBarColor(selectedWorker.stamina, selectedWorker.maxStamina)}`} style={{width: `${(selectedWorker.stamina/selectedWorker.maxStamina)*100}%`}}></div></div>
                            </div>
                            <div className="space-y-1 flex-1">
                                <div className="flex justify-between text-[10px]"><span className="font-bold text-slate-600">心情</span><span className="font-mono font-bold">{selectedWorker.mood.toFixed(0)}%</span></div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50"><div className={`h-full transition-all duration-1000 ${getBarColor(selectedWorker.mood, 100)}`} style={{width: `${selectedWorker.mood}%`}}></div></div>
                            </div>
                        </div>
                        <div className="flex justify-between pt-1">
                            <div className="space-y-1 w-[48%]">
                                <div className="flex justify-between text-[10px]">
                                    <span className="font-bold text-slate-600 flex items-center gap-1"><Gauge size={10}/> 效率</span>
                                    <span className={`font-mono font-bold ${currentEfficiency > 1.0 ? 'text-green-600' : (currentEfficiency < 1.0 ? 'text-red-500' : 'text-slate-500')}`}>
                                        {(currentEfficiency * 100).toFixed(0)}%
                                    </span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                                    <div className={`h-full transition-all duration-1000 ${currentEfficiency >= 1.0 ? 'bg-blue-500' : 'bg-red-500'}`} style={{width: `${Math.min(100, currentEfficiency * 50)}%`}}></div>
                                </div>
                            </div>
                            
                            <div className="space-y-1 w-[48%]">
                                <div className="flex justify-between text-[10px]">
                                    <span className="font-bold text-slate-600 flex items-center gap-1"><Thermometer size={10}/> 抗寒</span>
                                    <span className={`font-mono font-bold ${totalWarmth > 0 ? 'text-orange-500' : 'text-slate-400'}`}>
                                        {totalWarmth > 0 ? '+' : ''}{totalWarmth}°C
                                    </span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                                    <div className="h-full bg-orange-400 transition-all duration-1000" style={{width: `${Math.min(100, totalWarmth * 2)}%`}}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* RPG Stats Panel */}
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
                                            onClick={() => onAllocateAttribute(selectedWorker.id, k as any)}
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
                        <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                            <span className="text-slate-500 font-bold">生命上限</span>
                            <span className="font-bold text-green-600 font-mono">{currentStats.maxHp}</span>
                        </div>
                        <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                            <span className="text-slate-500 font-bold">物理/魔法攻击</span>
                            <div className="font-mono text-right">
                                <span className="font-bold text-rose-600">{currentStats.atk}</span>
                                <span className="text-slate-300 mx-1">/</span>
                                <span className="font-bold text-purple-600">{currentStats.matk}</span>
                            </div>
                        </div>
                        <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                            <span className="text-slate-500 font-bold">物理/魔法防御</span>
                            <div className="font-mono text-right">
                                <span className="font-bold text-blue-600">{currentStats.def}</span>
                                <span className="text-slate-300 mx-1">/</span>
                                <span className="font-bold text-cyan-600">{currentStats.mdef}</span>
                            </div>
                        </div>
                        <div className="flex justify-between text-[11px] py-1 border-b border-slate-50">
                            <span className="text-slate-500 font-bold">命中/闪避</span>
                            <div className="font-mono text-right">
                                <span className="font-bold text-emerald-600">{currentStats.hitRate}%</span>
                                <span className="text-slate-300 mx-1">/</span>
                                <span className="font-bold text-indigo-500">{currentStats.dodgeRate}%</span>
                            </div>
                        </div>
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
            
            {/* Behavior Card */}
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

            {/* Modals for Confirmation */}
            {showFireConfirm && (
                <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl border border-rose-100 max-w-sm w-full mx-4 text-center transform animate-in zoom-in-95">
                        <div className="p-4 bg-rose-50 rounded-2xl text-rose-500 mb-6 w-fit mx-auto shadow-inner"><UserX size={40} /></div>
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
