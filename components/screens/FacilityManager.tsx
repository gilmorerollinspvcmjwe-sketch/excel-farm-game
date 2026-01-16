
import React, { useState } from 'react';
import { GameState, ItemType, LogEntry } from '../../types';
import { useFacilityManager } from '../../hooks/useFacilityManager';
import { DynamicIcon } from '../Icons';
import { ITEMS } from '../../data/items';
import { Avatar } from '../ui/Avatar';
import { 
    LayoutGrid, User, AlertTriangle, CheckCircle, Clock, Zap, Settings, 
    Trash2, UserPlus, UserMinus, Navigation, Filter, CheckSquare, Square
} from 'lucide-react';

interface FacilityManagerProps {
    state: GameState;
    setState: React.Dispatch<React.SetStateAction<GameState>>;
    addLog: (message: string, options?: Partial<LogEntry>) => void;
    onJumpToCell: (id: string) => void;
}

type FilterType = 'ALL' | 'IDLE' | 'WARNING';

export const FacilityManager: React.FC<FacilityManagerProps> = ({ state, setState, addLog, onJumpToCell }) => {
    const { facilities, batchAssignWorkers, batchDismissWorkers, batchSetConfig, batchDemolish } = useFacilityManager(state, setState, addLog);
    
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [filter, setFilter] = useState<FilterType>('ALL');
    const [showConfigModal, setShowConfigModal] = useState(false);

    // --- Helpers ---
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

    const getStatusIcon = (status: string) => {
        switch(status) {
            case 'ACTIVE': return <CheckCircle size={12}/>;
            case 'IDLE': return <Clock size={12}/>;
            case 'BLOCKED': return <Zap size={12}/>;
            case 'HAZARD': return <AlertTriangle size={12}/>;
            default: return null;
        }
    };

    // --- Filtering ---
    const filteredFacilities = facilities.filter(f => {
        if (filter === 'ALL') return true;
        if (filter === 'IDLE') return f.status === 'IDLE';
        if (filter === 'WARNING') return f.status === 'BLOCKED' || f.status === 'HAZARD';
        return true;
    });

    // --- Selection ---
    const toggleSelect = (id: string) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedIds(newSet);
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredFacilities.length) {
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

    // --- Render ---
    return (
        <div className="flex flex-col h-full bg-white font-sans text-gray-800">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
                        <LayoutGrid className="text-indigo-600"/> 资产管理 (Facility Manager)
                    </h2>
                    <div className="text-xs text-gray-500 mt-1">
                        共 {facilities.length} 处设施 · 选中 {selectedIds.size} 项
                    </div>
                </div>

                {/* Batch Actions Toolbar */}
                {selectedIds.size > 0 ? (
                    <div className="flex gap-2 animate-in fade-in slide-in-from-right-4">
                        <button onClick={handleBatchAssign} className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 shadow-sm">
                            <UserPlus size={14}/> 自动填员
                        </button>
                        <button onClick={handleBatchDismiss} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold hover:bg-gray-100 shadow-sm">
                            <UserMinus size={14}/> 全部下岗
                        </button>
                        <button onClick={() => setShowConfigModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded text-xs font-bold hover:bg-gray-100 shadow-sm">
                            <Settings size={14}/> 批量设置
                        </button>
                        <button onClick={handleBatchDemolish} className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded text-xs font-bold hover:bg-red-100 shadow-sm">
                            <Trash2 size={14}/> 拆除
                        </button>
                    </div>
                ) : (
                    <div className="flex bg-gray-200 p-1 rounded-md">
                        {(['ALL', 'IDLE', 'WARNING'] as FilterType[]).map(f => (
                            <button 
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-1 text-xs font-bold rounded transition-all ${filter === f ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                {f === 'ALL' ? '全部' : (f === 'IDLE' ? '空闲' : '异常')}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Data Grid */}
            <div className="flex-1 overflow-auto relative custom-scrollbar">
                <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-gray-100 text-gray-500 font-bold text-xs sticky top-0 z-10 shadow-sm">
                        <tr>
                            <th className="p-3 w-10 text-center border-b border-gray-200">
                                <button onClick={toggleSelectAll} className="hover:text-indigo-600">
                                    {selectedIds.size > 0 && selectedIds.size === filteredFacilities.length ? <CheckSquare size={16}/> : <Square size={16}/>}
                                </button>
                            </th>
                            <th className="p-3 border-b border-gray-200">ID</th>
                            <th className="p-3 border-b border-gray-200">设施名称</th>
                            <th className="p-3 border-b border-gray-200">坐标</th>
                            <th className="p-3 border-b border-gray-200">状态</th>
                            <th className="p-3 border-b border-gray-200 w-32">效率/进度</th>
                            <th className="p-3 border-b border-gray-200">负责员工</th>
                            <th className="p-3 border-b border-gray-200">当前配置</th>
                            <th className="p-3 border-b border-gray-200 text-center">操作</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                        {filteredFacilities.map(f => {
                            const isSelected = selectedIds.has(f.id);
                            const worker = state.workers.find(w => w.id === f.workerId);
                            
                            return (
                                <tr key={f.id} className={`hover:bg-indigo-50/50 transition-colors group ${isSelected ? 'bg-indigo-50' : ''}`}>
                                    <td className="p-3 text-center">
                                        <button onClick={() => toggleSelect(f.id)} className={`text-gray-400 hover:text-indigo-600 ${isSelected ? 'text-indigo-600' : ''}`}>
                                            {isSelected ? <CheckSquare size={16}/> : <Square size={16}/>}
                                        </button>
                                    </td>
                                    <td className="p-3 font-mono text-xs text-gray-500">{f.id}</td>
                                    <td className="p-3 font-bold text-gray-700 flex items-center gap-2">
                                        {/* Icon Placeholder */}
                                        <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center text-gray-500 border border-gray-200">
                                            <div className="scale-75"><DynamicIcon name="Box" size={16}/></div> 
                                        </div>
                                        {f.name}
                                    </td>
                                    <td className="p-3 font-mono text-xs text-gray-500">
                                        ({f.coordinates.x}, {f.coordinates.y})
                                    </td>
                                    <td className="p-3">
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold flex items-center gap-1 w-fit ${getStatusColor(f.status)}`}>
                                            {getStatusIcon(f.status)} {f.status}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-2">
                                            <div className="flex-1 bg-gray-200 h-1.5 rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full ${f.status === 'BLOCKED' ? 'bg-purple-500' : (f.efficiency > 100 ? 'bg-green-500' : 'bg-blue-500')}`} 
                                                    style={{width: `${Math.min(100, f.progress || f.efficiency)}%`}}
                                                ></div>
                                            </div>
                                            <span className="text-[10px] font-mono w-8 text-right">{f.progress > 0 ? `${f.progress}%` : `${f.efficiency}%`}</span>
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        {worker ? (
                                            <div className="flex items-center gap-2">
                                                <Avatar worker={worker} size={24} className="bg-gray-100 border-gray-200"/>
                                                <span className="text-xs font-bold text-gray-700 truncate max-w-[80px]">{worker.name}</span>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-400 italic flex items-center gap-1"><User size={12}/> 待分配</span>
                                        )}
                                    </td>
                                    <td className="p-3 text-xs text-gray-600 truncate max-w-[120px]">
                                        {f.config || <span className="text-gray-300">-</span>}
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
                                <td colSpan={9} className="p-10 text-center text-gray-400 italic">没有符合条件的设施。</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Simple Config Modal */}
            {showConfigModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-[400px] border border-gray-200 animate-in zoom-in-95">
                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <Settings size={20}/> 批量生产设置
                        </h3>
                        <p className="text-xs text-gray-500 mb-4">
                            将选中的 {selectedIds.size} 个设施设置为生产以下目标。
                            (仅对农田、畜棚等有效)
                        </p>
                        
                        <div className="grid grid-cols-3 gap-2 max-h-[300px] overflow-y-auto mb-4 custom-scrollbar">
                            <button 
                                onClick={() => { batchSetConfig(Array.from(selectedIds), undefined); setShowConfigModal(false); }}
                                className="p-2 border border-gray-300 rounded text-xs hover:bg-gray-100 font-bold text-gray-500"
                            >
                                自动托管 (Auto)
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
