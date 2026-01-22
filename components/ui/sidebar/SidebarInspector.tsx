
import React, { useState } from 'react';
import { CellData, CellType, ItemType, ResourceState, WorkerData, EnvironmentState, WeatherType, SeasonType, HazardType, OnlinePlayer, ZoneData, ZonePolicy, AnimalTag, TerrainType, ItemCategory } from '../../../types';
import { BUILDINGS, ITEMS, TERRAINS } from '../../../data/gameData';
import { ANIMAL_TAGS } from '../../../data/animalTags';
import { BAIT_STATS } from '../../../systems/fishingSystem';
import { Maximize, Map, Trash2, Users, UserPlus, MinusCircle, Sprout, Pickaxe, Settings, Anchor, Fish, AlertTriangle, TrendingUp, Flame, CheckCircle, BarChart2, ZapOff, Landmark, Gem, Split, Home, Layers, Edit3, Check, X, Skull, Utensils } from 'lucide-react';
import { DynamicIcon } from '../../Icons';

interface SidebarInspectorProps {
    cell: CellData;
    grid: CellData[][];
    workers: WorkerData[];
    resources: ResourceState;
    environment?: EnvironmentState;
    zones?: ZoneData[]; // NEW
    onAssignWorker: (cellId: string) => void;
    onDemolish: () => void;
    onSetPreferredSeed: (cellId: string, seed: ItemType | undefined) => void;
    onSplit?: (cellId: string) => void; 
    onUpdateZonePolicy?: (zoneId: string, policy: ZonePolicy) => void; // NEW
    onRenameAnimal?: (cellId: string, name: string) => void;
    playerId?: string;
}

export const SidebarInspector: React.FC<SidebarInspectorProps> = ({ 
    cell, grid, workers, resources, environment, zones, onAssignWorker, onDemolish, onSetPreferredSeed, onSplit, onUpdateZonePolicy, onRenameAnimal, playerId
}) => {
    const bDef = BUILDINGS[cell.type];
    const terrainName = TERRAINS[cell.terrain] ? TERRAINS[cell.terrain].name : cell.terrain;
    const itemDef = cell.item ? ITEMS[cell.item] : null;
    const label = bDef ? bDef.name : (itemDef ? itemDef.name : (cell.type === CellType.EMPTY ? '空地' : cell.type));
    const workerAssigned = workers.find(w => w.assignedCellId === cell.id);
    const isOwner = playerId && cell.ownerId === playerId;

    // Renaming State
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState("");

    // Resolve Zone
    const currentZone = cell.zoneId && zones ? zones.find(z => z.id === cell.zoneId) : null;

    const startRename = () => {
        if (cell.animalState) {
            setEditName(cell.animalState.name || itemDef?.name || "");
            setIsEditing(true);
        }
    };

    const confirmRename = () => {
        if (editName.trim() && onRenameAnimal) {
            onRenameAnimal(cell.id, editName.trim());
        }
        setIsEditing(false);
    };

    const calculateGrowthModifiers = (c: CellData) => {
        if (!environment || !c.item) return null;
        
        const iDef = ITEMS[c.item];
        const weather = environment.currentWeather;
        const season = environment.currentSeason;
        
        const mods: { label: string, val: string, color: string }[] = [];
        let totalMult = 1.0;
  
        mods.push({ label: '基础肥力', val: `${(c.fertility * 100).toFixed(0)}%`, color: 'text-gray-700' });
        totalMult *= c.fertility;
  
        if ((c.fertilizerTurns || 0) > 0) {
            mods.push({ label: '化肥加成', val: '+80%', color: 'text-purple-600' });
            totalMult += 0.8;
        }
  
        let wMod = 0;
        if (weather === WeatherType.RAIN) wMod = 0.2;
        if (weather === WeatherType.SUNNY) wMod = 0.1;
        if (weather === WeatherType.CLOUDY) wMod = -0.1;
        if (weather === WeatherType.DROUGHT) wMod = -0.3;
        if (weather === WeatherType.SNOW) wMod = -1.0;
        
        if (wMod !== 0) {
            mods.push({ 
                label: `天气修正 (${weather})`, 
                val: wMod > 0 ? `+${wMod*100}%` : `${wMod*100}%`, 
                color: wMod > 0 ? 'text-green-600' : 'text-red-600' 
            });
            totalMult += wMod;
        }
  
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

    const getAvailableSeeds = (terrain: TerrainType) => {
        return Object.values(ITEMS).filter(item => {
            if (item.category !== ItemCategory.SEED || item.isAnimal) return false;
            if (terrain === TerrainType.PLAINS) {
                return ([ItemType.WHEAT_SEED, ItemType.CORN_SEED, ItemType.CARROT_SEED] as string[]).includes(item.type);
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

    const legendaryItems = Object.keys(resources.inventory).filter(k => {
        const i = ITEMS[k];
        return i && (i.rarity === 'LEGENDARY' || i.tier === 3);
    });

    return (
        <div className="text-xs space-y-4 p-4 h-full flex flex-col">
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-1">
                
                {/* Header / Main Info */}
                <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-lg text-gray-800 flex items-center gap-2">
                            {label}
                            {itemDef?.rarity && itemDef.rarity !== 'COMMON' && (
                                <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border
                                    ${itemDef.rarity === 'UNCOMMON' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 
                                    itemDef.rarity === 'RARE' ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-amber-50 text-amber-600 border-amber-200'}
                                `}>
                                    {itemDef.rarity === 'UNCOMMON' ? '优选' : itemDef.rarity === 'RARE' ? '稀有' : '传说'}
                                </span>
                            )}
                        </span>
                        <span className="text-[10px] font-mono text-gray-400 bg-gray-100 px-1 rounded">{cell.id}</span>
                    </div>
                    <div className="text-gray-500 mb-2 flex items-center gap-1">
                        <Map size={12}/> {terrainName} ({cell.biome})
                    </div>
                    {bDef && <div className="text-gray-600 italic border-l-2 border-blue-400 pl-2 my-2 text-[11px]">{bDef.description}</div>}
                    
                    {cell.disasterType && (
                        <div className="bg-red-50 border border-red-200 p-2 rounded text-red-600 mb-2">
                            <div className="font-bold flex items-center gap-1"><Flame size={12} className="animate-bounce"/> 灾害警报: {cell.disasterType}</div>
                            <div className="text-[10px]">强度: {cell.disasterDurability || 1} (需连续处理)</div>
                        </div>
                    )}
                </div>

                {/* ZONE CARD */}
                {currentZone && (
                    <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-lg shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                            <div className="font-bold text-indigo-900 flex items-center gap-2">
                                <Layers size={14}/> {currentZone.name}
                            </div>
                            <div className="w-3 h-3 rounded-full border border-indigo-300" style={{backgroundColor: currentZone.color}}></div>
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

                {/* HAZARD WARNING */}
                {cell.hazardType && cell.hazardType !== HazardType.NONE && (
                    <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg text-purple-900 shadow-sm animate-in fade-in slide-in-from-right-4">
                        <div className="font-bold flex items-center gap-2 mb-2">
                            <AlertTriangle size={16} className="text-purple-600 fill-purple-100"/> 
                            环境危机: {getHazardName(cell.hazardType)}
                        </div>
                        <div className="text-[11px] leading-relaxed opacity-90 mb-3 text-purple-800">
                            该地块目前被自然障碍物覆盖，无法进行建设或耕作。
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-purple-700 bg-white/60 p-2 rounded border border-purple-100">
                            <ZapOff size={14} className="text-purple-600"/> 解决方案: 请使用 [铲除] 工具清理。
                        </div>
                    </div>
                )}

                {/* Land Analysis */}
                {cell.type !== CellType.MUSEUM && (
                    <div className="bg-stone-50 rounded-lg p-3 shadow-sm border border-stone-200">
                        <div className="font-bold text-stone-700 flex items-center gap-2 mb-3 border-b border-stone-200 pb-1">
                            <BarChart2 size={14}/> 地块分析报告
                        </div>
                        
                        <div className="space-y-3">
                            <div>
                                <div className="flex justify-between text-[10px] mb-1">
                                    <span className="text-stone-600">土壤肥力</span>
                                    <span className="font-mono font-bold text-stone-800">{(cell.fertility * 100).toFixed(0)}%</span>
                                </div>
                                <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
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
                                <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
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
                        <div className="font-bold flex items-center gap-2 mb-1"><Maximize size={14}/> 联合建筑群</div>
                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div>规模: <span className="font-bold">{cell.mergeData.width}x{cell.mergeData.height}</span></div>
                            <div>效率加成: <span className="font-bold text-purple-600">+{(cell.mergeData.width * cell.mergeData.height * 2)}%</span></div>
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
                        <div className="font-bold text-amber-800 flex items-center gap-2 mb-3 border-b border-amber-200 pb-1">
                            <Landmark size={14}/> 藏品清单 (Legendary)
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
                                                <span className="font-bold text-amber-900">{item.name}</span>
                                            </div>
                                            <div className="font-mono font-bold text-amber-600">x{count}</div>
                                        </div>
                                    )
                                })
                            ) : (
                                <div className="text-center text-amber-400 italic py-4">暂无稀世珍宝</div>
                            )}
                        </div>
                    </div>
                )}

                {/* Worker Panel */}
                {cell.type !== CellType.TAVERN && cell.type !== CellType.MARKET && (
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex justify-between items-center mb-3">
                            <span className="font-bold text-gray-700 flex items-center gap-1"><Users size={14}/> 人员分配</span>
                        </div>
                        {workerAssigned ? (
                            <div className="flex justify-between items-center bg-white p-2 rounded border border-gray-200 shadow-sm">
                                <div className="flex flex-col">
                                    <span className="font-bold text-blue-700 flex items-center gap-1"><UserPlus size={12}/> {workerAssigned.name}</span>
                                    <span className="text-[9px] text-gray-400">正在工作</span>
                                </div>
                                {isOwner && (
                                    <button onClick={() => onAssignWorker(cell.id)} className="text-red-500 hover:bg-red-50 p-1 rounded transition-colors" title="解雇/移除"><MinusCircle size={16}/></button>
                                )}
                            </div>
                        ) : (
                            <button 
                                id="sidebar-assign-btn"
                                onClick={() => onAssignWorker(cell.id)}
                                disabled={!isOwner || workers.filter(w => !w.assignedCellId).length === 0 || (cell.hazardType && cell.hazardType !== HazardType.NONE)}
                                className={`w-full py-2 rounded text-[11px] border flex justify-center items-center gap-2 font-bold transition-all
                                    ${isOwner && workers.filter(w => !w.assignedCellId).length > 0 && (!cell.hazardType || cell.hazardType === HazardType.NONE) ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}
                                `}
                            >
                                <UserPlus size={14}/> {isOwner ? `分配空闲员工 (${workers.filter(w => !w.assignedCellId).length})` : '仅限主人操作'}
                            </button>
                        )}
                    </div>
                )}

                {/* FISHING HUT INFO */}
                {cell.type === CellType.FISHING_HUT && (
                    <>
                        <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg space-y-2 text-blue-900">
                            <div className="font-bold flex items-center gap-1"><Anchor size={14}/> 捕鱼状态</div>
                            {cell.fishingData?.isFishing ? (
                                <>
                                    <div className="flex justify-between text-[11px]">
                                        <span>使用诱饵:</span>
                                        <span className="font-bold">{cell.fishingData.activeBait ? ITEMS[cell.fishingData.activeBait]?.name : '未知'}</span>
                                    </div>
                                    <div className="flex justify-between text-[11px]">
                                        <span>预计耗时:</span>
                                        <span className="font-mono">{Math.ceil(cell.fishingData.catchTimer)} 天</span>
                                    </div>
                                    <div className="mt-2 w-full bg-blue-200 h-1.5 rounded-full overflow-hidden">
                                        <div className="bg-blue-600 h-full animate-pulse w-full"></div>
                                    </div>
                                </>
                            ) : (
                                cell.fishingData?.caughtItem ? (
                                    <div className="flex items-center gap-2 font-bold text-green-600 animate-pulse">
                                        <Fish size={16}/> 收获就绪: {ITEMS[cell.fishingData.caughtItem]?.name}
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-blue-400 italic">空闲 - 请投放诱饵</div>
                                )
                            )}
                        </div>

                        {/* Hidden Efficiency Data */}
                        <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mt-2">
                            <div className="font-bold text-gray-700 flex items-center gap-2 mb-2">
                                <TrendingUp size={14} /> 效率分析 (隐性数据)
                            </div>
                            {(() => {
                                const neighbors = getFishingCrowding(cell.x, cell.y);
                                return neighbors > 0 ? (
                                    <div className="text-[10px] text-red-500 flex gap-1 items-start bg-red-50 p-2 rounded">
                                        <AlertTriangle size={12} className="flex-shrink-0 mt-0.5"/>
                                        <div>
                                            <span className="font-bold">警告: 水域拥挤</span>
                                            <div>检测到 {neighbors} 个相邻捕鱼屋。效率降低50% (随机停滞)。</div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-green-600 flex gap-1 items-center">
                                        <CheckCircle size={12}/> 水域开阔，效率正常。
                                    </div>
                                );
                            })()}

                            <div className="mt-2 pt-2 border-t border-gray-100">
                                <div className="text-[10px] text-gray-500 mb-1 font-bold">诱饵手册:</div>
                                <div className="grid grid-cols-3 gap-1 text-[9px] text-center">
                                    {Object.entries(BAIT_STATS).map(([bid, stat]) => (
                                        <div key={bid} className="bg-gray-50 p-1 rounded border border-gray-100">
                                            <div className="font-bold text-gray-700">{ITEMS[bid]?.name}</div>
                                            <div className="text-gray-400">{stat.duration}天</div>
                                            <div className="text-blue-500 truncate">
                                                {/* Show best catch */}
                                                {ITEMS[Object.entries(stat.catchRates).sort((a,b)=>b[1]-a[1])[0][0]]?.name}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Preferences for Fishing Hut (NEW) */}
                        {workerAssigned && isOwner && (
                            <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mt-2">
                                <div className="font-bold text-gray-700 flex items-center gap-2 mb-2">
                                    <Settings size={14} /> 诱饵策略
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {[ItemType.DOUGH_BAIT, ItemType.WORM_BAIT, ItemType.STINKY_BAIT].map(bait => (
                                        <button
                                            key={bait}
                                            onClick={() => onSetPreferredSeed(cell.id, bait as ItemType)}
                                            className={`p-1.5 text-xs border rounded transition-colors flex items-center justify-center gap-1
                                                ${cell.preferredSeed === bait 
                                                    ? 'bg-blue-600 text-white border-blue-600 shadow-inner font-bold' 
                                                    : 'bg-white text-gray-600 hover:bg-gray-50 border-gray-200'}
                                            `}
                                        >
                                            <DynamicIcon name={ITEMS[bait].iconName} size={12}/>
                                            {ITEMS[bait].name}
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => onSetPreferredSeed(cell.id, undefined)}
                                        className={`p-1.5 text-xs border rounded transition-colors flex items-center justify-center gap-1
                                            ${!cell.preferredSeed 
                                                ? 'bg-green-600 text-white border-green-600 shadow-inner font-bold' 
                                                : 'bg-white text-gray-600 hover:bg-gray-50 border-gray-200'}
                                        `}
                                    >
                                        <ZapOff size={12}/>
                                        自动选择
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* Farm Stats */}
                {cell.type === CellType.FARM && (
                    <>
                        <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg space-y-2 text-emerald-900">
                            <div className="font-bold flex items-center gap-1"><Sprout size={14}/> 耕作状态</div>
                            
                            {/* Simplified View */}
                            <div className="flex justify-between text-[11px]">
                                <span>水分:</span>
                                <span className={cell.isWatered ? "text-blue-600 font-bold" : "text-gray-500"}>{cell.isWatered ? "湿润" : "干燥"}</span>
                            </div>

                            {/* Detailed Growth Breakdown */}
                            {cell.item && environment && (
                                <div className="bg-white/50 p-2 rounded mt-2 text-[10px]">
                                    <div className="font-bold text-gray-600 mb-1 border-b border-gray-200 pb-1">生长分析</div>
                                    {(() => {
                                        const details = calculateGrowthModifiers(cell);
                                        if (!details) return null;
                                        return (
                                            <>
                                                {details.mods.map((mod, idx) => (
                                                    <div key={idx} className="flex justify-between">
                                                        <span className="text-gray-500">{mod.label}</span>
                                                        <span className={`font-mono font-bold ${mod.color}`}>{mod.val}</span>
                                                    </div>
                                                ))}
                                                <div className="flex justify-between border-t border-gray-200 mt-1 pt-1">
                                                    <span className="font-bold text-gray-700">总速率</span>
                                                    <span className="font-mono font-bold text-emerald-700">{(details.total * 100).toFixed(0)}%</span>
                                                </div>
                                                {/* Estimate */}
                                                <div className="text-[9px] text-gray-400 mt-1 text-right">
                                                    预计还需 {Math.ceil((100 - cell.growth) / ((100 / (ITEMS[cell.item]?.daysToGrow || 1)) * details.total))} 天
                                                </div>
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>

                        {cell.item && environment && (
                            <div className="mt-2 pt-2 border-t border-emerald-200">
                                <div className="font-bold text-emerald-800 mb-1">{ITEMS[cell.item].name}</div>
                                <div className="w-full bg-emerald-200 h-2 rounded-full overflow-hidden">
                                    <div className="bg-emerald-600 h-full transition-all" style={{width: `${cell.growth}%`}}></div>
                                </div>
                                <div className="text-right text-[10px] mt-0.5">{Math.floor(cell.growth)}% 生长</div>
                            </div>
                        )}
                    </>
                )}
                
                {/* Barn Stats - NEW SECTION WITH TROUGH */}
                {cell.type === CellType.BARN && cell.item && (
                    <div className="bg-orange-50 border border-orange-200 p-3 rounded-lg space-y-2 text-orange-900">
                        <div className="font-bold flex items-center gap-1 border-b border-orange-200 pb-1 mb-2">
                            <Home size={14}/> 养殖状态
                        </div>
                        
                        <div className="flex justify-between items-center text-[11px]">
                            <div className="flex items-center gap-2">
                                {isEditing ? (
                                    <div className="flex items-center gap-1">
                                        <input 
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && confirmRename()}
                                            className="w-20 px-1 py-0.5 border border-orange-300 rounded text-xs"
                                            autoFocus
                                        />
                                        <button onClick={confirmRename} className="p-0.5 bg-green-100 text-green-600 rounded"><Check size={12}/></button>
                                        <button onClick={() => setIsEditing(false)} className="p-0.5 bg-gray-100 text-gray-500 rounded"><X size={12}/></button>
                                    </div>
                                ) : (
                                    <span className="font-bold text-sm flex items-center gap-1">
                                        {cell.animalState?.name || ITEMS[cell.item].name}
                                        {onRenameAnimal && <button onClick={startRename} className="text-orange-400 hover:text-orange-600"><Edit3 size={10}/></button>}
                                    </span>
                                )}
                            </div>
                            <span className="text-orange-600 font-mono text-[10px]">{cell.animalState?.age}岁</span>
                        </div>

                        {itemDef?.animalTags && (
                            <div className="flex flex-wrap gap-1 mt-1">
                                {itemDef.animalTags.map(tag => {
                                    const info = ANIMAL_TAGS[tag];
                                    if (!info) return null;
                                    return (
                                        <div key={tag} className={`text-[9px] px-1.5 py-0.5 rounded border cursor-help ${info.color}`} title={`${info.name}: ${info.description}`}>
                                            {info.name}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div className="mt-2">
                            <div className="flex justify-between text-[10px] mb-1">
                                <span>成长</span>
                                <span>{Math.floor(cell.growth)}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-orange-200 rounded-full overflow-hidden">
                                <div className="bg-orange-500 h-full" style={{width: `${cell.growth}%`}}></div>
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between text-[10px] mb-1">
                                <span>心情</span>
                                <span>{cell.happiness || 0}/100</span>
                            </div>
                            <div className="w-full h-1.5 bg-red-200 rounded-full overflow-hidden">
                                <div className="bg-red-500 h-full" style={{width: `${cell.happiness || 0}%`}}></div>
                            </div>
                        </div>

                        {/* Status Tags */}
                        <div className="flex gap-2 mt-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] border ${cell.fedToday ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}`}>
                                {cell.fedToday ? '已进食' : '饥饿'}
                            </span>
                            {cell.manureCount && cell.manureCount > 0 ? (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-stone-100 text-stone-600 border border-stone-200">
                                    粪便 x{cell.manureCount}
                                </span>
                            ) : null}
                        </div>

                        {/* FEED TROUGH - NEW UI SECTION */}
                        <div className="mt-3 pt-2 border-t border-orange-200/50">
                            <div className="flex justify-between items-center text-[10px] mb-1">
                                <span className="text-orange-700 font-bold flex items-center gap-1"><Utensils size={10}/> 食槽储量</span>
                                <span className="font-mono">{cell.troughAmount || 0} / {cell.troughCapacity || 20}</span>
                            </div>
                            <div className="w-full h-2 bg-orange-200/50 rounded-full overflow-hidden border border-orange-200">
                                <div 
                                    className={`h-full transition-all duration-500 ${ (cell.troughAmount || 0) <= 2 ? 'bg-red-500 animate-pulse' : 'bg-amber-600' }`} 
                                    style={{ width: `${Math.min(100, ((cell.troughAmount || 0) / (cell.troughCapacity || 20)) * 100)}%` }}
                                ></div>
                            </div>
                            <div className="text-[8px] text-orange-400 mt-1">储量充足时动物每日会自动进食。</div>
                        </div>
                        
                        {cell.productReady && (
                             <div className="mt-2 text-[10px] font-bold text-green-600 animate-pulse bg-white p-1 rounded border border-green-200 text-center">
                                 产出已就绪! (使用收获工具)
                             </div>
                        )}
                    </div>
                )}
                
                {/* Preferences for Farm (UPDATED DROPDOWN) */}
                {workerAssigned && cell.type === CellType.FARM && isOwner && (
                    <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mt-2">
                        <div className="font-bold text-gray-700 flex items-center gap-2 mb-2">
                            <Settings size={14} /> 生产计划
                        </div>
                        <div className="space-y-2">
                            <select
                                value={cell.preferredSeed || ""}
                                onChange={(e) => onSetPreferredSeed(cell.id, e.target.value ? e.target.value as ItemType : undefined)}
                                className="w-full text-xs p-2 border border-gray-300 rounded bg-gray-50 focus:border-green-500 outline-none"
                            >
                                <option value="">自动选择 (Auto)</option>
                                {getAvailableSeeds(cell.terrain).map(item => (
                                    <option key={item.type} value={item.type}>
                                        {item.name} (消耗: {item.name})
                                    </option>
                                ))}
                            </select>
                            <div className="text-[10px] text-gray-400 italic">
                                * 仅显示适合当前地形 ({terrainName}) 的作物。
                            </div>
                        </div>
                    </div>
                )}

                {/* Resource Node */}
                {cell.type === CellType.EMPTY && cell.resourceAmount > 0 && (
                    <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-2">
                        <div className="flex justify-between items-center">
                            <span className="text-amber-800 font-bold flex items-center gap-2"><Pickaxe size={14}/> 资源储量</span>
                            <span className="font-mono font-bold text-amber-900 text-lg">{cell.resourceAmount}</span>
                        </div>
                        <div className="text-[10px] text-amber-700">派遣员工或使用采集工具进行开采。</div>
                    </div>
                )}
            </div>

            {/* Actions Footer */}
            <div className="border-t border-gray-200 pt-3 mt-auto">
                <div className="flex gap-2">
                    {cell.type !== CellType.EMPTY && cell.type !== CellType.CAMP && isOwner && (
                        <button 
                            onClick={onDemolish} 
                            className={`flex-1 py-3 border rounded flex items-center justify-center gap-1 font-bold transition-colors
                                ${cell.type === CellType.BARN && cell.item 
                                    ? 'bg-red-600 text-white border-red-700 hover:bg-red-700 shadow-md' 
                                    : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'}
                            `}
                        >
                            {cell.type === CellType.BARN && cell.item ? (
                                <><Skull size={14}/> 宰杀处理</>
                            ) : (
                                <><Trash2 size={14}/> 拆除建筑</>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
