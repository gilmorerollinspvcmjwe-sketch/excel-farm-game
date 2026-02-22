
import React, { useState } from 'react';
import { CellData, CellType, ItemType, ResourceState, WorkerData, EnvironmentState, WeatherType, SeasonType, HazardType, OnlinePlayer, ZoneData, ZonePolicy, AnimalTag, TerrainType, ItemCategory, BuildingCategory, RoadLevel, SoilState } from '../../../types';
import * as AquacultureSystem from '../../../systems/aquacultureSystem';
import * as FishingSystem from '../../../systems/fishingSystem';
import { BUILDINGS, ITEMS, TERRAINS } from '../../../data/gameData';
import { ANIMAL_TAGS } from '../../../data/animalTags';
import { Maximize, Map, Trash2, Users, UserPlus, MinusCircle, Sprout, Pickaxe, Settings, Anchor, Fish, AlertTriangle, TrendingUp, Flame, CheckCircle, BarChart2, ZapOff, Landmark, Gem, Split, Home, Layers, Edit3, Check, X, Skull, Utensils, Bed, DoorOpen, Plus, Clock, Move, ArrowUpCircle, Zap, Hammer, UserMinus, Search, Thermometer, Truck, Ban, Droplets, Heart, Calendar, Activity, Snowflake, Sun, Package, Info, Brush } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { Avatar } from '../Avatar';
import { calculateTemperature } from '../../../systems/environmentSystem';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';
import { SidebarBufferPanel } from './SidebarBufferPanel';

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
    onAddFuel?: () => void; 
    onPaveRoad?: (level: RoadLevel) => void; 
    onCancelInfrastructure?: (cellId: string) => void; 
    playerId?: string;
}

export const SidebarInspector: React.FC<SidebarInspectorProps> = ({ 
    cell, grid, workers, resources, environment, zones, onAssignWorker, onDemolish, onSetPreferredSeed, onSplit, onUpdateZonePolicy, onRenameAnimal, onAssignResident, onEvictResident, onRelocateStart, onUpgrade, onAssist, onRemoveWorker, onAddFuel, onPaveRoad, onCancelInfrastructure, playerId
}) => {
    const bDef = BUILDINGS[cell.type];
    const terrainDef = TERRAINS[cell.terrain];
    const terrainName = terrainDef ? terrainDef.name : cell.terrain;
    const itemDef = cell.item ? ITEMS[cell.item] : null;
    const weather = environment?.currentWeather; 
    
    let label = bDef ? bDef.name : (itemDef ? itemDef.name : (cell.type === CellType.EMPTY ? '空地' : cell.type));
    
    // Local Temperature Calculation
    let localTemp = 20;
    let isHeatingActive = false;
    let heatSource = "自然";

    const showFuelPanel = [CellType.HOUSE, CellType.BARN, CellType.WORKSHOP, CellType.KITCHEN, CellType.TAVERN, CellType.CLINIC, CellType.SMITHY, CellType.TAILOR, CellType.CAMP, CellType.LUMBER_YARD].includes(cell.type as any);

    if (environment) {
        const ambient = calculateTemperature(environment.currentSeason, environment.currentWeather, environment.weatherTempModifier);
        const terrainMod = terrainDef?.baseTemperature || 0;
        let base = ambient + terrainMod;
        
        const structureWarmth = showFuelPanel ? 5 : 0;
        
        if (base < 10 && (cell.fuelAmount || 0) > 0 && showFuelPanel) {
             base += 15; 
             isHeatingActive = true;
             heatSource = "燃烧中";
        } else {
             base += structureWarmth; 
             if (showFuelPanel) heatSource = "室内";
        }
        
        localTemp = base;
    }

    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        const mode = cell.constructionData.mode;
        const targetName = BUILDINGS[cell.constructionData.targetBuildingType]?.name;
        if (mode === 'UPGRADE') label = `${targetName} (升级中)`;
        else if (mode === 'DEMOLISH') label = `${targetName} (拆除中)`;
        else if (mode === 'RELOCATE') label = `${targetName} (搬迁中)`;
        else label = `建造: ${targetName}`;
    }

    const assignedWorkerIds = cell.workerIds || (cell.workerId ? [cell.workerId] : []);
    const assignedWorkers = assignedWorkerIds.map(id => workers.find(w => w.id === id)).filter(Boolean) as WorkerData[];
    const isOwner = playerId && cell.ownerId === playerId;

    const [selectedHomelessId, setSelectedHomelessId] = useState("");
    const currentZone = cell.zoneId && zones ? zones.find(z => z.id === cell.zoneId) : null;

    const currentLevel = cell.level || 1;
    const nextLevel = currentLevel + 1;
    const isMaxLevel = currentLevel >= 3;
    const upgradeCostGold = bDef ? bDef.cost.gold * nextLevel : 0;
    const upgradeCostWood = bDef ? bDef.cost.wood * nextLevel : 0;
    const canAffordUpgrade = resources.gold >= upgradeCostGold && resources.wood >= upgradeCostWood;

    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
    const workerCapacity = (bDef?.workerCapacity || 0) * mergeSize;
    const canAddWorker = assignedWorkers.length < workerCapacity;
    const hasIdleWorkers = workers.filter(w => !w.assignedCellId && w.status === 'ACTIVE').length > 0;

    const isProcessing = cell.processingData?.isWorking;
    const progress = cell.processingData 
        ? Math.floor((cell.processingData.currentProgress / cell.processingData.maxProgress) * 100) 
        : 0;

    const isSlaughterTarget = cell.type === CellType.BARN && cell.item && !isProcessing && !cell.productReady;

    // --- Helper Functions for Detailed Analysis ---

    const getAvailableSeeds = (terrain: TerrainType) => {
        return Object.values(ITEMS).filter(item => {
            if (item.category !== ItemCategory.SEED || item.isAnimal) return false;
            if (item.plantConfig && item.plantConfig.allowedTerrains) {
                return item.plantConfig.allowedTerrains.includes(terrain);
            }
            if (terrain === TerrainType.PLAINS) return ([ItemType.WHEAT_SEED, ItemType.CORN_SEED, ItemType.CARROT_SEED, ItemType.COTTON_SEED] as string[]).includes(item.type);
            if (terrain === TerrainType.DESERT) return ([ItemType.YUCCA_SEED, ItemType.PEPPER_SEED] as string[]).includes(item.type);
            if (terrain === TerrainType.SNOW) return ([ItemType.LOTUS_SEED, ItemType.FROZEN_SEED] as string[]).includes(item.type);
            return false;
        });
    };

    const calculateGrowthModifiers = (c: CellData) => {
        if (!environment || !c.item) return null;
        
        const iDef = ITEMS[c.item];
        const mods: { label: string, val: string, color: string }[] = [];
        
        let baseGrowth = c.fertility;
        mods.push({ label: '基础肥力', val: `${(c.fertility * 100).toFixed(0)}%`, color: 'text-gray-700' });
  
        if ((c.fertilizerTurns || 0) > 0) {
            mods.push({ label: '化肥加成', val: '+80%', color: 'text-purple-600' });
            baseGrowth += 0.8;
        }

        let multiplier = 1.0;
        if (currentZone && currentZone.policy === ZonePolicy.AGRICULTURE_SUPPORT) {
             if (bDef && bDef.category === BuildingCategory.FOOD) {
                 mods.push({ label: '区域政策', val: 'x1.2', color: 'text-indigo-600' });
                 multiplier *= 1.2;
             }
        }

        if (iDef.tempConfig) {
            const { optimal, tolerance } = iDef.tempConfig;
            if (localTemp >= optimal[0] && localTemp <= optimal[1]) {
            } else if (localTemp >= tolerance[0] && localTemp <= tolerance[1]) {
                 mods.push({ label: '温度不适', val: 'x0.5', color: 'text-orange-500' });
                 multiplier *= 0.5;
            } else {
                 mods.push({ label: '极端温度', val: '停止生长', color: 'text-red-600' });
                 multiplier = 0;
            }
        }
  
        const total = baseGrowth * multiplier;
        return { mods, total: Math.max(0, total) };
    };

    const getFishingCrowding = (x: number, y: number) => {
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                const ny = y + dy;
                const nx = x + dx;
                if (grid[ny] && grid[ny][nx] && FishingSystem.isFishingBuilding(grid[ny][nx].type)) {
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

    const residents = (cell.residentIds || []).map(id => workers.find(w => w.id === id)).filter(Boolean);
    const homelessWorkers = workers.filter(w => !w.homeCellId);
    const maxResidents = (bDef?.residentCapacity || 0) * mergeSize;

    const renderProductionConfig = (category: ItemCategory, labelText: string) => {
        let options: any[] = [];
        if (category === ItemCategory.SEED) options = getAvailableSeeds(cell.terrain);
        else if (category === ItemCategory.ANIMAL) options = Object.values(ITEMS).filter(i => i.category === ItemCategory.ANIMAL || i.isAnimal);
        else if (category === ItemCategory.BAIT) options = Object.values(ITEMS).filter(i => i.category === ItemCategory.BAIT);

        return (
            <div className="text-[10px] text-gray-500">
                <div className="mb-1">{labelText}</div>
                <select
                    className="w-full text-[10px] p-2 border border-gray-200 rounded bg-white text-gray-700 outline-none focus:border-blue-400"
                    value={cell.preferredSeed || ""}
                    onChange={(e) => onSetPreferredSeed(cell.id, e.target.value as ItemType || undefined)}
                >
                    <option value="">(自动 / 随机)</option>
                    {options.map(opt => (
                        <option key={opt.type} value={opt.type}>{opt.name} (${opt.buyPrice})</option>
                    ))}
                </select>
            </div>
        );
    };

    // Calculate Slaughter Yield Preview
    const getSlaughterPreview = (itemDef: any) => {
         if (!itemDef.lootTable) return "无产出";
         const drops = itemDef.lootTable.filter((l: any) => l.mode === 'SLAUGHTER');
         if (drops.length === 0) return "无产出";
         
         return drops.map((d: any) => {
             const item = ITEMS[d.itemId];
             const min = d.min * mergeSize;
             const max = d.max * mergeSize;
             return `${item.name} (${min}~${max})`;
         }).join(', ');
    };

    const showBuffer = [CellType.FARM, CellType.BARN, CellType.FISHING_HUT, CellType.WELL, CellType.COMPOST, CellType.EMPTY].includes(cell.type as any);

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
                    {showFuelPanel && onAddFuel && (
                        <button
                            onClick={onAddFuel}
                            className={`p-1.5 rounded transition-all flex items-center gap-1 ${
                                (cell.fuelAmount || 0) > 0 ? 'text-orange-500 hover:bg-orange-50' : 'text-gray-300 hover:text-orange-400'
                            }`}
                            title={`添加柴火 (当前: ${cell.fuelAmount || 0}/20)`}
                        >
                            <Flame size={14} className={(cell.fuelAmount || 0) > 0 ? "fill-orange-500" : ""} />
                        </button>
                    )}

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
                            className={`w-8 h-8 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center transition-all shrink-0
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
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                
                {/* ALERTS SECTION (Construction/Hazard/Slaughter) - Always visible at top */}
                <div className="p-3 space-y-3">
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
                            <button 
                                onClick={onAssist}
                                disabled={resources.stamina < 5}
                                className="w-full py-1.5 bg-yellow-500 text-white rounded font-bold text-[10px] hover:bg-yellow-600 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                            >
                                <Zap size={10} className="fill-white"/> 协助施工 (-5⚡)
                            </button>
                        </div>
                    )}

                    {/* SLAUGHTER PROGRESS */}
                    {isProcessing && cell.type === CellType.BARN && (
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

                     {/* INFO CARD (Always Visible) */}
                     <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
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
                        
                        <div className={`text-[10px] mt-2 flex items-center gap-1 font-mono ${localTemp < 0 ? 'text-blue-500' : (localTemp > 30 ? 'text-orange-500' : 'text-slate-500')}`}>
                            <Thermometer size={10}/> 局部温度: {localTemp}°C 
                            <span className="opacity-60 text-[9px]">({heatSource})</span>
                        </div>
                    </div>
                </div>

                {/* ACCORDIONS */}

                {/* NEW: BUFFER PANEL */}
                {showBuffer && (
                    <CollapsibleSection title="临时库存" icon={Package} defaultOpen={true}>
                        <SidebarBufferPanel cell={cell} />
                    </CollapsibleSection>
                )}
                
                {/* NEW: LOGISTICS PANEL for Hubs */}
                {(cell.type === CellType.WAREHOUSE || cell.type === CellType.CAMP) && (
                    <CollapsibleSection title="物流中心数据" icon={Truck} defaultOpen={true}>
                        <div className="p-3 grid grid-cols-2 gap-2 text-[10px]">
                            {/* Fallback Display if cell.logistics is not yet calculated */}
                            <div className="bg-orange-50 p-2 rounded border border-orange-100">
                                <div className="text-orange-600 font-bold mb-1">运转效率</div>
                                <div className="text-lg font-mono font-bold text-orange-800">
                                    {cell.logistics ? (cell.logistics.efficiency * 100).toFixed(0) : '...'}%
                                </div>
                            </div>
                            <div className="bg-blue-50 p-2 rounded border border-blue-100">
                                <div className="text-blue-600 font-bold mb-1">覆盖半径</div>
                                <div className="text-lg font-mono font-bold text-blue-800">{cell.logistics?.distance || (cell.type === CellType.CAMP ? 8 : 12)} 格</div>
                            </div>
                            <div className="col-span-2 bg-gray-50 p-2 rounded border border-gray-100 flex justify-between items-center">
                                <span className="text-gray-500">当前负载</span>
                                <span className="font-mono font-bold text-gray-700">{cell.logistics?.lastLoad || 0} / {cell.logistics?.pathCost || 'Max'}</span>
                            </div>
                            <div className="col-span-2 text-[9px] text-gray-400 italic text-center">
                                分配高力量/智力的员工可提升运力与容错率
                            </div>
                        </div>
                    </CollapsibleSection>
                )}

                {/* A. FARM/BARN/AQUACULTURE PRODUCTION */}
                {(cell.type === CellType.FARM || cell.type === CellType.BARN || cell.type === CellType.FISHING_HUT || AquacultureSystem.isAquacultureBuilding(cell.type) || [CellType.CRAB_TRAP, CellType.FISHING_NET, CellType.LONGLINE].includes(cell.type as any)) && (
                     <CollapsibleSection title="生产状态" icon={Sprout} defaultOpen={true}>
                         {AquacultureSystem.isAquacultureBuilding(cell.type) ? (
                             // --- AQUACULTURE UI ---
                             <div className="p-3">
                                 {cell.aquacultureData?.isActive ? (
                                     <>
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center border border-blue-200">
                                                    <DynamicIcon name={ITEMS[cell.aquacultureData.fishType!]?.iconName || 'Fish'} size={20} className="text-blue-600"/>
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-blue-900">{ITEMS[cell.aquacultureData.fishType!]?.name}</div>
                                                    <div className="text-[10px] text-blue-600/70">养殖中</div>
                                                </div>
                                            </div>
                                            
                                            {/* Status Indicator */}
                                            <div className="flex gap-1.5">
                                                <div className={`w-3 h-3 rounded-full border ${cell.aquacultureData.readyToHarvest ? 'bg-green-500 border-green-600 animate-pulse' : 'bg-blue-400 border-blue-500'}`} title={cell.aquacultureData.readyToHarvest ? "可收获" : "生长中"}></div>
                                            </div>
                                        </div>

                                        {/* Growth Progress Bar */}
                                        <div className="mb-4">
                                            <div className="flex justify-between text-[9px] text-gray-400 mb-1">
                                                <span>投放 (0天)</span>
                                                <span className="font-bold text-gray-600">{cell.aquacultureData.growthDays} 天</span>
                                                <span>成熟 ({cell.aquacultureData.totalGrowthDays}天)</span>
                                            </div>
                                            <div className="relative w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                                <div 
                                                    className="absolute left-0 h-full bg-blue-400 transition-all duration-500" 
                                                    style={{width: `${Math.min(100, (cell.aquacultureData.growthDays / cell.aquacultureData.totalGrowthDays) * 100)}%`}}
                                                ></div>
                                            </div>
                                        </div>

                                        {/* Production Info */}
                                        <div className="flex items-center gap-4 mb-4 bg-blue-50/50 p-2 rounded border border-blue-100">
                                            <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                                                <DynamicIcon name={ITEMS[cell.aquacultureData.fishType!]?.iconName || 'Fish'} size={20} className="text-blue-600" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-[10px] font-bold text-gray-700">预计产量</div>
                                                <div className="text-[9px] text-gray-500">{cell.aquacultureData.fishCount} 尾</div>
                                            </div>
                                        </div>

                                        {/* Feed Status */}
                                        <div className="space-y-1 mb-2 bg-amber-50/50 p-2 rounded border border-amber-100">
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="flex items-center gap-1 text-gray-600"><Package size={10}/> 饲料消耗</span>
                                                <span className="font-mono font-bold text-amber-600">
                                                    {cell.aquacultureData.feedDays} 天
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center text-[9px] text-gray-400">
                                                <span>每日消耗</span>
                                                <span>-1/天</span>
                                            </div>
                                            <div className="h-px bg-amber-200/50 my-1"></div>
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="flex items-center gap-1 text-gray-600"><Package size={10}/> 库存饲料</span>
                                                <span className={`font-mono font-bold ${(resources.inventory[ItemType.FISH_FEED] || 0) <= 0 ? 'text-red-500' : 'text-green-600'}`}>
                                                    {resources.inventory[ItemType.FISH_FEED] || 0}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Harvest Ready Message */}
                                        {cell.aquacultureData.readyToHarvest && (
                                            <div className="bg-green-50 px-2 py-2 rounded border border-green-200 mt-2 text-center">
                                                <span className="text-[10px] font-bold text-green-600 flex items-center justify-center gap-1">
                                                    <CheckCircle size={12}/> 可以收获了！
                                                </span>
                                                <div className="text-[9px] text-gray-500 mt-1">使用收获工具 (HARVEST) 收取</div>
                                            </div>
                                        )}
                                     </>
                                 ) : (
                                    <div className="text-center py-6 text-gray-400 text-xs italic bg-gray-50 rounded border border-dashed border-gray-200">
                                        空置{BUILDINGS[cell.type]?.name}<br/>
                                        请选中鱼苗后使用交互工具 (INTERACT) 投放
                                    </div>
                                 )}
                             </div>
                         ) : [CellType.CRAB_TRAP, CellType.FISHING_NET, CellType.LONGLINE].includes(cell.type as any) ? (
                             // --- NEW FISHING BUILDINGS UI ---
                             <div className="p-3 space-y-2">
                                 {(localTemp < 0 || (weather === WeatherType.HEAT_WAVE || localTemp > 35)) && (
                                     <div className={`text-xs font-bold p-2 rounded mb-2 flex items-center gap-2 ${localTemp < 0 ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                                         {localTemp < 0 ? <Snowflake size={14}/> : <Sun size={14}/>}
                                         {localTemp < 0 ? "水面结冰 - 暂停" : "河床干涸 - 暂停"}
                                     </div>
                                 )}

                                 {cell.fishingData?.isFishing ? (
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-[10px]">
                                            <span className="text-blue-600">使用诱饵:</span>
                                            <span className="font-bold">{cell.fishingData.activeBait ? ITEMS[cell.fishingData.activeBait]?.name : '未知'}</span>
                                        </div>
                                        
                                        {cell.fishingData.activeBait && (
                                            <div className="text-[9px] text-gray-500 bg-gray-50 p-1.5 rounded border border-gray-100">
                                                吸引: {Object.keys(ITEMS[cell.fishingData.activeBait].baitConfig?.catchRates || {}).map(k => ITEMS[k] ? ITEMS[k].name : (k==='JUNK'?'垃圾':'未知')).join(', ')}
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <div className="flex justify-between text-[10px] text-blue-500">
                                                <span className="flex items-center gap-1"><Clock size={10}/> 等待上钩...</span>
                                                <span>{(cell.fishingData.catchTimer || 0).toFixed(1)}h</span> 
                                            </div>
                                            <div className="w-full h-1.5 bg-blue-200 rounded-full overflow-hidden">
                                                <div className="h-full bg-blue-500 animate-pulse" style={{width: '100%'}}></div>
                                            </div>
                                        </div>
                                    </div>
                                ) : cell.fishingData?.caughtItem ? (
                                    <div className="flex flex-col gap-1 items-center py-2 bg-white rounded border border-green-200 shadow-sm">
                                        <div className="text-[10px] font-bold text-green-600">获得渔获!</div>
                                        <div className="flex items-center gap-2">
                                            <DynamicIcon name={ITEMS[cell.fishingData.caughtItem].iconName} size={20} className="text-green-600"/>
                                            <span className="font-bold text-sm text-gray-800">{ITEMS[cell.fishingData.caughtItem].name}</span>
                                        </div>
                                        <div className="text-[9px] text-gray-400">已存入上方库存</div>
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-blue-400 italic text-center py-2">
                                        空闲中。请投放诱饵 (BAIT)。
                                    </div>
                                )}
                                <div className="text-[9px] text-gray-400 mt-2 border-t border-blue-100 pt-1">
                                    拥挤度: {getFishingCrowding(cell.x, cell.y)}
                                </div>
                             </div>
                         ) : cell.type === CellType.FISHING_HUT ? (
                             <div className="space-y-2 p-3">
                                 {/* Fishing UI ... (Existing Code) */}
                                 {(localTemp < 0 || (weather === WeatherType.HEAT_WAVE || localTemp > 35)) && (
                                     <div className={`text-xs font-bold p-2 rounded mb-2 flex items-center gap-2 ${localTemp < 0 ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                                         {localTemp < 0 ? <Snowflake size={14}/> : <Sun size={14}/>}
                                         {localTemp < 0 ? "水面结冰 - 暂停" : "河床干涸 - 暂停"}
                                     </div>
                                 )}

                                 {cell.fishingData?.isFishing ? (
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-[10px]">
                                            <span className="text-blue-600">使用诱饵:</span>
                                            <span className="font-bold">{cell.fishingData.activeBait ? ITEMS[cell.fishingData.activeBait]?.name : '未知'}</span>
                                        </div>
                                        
                                        {cell.fishingData.activeBait && (
                                            <div className="text-[9px] text-gray-500 bg-gray-50 p-1.5 rounded border border-gray-100">
                                                吸引: {Object.keys(ITEMS[cell.fishingData.activeBait].baitConfig?.catchRates || {}).map(k => ITEMS[k] ? ITEMS[k].name : (k==='JUNK'?'垃圾':'未知')).join(', ')}
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <div className="flex justify-between text-[10px] text-blue-500">
                                                <span className="flex items-center gap-1"><Clock size={10}/> 等待上钩...</span>
                                                <span>{(cell.fishingData.catchTimer || 0).toFixed(1)}h</span> 
                                            </div>
                                            <div className="w-full h-1.5 bg-blue-200 rounded-full overflow-hidden">
                                                <div className="h-full bg-blue-500 animate-pulse" style={{width: '100%'}}></div>
                                            </div>
                                        </div>
                                    </div>
                                ) : cell.fishingData?.caughtItem ? (
                                    <div className="flex flex-col gap-1 items-center py-2 bg-white rounded border border-green-200 shadow-sm">
                                        <div className="text-[10px] font-bold text-green-600">获得渔获!</div>
                                        <div className="flex items-center gap-2">
                                            <DynamicIcon name={ITEMS[cell.fishingData.caughtItem].iconName} size={20} className="text-green-600"/>
                                            <span className="font-bold text-sm text-gray-800">{ITEMS[cell.fishingData.caughtItem].name}</span>
                                        </div>
                                        <div className="text-[9px] text-gray-400">已存入上方库存</div>
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-blue-400 italic text-center py-2">
                                        空闲中。请投放诱饵 (BAIT)。
                                    </div>
                                )}
                                <div className="text-[9px] text-gray-400 mt-2 border-t border-blue-100 pt-1">
                                    拥挤度: {getFishingCrowding(cell.x, cell.y)}
                                </div>
                             </div>
                         ) : cell.type === CellType.BARN ? (
                             // --- NEW BARN UI ---
                             <div className="p-3">
                                 {cell.item ? (
                                     <>
                                        <div className="flex justify-between items-center mb-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center border border-orange-200">
                                                    <DynamicIcon name={ITEMS[cell.item].iconName} size={20} className="text-orange-600"/>
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-orange-900">{ITEMS[cell.item].name}</div>
                                                    <div className="text-[10px] text-orange-600/70">{cell.animalState?.name || '无名氏'}</div>
                                                </div>
                                            </div>
                                            
                                            {/* Status Spheres */}
                                            <div className="flex gap-1.5">
                                                {/* Hunger */}
                                                <div className={`w-3 h-3 rounded-full border ${cell.fedToday ? 'bg-green-500 border-green-600' : 'bg-red-500 border-red-600 animate-pulse'}`} title={cell.fedToday ? "已喂食" : "饥饿"}></div>
                                                {/* Mood */}
                                                <div className={`w-3 h-3 rounded-full border ${(cell.happiness || 50) > 60 ? 'bg-green-500 border-green-600' : 'bg-yellow-400 border-yellow-500'}`} title="心情"></div>
                                                {/* Clean */}
                                                <div className={`w-3 h-3 rounded-full border ${(cell.manureCount || 0) < 3 ? 'bg-green-500 border-green-600' : 'bg-red-500 border-red-600'}`} title="清洁度"></div>
                                            </div>
                                        </div>

                                        {/* Lifecycle Bar */}
                                        <div className="mb-4">
                                            <div className="flex justify-between text-[9px] text-gray-400 mb-1">
                                                <span>幼年 (0天)</span>
                                                <span className="font-bold text-gray-600">{cell.animalState?.age} 天</span>
                                                <span>寿命 ({cell.animalState?.maxAge})</span>
                                            </div>
                                            <div className="relative w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                                {/* Calculate widths */}
                                                {(() => {
                                                    const maturity = itemDef?.daysToGrow || 5;
                                                    const maxAge = cell.animalState?.maxAge || 100;
                                                    const juvPct = (maturity / maxAge) * 100;
                                                    const curPct = (cell.animalState?.age || 0) / maxAge * 100;
                                                    
                                                    return (
                                                        <>
                                                            {/* Juvenile Segment */}
                                                            <div className="absolute left-0 h-full bg-blue-300" style={{width: `${juvPct}%`}}></div>
                                                            {/* Adult Segment */}
                                                            <div className="absolute h-full bg-green-300" style={{left: `${juvPct}%`, right: 0}}></div>
                                                            {/* Cursor */}
                                                            <div className="absolute top-0 bottom-0 w-1 bg-black z-10" style={{left: `${Math.min(100, curPct)}%`}}></div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        </div>

                                        {/* Production Ring (Only if Adult) */}
                                        {(cell.animalState?.age || 0) >= (itemDef?.daysToGrow || 5) && (
                                            <div className="flex items-center gap-4 mb-4 bg-gray-50 p-2 rounded border border-gray-100">
                                                <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                                                    <svg className="w-full h-full transform -rotate-90">
                                                        <circle cx="20" cy="20" r="16" stroke="#e5e7eb" strokeWidth="4" fill="none" />
                                                        <circle cx="20" cy="20" r="16" stroke="#f97316" strokeWidth="4" fill="none" 
                                                            strokeDasharray="100" 
                                                            strokeDashoffset={100 - (cell.growth || 0)} 
                                                            className="transition-all duration-500"
                                                        />
                                                    </svg>
                                                    {(() => {
                                                        const prodId = itemDef?.lootTable?.find(l => l.mode === 'DAILY')?.itemId || itemDef?.productItem || ItemType.EGG;
                                                        const prodItem = ITEMS[prodId];
                                                        return (
                                                            <div className="absolute text-orange-600">
                                                                <DynamicIcon name={prodItem?.iconName || 'HelpCircle'} size={14} />
                                                            </div>
                                                        );
                                                    })()}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-[10px] font-bold text-gray-700">下一波产出</div>
                                                    <div className="text-[9px] text-gray-500">进度: {Math.floor(cell.growth)}%</div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Maintenance Console */}
                                        <div className="space-y-1 mb-2 bg-amber-50/50 p-2 rounded border border-amber-100">
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="flex items-center gap-1 text-gray-600"><Utensils size={10}/> 食槽存量</span>
                                                <span className={`font-mono font-bold ${!cell.fedToday ? 'text-red-500' : 'text-green-600'}`}>
                                                    {cell.troughAmount || 0} / {cell.troughCapacity || 20}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center text-[9px] text-gray-400">
                                                <span>消耗</span>
                                                <span>-{itemDef?.feedConsumption || 1}/天</span>
                                            </div>
                                            
                                            <div className="h-px bg-amber-200/50 my-1"></div>
                                            
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="flex items-center gap-1 text-gray-600"><Heart size={10}/> 心情</span>
                                                <span className="font-bold text-pink-500">{cell.happiness}%</span>
                                            </div>
                                            
                                            <div className="flex justify-between items-center text-[10px]">
                                                <span className="flex items-center gap-1 text-gray-600"><Brush size={10}/> 环境</span>
                                                <span className={`font-bold ${(cell.manureCount||0) > 3 ? "text-red-500" : "text-green-600"}`}>
                                                    {(cell.manureCount||0) > 3 ? "脏乱" : "洁净"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Slaughter Preview (Small) */}
                                        <div className="bg-red-50 px-2 py-1 rounded border border-red-100 mt-2 text-[9px] text-red-600 flex justify-between items-center">
                                            <span className="font-bold flex items-center gap-1"><Skull size={10}/> 宰杀预估:</span>
                                            <span className="truncate max-w-[120px]">{getSlaughterPreview(itemDef)}</span>
                                        </div>
                                     </>
                                 ) : (
                                    <div className="text-center py-6 text-gray-400 text-xs italic bg-gray-50 rounded border border-dashed border-gray-200">
                                        空置畜棚<br/>请放入幼崽
                                    </div>
                                 )}
                             </div>
                         ) : (
                             /* Farm UI (Existing Logic Simplified) */
                             <div className="p-3">
                                 {cell.item ? (
                                     <>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="font-bold flex items-center gap-2 text-xs text-green-800">
                                                <Sprout size={14}/> {ITEMS[cell.item].name}
                                            </span>
                                            {itemDef?.harvestMin && (
                                                <span className="text-[9px] text-gray-500">
                                                    产量: {itemDef.harvestMin*mergeSize}-{itemDef.harvestMax*mergeSize}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex gap-2 mb-2">
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded border flex items-center gap-1 ${cell.isWatered ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                                <Droplets size={8}/> {cell.isWatered ? '湿润' : '干燥'}
                                            </span>
                                            {(cell.witheringCount || 0) > 0 && (
                                                <span className="text-[9px] px-1.5 py-0.5 rounded border bg-red-50 text-red-600 border-red-200 flex items-center gap-1">
                                                    <Activity size={8}/> 枯萎险 ({cell.witheringCount}/3)
                                                </span>
                                            )}
                                        </div>
                                        
                                        <div className="w-full h-2 bg-white rounded-full overflow-hidden mb-3 border border-gray-100">
                                            <div className="h-full bg-green-500 transition-all duration-500" style={{width: `${cell.growth}%`}}></div>
                                        </div>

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
                                     </>
                                 ) : (
                                    <div className="text-center py-4 text-gray-400 text-xs italic">
                                        {cell.soilState === SoilState.TILLED ? '土地已耕作，请播种。' : '荒地 (UNTILLED)，请使用锄头耕地。'}
                                    </div>
                                 )}
                             </div>
                         )}
                     </CollapsibleSection>
                )}

                {/* B. RESIDENTS */}
                {(cell.type === CellType.HOUSE || cell.type === CellType.CAMP) && (
                    <CollapsibleSection title="居民管理" icon={Bed} defaultOpen={true}>
                         <div className="p-3">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-[10px] text-gray-500">入住人数</span>
                                <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-blue-600 font-mono">
                                    {residents.length} / {maxResidents}
                                </span>
                            </div>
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
                            {isOwner && onAssignResident && residents.length < maxResidents && (
                                <div className="flex gap-1">
                                    <select 
                                        className="flex-1 text-[10px] border border-blue-200 rounded p-1 outline-none"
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
                                        className="bg-blue-600 text-white px-2 rounded hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
                                    >
                                        <Plus size={14}/>
                                    </button>
                                </div>
                            )}
                        </div>
                    </CollapsibleSection>
                )}

                {/* C. ZONE INFO */}
                {currentZone && (
                     <CollapsibleSection title="区域政策" icon={Layers}>
                        <div className="p-3">
                            <div className="bg-indigo-50 border border-indigo-200 p-2 rounded mb-2">
                                <div className="font-bold text-indigo-900 flex items-center gap-2 text-xs mb-1">
                                    <div className="w-2 h-2 rounded-full" style={{backgroundColor: currentZone.color}}></div>
                                    {currentZone.name}
                                </div>
                            </div>
                            {onUpdateZonePolicy && (
                                <select 
                                    value={currentZone.policy}
                                    onChange={(e) => onUpdateZonePolicy(currentZone.id, e.target.value as ZonePolicy)}
                                    className="w-full text-[10px] p-2 border border-indigo-300 rounded bg-white text-indigo-800 outline-none"
                                >
                                    <option value={ZonePolicy.NONE}>默认政策</option>
                                    <option value={ZonePolicy.AGRICULTURE_SUPPORT}>农业补贴法案</option>
                                    <option value={ZonePolicy.INDUSTRY_SUPPORT}>工业优先法案</option>
                                </select>
                            )}
                        </div>
                     </CollapsibleSection>
                )}
                
                {/* D. MERGE INFO */}
                {cell.mergeData && (
                    <CollapsibleSection title="合并信息" icon={Maximize}>
                         <div className="p-3">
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
                    </CollapsibleSection>
                )}
                
                {/* E. AUTOMATION */}
                {isOwner && (cell.type === CellType.FARM || cell.type === CellType.BARN || cell.type === CellType.FISHING_HUT) && (
                     <CollapsibleSection title="自动化配置" icon={Settings}>
                         <div className="p-3">
                            {renderProductionConfig(cell.type === CellType.FARM ? ItemCategory.SEED : (cell.type === CellType.FISHING_HUT ? ItemCategory.BAIT : ItemCategory.ANIMAL), cell.type === CellType.FARM ? "自动补种作物" : (cell.type === CellType.FISHING_HUT ? "自动投放诱饵" : "自动补充幼崽"))}
                         </div>
                     </CollapsibleSection>
                )}

                {/* F. INFRASTRUCTURE */}
                {isOwner && cell.type !== CellType.CONSTRUCTION && (
                    <CollapsibleSection title="基础设施" icon={Truck}>
                         <SidebarInfrastructurePanel 
                            cell={cell} 
                            resources={resources} 
                            onPaveRoad={onPaveRoad ? (id, lvl) => onPaveRoad(lvl) : undefined}
                            onCancelInfrastructure={onCancelInfrastructure} 
                            onAssist={onAssist}
                            isOwner={isOwner}
                        />
                    </CollapsibleSection>
                )}

                {/* G. RESOURCE NODE */}
                 {cell.type === CellType.EMPTY && cell.resourceAmount > 0 && (
                    <CollapsibleSection title="资源详情" icon={Pickaxe} defaultOpen={true}>
                        <div className="p-3">
                            <div className="flex justify-between text-xs text-stone-600">
                                <span>蕴藏量:</span>
                                <span className="font-mono font-bold">{cell.resourceAmount}</span>
                            </div>
                            <div className="text-[10px] text-stone-400 mt-2">
                                 派遣工人或手动使用 [采集] 工具获取资源。
                            </div>
                        </div>
                    </CollapsibleSection>
                 )}

                 {/* H. LAND ANALYSIS */}
                 {cell.type !== CellType.MUSEUM && (
                     <CollapsibleSection title="地块分析" icon={BarChart2}>
                        <div className="space-y-3 p-3">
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
                     </CollapsibleSection>
                 )}

                 {/* I. MUSEUM */}
                 {cell.type === CellType.MUSEUM && (
                     <CollapsibleSection title="藏品清单" icon={Landmark} defaultOpen={true}>
                         <div className="space-y-2 p-3">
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
                     </CollapsibleSection>
                 )}
            </div>
        </div>
    );
};
