
import React, { useState, useMemo } from 'react';
import { GameState, ItemType, LogEntry, BuildingCategory, CellType } from '../../types';
import { useFacilityManager, EnrichedFacilityEntry } from '../../hooks/useFacilityManager';
import { DynamicIcon } from '../Icons';
import { ITEMS } from '../../data/items';
import { Avatar } from '../ui/Avatar';
import { 
    LayoutGrid, User, AlertTriangle, CheckCircle, Clock, Zap, Settings, 
    Trash2, UserPlus, UserMinus, Navigation, CheckSquare, Square, 
    Factory, Sprout, Warehouse, Landmark, MapPin, ArrowUp, ArrowDown, Activity, Maximize,
    TrendingUp, MousePointer2, PieChart, Users, DollarSign, Calendar
} from 'lucide-react';

interface FacilityManagerProps {
    state: GameState;
    setState: React.Dispatch<React.SetStateAction<GameState>>;
    addLog: (message: string, options?: Partial<LogEntry>) => void;
    onJumpToCell: (id: string) => void;
}

type FilterCategory = 'ALL' | BuildingCategory | 'ZONE';
type SortKey = 'id' | 'efficiency' | 'status' | 'progress';

const categoryCN: Record<string, string> = {
    [BuildingCategory.FOOD]: '生产设施',
    [BuildingCategory.RESOURCE]: '资源设施',
    [BuildingCategory.INFRA]: '基础设施',
    [BuildingCategory.COMMERCIAL]: '商业建筑',
    [BuildingCategory.INDUSTRY]: '工业设施',
    [BuildingCategory.CIVIC]: '市政/文化'
};

export const FacilityManager: React.FC<FacilityManagerProps> = ({ state, setState, addLog, onJumpToCell }) => {
    const { facilities, batchAssignWorkers, batchDismissWorkers, batchSetConfig, batchDemolish } = useFacilityManager(state, setState, addLog);
    
    // UI State
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set<string>());
    const [activeFilter, setActiveFilter] = useState<FilterCategory>('ALL');
    const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
    const [sortConfig, setSortConfig] = useState<{key: SortKey, direction: 'asc' | 'desc'}>({ key: 'status', direction: 'asc' }); // Default sort by Status (Hazards first)

    // --- KPIs ---
    const kpis = useMemo(() => {
        const total = facilities.length;
        const workableFacilities = facilities.filter(f => f.workerCapacity > 0).length;
        const staffed = facilities.filter(f => f.workerId).length;
        const alerts = facilities.filter(f => f.status === 'BLOCKED' || f.status === 'HAZARD').length;
        
        // Avg Efficiency of active production buildings
        const productionBuildings = facilities.filter(f => f.category === BuildingCategory.FOOD || f.category === BuildingCategory.INDUSTRY);
        const avgEff = productionBuildings.length > 0 
            ? Math.round(productionBuildings.reduce((acc, f) => acc + (f.efficiency || 0), 0) / productionBuildings.length)
            : 0;
        
        return { total, staffed, alerts, avgEff, workableFacilities };
    }, [facilities]);

    // --- Filters & Sort ---
    const filteredFacilities = useMemo(() => {
        let list = facilities;

        // Category Filter
        if (activeFilter !== 'ALL' && activeFilter !== 'ZONE') {
            list = list.filter(f => f.category === activeFilter);
        } else if (activeFilter === 'ZONE' && activeZoneId) {
            list = list.filter(f => f.zoneId === activeZoneId);
        }

        // Sorting
        return list.sort((a, b) => {
            let valA: any = a[sortConfig.key];
            let valB: any = b[sortConfig.key];
            
            // Custom Status Priority: HAZARD > BLOCKED > CONSTRUCTION > IDLE > ACTIVE
            if (sortConfig.key === 'status') {
                const priority = { 'HAZARD': 0, 'BLOCKED': 1, 'CONSTRUCTION': 2, 'IDLE': 3, 'ACTIVE': 4 };
                // @ts-ignore
                valA = priority[a.status] || 99;
                // @ts-ignore
                valB = priority[b.status] || 99;
            }

            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            
            // Secondary sort by ID
            return a.id.localeCompare(b.id);
        });
    }, [facilities, activeFilter, activeZoneId, sortConfig]);

    // --- Actions ---
    const toggleSelect = (id: string, multi: boolean) => {
        const newSet = new Set<string>(multi ? selectedIds : []);
        if (newSet.has(id)) {
            if (multi) newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedIds(newSet);
    };

    const handleSort = (key: SortKey) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    // --- RIGHT PANEL RENDERERS ---

    // 1. Global Dashboard (No Selection)
    const renderGlobalDashboard = () => (
        <div className="flex flex-col h-full bg-gray-50 p-6 overflow-y-auto">
            <h2 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                <Activity size={20} className="text-indigo-600"/> 经营概况
            </h2>
            
            <div className="grid grid-cols-1 gap-4">
                <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                        <div className="text-xs text-gray-500 font-bold uppercase">人力覆盖率</div>
                        <div className="text-2xl font-mono font-bold text-gray-800 mt-1">
                            {kpis.workableFacilities > 0 ? Math.round((kpis.staffed / kpis.workableFacilities) * 100) : 0}%
                        </div>
                    </div>
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-full"><Users size={20}/></div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                        <div className="text-xs text-gray-500 font-bold uppercase">平均产能效率</div>
                        <div className="text-2xl font-mono font-bold text-gray-800 mt-1">{kpis.avgEff}%</div>
                    </div>
                    <div className="p-3 bg-green-50 text-green-600 rounded-full"><Zap size={20}/></div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between">
                    <div>
                        <div className="text-xs text-gray-500 font-bold uppercase">待处理警报</div>
                        <div className={`text-2xl font-mono font-bold mt-1 ${kpis.alerts > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                            {kpis.alerts}
                        </div>
                    </div>
                    <div className={`p-3 rounded-full ${kpis.alerts > 0 ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-400'}`}>
                        <AlertTriangle size={20}/>
                    </div>
                </div>
            </div>

            <div className="mt-8">
                <div className="text-xs font-bold text-gray-400 uppercase mb-2">资产分布</div>
                <div className="space-y-2">
                    {Object.values(BuildingCategory).map(cat => {
                        const count = facilities.filter(f => f.category === cat).length;
                        if (count === 0) return null;
                        const pct = (count / facilities.length) * 100;
                        return (
                            <div key={cat} className="flex items-center gap-3 text-xs">
                                <span className="w-16 text-gray-600 truncate">{categoryCN[cat] || cat}</span>
                                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500" style={{width: `${pct}%`}}></div>
                                </div>
                                <span className="w-8 text-right font-mono text-gray-500">{count}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    // 2. Single Inspector
    const renderInspector = (item: EnrichedFacilityEntry) => {
        const worker = state.workers.find(w => w.id === item.workerId);
        
        return (
            <div className="flex flex-col h-full bg-white border-l border-gray-200">
                {/* Header Card */}
                <div className="p-6 border-b border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="w-16 h-16 bg-indigo-50 rounded-lg flex items-center justify-center border border-indigo-100 shadow-sm text-indigo-600">
                            <DynamicIcon name="Box" size={32}/> {/* Placeholder for building icon */}
                        </div>
                        <div className="flex-1">
                            <h2 className="text-xl font-bold text-gray-800">{item.name}</h2>
                            <div className="text-xs font-mono text-gray-400 mt-1">{item.id}</div>
                            <div className="flex gap-2 mt-2">
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${getStatusColor(item.status)}`}>
                                    {getStatusLabel(item.status)}
                                </span>
                                {item.zoneName && (
                                    <span className="text-[10px] px-2 py-0.5 rounded border bg-gray-50 text-gray-600 border-gray-200 flex items-center gap-1">
                                        <div className="w-2 h-2 rounded-full" style={{backgroundColor: item.zoneColor}}></div>
                                        {item.zoneName}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Merge Topology */}
                    {item.mergeInfo && (
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
                            <div className="flex justify-between items-center mb-3">
                                <div className="text-sm font-bold text-purple-900 flex items-center gap-2">
                                    <Maximize size={16}/> 联合建筑群
                                </div>
                                <span className="text-xs font-bold text-purple-600">+{item.mergeInfo.size * 5}% 协同效应</span>
                            </div>
                            {/* Grid Visualizer */}
                            <div className="grid gap-1 bg-white/50 p-2 rounded w-fit mx-auto" style={{
                                gridTemplateColumns: `repeat(${item.mergeInfo.width}, 20px)`,
                            }}>
                                {Array.from({length: item.mergeInfo.size}).map((_, i) => (
                                    <div key={i} className="w-5 h-5 bg-purple-200 border border-purple-300 rounded-sm"></div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Analytics */}
                    <div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                            <TrendingUp size={14}/> 效能分析
                        </h3>
                        
                        {/* Progress */}
                        <div className="mb-4">
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-gray-600">当前进度</span>
                                <span className="font-mono font-bold">{item.progress}%</span>
                            </div>
                            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-indigo-500 transition-all" style={{width: `${item.progress}%`}}></div>
                            </div>
                            <div className="text-[10px] text-gray-400 mt-1 text-right">
                                {item.progress >= 100 ? "等待操作" : "生产中..."}
                            </div>
                        </div>

                        {/* Waterfall (Simplified) */}
                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between p-2 bg-gray-50 rounded">
                                <span className="text-gray-600">基础效率</span>
                                <span className="font-mono font-bold">100%</span>
                            </div>
                            {item.efficiency !== 100 && (
                                <div className="flex justify-between p-2 bg-gray-50 rounded">
                                    <span className="text-gray-600">综合修正</span>
                                    <span className={`font-mono font-bold ${item.efficiency > 100 ? 'text-green-600' : 'text-red-500'}`}>
                                        {item.efficiency > 100 ? '+' : ''}{item.efficiency - 100}%
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between p-2 bg-indigo-50 rounded border border-indigo-100 font-bold">
                                <span className="text-indigo-900">最终产出率</span>
                                <span className="font-mono text-indigo-700">{item.efficiency}%</span>
                            </div>
                        </div>
                    </div>

                    {/* Worker Card */}
                    {item.workerCapacity > 0 && (
                        <div>
                            <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                                <User size={14}/> 责任人
                            </h3>
                            {worker ? (
                                <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg bg-gray-50">
                                    <Avatar worker={worker} size={32} className="bg-white"/>
                                    <div>
                                        <div className="font-bold text-gray-800 text-xs">{worker.name}</div>
                                        <div className="text-[10px] text-gray-500">状态: {worker.status}</div>
                                    </div>
                                    <button 
                                        onClick={() => batchDismissWorkers([item.id])}
                                        className="ml-auto p-1.5 text-red-400 hover:bg-red-50 rounded hover:text-red-600 transition-colors"
                                    >
                                        <UserMinus size={16}/>
                                    </button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => batchAssignWorkers([item.id])}
                                    className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-400 text-xs font-bold hover:border-indigo-300 hover:text-indigo-500 transition-colors flex items-center justify-center gap-2"
                                >
                                    <UserPlus size={16}/> 指派员工
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-gray-200 bg-gray-50 grid grid-cols-2 gap-3">
                    <button onClick={() => onJumpToCell(item.id)} className="py-2 bg-white border border-gray-300 rounded text-xs font-bold text-gray-600 hover:bg-gray-100 flex items-center justify-center gap-2">
                        <Navigation size={14}/> 定位
                    </button>
                    <button 
                        onClick={() => {
                            if(confirm("确定要拆除吗？")) {
                                batchDemolish([item.id]);
                                setSelectedIds(new Set<string>());
                            }
                        }}
                        className="py-2 bg-white border border-red-200 text-red-600 rounded text-xs font-bold hover:bg-red-50 flex items-center justify-center gap-2"
                    >
                        <Trash2 size={14}/> 拆除
                    </button>
                </div>
            </div>
        );
    };

    // 3. Batch Operations
    const renderBatchOperations = (ids: string[]) => {
        // Analyze selection context
        const selectedFacilities = facilities.filter(f => ids.includes(f.id));
        const allFarms = selectedFacilities.every(f => f.type === CellType.FARM);
        const allFishing = selectedFacilities.every(f => f.type === CellType.FISHING_HUT);
        
        let validSeeds: ItemType[] = [];
        if (allFarms) {
            validSeeds = Object.values(ITEMS).filter(i => i.category === 'SEED' && !i.isAnimal).map(i => i.type);
        } else if (allFishing) {
            validSeeds = Object.values(ITEMS).filter(i => i.category === 'BAIT').map(i => i.type);
        }

        return (
            <div className="flex flex-col h-full bg-white border-l border-gray-200">
                <div className="p-6 border-b border-gray-100 bg-indigo-50">
                    <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
                        <CheckSquare size={20}/> 批量操作中心
                    </h2>
                    <div className="text-xs text-indigo-700 mt-1">已选中 {ids.length} 个资产</div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    
                    {/* Config Grid */}
                    {validSeeds.length > 0 && (
                        <div>
                            <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                                <Settings size={14}/> 统一生产配置
                            </h3>
                            <div className="grid grid-cols-4 gap-2">
                                <button 
                                    onClick={() => batchSetConfig(ids, undefined)}
                                    className="aspect-square flex flex-col items-center justify-center p-2 border border-gray-200 rounded hover:bg-gray-50 hover:border-gray-300 transition-colors"
                                >
                                    <div className="text-gray-400 mb-1"><Clock size={20}/></div>
                                    <span className="text-[10px] text-gray-600">自动</span>
                                </button>
                                {validSeeds.map(sid => {
                                    const item = ITEMS[sid];
                                    return (
                                        <button 
                                            key={sid}
                                            onClick={() => batchSetConfig(ids, sid)}
                                            className="aspect-square flex flex-col items-center justify-center p-2 border border-gray-200 rounded hover:bg-indigo-50 hover:border-indigo-300 transition-colors group"
                                        >
                                            <div className="mb-1"><DynamicIcon name={item.iconName} size={20} className="text-gray-500 group-hover:text-indigo-600"/></div>
                                            <span className="text-[10px] text-gray-600 font-bold truncate w-full text-center">{item.name}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {/* HR Actions */}
                    <div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                            <Users size={14}/> 人力调度
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => batchAssignWorkers(ids)} className="py-3 bg-blue-50 text-blue-700 border border-blue-200 rounded font-bold text-xs hover:bg-blue-100 flex flex-col items-center gap-1">
                                <UserPlus size={16}/> 自动填员
                            </button>
                            <button onClick={() => batchDismissWorkers(ids)} className="py-3 bg-amber-50 text-amber-700 border border-amber-200 rounded font-bold text-xs hover:bg-amber-100 flex flex-col items-center gap-1">
                                <UserMinus size={16}/> 全员下岗
                            </button>
                        </div>
                    </div>
                </div>

                {/* Danger Zone */}
                <div className="p-6 mt-auto bg-red-50 border-t border-red-100">
                    <button 
                        onClick={() => {
                            if(confirm(`警告：将不可逆地拆除 ${ids.length} 个设施。确认执行？`)) {
                                batchDemolish(ids);
                                setSelectedIds(new Set<string>());
                            }
                        }}
                        className="w-full py-3 bg-white border border-red-200 text-red-600 rounded font-bold text-xs hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                        <Trash2 size={16}/> 批量拆除资产
                    </button>
                </div>
            </div>
        );
    };

    // UI Helpers
    const getStatusColor = (status: string) => {
        switch(status) {
            case 'ACTIVE': return 'bg-green-100 text-green-700 border-green-200';
            case 'IDLE': return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'BLOCKED': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'HAZARD': return 'bg-red-100 text-red-700 border-red-200 animate-pulse';
            case 'CONSTRUCTION': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    const getStatusLabel = (status: string) => {
        switch(status) {
            case 'ACTIVE': return '运作中';
            case 'IDLE': return '空闲';
            case 'BLOCKED': return '待处理';
            case 'HAZARD': return '危机';
            case 'CONSTRUCTION': return '建造中';
            default: return status;
        }
    };

    const categories = [
        { id: 'ALL', label: '全部资产', icon: LayoutGrid },
        { id: BuildingCategory.FOOD, label: '生产设施', icon: Sprout },
        { id: BuildingCategory.INDUSTRY, label: '加工制造', icon: Factory },
        { id: BuildingCategory.INFRA, label: '基础设施', icon: Warehouse },
        { id: BuildingCategory.COMMERCIAL, label: '商业/市政', icon: Landmark },
    ];

    const selectedIdsArray: string[] = Array.from(selectedIds);

    // Adaptive Grid Layout for Table Row
    const gridClass = "grid grid-cols-[40px_3fr_1.2fr_2fr_1.5fr_1fr_1fr] gap-4 items-center";

    return (
        <div className="flex h-full bg-white font-sans text-gray-800 overflow-hidden relative">
            
            {/* 1. LEFT SIDEBAR (Filters) */}
            <div className="w-[200px] bg-gray-50 border-r border-gray-200 flex flex-col flex-shrink-0">
                <div className="p-4 font-bold text-sm text-gray-700 border-b border-gray-200">
                    资产目录
                </div>
                <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1 custom-scrollbar">
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => { setActiveFilter(cat.id as any); setActiveZoneId(null); setSelectedIds(new Set<string>()); }}
                            className={`w-full text-left px-3 py-2 text-xs font-bold rounded flex items-center gap-3 transition-colors
                                ${activeFilter === cat.id ? 'bg-white shadow-sm text-indigo-700 border border-gray-200' : 'text-gray-500 hover:bg-gray-200/50'}
                            `}
                        >
                            <cat.icon size={14} className={activeFilter === cat.id ? "text-indigo-600" : "text-gray-400"}/>
                            {cat.label}
                        </button>
                    ))}

                    {state.zones.length > 0 && (
                        <div className="pt-4 pb-1">
                            <div className="text-[10px] font-bold text-gray-400 uppercase px-3 mb-2">区域</div>
                            {state.zones.map(zone => (
                                <button
                                    key={zone.id}
                                    onClick={() => { setActiveFilter('ZONE'); setActiveZoneId(zone.id); setSelectedIds(new Set<string>()); }}
                                    className={`w-full text-left px-3 py-2 text-xs rounded flex items-center gap-2 transition-colors mb-1
                                        ${activeFilter === 'ZONE' && activeZoneId === zone.id ? 'bg-white shadow-sm border border-gray-200' : 'text-gray-500 hover:bg-gray-200/50'}
                                    `}
                                >
                                    <div className="w-2 h-2 rounded-full" style={{backgroundColor: zone.color}}></div>
                                    <span className="truncate">{zone.name}</span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* 2. MAIN TABLE */}
            <div className="flex-1 flex flex-col min-w-0 bg-white relative z-0">
                
                {/* Fixed Header */}
                <div className={`h-10 bg-gray-100 border-b border-gray-200 px-4 text-xs font-bold text-gray-500 sticky top-0 z-20 ${gridClass}`}>
                    <div className="text-center">
                        <button onClick={() => setSelectedIds(selectedIds.size === filteredFacilities.length ? new Set<string>() : new Set(filteredFacilities.map(f => f.id)))}>
                            {selectedIds.size > 0 && selectedIds.size === filteredFacilities.length ? <CheckSquare size={16} className="text-indigo-600"/> : <Square size={16}/>}
                        </button>
                    </div>
                    <div className="cursor-pointer hover:text-gray-700 flex items-center gap-1" onClick={() => handleSort('id')}>
                        资产名称 {sortConfig.key === 'id' && (sortConfig.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>)}
                    </div>
                    <div className="cursor-pointer hover:text-gray-700 flex items-center gap-1" onClick={() => handleSort('status')}>
                        状态 {sortConfig.key === 'status' && (sortConfig.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>)}
                    </div>
                    <div className="cursor-pointer hover:text-gray-700 flex items-center gap-1" onClick={() => handleSort('efficiency')}>
                        效率/进度 {sortConfig.key === 'efficiency' && (sortConfig.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>)}
                    </div>
                    <div>当前配置</div>
                    <div>所属区域</div>
                    <div>员工</div>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {filteredFacilities.map(f => {
                        const isSelected = selectedIds.has(f.id);
                        const worker = state.workers.find(w => w.id === f.workerId);
                        
                        return (
                            <div 
                                key={f.id} 
                                onClick={(e) => toggleSelect(f.id, e.shiftKey || e.ctrlKey || e.metaKey)}
                                className={`px-4 py-3 border-b border-gray-100 cursor-pointer transition-colors group relative ${gridClass}
                                    ${isSelected ? 'bg-indigo-50/50' : 'hover:bg-gray-50'}
                                `}
                            >
                                {/* Zone Color Strip */}
                                {f.zoneColor && (
                                    <div className="absolute left-0 top-0 bottom-0 w-1" style={{backgroundColor: f.zoneColor}}></div>
                                )}

                                <div className="text-center" onClick={(e) => { e.stopPropagation(); toggleSelect(f.id, true); }}>
                                    <div className={`transition-colors flex justify-center ${isSelected ? 'text-indigo-600' : 'text-gray-300 group-hover:text-gray-400'}`}>
                                        {isSelected ? <CheckSquare size={16}/> : <Square size={16}/>}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 min-w-0">
                                    <div className={`w-8 h-8 rounded border flex-shrink-0 flex items-center justify-center ${isSelected ? 'bg-white border-indigo-200' : 'bg-gray-50 border-gray-200'}`}>
                                        <div className="scale-75"><DynamicIcon name="Box" size={20} className="text-gray-500"/></div>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-sm font-bold text-gray-700 truncate">{f.name}</div>
                                        <div className="text-[10px] font-mono text-gray-400">{f.id}</div>
                                    </div>
                                </div>

                                <div>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${getStatusColor(f.status)}`}>
                                        {getStatusLabel(f.status)}
                                    </span>
                                </div>

                                <div>
                                    <div className="flex justify-between text-[10px] mb-1">
                                        <span className="text-gray-500">{f.progress > 0 ? '进度' : '效率'}</span>
                                        <span className="font-mono font-bold">{f.progress > 0 ? `${f.progress}%` : `${f.efficiency}%`}</span>
                                    </div>
                                    {/* Mini Progress Bar */}
                                    <div className="w-full h-1 bg-gray-200 rounded-full overflow-hidden">
                                        <div 
                                            className={`h-full ${f.status === 'BLOCKED' ? 'bg-purple-500' : (f.efficiency > 100 ? 'bg-green-500' : 'bg-indigo-500')}`} 
                                            style={{width: `${Math.min(100, f.progress || f.efficiency)}%`}}
                                        ></div>
                                    </div>
                                </div>

                                <div className="text-xs text-gray-600 truncate" title={f.config}>
                                    {f.config || <span className="text-gray-300">-</span>}
                                </div>

                                <div className="text-xs">
                                    {f.zoneName ? (
                                        <span className="text-[10px] font-bold" style={{color: f.zoneColor}}>{f.zoneName}</span>
                                    ) : (
                                        <span className="text-gray-300 text-[10px]">-</span>
                                    )}
                                </div>

                                <div>
                                    {f.workerCapacity === 0 ? (
                                        <span className="text-gray-300 font-mono text-xs">—</span>
                                    ) : (
                                        worker ? (
                                            <div className="flex items-center gap-1.5" title={worker.name}>
                                                <Avatar worker={worker} size={20} className="bg-white border-gray-200"/>
                                                <span className="text-xs text-gray-700 truncate max-w-[50px]">{worker.name}</span>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-red-300 italic">未分配</span>
                                        )
                                    )}
                                </div>
                            </div>
                        )
                    })}
                    
                    {/* Empty State */}
                    {filteredFacilities.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                            <LayoutGrid size={48} className="mb-4 opacity-20"/>
                            <p className="text-sm">没有找到符合条件的资产。</p>
                        </div>
                    )}
                </div>
            </div>

            {/* 3. RIGHT INSPECTOR (Dynamic Width) */}
            <div className="w-[320px] bg-white border-l border-gray-300 shadow-xl z-20 flex-shrink-0 transition-all">
                {selectedIds.size === 0 ? (
                    renderGlobalDashboard()
                ) : selectedIds.size === 1 ? (
                    renderInspector(facilities.find(f => f.id === selectedIdsArray[0])!)
                ) : (
                    renderBatchOperations(selectedIdsArray)
                )}
            </div>

        </div>
    );
};
