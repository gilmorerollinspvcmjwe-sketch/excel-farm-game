
import React, { useState, useMemo, useEffect } from 'react';
import { WorkerData, ResourceState, CellData, ItemType, WorkerEquipment, BaseStats } from '../../types';
import { Users, Settings2 } from 'lucide-react';

import { WorkerList } from './staff/WorkerList';
import { WorkerCenterPanel } from './staff/WorkerCenterPanel';
import { WorkerRightPanel } from './staff/WorkerRightPanel';

interface StaffViewProps {
    workers: WorkerData[];
    resources: ResourceState;
    grid: CellData[][];
    onToggleFoodPolicy: (item: ItemType) => void;
    onRenameWorker: (id: string, name: string) => void;
    onFireWorker: (id: string) => void;
    onManualFeed: (workerId: string, foodType: ItemType) => void;
    onPraiseWorker: (workerId: string) => void;
    onEquipItem: (workerId: string, equipmentUid: string, slot: keyof WorkerEquipment) => void;
    onUnequipItem: (workerId: string, slot: keyof WorkerEquipment) => void;
    onAllocateAttribute: (workerId: string, attr: keyof BaseStats) => void;
    onInvestigateWorker: (id: string) => Promise<void>;
    onGenerateAllResumes: () => void;
    loadingWorkerIds: Set<string>;
    onJumpToCell: (id: string | null) => void;
}

export const StaffView: React.FC<StaffViewProps> = ({ 
    workers, resources, grid, onToggleFoodPolicy, onRenameWorker, onFireWorker, 
    onManualFeed, onPraiseWorker, onEquipItem, onUnequipItem, onAllocateAttribute, 
    onInvestigateWorker, onGenerateAllResumes, loadingWorkerIds, onJumpToCell 
}) => {
    const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);

    const selectedWorker = useMemo(() => 
        workers.find(w => w.id === selectedWorkerId) || null
    , [workers, selectedWorkerId]);

    // Auto-select first if none selected
    useEffect(() => {
        if (!selectedWorkerId && workers.length > 0) {
            setSelectedWorkerId(workers[0].id);
        } else if (selectedWorkerId && !workers.find(w => w.id === selectedWorkerId)) {
            // If selected worker was fired/removed
            setSelectedWorkerId(workers.length > 0 ? workers[0].id : null);
        }
    }, [workers, selectedWorkerId]);

    return (
        <div className="flex h-full bg-slate-50 font-sans text-slate-800 overflow-hidden" id="staff-view-container">
            
            {/* LEFT SIDEBAR: ROSTER */}
            <WorkerList 
                workers={workers} 
                grid={grid}
                selectedWorkerId={selectedWorkerId} 
                loadingWorkerIds={loadingWorkerIds} 
                onSelect={setSelectedWorkerId} 
                onGenerateAllResumes={onGenerateAllResumes} 
            />

            {/* CENTER & RIGHT CONTENT */}
            {selectedWorker ? (
                <>
                    {/* CENTER: DASHBOARD */}
                    <WorkerCenterPanel 
                        selectedWorker={selectedWorker}
                        grid={grid}
                        onRenameWorker={onRenameWorker}
                        onPraiseWorker={onPraiseWorker}
                        onFireWorker={onFireWorker}
                        onJumpToCell={onJumpToCell}
                        onAllocateAttribute={onAllocateAttribute}
                    />

                    {/* RIGHT: TABS & OPS */}
                    <WorkerRightPanel 
                        selectedWorker={selectedWorker}
                        workers={workers}
                        resources={resources}
                        onInvestigateWorker={onInvestigateWorker}
                        isGlobalLoading={loadingWorkerIds.size > 0}
                        onEquipItem={onEquipItem}
                        onUnequipItem={onUnequipItem}
                        onToggleFoodPolicy={onToggleFoodPolicy}
                        onManualFeed={onManualFeed}
                    />
                </>
            ) : (
                 <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                    <Users size={64} strokeWidth={1} className="mb-4 opacity-20"/>
                    <p className="text-sm font-medium">请从左侧选择一名员工以查阅详细档案</p>
                </div>
            )}

        </div>
    );
};
