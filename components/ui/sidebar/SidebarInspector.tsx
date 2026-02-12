
import React, { useState } from 'react';
import { CellData, CellType, ItemType, ResourceState, WorkerData, EnvironmentState, WeatherType, SeasonType, HazardType, OnlinePlayer, ZoneData, ZonePolicy, AnimalTag, TerrainType, ItemCategory } from '../../../types';
import { BUILDINGS, ITEMS, TERRAINS } from '../../../data/gameData';
import { ANIMAL_TAGS } from '../../../data/animalTags';
import { Maximize, Map, Trash2, Users, UserPlus, MinusCircle, Sprout, Pickaxe, Settings, Anchor, Fish, AlertTriangle, TrendingUp, Flame, CheckCircle, BarChart2, ZapOff, Landmark, Gem, Split, Home, Layers, Edit3, Check, X, Skull, Utensils, Bed, DoorOpen, Plus, Clock, Move, ArrowUpCircle, Zap, Hammer, UserMinus, Search, Thermometer } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { Avatar } from '../Avatar';
import { calculateTemperature } from '../../../systems/environmentSystem';

interface SidebarInspectorProps {
    cell: CellData;
    grid: CellData[][];
    workers: WorkerData[];
    resources: ResourceState;
    environment?: EnvironmentState;
    zones?: ZoneData[];
    onAssignWorker: (cellId: string) => void;
    onDemolish: () => void;
    onSetPreferredSeed: (cellId: string, seed: ItemType | undefined) => void;
    onSplit?: (cellId: string) => void; 
    onUpdateZonePolicy?: (zoneId: string, policy: ZonePolicy) => void; 
    onRenameAnimal?: (cellId: string, name: string) => void;
    onAssignResident?: (cellId: string, workerId: string) => void;
    onEvictResident?: (workerId: string) => void;
    onRelocateStart?: (cellId: string) => void;
    onUpgrade?: (cellId: string) => void;
    onAssist?: () => void;
    onRemoveWorker?: (workerId: string) => void; 
    playerId?: string;
}

export const SidebarInspector: React.FC<SidebarInspectorProps> = ({ 
    cell, grid, workers, resources, environment, zones, onAssignWorker, onDemolish, onSetPreferredSeed, onSplit, onUpdateZonePolicy, onRenameAnimal, onAssignResident, onEvictResident, onRelocateStart, onUpgrade, onAssist, onRemoveWorker, playerId
}) => {
    const bDef = BUILDINGS[cell.type];
    const terrainDef = TERRAINS[cell.terrain];
    const terrainName = terrainDef ? terrainDef.name : cell.terrain;
    const itemDef = cell.item ? ITEMS[cell.item] : null;
    let label = bDef ? bDef.name : (itemDef ? itemDef.name : (cell.type === CellType.EMPTY ? '空地' : cell.type));
    
    // Local Temperature Calculation
    let localTemp = 20;
    if (environment) {
        const ambient = calculateTemperature(environment.currentSeason, environment.currentWeather);
        const terrainMod = terrainDef?.baseTemperature || 0;
        localTemp = ambient + terrainMod;
    }

    // Override label for special construction modes
    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        const mode = cell.constructionData.mode;
        const targetName = BUILDINGS[cell.constructionData.targetBuildingType]?.name;
        if (mode === 'UPGRADE') label = `${targetName} (升级中)`;
        else if (mode === 'DEMOLISH') label = `${targetName} (拆除中)`;
        else if (mode === 'RELOCATE') label = `${targetName} (搬迁中)`;
        else label = `建造: ${targetName}`;
    }

    // Get all assigned workers
    const assignedWorkerIds = cell.workerIds || (cell.workerId ? [cell.workerId] : []);
    const assignedWorkers = assignedWorkerIds.map(id => workers.find(w => w.id === id)).filter(Boolean) as WorkerData[];
    const isOwner = playerId && cell.ownerId === playerId;

    // Renaming State
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState("");
    
    // Housing UI State
    const [selectedHomelessId, setSelectedHomelessId] = useState("");

    // Resolve Zone
    const currentZone = cell.zoneId && zones ? zones.find(z => z.id === cell.zoneId) : null;

    // Upgrade cost calculation
    const currentLevel = cell.level || 1;
    const nextLevel = currentLevel + 1;
    const isMaxLevel = currentLevel >= 3;
    const upgradeCostGold = bDef ? bDef.cost.gold * nextLevel : 0;
    const upgradeCostWood = bDef ? bDef.cost.wood * nextLevel : 0;
    const canAffordUpgrade = resources.gold >= upgradeCostGold && resources.wood >= upgradeCostWood;

    // Merge Capacity logic
    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
    // For Empty cells, capacity is 0, so no worker row
    const workerCapacity = (bDef?.workerCapacity || 0) * mergeSize;
    const canAddWorker = assignedWorkers.length < workerCapacity;
    const hasIdleWorkers = workers.filter(w => !w.assignedCellId && w.status === 'ACTIVE').length > 0;

    // Processing Logic
    const isProcessing = cell.processingData?.isWorking;
    const progress = cell.processingData 
        ? Math.floor((cell.processingData.currentProgress / cell.processingData.maxProgress) * 100) 
        : 0;

    // Slaughter State Check
    const isSlaughterTarget = cell.type === CellType.BARN && cell.item && !isProcessing && !cell.productReady;

    // --- RESTORED HELPER: Seed Filter ---
    const getAvailableSeeds = (terrain: TerrainType) => {
        return Object.values(ITEMS).filter(item => {
            if (item.category !== ItemCategory.SEED || item.isAnimal) return false;
            
            // 1. Dynamic Check (Priority: Data Driven)
            if (item.plantConfig && item.plantConfig.allowedTerrains) {
                return item.plantConfig.allowedTerrains.includes(terrain);
            }

            // 2. Legacy Fallback (Hardcoded for safety/older data)
            if (terrain === TerrainType.PLAINS) {
                return ([ItemType.WHEAT_SEED, ItemType.CORN_SEED, ItemType.CARROT_SEED, ItemType.COTTON_SEED] as string[]).includes(item.type);
            }
            if (terrain === TerrainType.DESERT) {
                return ([ItemType.YUCCA_SEED, ItemType.PEPPER_SEED] as string[]).includes(item.type);
            }
            if (terrain === TerrainType.SNOW) {
                return ([ItemType.LOTUS_SEED, ItemType.FROZEN_SEED] as string[]).includes(item.type);
            }
            return false;
        });
    };

    // --- RESTORED HELPER: Growth Modifiers ---
    const calculateGrowthModifiers = (c: CellData) => {
        if (!environment || !c.item) return null;
        
        const iDef = ITEMS[c.item];
        const weather = environment.currentWeather;
        const season = environment.currentSeason;
        
        const mods: { label: string, val: string, color: string }[] = [];
        let totalMult = 1.0;
  
        // 1. Fertility
        mods.push({ label: '基础肥力', val: `${(c.fertility * 100).toFixed(0)}%`, color: 'text-gray-700' });
        totalMult *= c.fertility;
  
        // 2. Fertilizer
        if ((c.fertilizerTurns || 0) > 0) {
            mods.push({ label: '化肥加成', val: '+80%', color: 'text-purple-600' });
            totalMult += 0.8;
        }
  
        // 3. Weather
        let wMod = 0;
        if (weather === WeatherType.RAIN) wMod = 0.2;
        if (weather === WeatherType.SUNNY) wMod = 0.1;
        if (weather === WeatherType.CLOUDY) wMod = -0.1;
        if (weather === WeatherType.DROUGHT) wMod = -0.3;
        if (weather === WeatherType.HEAT_WAVE) wMod = -0.5; // New
        if (weather === WeatherType.SNOW) wMod = -1.0;
        if (weather === WeatherType.COLD_WAVE) wMod = -1.0; // Stop growth
        
        if (wMod !== 0) {
            mods.push({ 
                label: `天气修正 (${weather})`, 
                val: wMod > 0 ? `+${wMod*100}%` : `${wMod*100}%`, 
                color: wMod > 0 ? 'text-green-600' : 'text-red-600' 
            });
            totalMult += wMod;
        }
  
        // 4. Season
        let sMod = 0;
        if (season === SeasonType.SPRING) sMod = 0.1;
        if (season === SeasonType.SUMMER && iDef.type === ItemType.CORN) sMod = 0.2;
        if (season === SeasonType.AUTUMN && iDef.type === ItemType.WHEAT) sMod = 0.2;
        if (season === SeasonType.WINTER) sMod = -0.8;
  
        if (sMod !== 0) {
            mods.push({
                label: `季节修正 (${season})`,
                val: sMod > 0 ? `+${sMod*100}%` : `${sMod*100}%`, 
                color: sMod > 0 ? 'text-green-600' : 'text-amber-600'
            });
            totalMult += sMod;
        }

        // 5. Temperature Stress (NEW VISUALIZATION)
        if (iDef.tempConfig) {
            const { optimal, tolerance } = iDef.tempConfig;
            let tempStatus = "";
            let tempColor = "";
            
            if (localTemp >= optimal[0] && localTemp <= optimal[1]) {
                 // Perfect
            } else if (localTemp >= tolerance[0] && localTemp <= tolerance[1]) {
                 mods.push({ label: '温度不适', val: '50% 效率', color: 'text-orange-500' });
                 totalMult *= 0.5;
            } else {
                 mods.push({ label: '极端温度', val: '停止生长', color: 'text-red-600' });
                 totalMult = 0;
            }
        }
  
        return { mods, total: Math.max(0, totalMult) };
    };

    const getFishingCrowding = (x: number, y: number) => {
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const ny = y + dy;
                const nx = x + dx;
                if (grid[ny] && grid[ny][nx] && grid[ny][nx].type === CellType.FISHING_HUT) {
                    count++;
                }
            }
        }
        return count;
    };

    const getHazardName = (t: HazardType) => {
        switch(t) {
            case HazardType.THORNS: return "荆棘丛";
            case HazardType.BOULDER: return "巨石";
            case HazardType.QUICKSAND: return "流沙";
            case HazardType.FROST: return "永冻冰层";
            default: return "";
        }
    };

    const legendaryItems = Object.keys(resources.inventory).filter(k => {
        const i = ITEMS[k];
        return i && (i.rarity === 'LEGENDARY' || i.tier === 3);
    });

    // Housing Data
    const residents = (cell.residentIds || []).map(id => workers.find(w => w.id === id)).filter(Boolean);
    const homelessWorkers = workers.filter(w => !w.homeCellId);
    const maxResidents = (bDef?.residentCapacity || 0) * mergeSize;

    // --- RESTORED COMPONENT: Automation Config ---
    const renderProductionConfig = (category: ItemCategory, labelText: string) => {
        let options: any[] = [];
        
        if (category === ItemCategory.SEED) {
            options = getAvailableSeeds(cell.terrain);
        } else if (category === ItemCategory.ANIMAL) {
            options = Object.values(ITEMS).filter(i => i.category === ItemCategory.ANIMAL || i.isAnimal);
        } else if (category === ItemCategory.BAIT) {
            options = Object.values(ITEMS).filter(i => i.category === ItemCategory.BAIT);
        }

        return (
            <div className="mt-3 pt-2 border-t border-gray-200">
                <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] text-gray-500 font-bold flex items-center gap-1"><Settings size={10}/> {labelText}</span>
                    {cell.preferredSeed && (
                        <button 
                            onClick={() => onSetPreferredSeed(cell.id, undefined)}
                            className="text-[9px] text-red-400 hover:underline"
                        >
                            清除偏好
                        </button>
                    )}
                </div>
                <select
                    className="w-full text-[10px] p-1 border border-gray-200 rounded bg-white text-gray-700 outline-none focus:border-blue-400"
                    value={cell.preferredSeed || ""}
                    onChange={(e) => onSetPreferredSeed(cell.id, e.target.value as ItemType || undefined)}
                >
                    <option value="">(自动 / 随机)</option>
                    {options.map(opt => (
                        <option key={opt.type} value={opt.type}>
                            {opt.name} (${opt.buyPrice})
                        </option>
                    ))}
                </select>
                <div className="text-[9px] text-gray-400 mt-0.5">工人将优先使用此物品。</div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-slate-50">
            {/* 1. Header (Sticky Top) */}
            <div className="p-3 border-b border-slate-200 bg-white flex items-center justify-between text-slate-800 shrink-0 shadow-sm">
                <div className="flex items-center gap-2 font-bold truncate">
                    <DynamicIcon name={bDef?.iconName || (cell.type === CellType.EMPTY ? 'MapPin' : 'Box')} size={18} className="text-slate-600"/>
                    <span className="truncate">{label}</span>
                </div>
                {cell.level && <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200 font-mono">Lv.{cell.level}</span>}
            </div>

            {/* 2. Admin Toolbar */}
            {isOwner && cell.type !== CellType.EMPTY && cell.type !== CellType.CAMP && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-slate-200 bg-slate-100/50 shrink-0">
                    <button
                        onClick={() => onUpgrade && onUpgrade(cell.id)}
                        disabled={isMaxLevel || !canAffordUpgrade}
                        className={`p-1.5 rounded transition-all ${isMaxLevel ? 'text-gray-300' : (canAffordUpgrade ? 'text-green-600 hover:bg-white hover:shadow-sm' : 'text-gray-400')}`}
                        title={isMaxLevel ? "已满级" : `升级: $${upgradeCostGold} 🪵${upgradeCostWood}`}
                    >
                        <ArrowUpCircle size={14}/>
                    </button>
                    <button
                        onClick={() => onRelocateStart && onRelocateStart(cell.id)}
                        disabled={!!cell.mergeData}
                        className={`p-1.5 rounded transition-all ${cell.mergeData ? 'text-gray-300' : 'text-blue-600 hover:bg-white hover:shadow-sm'}`}
                        title={cell.mergeData ? "无法搬迁合并建筑" : "搬迁设施"}
                    >
                        <Move size={14}/>
                    </button>
                    <button 
                        onClick={isSlaughterTarget ? onDemolish : onDemolish}
                        className={`p-1.5 rounded transition-all ${isSlaughterTarget ? 'text-red-600 hover:bg-red-50' : 'text-slate-500 hover:bg-white hover:shadow-sm hover:text-red-500'}`}
                        title={isSlaughterTarget ? "宰杀动物" : "拆除建筑"}
                    >
                        {isSlaughterTarget ? <Skull size={14}/> : <Trash2 size={14}/>}
                    </button>
                </div>
            )}

            {/* 3. Horizontal Worker Row */}
            {workerCapacity > 0 && (
                <div className="flex items-center gap-2 p-2 border-b border-slate-200 bg-white overflow-x-auto no-scrollbar shrink-0 min-h-[50px]">
                    {assignedWorkers.length > 0 ? (
                        assignedWorkers.map(w => (
                            <div key={w.id} className="relative group shrink-0">
                                <Avatar worker={w} size={32} className="bg-slate-50 border border-slate-200"/>
                                {isOwner && onRemoveWorker && (
                                    <button 
                                        onClick={() => onRemoveWorker(w.id)}
                                        className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10 hover:scale-110"
                                        title="撤回员工"
                                    >
                                        <X size={10}/>
                                    </button>
                                )}
                            </div>
                        ))
                    ) : (
                        <span className="text-[10px] text-gray-300 italic pl-1">暂无员工</span>
                    )}

                    {isOwner && canAddWorker && (
                        <button 
                            onClick={() => onAssignWorker(cell.id)}
                            disabled={!hasIdleWorkers || (cell.hazardType && cell.hazardType !== HazardType.NONE)}
                            className={`w-8 h-8 rounded-full border-2 border-dashed flex items-center justify-center transition-all shrink-0
                                ${hasIdleWorkers 
                                    ? 'border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50' 
                                    : 'border-gray-200 text-gray-200 cursor-not-allowed'}
                            `}
                            title={hasIdleWorkers ? "指派员工" : "无空闲员工"}
                        >
                            <UserPlus size={14}/>
                        </button>
                    )}
                </div>
            )}

            {/* 4. Main Scrollable Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
                {/* Info Card (Terrain, Rarity, Disaster) */}
                <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
                    {/* Disaster Warning */}
                    {cell.disasterType && (
                        <div className="bg-red-50 border border-red-200 p-2 rounded text-red-600 mb-2 flex items-center gap-2">
                            <Flame size={14} className="animate-bounce"/>
                            <div>
                                <div className="font-bold text-xs">{cell.disasterType}</div>
                                <div className="text-[9px]">强度: {cell.disasterDurability || 1}</div>
                            </div>
                        </div>
                    )}
                    
                    <div className="flex justify-between items-start">
                         <div className="text-xs text-gray-500 flex items-center gap-1">
                            <Map size={12}/> {terrainName} <span className="opacity-50">|</span> {cell.biome}
                         </div>
                         {itemDef?.rarity && itemDef.rarity !== 'COMMON' && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border
                                ${itemDef.rarity === 'UNCOMMON' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 
                                itemDef.rarity === 'RARE' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-amber-50 text-amber-600 border-amber-200'}
                            `}>
                                {itemDef.rarity}
                            </span>
                        )}
                    </div>
                    {bDef && <div className="text-[10px] text-gray-400 mt-2 italic border-l-2 border-slate-200 pl-2">{bDef.description}</div>}
                    
                    {/* Temperature Indicator */}
                    <div className={`text-[10px] mt-2 flex items-center gap-1 font-mono ${localTemp < 0 ? 'text-blue-500' : (localTemp > 30 ? 'text-orange-500' : 'text-slate-500')}`}>
                        <Thermometer size={10}/> 局部温度: {localTemp}°C
                        {terrainDef?.baseTemperature ? <span className="opacity-60"> (地形修正: {terrainDef.baseTemperature > 0 ? '+' : ''}{terrainDef.baseTemperature})</span> : null}
                    </div>

                    {/* NEW: Plant Preference Indicator */}
                    {itemDef?.tempConfig && (
                        <div className="mt-1 text-[9px] flex gap-2">
                            <span className="text-green-600 font-bold bg-green-50 px-1 rounded">适宜: {itemDef.tempConfig.optimal[0]}~{itemDef.tempConfig.optimal[1]}°C</span>
                            <span className="text-orange-500 bg-orange-50 px-1 rounded">耐受: {itemDef.tempConfig.tolerance[0]}~{itemDef.tempConfig.tolerance[1]}°C</span>
                        </div>
                    )}
                </div>

                {/* ZONE CARD */}
                {currentZone && (
                    <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-lg shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                            <div className="font-bold text-indigo-900 flex items-center gap-2 text-xs">
                                <Layers size={14}/> {currentZone.name}
                            </div>
                            <div className="w-2 h-2 rounded-full border border-indigo-300" style={{backgroundColor: currentZone.color}}></div>
                        </div>
                        
                        <div className="text-[10px] text-indigo-700 mb-2">
                            政策: {currentZone.policy === ZonePolicy.NONE ? "无特殊政策" : (currentZone.policy === ZonePolicy.AGRICULTURE_SUPPORT ? "农业扶持 (+20%生长)" : "工业扶持")}
                        </div>

                        {onUpdateZonePolicy && (
                            <select 
                                value={currentZone.policy}
                                onChange={(e) => onUpdateZonePolicy(currentZone.id, e.target.value as ZonePolicy)}
                                className="w-full text-[10px] p-1 border border-indigo-300 rounded bg-white text-indigo-800 outline-none"
                            >
                                <option value={ZonePolicy.NONE}>默认政策</option>
                                <option value={ZonePolicy.AGRICULTURE_SUPPORT}>农业补贴法案</option>
                                <option value={ZonePolicy.INDUSTRY_SUPPORT}>工业优先法案</option>
                            </select>
                        )}
                    </div>
                )}

                {/* CONSTRUCTION PROGRESS */}
                {cell.type === CellType.CONSTRUCTION && cell.constructionData && (
                    <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg shadow-sm animate-in fade-in">
                        <div className="flex justify-between items-center mb-2 text-yellow-800 font-bold text-xs">
                            <div className="flex items-center gap-2"><Hammer size={14}/> 施工进度</div>
                            <div className="font-mono">{Math.floor((cell.constructionData.currentProgress/cell.constructionData.totalDuration)*100)}%</div>
                        </div>
                        <div className="w-full h-2 bg-yellow-100 rounded-full overflow-hidden mb-2">
                            <div className="h-full bg-yellow-500 transition-all duration-300" style={{width: `${Math.floor((cell.constructionData.currentProgress/cell.constructionData.totalDuration)*100)}%`}}></div>
                        </div>
                        <div className="text-[10px] text-yellow-700 mb-2">
                            模式: {cell.constructionData.mode === 'DEMOLISH' ? '拆除' : (cell.constructionData.mode === 'UPGRADE' ? '升级' : '建造')}
                        </div>
                        
                        {/* RESTORED: ASSIST BUTTON */}
                        <button 
                            onClick={onAssist}
                            disabled={resources.stamina < 5}
                            className="w-full py-1.5 bg-yellow-500 text-white rounded font-bold text-[10px] hover:bg-yellow-600 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                        >
                            <Zap size={10} className="fill-white"/> 协助施工 (-5⚡)
                        </button>
                    </div>
                )}

                {/* HAZARD WARNING */}
                {cell.hazardType && cell.hazardType !== HazardType.NONE && (
                    <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg text-purple-900 shadow-sm">
                        <div className="font-bold flex items-center gap-2 mb-2 text-xs">
                            <AlertTriangle size={14} className="text-purple-600"/> 
                            环境危机: {getHazardName(cell.hazardType)}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-purple-700 bg-white/60 p-2 rounded border border-purple-100">
                            <ZapOff size={14} className="text-purple-600"/> 解决方案: [铲除]
                        </div>
                    </div>
                )}

                {/* --- RESIDENTS PANEL (For House/Camp) --- */}
                {(cell.type === CellType.HOUSE || cell.type === CellType.CAMP) && (
                    <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg shadow-sm">
                        <div className="flex justify-between items-center mb-3 pb-1 border-b border-blue-200">
                            <span className="font-bold text-blue-900 flex items-center gap-2 text-xs"><Bed size={14}/> 居民</span>
                            <span className="text-[10px] bg-white px-1.5 py-0.5 rounded text-blue-600 font-mono">
                                {residents.length} / {maxResidents}
                            </span>
                        </div>

                        {/* Current Residents */}
                        <div className="space-y-2 mb-3">
                            {residents.map((r: any) => (
                                <div key={r.id} className="flex justify-between items-center bg-white p-2 rounded border border-blue-100 shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <Avatar worker={r} size={24} className="bg-blue-50"/>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-blue-800 text-[10px]">{r.name}</span>
                                            <span className="text-[9px] text-gray-400">Lv.{r.rpg?.level || 1}</span>
                                        </div>
                                    </div>
                                    {isOwner && onEvictResident && (
                                        <button 
                                            onClick={() => onEvictResident(r.id)} 
                                            className="text-red-400 hover:bg-red-50 p-1 rounded transition-colors" 
                                            title="驱逐"
                                        >
                                            <DoorOpen size={14}/>
                                        </button>
                                    )}
                                </div>
                            ))}
                            {residents.length === 0 && <div className="text-center text-blue-300 italic text-[10px]">空置中</div>}
                        </div>

                        {/* Add Resident */}
                        {isOwner && onAssignResident && residents.length < maxResidents && (
                            <div className="flex gap-1">
                                <select 
                                    className="flex-1 text-[10px] border border-blue-200 rounded p-1"
                                    value={selectedHomelessId}
                                    onChange={(e) => setSelectedHomelessId(e.target.value)}
                                >
                                    <option value="">-- 选择无房员工 --</option>
                                    {homelessWorkers.map(w => (
                                        <option key={w.id} value={w.id}>{w.name}</option>
                                    ))}
                                </select>
                                <button 
                                    disabled={!selectedHomelessId}
                                    onClick={() => {
                                        if (selectedHomelessId) {
                                            onAssignResident(cell.id, selectedHomelessId);
                                            setSelectedHomelessId("");
                                        }
                                    }}
                                    className="bg-blue-600 text-white px-2 rounded hover:bg-blue-700 disabled:opacity-50"
                                >
                                    <Plus size={14}/>
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* --- FISHING HUT INFO --- */}
                {cell.type === CellType.FISHING_HUT && (
                    <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg shadow-sm">
                        <div className="font-bold flex items-center gap-2 mb-2 text-blue-800 text-xs">
                            <Anchor size={14}/> 捕鱼状态
                        </div>
                        {cell.fishingData?.isFishing ? (
                            <div className="space-y-2">
                                <div className="flex justify-between text-[10px]">
                                    <span className="text-blue-600">使用诱饵:</span>
                                    <span className="font-bold">{cell.fishingData.activeBait ? ITEMS[cell.fishingData.activeBait]?.name : '未知'}</span>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex justify-between text-[10px] text-blue-500">
                                        <span className="flex items-center gap-1"><Clock size={10}/> 等待上钩...</span>
                                        <span>{(cell.fishingData.catchTimer || 0).toFixed(1)}h</span> 
                                    </div>
                                    <div className="w-full h-1.5 bg-blue-200 rounded-full overflow-hidden">
                                        <div className="h-full bg-blue-500 animate-pulse" style={{width: '100%'}}></div>
                                    </div>
                                </div>
                                {cell.productReady && <div className="text-[10px] text-green-600 font-bold animate-bounce text-center bg-white rounded p-1 shadow-sm">🐟 鱼上钩了！快收杆！</div>}
                            </div>
                        ) : cell.fishingData?.caughtItem ? (
                             <div className="flex flex-col gap-1 items-center py-2 bg-white rounded border border-blue-100">
                                <div className="text-[10px] font-bold text-green-600">获得渔获!</div>
                                <div className="flex items-center gap-2">
                                    <DynamicIcon name={ITEMS[cell.fishingData.caughtItem].iconName} size={24}/>
                                    <span className="font-bold text-sm">{ITEMS[cell.fishingData.caughtItem].name}</span>
                                </div>
                             </div>
                        ) : (
                            <div className="text-[10px] text-blue-400 italic text-center py-2">
                                空闲中。请投放诱饵 (BAIT)。
                            </div>
                        )}
                        
                        <div className="text-[9px] text-gray-400 mt-2 border-t border-blue-100 pt-1">
                            拥挤度: {getFishingCrowding(cell.x, cell.y)}
                        </div>

                        {/* Automation Config */}
                        {isOwner && renderProductionConfig(ItemCategory.BAIT, "自动投放诱饵")}
                    </div>
                )}

                {/* --- FARM & BARN INFO --- */}
                {(cell.type === CellType.FARM || cell.type === CellType.BARN) && (
                    <div className={`p-3 rounded-lg shadow-sm border ${cell.type === CellType.FARM ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}>
                        {cell.item ? (
                            <>
                                <div className="flex justify-between items-center mb-2">
                                    <span className={`font-bold flex items-center gap-2 text-xs ${cell.type === CellType.FARM ? 'text-green-800' : 'text-orange-800'}`}>
                                        <Sprout size={14}/> {ITEMS[cell.item].name}
                                    </span>
                                    <span className="text-[10px] font-mono bg-white px-1 rounded shadow-sm">{cell.growth.toFixed(0)}%</span>
                                </div>
                                
                                <div className="w-full h-2 bg-white rounded-full overflow-hidden mb-3 border border-gray-100">
                                    <div className={`h-full transition-all duration-500 ${cell.type === CellType.FARM ? 'bg-green-500' : 'bg-orange-500'}`} style={{width: `${cell.growth}%`}}></div>
                                </div>

                                {/* Modifiers Detail */}
                                {calculateGrowthModifiers(cell) && (
                                    <div className="grid grid-cols-2 gap-1 text-[10px] bg-white/60 p-2 rounded mb-2">
                                        {calculateGrowthModifiers(cell)?.mods.map((m, i) => (
                                            <React.Fragment key={i}>
                                                <span className="text-gray-500">{m.label}</span>
                                                <span className={`text-right font-mono font-bold ${m.color}`}>{m.val}</span>
                                            </React.Fragment>
                                        ))}
                                        <div className="col-span-2 border-t border-gray-200 mt-1 pt-1 flex justify-between font-bold">
                                            <span>综合速率:</span>
                                            <span className={calculateGrowthModifiers(cell)!.total > 1 ? "text-green-600" : "text-red-500"}>
                                                {calculateGrowthModifiers(cell)!.total.toFixed(2)}x
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* Barn Specifics */}
                                {cell.type === CellType.BARN && (
                                    <div className="mt-2 pt-2 border-t border-orange-200 space-y-2">
                                        {/* PROCESSING (SLAUGHTER) OVERLAY */}
                                        {isProcessing ? (
                                            <div className="bg-red-50 border-2 border-red-200 rounded p-2 mb-2 animate-pulse">
                                                <div className="text-xs font-bold text-red-700 flex items-center gap-2 mb-1">
                                                    <Skull size={14}/> 宰杀处理中
                                                </div>
                                                <div className="w-full h-2 bg-red-100 rounded-full overflow-hidden">
                                                    <div className="h-full bg-red-500 transition-all duration-300" style={{width: `${progress}%`}}></div>
                                                </div>
                                                <div className="text-right text-[10px] text-red-600 font-mono mt-1">{progress}%</div>
                                                
                                                <button 
                                                    onClick={onAssist}
                                                    disabled={resources.stamina < 5}
                                                    className="w-full mt-2 py-1 bg-red-600 text-white rounded text-[10px] font-bold hover:bg-red-700 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all"
                                                >
                                                    <Zap size={10} className="fill-yellow-300 text-yellow-300"/> 加速 (-5⚡)
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex justify-between items-center text-[10px]">
                                                    <span className="flex items-center gap-1 text-gray-600"><Utensils size={12}/> 食槽</span>
                                                    <span className={`font-bold ${!cell.fedToday ? 'text-red-500' : 'text-green-600'}`}>
                                                        {cell.troughAmount || 0} / {cell.troughCapacity || 20}
                                                    </span>
                                                </div>
                                                {/* RESTORED: Cleanliness Display */}
                                                <div className="flex justify-between items-center text-[10px]">
                                                    <span className="text-gray-600">清洁度</span>
                                                    <span className={`font-bold ${(cell.manureCount||0) > 3 ? "text-red-500" : "text-green-600"}`}>
                                                        {(cell.manureCount||0) > 3 ? "脏乱" : "良好"} ({(cell.manureCount||0)})
                                                    </span>
                                                </div>

                                                <div className="flex justify-between items-center text-[10px]">
                                                    <span className="text-gray-600">心情</span>
                                                    <div className="flex gap-0.5">
                                                        {Array.from({length: 5}).map((_, i) => (
                                                            <div key={i} className={`w-3 h-1.5 rounded-sm ${i < ((cell.happiness||0)/20) ? 'bg-pink-400' : 'bg-gray-200'}`}></div>
                                                        ))}
                                                    </div>
                                                </div>
                                                {cell.animalState && (
                                                    <div className="text-[9px] text-gray-400 text-right mt-1 flex justify-between">
                                                        <span>{cell.animalState.name}</span>
                                                        <span>寿命: {cell.animalState.age}/{cell.animalState.maxAge}天</span>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-xs italic">
                                {cell.type === CellType.FARM ? '闲置土地，请播种。' : '空置畜棚，请放入动物。'}
                            </div>
                        )}

                        {/* Automation Config */}
                        {isOwner && renderProductionConfig(cell.type === CellType.FARM ? ItemCategory.SEED : ItemCategory.ANIMAL, cell.type === CellType.FARM ? "自动补种作物" : "自动补充幼崽")}
                    </div>
                )}

                {/* Resource Node */}
                {cell.type === CellType.EMPTY && cell.resourceAmount > 0 && (
                    <div className="bg-stone-100 border border-stone-300 p-3 rounded-lg shadow-sm">
                        <div className="font-bold text-stone-700 flex items-center gap-2 mb-2 text-xs">
                            <Pickaxe size={14}/> 自然资源
                        </div>
                        <div className="flex justify-between text-xs text-stone-600">
                            <span>蕴藏量:</span>
                            <span className="font-mono font-bold">{cell.resourceAmount}</span>
                        </div>
                        {/* RESTORED: Operation Hint */}
                        <div className="text-[10px] text-stone-400 mt-2">
                             派遣工人或手动使用 [采集] 工具获取资源。
                        </div>
                    </div>
                )}

                {/* Land Analysis */}
                {cell.type !== CellType.MUSEUM && (
                    <div className="bg-stone-50 rounded-lg p-3 shadow-sm border border-stone-200">
                        <div className="font-bold text-stone-700 flex items-center gap-2 mb-3 border-b border-stone-200 pb-1 text-xs">
                            <BarChart2 size={14}/> 地块分析
                        </div>
                        
                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-[10px] mb-1">
                                    <span className="text-stone-600">土壤肥力</span>
                                    <span className="font-mono font-bold text-stone-800">{(cell.fertility * 100).toFixed(0)}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                                    <div 
                                        className={`h-full transition-all ${cell.fertility > 1.0 ? 'bg-emerald-500' : (cell.fertility > 0.5 ? 'bg-green-500' : 'bg-red-400')}`} 
                                        style={{width: `${Math.min(100, cell.fertility * 50)}%`}}
                                    ></div>
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between text-[10px] mb-1">
                                    <span className="text-stone-600">矿藏丰富度</span>
                                    <span className="font-mono font-bold text-stone-800">{cell.resourceValue}</span>
                                </div>
                                <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-amber-500 transition-all" 
                                        style={{width: `${Math.min(100, (cell.resourceValue / 200) * 100)}%`}}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Merge Info */}
                {cell.mergeData && (
                    <div className="bg-purple-50 p-3 rounded-lg border border-purple-200 text-purple-800 shadow-sm">
                        <div className="font-bold flex items-center gap-2 mb-1 text-xs"><Maximize size={14}/> 联合建筑群</div>
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div>规模: <span className="font-bold">{cell.mergeData.width}x{cell.mergeData.height}</span></div>
                            <div>效率: <span className="font-bold text-purple-600">+{(cell.mergeData.width * cell.mergeData.height * 2)}%</span></div>
                        </div>
                        {isOwner && onSplit && (
                            <button 
                                onClick={() => onSplit(cell.id)}
                                className="w-full mt-2 py-1.5 bg-purple-100 text-purple-700 border border-purple-300 rounded hover:bg-purple-200 flex items-center justify-center gap-1 font-bold text-[10px] transition-colors"
                            >
                                <Split size={12}/> 解除合并
                            </button>
                        )}
                    </div>
                )}

                {/* MUSEUM DISPLAY */}
                {cell.type === CellType.MUSEUM && (
                    <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 shadow-sm">
                        <div className="font-bold text-amber-800 flex items-center gap-2 mb-3 border-b border-amber-200 pb-1 text-xs">
                            <Landmark size={14}/> 藏品清单
                        </div>
                        <div className="space-y-2">
                            {legendaryItems.length > 0 ? (
                                legendaryItems.map(key => {
                                    const count = resources.inventory[key] || 0;
                                    const item = ITEMS[key];
                                    return (
                                        <div key={key} className="flex justify-between items-center bg-white p-2 rounded border border-amber-100 shadow-sm">
                                            <div className="flex items-center gap-2">
                                                <DynamicIcon name={item.iconName || 'Gem'} size={14} className="text-amber-500"/>
                                                <span className="font-bold text-amber-900 text-[10px]">{item.name}</span>
                                            </div>
                                            <div className="font-mono font-bold text-amber-600 text-[10px]">x{count}</div>
                                        </div>
                                    )
                                })
                            ) : (
                                <div className="text-center text-amber-400 italic py-4 text-[10px]">暂无稀世珍宝</div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
