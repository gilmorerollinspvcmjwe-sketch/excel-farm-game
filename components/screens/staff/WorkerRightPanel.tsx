
import React, { useState } from 'react';
import { WorkerData, ResourceState, WorkerEquipment, EquipmentInstance, ItemType, ItemCategory, StatLog } from '../../../types';
import { ITEMS } from '../../../data/items';
import { EQUIPMENT_DEFS } from '../../../data/equipment';
import { Ban, Utensils, X, Plus, Activity, MessageSquare, Thermometer, Package } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { StaffNarrativeTab } from './StaffNarrativeTab';
import { ATTR_NAME_CN, getLogBarColor, getLogTypeStyle, getTypeName } from './staffUtils';

type OpsTab = 'SUPPLY' | 'EQUIP' | 'LOGS' | 'ARCHIVE';
type LogsSubTab = 'ATTR' | 'DIARY';
type FoodTab = '全部' | '食材' | '料理' | '药品';

interface WorkerRightPanelProps {
    selectedWorker: WorkerData;
    workers: WorkerData[];
    resources: ResourceState;
    onInvestigateWorker: (id: string) => Promise<void>;
    isGlobalLoading: boolean;
    onEquipItem: (id: string, uid: string, slot: keyof WorkerEquipment) => void;
    onUnequipItem: (id: string, slot: keyof WorkerEquipment) => void;
    onToggleFoodPolicy: (item: ItemType) => void;
    onManualFeed: (id: string, item: ItemType) => void;
}

export const WorkerRightPanel: React.FC<WorkerRightPanelProps> = ({ 
    selectedWorker, workers, resources, onInvestigateWorker, isGlobalLoading,
    onEquipItem, onUnequipItem, onToggleFoodPolicy, onManualFeed
}) => {
    const [opsTab, setOpsTab] = useState<OpsTab>('ARCHIVE');
    const [selectedSlot, setSelectedSlot] = useState<keyof WorkerEquipment | null>(null);
    const [actionMode, setActionMode] = useState<'POLICY' | 'FEED'>('POLICY'); 
    const [foodTab, setFoodTab] = useState<FoodTab>('全部');
    const [logsSubTab, setLogsSubTab] = useState<LogsSubTab>('ATTR');

    const currentRPG = selectedWorker.rpg;

    // Filter Logic for Equipment Vault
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

    // Filter Logic for Food
    const displayItems = Object.values(ITEMS).filter(item => {
        if ((!item.nutrition || item.nutrition <= 0) && item.category !== ItemCategory.MEDICINE) return false;
        if ((resources.inventory[item.type] || 0) <= 0) return false;
        if (foodTab === '药品') return item.category === ItemCategory.MEDICINE;
        if (foodTab === '料理') return item.category === ItemCategory.CUISINE;
        if (foodTab === '食材') return item.category === ItemCategory.FOOD || item.category === ItemCategory.CROP || item.category === ItemCategory.PRODUCT;
        return [ItemCategory.FOOD, ItemCategory.CROP, ItemCategory.PRODUCT, ItemCategory.CUISINE, ItemCategory.MEDICINE].includes(item.category as any);
    }).sort((a, b) => (resources.inventory[b.type] || 0) - (resources.inventory[a.type] || 0));

    const handleFoodClick = (itemType: ItemType) => {
        if (actionMode === 'POLICY') onToggleFoodPolicy(itemType);
        else if (selectedWorker && actionMode === 'FEED') onManualFeed(selectedWorker.id, itemType);
    };

    return (
        <div className="w-[380px] border-l border-slate-200 bg-white flex flex-col shrink-0 shadow-xl z-20">
            <div className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto no-scrollbar">
                <button onClick={() => setOpsTab('ARCHIVE')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 whitespace-nowrap px-2 ${opsTab === 'ARCHIVE' ? 'bg-white text-purple-600 border-purple-600' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-600'}`}>人生履历</button>
                <button onClick={() => setOpsTab('EQUIP')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 whitespace-nowrap px-2 ${opsTab === 'EQUIP' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-600'}`}>资产装备</button>
                <button onClick={() => setOpsTab('SUPPLY')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 whitespace-nowrap px-2 ${opsTab === 'SUPPLY' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-600'}`}>补给管理</button>
                <button onClick={() => setOpsTab('LOGS')} className={`flex-1 py-4 text-[11px] font-bold transition-all border-b-2 whitespace-nowrap px-2 ${opsTab === 'LOGS' ? 'bg-white text-indigo-600 border-indigo-600' : 'bg-transparent text-slate-400 border-transparent hover:text-slate-600'}`}>状态溯源</button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5">
                {currentRPG ? (
                    <>
                        {/* SOUL / ARCHIVE TAB */}
                        {opsTab === 'ARCHIVE' && (
                            <StaffNarrativeTab 
                                worker={selectedWorker} 
                                allWorkers={workers}
                                onInvestigateWorker={onInvestigateWorker}
                                isGlobalLoading={isGlobalLoading} 
                            />
                        )}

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
                                            {selectedSlot && currentRPG.equipment[selectedSlot] && <button onClick={() => onUnequipItem(selectedWorker.id, selectedSlot!)} className="text-rose-500 hover:underline">卸下</button>}
                                        </div>
                                        <div className="flex-1 overflow-y-auto p-2 space-y-4 custom-scrollbar">
                                            {selectedSlot ? (
                                                <>
                                                    {filterVaultForSlot(selectedSlot).length > 0 ? (
                                                        <div className="space-y-1">
                                                            <div className="text-[9px] font-bold text-slate-400 uppercase px-1">🔒 装备库 ({filterVaultForSlot(selectedSlot).length})</div>
                                                            {filterVaultForSlot(selectedSlot).map(item => {
                                                                const def = EQUIPMENT_DEFS[item.defId];
                                                                return (
                                                                    <button key={item.uid} onClick={() => onEquipItem(selectedWorker.id, item.uid, selectedSlot!)} className="w-full p-2 bg-white border border-slate-200 rounded-lg hover:border-indigo-400 transition-all text-left shadow-sm group">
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
                                                                            {def.efficiency && (
                                                                                <span className="text-[8px] px-1 bg-green-50 text-green-600 rounded font-bold border border-green-200">
                                                                                    效率: {Math.round(def.efficiency * 100)}%
                                                                                </span>
                                                                            )}
                                                                            {def.warmth && (
                                                                                <span className="text-[8px] px-1 bg-orange-50 text-orange-600 rounded font-bold border border-orange-200 flex items-center gap-0.5">
                                                                                    <Thermometer size={8}/> +{def.warmth}°
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <div className="text-center py-20 text-[10px] text-slate-300 italic px-4">
                                                            <Package size={24} className="mx-auto mb-2 opacity-20"/>
                                                            没有可用的 {selectedSlot} 装备
                                                        </div>
                                                    )}
                                                </>
                                            ) : <div className="text-center py-20 text-[10px] text-slate-300 italic px-4">请点击左侧槽位进行更换</div>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 补给管理 */}
                        {opsTab === 'SUPPLY' && (
                           <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                                <div className="flex items-center bg-slate-100 rounded-lg p-1">
                                    <button onClick={() => setActionMode('POLICY')} className={`flex-1 py-2 rounded-md text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${actionMode === 'POLICY' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}><Ban size={12}/> 配给政策</button>
                                    <button onClick={() => setActionMode('FEED')} className={`flex-1 py-2 rounded-md text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${actionMode === 'FEED' ? 'bg-indigo-600 shadow text-white' : 'text-slate-500 hover:text-slate-700'}`}><Utensils size={12}/> 手动投喂</button>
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
                        
                        {/* 日志溯源 */}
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
                                            {selectedWorker.statHistory && selectedWorker.statHistory.length > 0 ? (
                                                selectedWorker.statHistory.map((log: StatLog, idx: number) => (
                                                    <div key={idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl relative overflow-hidden group hover:border-slate-200 transition-colors">
                                                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${getLogBarColor(log.type, log.change)}`}></div>
                                                        <div className="flex justify-between items-start mb-1">
                                                            <span className="text-[10px] font-black text-slate-400 uppercase font-mono">第 {log.day} 天</span>
                                                            <span className={`text-[9px] font-bold px-1.5 rounded-full ${getLogTypeStyle(log.type, log.change)}`}>
                                                                {getTypeName(log.type)} {log.change > 0 ? '+' : ''}{log.change === 0 ? '' : log.change}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs font-bold text-slate-700">{log.reason}</div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-center py-20 text-slate-300 italic text-xs">暂无显著属性变动记录</div>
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
                    </>
                ) : null}
            </div>
        </div>
    );
};
