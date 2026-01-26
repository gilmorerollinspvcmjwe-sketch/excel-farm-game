
import React, { useState } from 'react';
import { WorkerData, ResourceState, DungeonDifficulty, ItemType, ItemCategory, CombatStats } from '../../types';
import { DUNGEONS } from '../../data/dungeons';
import { ITEMS } from '../../data/items';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { Avatar } from '../ui/Avatar';
import { DynamicIcon } from '../Icons';
import { Swords, Heart, Zap, Coins, Skull, Backpack, Plus, X, User, Shield, Info, CheckCircle2, Crown, Shirt, Star } from 'lucide-react';
import { calculateCombatStats, createInitialRPGData } from '../../systems/rpg/rpgSystem';

interface SquadSetupProps {
    dungeonId: string;
    workers: WorkerData[];
    resources: ResourceState;
    onBack?: () => void;
    onDispatch: (dungeonId: string, workerIds: string[], difficulty: DungeonDifficulty, loadout: { itemId: string, count: number }[]) => void;
}

export const SquadSetup: React.FC<SquadSetupProps> = ({ dungeonId, workers, resources, onBack, onDispatch }) => {
    const dungeon = DUNGEONS[dungeonId];
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [difficulty, setDifficulty] = useState<DungeonDifficulty>('NORMAL');
    const [loadout, setLoadout] = useState<{ itemId: string, count: number }[]>([]);
    
    // Modals
    const [showWorkerModal, setShowWorkerModal] = useState(false);
    const [showItemModal, setShowItemModal] = useState(false);
    
    // Filter available workers (Idle only)
    const availableWorkers = workers.filter(w => !w.assignedCellId && w.status === 'ACTIVE');

    // Filter available consumables
    const availableItems = Object.entries(resources.inventory).filter(([key, count]) => {
        const def = ITEMS[key as ItemType];
        const amount = count as number;
        return amount > 0 && (def.category === ItemCategory.CONSUMABLE || def.category === ItemCategory.FOOD || def.category === ItemCategory.MEDICINE);
    });

    const handleToggleWorker = (id: string) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(prev => prev.filter(uid => uid !== id));
        } else {
            if (selectedIds.length < dungeon.maxTeamSize) {
                setSelectedIds(prev => [...prev, id]);
            }
        }
    };

    const handleAddItem = (itemId: string) => {
        if (loadout.length >= 3) return; 
        if (loadout.some(l => l.itemId === itemId)) return; // No duplicates for simplicity
        
        setLoadout(prev => [...prev, { itemId, count: Math.min(5, resources.inventory[itemId as ItemType] || 0) }]);
        setShowItemModal(false);
    };

    const handleRemoveItem = (index: number) => {
        setLoadout(prev => prev.filter((_, i) => i !== index));
    };

    const canDispatch = selectedIds.length >= dungeon.minTeamSize && 
                        resources.gold >= dungeon.cost.gold &&
                        resources.stamina >= dungeon.cost.stamina;

    // Calculate Team Stats Sum
    const teamStatsSum = selectedIds.reduce((acc, id) => {
        const w = workers.find(wk => wk.id === id);
        const rpg = w?.rpg || createInitialRPGData('NOVICE');
        const stats = calculateCombatStats(rpg);
        return { 
            hp: acc.hp + stats.maxHp, 
            atk: acc.atk + stats.atk,
            def: acc.def + stats.def
        };
    }, { hp: 0, atk: 0, def: 0 });

    const getDifficultyLabel = (d: DungeonDifficulty) => {
        switch(d) {
            case 'NORMAL': return '普通';
            case 'HARD': return '精英';
            case 'HELL': return '困难';
        }
    };

    const getDifficultyColor = (d: DungeonDifficulty) => {
        if (difficulty === d) return 'bg-[#217346] text-white border-[#1e6b41]';
        return 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50';
    };

    // Helper to render equipment icon or empty slot
    const renderEquipSlot = (w: WorkerData, slot: string, icon: React.ReactNode) => {
        const equip = w.rpg?.equipment[slot as keyof typeof w.rpg.equipment];
        const def = equip ? EQUIPMENT_DEFS[equip.defId] : null;
        
        return (
            <div className={`w-6 h-6 rounded flex items-center justify-center border ${equip ? 'bg-white border-blue-300 shadow-sm' : 'bg-gray-100 border-gray-200'}`} title={def ? def.name : '空'}>
                {def ? <DynamicIcon name={def.iconName} size={14} className="text-gray-700"/> : <div className="opacity-20">{icon}</div>}
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-white relative">
            
            {/* 1. Header (Excel Style) */}
            <div className="border-b border-gray-300 p-6 bg-gray-50">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800 mb-1">{dungeon.name}</h1>
                        <div className="text-xs text-gray-500 flex gap-4 font-mono">
                            <span className="bg-gray-200 px-2 py-0.5 rounded">ID: {dungeonId}</span>
                            <span className="flex items-center gap-1"><Zap size={12}/> 消耗: {dungeon.cost.stamina}</span>
                            <span className="flex items-center gap-1"><Coins size={12}/> 路费: {dungeon.cost.gold}G</span>
                        </div>
                    </div>
                    {/* Difficulty Tabs */}
                    <div className="flex rounded border border-gray-300 overflow-hidden">
                        {(['NORMAL', 'HARD', 'HELL'] as DungeonDifficulty[]).map(diff => (
                            <button
                                key={diff}
                                onClick={() => setDifficulty(diff)}
                                className={`px-4 py-1.5 text-xs font-bold transition-colors border-r last:border-r-0 ${getDifficultyColor(diff)}`}
                            >
                                {getDifficultyLabel(diff)}
                            </button>
                        ))}
                    </div>
                </div>
                <p className="text-sm text-gray-600 border-l-4 border-[#217346] pl-3 py-1 bg-white">
                    {dungeon.description}
                </p>
            </div>

            {/* 2. Main Config Area */}
            <div className="flex-1 p-8 overflow-y-auto">
                
                {/* Team Selection */}
                <div className="mb-8">
                    <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2 border-b border-gray-200 pb-2">
                        <User size={16}/> 探险队员 ({selectedIds.length}/{dungeon.maxTeamSize})
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* Selected Slots */}
                        {selectedIds.map(wid => {
                            const w = workers.find(wk => wk.id === wid);
                            if (!w) return null;
                            const rpg = w.rpg || createInitialRPGData('NOVICE');
                            const stats = calculateCombatStats(rpg);

                            return (
                                <div key={wid} className="relative border border-gray-300 rounded bg-white shadow-sm flex p-3 gap-4 group hover:border-red-300 transition-colors">
                                    {/* Left: Avatar & Lvl */}
                                    <div className="flex flex-col items-center gap-2">
                                        <Avatar worker={w} size={56} className="bg-gray-50" />
                                        <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                            Lv.{rpg.level} {rpg.jobId === 'NOVICE' ? '新手' : rpg.jobId}
                                        </span>
                                    </div>

                                    {/* Right: Stats & Equip */}
                                    <div className="flex-1 flex flex-col justify-between">
                                        <div>
                                            <div className="font-bold text-sm text-gray-800 mb-1">{w.name}</div>
                                            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-gray-500 font-mono">
                                                <span className="flex justify-between"><span>生命</span> <span className="text-green-600 font-bold">{stats.maxHp}</span></span>
                                                <span className="flex justify-between"><span>攻击</span> <span className="text-red-600 font-bold">{stats.atk}</span></span>
                                                <span className="flex justify-between"><span>防御</span> <span className="text-blue-600 font-bold">{stats.def}</span></span>
                                                <span className="flex justify-between"><span>速度</span> <span className="text-yellow-600 font-bold">{stats.spd}</span></span>
                                                <span className="flex justify-between"><span>暴击</span> <span className="text-orange-600 font-bold">{stats.critRate}%</span></span>
                                            </div>
                                        </div>
                                        
                                        {/* Equip Icons */}
                                        <div className="flex gap-1 mt-2 pt-2 border-t border-gray-100">
                                            {renderEquipSlot(w, 'head', <Crown size={12}/>)}
                                            {renderEquipSlot(w, 'mainHand', <Swords size={12}/>)}
                                            {renderEquipSlot(w, 'body', <Shirt size={12}/>)}
                                            {renderEquipSlot(w, 'offHand', <Shield size={12}/>)}
                                            {renderEquipSlot(w, 'accessory1', <Star size={12}/>)}
                                        </div>
                                    </div>

                                    <button 
                                        onClick={() => handleToggleWorker(wid)}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <X size={12}/>
                                    </button>
                                </div>
                            );
                        })}

                        {/* Add Button */}
                        {selectedIds.length < dungeon.maxTeamSize && (
                            <button 
                                onClick={() => setShowWorkerModal(true)}
                                className="h-full min-h-[140px] border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center text-gray-400 hover:border-[#217346] hover:text-[#217346] hover:bg-green-50 transition-all"
                            >
                                <Plus size={32} className="mb-2"/>
                                <span className="text-xs font-bold">添加队员</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Loadout Selection */}
                <div>
                    <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2 border-b border-gray-200 pb-2">
                        <Backpack size={16}/> 行囊物资 ({loadout.length}/3)
                    </h3>
                    <div className="flex gap-3">
                        {loadout.map((slot, idx) => (
                            <div key={idx} className="flex items-center gap-2 bg-white border border-gray-300 rounded px-3 py-2 shadow-sm relative group">
                                <DynamicIcon name={ITEMS[slot.itemId].iconName} size={20} className="text-gray-600"/>
                                <div>
                                    <div className="text-xs font-bold text-gray-800">{ITEMS[slot.itemId].name}</div>
                                    <div className="text-[10px] text-gray-500">x{slot.count}</div>
                                </div>
                                <button 
                                    onClick={() => handleRemoveItem(idx)}
                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <X size={10}/>
                                </button>
                            </div>
                        ))}
                        
                        {loadout.length < 3 && (
                            <button 
                                onClick={() => setShowItemModal(true)}
                                className="px-4 py-2 border border-dashed border-gray-300 rounded text-gray-400 text-xs hover:border-[#217346] hover:text-[#217346] hover:bg-green-50 flex items-center gap-2 transition-all"
                            >
                                <Plus size={14}/> 添加物资
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 3. Footer Action */}
            <div className="border-t border-gray-300 p-6 bg-gray-50 flex items-center justify-between">
                <div className="flex flex-col">
                    <span className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">预计战力评估</span>
                    <div className="text-xl font-mono font-bold text-gray-800 flex items-center gap-4">
                        <span className="flex items-center gap-1 text-red-600"><Swords size={16}/> {teamStatsSum.atk}</span>
                        <span className="flex items-center gap-1 text-green-600"><Heart size={16}/> {teamStatsSum.hp}</span>
                        <span className="flex items-center gap-1 text-blue-600"><Shield size={16}/> {teamStatsSum.def}</span>
                    </div>
                </div>
                
                <button
                    onClick={() => onDispatch(dungeonId, selectedIds, difficulty, loadout)}
                    disabled={!canDispatch}
                    className={`px-8 py-3 rounded text-sm font-bold shadow-md flex items-center gap-2 transition-all
                        ${canDispatch 
                            ? 'bg-[#217346] text-white hover:bg-[#1a5c38] active:scale-95' 
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }
                    `}
                >
                    {difficulty === 'HELL' ? <Skull size={18}/> : <Swords size={18}/>}
                    {canDispatch ? "确认出发" : "条件未满足"}
                </button>
            </div>

            {/* --- WORKER SELECTION MODAL --- */}
            {showWorkerModal && (
                <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-10 animate-in fade-in">
                    <div className="bg-white w-full max-w-3xl h-[600px] rounded-lg shadow-2xl flex flex-col border border-gray-300">
                        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-lg">
                            <h3 className="font-bold text-gray-800">选择出战人员</h3>
                            <button onClick={() => setShowWorkerModal(false)}><X size={20} className="text-gray-500 hover:text-red-500"/></button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 gap-3 custom-scrollbar bg-gray-100">
                            {availableWorkers.length === 0 && <div className="col-span-2 text-center text-gray-400 py-10">全员忙碌中，无人可用。</div>}
                            {availableWorkers.map(w => {
                                const isSelected = selectedIds.includes(w.id);
                                if (isSelected) return null; // Hide already selected
                                const rpg = w.rpg || createInitialRPGData('NOVICE');
                                const stats = calculateCombatStats(rpg);

                                return (
                                    <button 
                                        key={w.id}
                                        onClick={() => { handleToggleWorker(w.id); setShowWorkerModal(false); }}
                                        className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded hover:border-[#217346] hover:shadow-md transition-all text-left"
                                    >
                                        <Avatar worker={w} size={48} className="bg-gray-50"/>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <div className="font-bold text-sm text-gray-800">{w.name}</div>
                                                <span className="text-[10px] bg-gray-100 px-1.5 rounded text-gray-600">Lv.{rpg.level}</span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-2 text-[10px] text-gray-500 mt-1 font-mono">
                                                <span className="text-green-600">HP {stats.maxHp}</span>
                                                <span className="text-red-600">ATK {stats.atk}</span>
                                                <span className="text-blue-600">DEF {stats.def}</span>
                                                <span className="text-yellow-600">SPD {stats.spd}</span>
                                            </div>
                                            {/* Mini Equip preview */}
                                            <div className="flex gap-1 mt-1 opacity-50">
                                                <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                                                <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                                                <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* --- ITEM SELECTION MODAL --- */}
            {showItemModal && (
                <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-10 animate-in fade-in">
                    <div className="bg-white w-[400px] h-[400px] rounded-lg shadow-2xl flex flex-col border border-gray-300">
                        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-lg">
                            <h3 className="font-bold text-gray-800">补给品仓库</h3>
                            <button onClick={() => setShowItemModal(false)}><X size={20} className="text-gray-500 hover:text-red-500"/></button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar bg-gray-100 space-y-1">
                            {availableItems.length === 0 && <div className="text-center text-gray-400 py-10">仓库里没有可用的补给品。</div>}
                            {availableItems.map(([key, count]) => (
                                <button 
                                    key={key} 
                                    onClick={() => handleAddItem(key)}
                                    className="w-full flex justify-between items-center p-3 bg-white border border-gray-200 rounded hover:border-[#217346] hover:bg-green-50 transition-all"
                                >
                                    <div className="flex items-center gap-3">
                                        <DynamicIcon name={ITEMS[key as ItemType].iconName} size={20} className="text-gray-600"/>
                                        <span className="text-sm font-bold text-gray-700">{ITEMS[key as ItemType].name}</span>
                                    </div>
                                    <span className="font-mono text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded">x{count as number}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};
