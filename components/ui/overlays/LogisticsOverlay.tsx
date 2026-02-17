
import React, { useMemo } from 'react';
import { CellData, CellType, WorkerData } from '../../../types';
import { calculateLogistics } from '../../../systems/logisticsSystem';

interface LogisticsOverlayProps {
    grid: CellData[][];
    workers: WorkerData[];
    playerId: string;
    cellWidth: number;
    cellHeight: number;
}

export const LogisticsOverlay: React.FC<LogisticsOverlayProps> = ({ grid, workers, playerId, cellWidth, cellHeight }) => {
    // Recalculate locally to get real-time feedback (e.g. when placing roads)
    // Memoize heavily to avoid perf hits on minor renders
    const logGrid = useMemo(() => {
        // Construct minimal state for calculator
        const mockState = { grid, workers, playerId } as any;
        return calculateLogistics(mockState).grid;
    }, [grid, workers, playerId]);

    const { connections, nodes } = useMemo(() => {
        const conns: any[] = [];
        const nds: any[] = [];
        const cellMap = new Map<string, {x: number, y: number, type: string}>();

        // 1. Indexing
        logGrid.forEach((row, r) => {
            row.forEach((cell, c) => {
                cellMap.set(cell.id, { x: c, y: r, type: cell.type });
                
                // Identify Nodes
                const centerX = c * cellWidth + cellWidth / 2;
                const centerY = r * cellHeight + cellHeight / 2;

                if (cell.type === CellType.WAREHOUSE || cell.type === CellType.CAMP) {
                    nds.push({
                        id: cell.id,
                        type: 'HUB',
                        x: centerX,
                        y: centerY,
                        efficiency: cell.logistics?.efficiency || 1.0
                    });
                } else if (cell.ownerId === playerId && cell.type !== CellType.EMPTY) {
                     // Check if producer (Has logistics data but no Hub ID means disconnected)
                     if (cell.logistics) {
                         if (!cell.logistics.hubId) {
                             nds.push({
                                 id: cell.id,
                                 type: 'DISCONNECTED',
                                 x: centerX,
                                 y: centerY
                             });
                         }
                     }
                }
            });
        });

        // 2. Connections
        logGrid.forEach((row, r) => {
            row.forEach((cell, c) => {
                if (cell.logistics?.parentId) {
                    const parent = cellMap.get(cell.logistics.parentId);
                    if (parent) {
                        conns.push({
                            x1: c * cellWidth + cellWidth / 2,
                            y1: r * cellHeight + cellHeight / 2,
                            x2: parent.x * cellWidth + cellWidth / 2,
                            y2: parent.y * cellHeight + cellHeight / 2,
                            efficiency: cell.logistics.efficiency || 1.0,
                            load: cell.logistics.lastLoad || 0
                        });
                    }
                }
            });
        });

        return { connections: conns, nodes: nds };
    }, [logGrid, cellWidth, cellHeight, playerId]);

    return (
        <div className="absolute inset-0 pointer-events-none z-[60] overflow-visible">
            <svg width="100%" height="100%" style={{ overflow: 'visible' }}>
                <defs>
                     <style>
                        {`
                            @keyframes flow {
                                to { stroke-dashoffset: -20; }
                            }
                            .flow-fast { animation: flow 0.5s linear infinite; }
                            .flow-slow { animation: flow 1.5s linear infinite; }
                        `}
                     </style>
                     <marker id="arrow-green" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L6,3 z" fill="#4ade80" />
                     </marker>
                     <marker id="arrow-yellow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L6,3 z" fill="#facc15" />
                     </marker>
                     <marker id="arrow-red" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L6,3 z" fill="#ef4444" />
                     </marker>
                </defs>
                
                {connections.map((conn, i) => {
                    let color = '#ef4444'; 
                    let anim = '';
                    let width = Math.max(2, Math.min(6, conn.load / 5));
                    let marker = 'url(#arrow-red)';
                    
                    if (conn.efficiency > 0.8) {
                        color = '#4ade80'; 
                        anim = 'flow-fast';
                        marker = 'url(#arrow-green)';
                    } else if (conn.efficiency > 0.4) {
                        color = '#facc15';
                        anim = 'flow-slow';
                        marker = 'url(#arrow-yellow)';
                    }
                    
                    return (
                        <line 
                            key={`conn-${i}`}
                            x1={conn.x1} y1={conn.y1}
                            x2={conn.x2} y2={conn.y2}
                            stroke={color}
                            strokeWidth={width}
                            strokeDasharray={anim ? "5,5" : "none"}
                            className={anim}
                            strokeLinecap="round"
                            opacity={0.8}
                            markerEnd={marker}
                        />
                    );
                })}
            </svg>
            
            {/* HTML Layer for Node Indicators */}
            {nodes.map(node => (
                <div 
                    key={node.id}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                    style={{ left: node.x, top: node.y }}
                >
                    {node.type === 'HUB' && (
                        <div className={`w-12 h-12 rounded-full border-2 ${node.efficiency < 0.5 ? 'border-red-500 bg-red-500/20 animate-pulse' : 'border-blue-500 bg-blue-500/10'} flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.3)]`}>
                            <div className="text-[8px] font-bold bg-black/50 text-white px-1 rounded backdrop-blur-sm">{(node.efficiency * 100).toFixed(0)}%</div>
                        </div>
                    )}
                    {node.type === 'DISCONNECTED' && (
                        <div className="w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center animate-bounce shadow-md border-2 border-white z-50">
                            !
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
