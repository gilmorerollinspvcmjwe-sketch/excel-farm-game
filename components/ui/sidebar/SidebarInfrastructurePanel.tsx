
import React from 'react';
import { CellData, ResourceState, RoadLevel, TerrainType } from '../../../types';
import { Ban, Construction, ArrowRight } from 'lucide-react';

interface SidebarInfrastructurePanelProps {
    cell: CellData;
    resources: ResourceState;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onAssist?: (cellId: string) => void;
    isOwner: boolean;
}

export const SidebarInfrastructurePanel: React.FC<SidebarInfrastructurePanelProps> = ({ 
    cell, resources, onPaveRoad, onCancelInfrastructure, onAssist, isOwner 
}) => {
    if (!isOwner) return null;

    const getRoadName = (level: RoadLevel) => {
        if (level === RoadLevel.NONE) return "无道路";
        if (cell.terrain === TerrainType.WATER) {
            return level === RoadLevel.DIRT ? "木桥" : "石桥";
        }
        if (cell.terrain === TerrainType.MOUNTAIN) {
             return level === RoadLevel.DIRT ? "山道" : "隧道";
        }
        return level === RoadLevel.DIRT ? "土路" : "石路";
    };

    const getCost = (level: RoadLevel) => {
        let baseG = level === RoadLevel.DIRT ? 10 : 50;
        let baseW = level === RoadLevel.DIRT ? 5 : 0;
        let baseS = level === RoadLevel.DIRT ? 0 : 5;
        
        if (cell.terrain === TerrainType.WATER || cell.terrain === TerrainType.MOUNTAIN) {
            baseG *= 3; baseW *= 3; baseS *= 3;
        }
        return { gold: baseG, wood: baseW, stone: baseS };
    };

    const costDirt = getCost(RoadLevel.DIRT);
    const costStone = getCost(RoadLevel.STONE);

    return (
        <div className="flex flex-col gap-2 p-2">
            {/* Active Task Status */}
            {cell.infrastructureTask ? (
                <div className="bg-yellow-50 p-2 rounded border border-yellow-200 text-[10px] flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                        <span className="font-bold text-yellow-800 flex items-center gap-1">
                            <Construction size={10}/> 施工中: {getRoadName(cell.infrastructureTask.targetLevel)}
                        </span>
                        <span className="font-mono">{Math.floor((cell.infrastructureTask.progress / cell.infrastructureTask.totalWork) * 100)}%</span>
                    </div>
                    <div className="w-full h-1 bg-yellow-200 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-500 transition-all" style={{width: `${(cell.infrastructureTask.progress / cell.infrastructureTask.totalWork) * 100}%`}}></div>
                    </div>
                    <div className="flex gap-2">
                         <button 
                            onClick={() => onAssist && onAssist(cell.id)}
                            disabled={resources.stamina < 5}
                            className="flex-1 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:opacity-50 font-bold shadow-sm"
                            title="加速 (-5体力)"
                        >
                            加速
                        </button>
                        <button 
                            onClick={() => onCancelInfrastructure && onCancelInfrastructure(cell.id)}
                            className="px-2 py-1 bg-white border border-red-200 text-red-500 rounded hover:bg-red-50"
                            title="取消"
                        >
                            <Ban size={10}/>
                        </button>
                    </div>
                </div>
            ) : (
                /* Compact Buttons */
                <div className="flex items-center gap-2">
                    {/* Level 1 */}
                    <button 
                        onClick={() => onPaveRoad && onPaveRoad(cell.id, RoadLevel.DIRT)}
                        disabled={cell.roadLevel === RoadLevel.DIRT || resources.gold < costDirt.gold}
                        className={`flex-1 py-2 rounded border text-[10px] font-bold transition-all flex flex-col items-center gap-0.5
                            ${cell.roadLevel === RoadLevel.DIRT 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 cursor-default shadow-inner' 
                                : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600 shadow-sm'
                            }
                        `}
                        title={`建造${getRoadName(RoadLevel.DIRT)}: ${costDirt.gold}G`}
                    >
                        <span>Lv.1 {cell.terrain === TerrainType.WATER ? '木桥' : '土路'}</span>
                        {cell.roadLevel !== RoadLevel.DIRT && <span className="text-[8px] text-gray-400 font-normal">${costDirt.gold}</span>}
                    </button>
                    
                    <ArrowRight size={10} className="text-gray-300"/>

                    {/* Level 2 */}
                    <button 
                        onClick={() => onPaveRoad && onPaveRoad(cell.id, RoadLevel.STONE)}
                        disabled={cell.roadLevel === RoadLevel.STONE || resources.gold < costStone.gold}
                        className={`flex-1 py-2 rounded border text-[10px] font-bold transition-all flex flex-col items-center gap-0.5
                            ${cell.roadLevel === RoadLevel.STONE 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700 cursor-default shadow-inner' 
                                : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600 shadow-sm'
                            }
                        `}
                        title={`建造${getRoadName(RoadLevel.STONE)}: ${costStone.gold}G`}
                    >
                        <span>Lv.2 {cell.terrain === TerrainType.WATER ? '石桥' : '石路'}</span>
                        {cell.roadLevel !== RoadLevel.STONE && <span className="text-[8px] text-gray-400 font-normal">${costStone.gold}</span>}
                    </button>

                     {/* Demolish */}
                     {cell.roadLevel > 0 && (
                        <button 
                            onClick={() => onPaveRoad && onPaveRoad(cell.id, RoadLevel.NONE)}
                            className="p-2 bg-red-50 border border-red-100 text-red-400 rounded hover:bg-red-100 hover:text-red-600 hover:border-red-200 transition-colors h-full"
                            title="拆除道路"
                        >
                            <Ban size={14}/>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
