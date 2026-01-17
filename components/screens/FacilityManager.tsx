
import React, { useState, useMemo } from 'react';
import { GameState, ItemType, LogEntry, BuildingCategory } from '../../types';
import { useFacilityManager, EnrichedFacilityEntry } from '../../hooks/useFacilityManager';
import { DynamicIcon } from '../Icons';
import { ITEMS } from '../../data/items';
import { Avatar } from '../ui/Avatar';
import { 
    LayoutGrid, User, AlertTriangle, CheckCircle, Clock, Zap, Settings, 
    Trash2, UserPlus, UserMinus, Navigation, CheckSquare, Square, 
    Factory, Sprout, Warehouse, Landmark, MapPin, ArrowUp, ArrowDown, PieChart, Users, Activity
} from 'lucide-react';

interface FacilityManagerProps {
    state: GameState;
    setState: React.Dispatch<React.SetStateAction<GameState>>;
    addLog: (message: string, options?: Partial<LogEntry>) => void;
    onJumpToCell: (id: string) => void;
}

type FilterCategory = 'ALL' | BuildingCategory | 'ZONE';
type SortKey = 'id' | 'efficiency' | 'status' | 'progress';

export const FacilityManager: React.FC<FacilityManagerProps> = ({ state, setState, addLog, onJumpToCell }) => {
    const { facilities, batchAssignWorkers, batchDismissWorkers, batchSetConfig, batchDemolish } = useFacilityManager(state, setState, addLog);
    
    // State
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [activeFilter, setActiveFilter] = useState<FilterCategory>('ALL');
    const [activeZoneId, setActiveZoneId] = useState<string | null>(null);
    const [sortConfig, setSortConfig] = useState<{key: SortKey, direction: 'asc' | 'desc'}>({ key: 'id', direction: 'asc' });
    const [showConfigModal, setShowConfigModal] = useState(false);

    // --- KPIs ---
    const kpis = useMemo(() => {
        const total = facilities.length;
        const staffed = facilities.filter(f => f.workerId).length;
        const alerts = facilities.filter(f => f.status === 'BLOCKED' || f.status === 'HAZARD').length;
        const capacity = facilities.reduce((acc, f) => acc + (f.efficiency || 0), 0);
        const avgEff = total > 0 ? Math.round(capacity / total) : 0;
        
        return { total, staffed, alerts, avgEff };
    }, [facilities]);

    // --- Filters ---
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
            
            // Custom sort values
            if (sortConfig.key === 'id') {
                // Parse IDs like A1, B2 to compare
                // Simplified string compare for now
            } else if (sortConfig.key === 'status') {
                // Priority: HAZARD > BLOCKED > IDLE > CONSTRUCTION > ACTIVE
                const priority = { 'HAZARD': 4, 'BLOCKED': 3, 'IDLE': 2, 'CONSTRUCTION': 1, 'ACTIVE': 0 };
                // @ts-ignore
                valA = priority[a.status] || 0;
                // @ts-ignore
                valB = priority[b.status] || 0;
            }

            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }, [facilities, activeFilter, activeZoneId, sortConfig]);

    // --- Handlers ---
    const handleSort = (key: SortKey) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
        }));
    };

    const toggleSelect = (id: string) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedIds(newSet);
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredFacilities.length && filteredFacilities.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredFacilities.map(f => f.id)));
        }
    };

    // --- Batch Actions ---
    const handleBatchAssign = () => {
        batchAssignWorkers(Array.from(selectedIds));
        setSelectedIds(new Set());
    };

    const handleBatchDismiss = () => {
        batchDismissWorkers(Array.from(selectedIds));
        setSelectedIds(new Set());
    };

    const handleBatchDemolish = () => {
        batchDemolish(Array.from(selectedIds));
        setSelectedIds(new Set());
    };

    // --- UI Helpers ---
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

    const getStatusIcon = (status: string) => {
        switch(status) {
            case 'ACTIVE': return <CheckCircle size={10}/>;
            case 'IDLE': return <Clock size={10}/>;
            case 'BLOCKED': return <Zap size={10}/>;
            case 'HAZARD': return <AlertTriangle size={10}/>;
            default: return null;
        }
    };

    const categories = [
        { id: 'ALL', label: '全部资产', icon: LayoutGrid },
        { id: BuildingCategory.FOOD, label: '生产设施', icon: Sprout },
        { id: BuildingCategory.INDUSTRY, label: '加工制造', icon: Factory },
        { id: BuildingCategory.INFRA, label: '基础设施', icon: Warehouse },
        { id: BuildingCategory.COMMERCIAL, label: '商业/市政', icon: Landmark },
    ];

    return (
        <div className="flex h-full bg-[#f3f2f1] font-sans text-gray-800 overflow-hidden relative">
            
            {/* 1. LEFT SIDEBAR (Filters) */}
            <div className="w-[200px] bg-white border-r border-gray-300 flex flex-col flex-shrink-0">
                <div className="p-4 border-b border-gray-200 font-bold text-sm text-gray-700 bg-gray-50 flex items-center gap-2">
                    <LayoutGrid size={16} className="text-indigo-600"/> 资产列表
                </div>
                
                <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
                    {/* Main Categories */}
                    <div className="px-2 mb-4 space-y-1">
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => { setActiveFilter(cat.id as any); setActiveZoneId(null); setSelectedIds(new Set()); }}
                                className={`w-full text-left px-3 py-2 text-xs font-bold rounded flex items-center gap-3 transition-colors
                                    ${activeFilter === cat.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}
                                `}
                            >
                                <cat.icon size={14} className={activeFilter === cat.id ? "text-indigo-600" : "text-gray-400"}/>
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {/* Zones Section */}
                    {state.zones.length > 0 && (
                        <div className="px-2">
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 px-3">区域视图</div>
                            {state.zones.map(zone => (
                                <button
                                    key={zone.id}
                                    onClick={() => { setActiveFilter('ZONE'); setActiveZoneId(zone.id); setSelectedIds(new Set()); }}
                                    className={`w-full text-left px-3 py-2 text-xs rounded flex items-center gap-2 transition-colors mb-1
                                        ${activeFilter === 'ZONE' && activeZoneId === zone.id ? 'bg-white border border-gray-300 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}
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

            {/* 2. MAIN CONTENT */}
            <div className="flex-1 flex flex-col min-w-0 bg-gray-50">
                
                {/* Header KPI Dashboard */}
                <div className="bg-white border-b border-gray-300 p-4 grid grid-cols-4 gap-4 shadow-sm flex-shrink-0 h-[80px]">
                    <div className="flex items-center gap-3 border-r border-gray-100">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><LayoutGrid size={20}/></div>
                        <div>
                            <div className="text-2xl font-bold text-gray-800 leading-none">{kpis.total}</div>
                            <div className="text-[10px] text-gray-500 mt-1">总资产数量</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 border-r border-gray-100">
                        <div className="p-2 bg-green-50 text-green-600 rounded-lg"><Users size={20}/></div>
                        <div>
                            <div className="text-2xl font-bold text-gray-800 leading-none">
                                {Math.round((kpis.staffed / (kpis.total || 1)) * 100)}%
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1">人力覆盖率</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 border-r border-gray-100">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Activity size={20}/></div>
                        <div>
                            <div className="text-2xl font-bold text-gray-800 leading-none">{kpis.avgEff}%</div>
                            <div className="text-[10px] text-gray-500 mt-1">平均综合效率</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${kpis.alerts > 0 ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-gray-50 text-gray-400'}`}>
                            <AlertTriangle size={20}/>
                        </div>
                        <div>
                            <div className={`text-2xl font-bold leading-none ${kpis.alerts > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                                {kpis.alerts}
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1">待处理警报</div>
                        </div>
                    </div>
                </div>

                {/* Data Grid */}
                <div className="flex-1 overflow-auto custom-scrollbar p-4">
                    <div className="bg-white border border-gray-300 rounded shadow-sm overflow-hidden min-w-[800px]">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead className="bg-gray-50 text-gray-600 font-bold text-xs sticky top-0 z-10 border-b border-gray-200">
                                <tr>
                                    <th className="p-3 w-10 text-center border-r border-gray-200">
                                        <button onClick={toggleSelectAll} className="hover:text-indigo-600 align-middle">
                                            {selectedIds.size > 0 && selectedIds.size === filteredFacilities.length ? <CheckSquare size={16}/> : <Square size={16}/>}
                                        </button>
                                    </th>
                                    
                                    <th className="p-3 border-r border-gray-200 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('id')}>
                                        <div className="flex items-center gap-1">资产名称 {sortConfig.key === 'id' && (sortConfig.direction === 'asc' ? <ArrowUp size={10}/> : <ArrowDown size={10}/>)}</div>
                                    </th>
                                    
                                    <th className="p-3 border-r border-gray-200 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('status')}>
                                        <div className="flex items-center gap-1">状态 {sortConfig.key === 'status' && (sortConfig.direction === 'asc' ? <ArrowUp size={10}/> : <ArrowDown size={10}/>)}</div>
                                    </th>
                                    
                                    <th className="p-3 border-r border-gray-200 w-32 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('efficiency')}>
                                        <div className="flex items-center gap-1">效率/进度 {sortConfig.key === 'efficiency' && (sortConfig.direction === 'asc' ? <ArrowUp size={10}/> : <ArrowDown size={10}/>)}</div>
                                    </th>
                                    
                                    <th className="p-3 border-r border-gray-200">配置/产出</th>
                                    <th className="p-3 border-r border-gray-200">所属区域</th>
                                    <th className="p-3 border-r border-gray-200">员工</th>
                                    <th className="p-3 text-center">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredFacilities.map(f => {
                                    const isSelected = selectedIds.has(f.id);
                                    const worker = state.workers.find(w => w.id === f.workerId);
                                    
                                    return (
                                        <tr key={f.id} className={`hover:bg-indigo-50/30 transition-colors group ${isSelected ? 'bg-indigo-50' : ''}`}>
                                            <td className="p-3 text-center border-r border-gray-100">
                                                <button onClick={() => toggleSelect(f.id)} className={`text-gray-400 hover:text-indigo-600 align-middle ${isSelected ? 'text-indigo-600' : ''}`}>
                                                    {isSelected ? <CheckSquare size={16}/> : <Square size={16}/>}
                                                </button>
                                            </td>
                                            
                                            <td className="p-3 border-r border-gray-100">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-500 border border-gray-200">
                                                        <div className="scale-75"><DynamicIcon name="Box" size={16}/></div> 
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-gray-700 text-xs">{f.name}</div>
                                                        <div className="font-mono text-[10px] text-gray-400">{f.id} ({f.coordinates.x}, {f.coordinates.y})</div>
                                                    </div>
                                                </div>
                                            </td>
                                            
                                            <td className="p-3 border-r border-gray-100">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold flex items-center gap-1 w-fit ${getStatusColor(f.status)}`}>
                                                    {getStatusIcon(f.status)} {getStatusLabel(f.status)}
                                                </span>
                                            </td>
                                            
                                            <td className="p-3 border-r border-gray-100">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex justify-between text-[10px] text-gray-500">
                                                        <span>{f.progress > 0 ? '进度' : '效率'}</span>
                                                        <span className="font-mono font-bold">{f.progress > 0 ? `${f.progress}%` : `${f.efficiency}%`}</span>
                                                    </div>
                                                    <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                                                        <div 
                                                            className={`h-full ${f.status === 'BLOCKED' ? 'bg-purple-500' : (f.efficiency > 100 ? 'bg-green-500' : 'bg-blue-500')}`} 
                                                            style={{width: `${Math.min(100, f.progress || f.efficiency)}%`}}
                                                        ></div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="p-3 border-r border-gray-100 text-xs text-gray-600">
                                                {f.config || <span className="text-gray-300">-</span>}
                                            </td>

                                            <td className="p-3 border-r border-gray-100">
                                                {f.zoneName ? (
                                                    <span className="text-[10px] px-2 py-0.5 rounded border bg-white flex items-center gap-1 w-fit" style={{borderColor: f.zoneColor, color: f.zoneColor}}>
                                                        <MapPin size={10} fill={f.zoneColor}/> {f.zoneName}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-300 text-[10px]">-</span>
                                                )}
                                            </td>
                                            
                                            <td className="p-3 border-r border-gray-100">
                                                {worker ? (
                                                    <div className="flex items-center gap-2">
                                                        <Avatar worker={worker} size={24} className="bg-white border-gray-200"/>
                                                        <span className="text-xs font-bold text-gray-700 truncate max-w-[80px]">{worker.name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-gray-300 italic flex items-center gap-1"><User size={12}/> 未分配</span>
                                                )}
                                            </td>
                                            
                                            <td className="p-3 text-center">
                                                <button 
                                                    onClick={() => onJumpToCell(f.id)}
                                                    className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                                    title="跳转至地图"
                                                >
                                                    <Navigation size={14}/>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filteredFacilities.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="p-10 text-center text-gray-400 italic">没有符合条件的设施。</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* 3. FLOATING BULK ACTIONS BAR (Bottom) */}
            {selectedIds.size > 0 && (
                <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white border border-gray-300 shadow-2xl rounded-full px-6 py-3 z-50 flex items-center gap-4 animate-in slide-in-from-bottom-4">
                    <div className="text-xs font-bold text-indigo-700 border-r border-gray-200 pr-4 mr-2">
                        已选 {selectedIds.size} 项
                    </div>
                    
                    <button onClick={handleBatchAssign} className="flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-blue-600 transition-colors">
                        <UserPlus size={16} className="text-blue-500"/> 自动填员
                    </button>
                    
                    <button onClick={handleBatchDismiss} className="flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-amber-600 transition-colors">
                        <UserMinus size={16} className="text-amber-500"/> 全部下岗
                    </button>
                    
                    <button onClick={() => setShowConfigModal(true)} className="flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-purple-600 transition-colors">
                        <Settings size={16} className="text-purple-500"/> 批量设置
                    </button>
                    
                    <div className="w-[1px] h-4 bg-gray-300 mx-2"></div>
                    
                    <button onClick={handleBatchDemolish} className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-800 transition-colors">
                        <Trash2 size={16}/> 拆除
                    </button>
                </div>
            )}

            {/* Config Modal (Same as before but z-index adjusted) */}
            {showConfigModal && (
                <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center backdrop-blur-sm">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-[400px] border border-gray-200 animate-in zoom-in-95">
                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <Settings size={20}/> 批量生产设置
                        </h3>
                        <p className="text-xs text-gray-500 mb-4">
                            将选中的 {selectedIds.size} 个设施设置为生产以下目标。
                        </p>
                        
                        <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto mb-4 custom-scrollbar">
                            <button 
                                onClick={() => { batchSetConfig(Array.from(selectedIds), undefined); setShowConfigModal(false); }}
                                className="p-2 border border-gray-300 rounded text-xs hover:bg-gray-100 font-bold text-gray-500"
                            >
                                自动托管
                            </button>
                            {Object.values(ITEMS).filter(i => i.category === 'SEED' || (i.category === 'BAIT')).map(item => (
                                <button
                                    key={item.type}
                                    onClick={() => { batchSetConfig(Array.from(selectedIds), item.type); setShowConfigModal(false); }}
                                    className="p-2 border border-gray-200 rounded text-xs hover:bg-indigo-50 hover:border-indigo-300 text-gray-700 flex flex-col items-center gap-1"
                                >
                                    <DynamicIcon name={item.iconName} size={14}/>
                                    {item.name}
                                </button>
                            ))}
                        </div>

                        <button 
                            onClick={() => setShowConfigModal(false)}
                            className="w-full py-2 bg-gray-100 text-gray-600 rounded font-bold text-xs hover:bg-gray-200"
                        >
                            取消
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
