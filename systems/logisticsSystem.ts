
import { CellData, CellType, GameState, WorkerData, BuildingCategory, TerrainType, RoadLevel } from '../types';
import { BUILDINGS } from '../data/gameData';
import { calculateCombatStats } from './rpg/rpgSystem';

export interface LogisticsHub {
    cellId: string;
    level: number;
    range: number;         // Max movement cost allowed
    agiBonus: number;      // Path Cost Reduction factor (0.0 - 0.5)
    bufferMultiplier: number; // INT-based overload buffer (e.g. 1.2 for 20% buffer)
    totalCapacity: number; // Base + STR bonus
    effectiveCapacity: number; // totalCapacity * bufferMultiplier
    currentLoad: number;   // Sum of connected buildings
    efficiency: number;    // Min(1.0, EffectiveCapacity / Load)
    connectedCells: string[]; // List of building IDs connected
    
    // Debug stats
    totalStr: number;
    avgAgi: number;
    totalInt: number;
}

/**
 * Calculates Hub Attributes based on Workers
 */
const calculateHubStats = (cell: CellData, workers: WorkerData[]): LogisticsHub => {
    const def = BUILDINGS[cell.type];
    const level = cell.level || 1;
    const assignedWorkers = workers.filter(w => w.assignedCellId === cell.id && w.status !== 'HOSPITALIZED' && w.status !== 'UNPAID');
    
    // 1. Attribute Aggregation
    let totalStr = 0;
    let totalAgi = 0;
    let totalInt = 0;

    assignedWorkers.forEach(w => {
        const stats = calculateCombatStats(w.rpg || {} as any);
        totalStr += stats.attributes.str;
        totalAgi += stats.attributes.agi;
        totalInt += stats.attributes.int;
    });

    const mergeSize = cell.mergeData && cell.mergeData.isMaster 
        ? (cell.mergeData.width * cell.mergeData.height) 
        : 1;

    // 2. Capacity (Base + STR)
    // Base: 200 (Camp) / 500 (Warehouse? Check data) - Using Safe defaults if def missing
    const baseCap = def?.transportCapacity || 200;
    // Worker Bonus: 200 flat + 50 per STR point
    const workerCap = assignedWorkers.length * 200 + (totalStr * 50);
    const totalCapacity = (baseCap + workerCap) * mergeSize;

    // 3. Range (Level Based Hard Limit)
    // Lv1: 8, Lv2: 12, Lv3: 16 (Movement Points)
    const rangeMap = [8, 12, 16]; 
    const range = rangeMap[Math.min(level, 3) - 1] || 8;

    // 4. Agility Bonus (Path Cost Reduction)
    // Formula: Avg AGI * 1%. Max 50% reduction.
    let agiBonus = 0;
    let avgAgi = 0;
    if (assignedWorkers.length > 0) {
        avgAgi = totalAgi / assignedWorkers.length;
        agiBonus = Math.min(0.5, avgAgi * 0.01);
    }

    // 5. Intelligence Bonus (Buffer)
    // Formula: 1.0 + (Total INT * 1%)
    // e.g., 20 INT -> 1.2x Capacity buffer (can handle 120% load at 100% efficiency)
    const bufferMultiplier = 1.0 + (totalInt * 0.01);
    const effectiveCapacity = totalCapacity * bufferMultiplier;

    return {
        cellId: cell.id,
        level,
        range,
        agiBonus,
        bufferMultiplier,
        totalCapacity,
        effectiveCapacity,
        currentLoad: 0,
        efficiency: 1.0,
        connectedCells: [],
        totalStr,
        avgAgi,
        totalInt
    };
};

/**
 * Calculates Movement Cost for entering a cell
 * Lower is better.
 */
export const getMovementCost = (cell: CellData, playerId: string): number => {
    // 1. Ownership Check (Must be owned or empty/public logic if needed)
    if (cell.ownerId !== playerId && cell.type !== CellType.EMPTY) { 
        return Infinity; // Cannot pass through others' buildings generally
    }
    
    const { terrain, roadLevel } = cell;

    // 2. Road Overrides (Roads negate terrain penalties)
    if (roadLevel === RoadLevel.STONE) {
        if (terrain === TerrainType.MOUNTAIN || terrain === TerrainType.WATER) return 1.0;
        return 0.5; // High speed
    }
    
    if (roadLevel === RoadLevel.DIRT) {
        if (terrain === TerrainType.MOUNTAIN || terrain === TerrainType.WATER) return 2.0;
        return 1.0; // Normal speed
    }

    // 3. Natural Terrain (No Road)
    if (terrain === TerrainType.MOUNTAIN || terrain === TerrainType.WATER) return Infinity; // Impassable without road
    if (terrain === TerrainType.SNOW) return 4.0;
    if (terrain === TerrainType.DESERT) return 3.0;
    if (terrain === TerrainType.PLAINS) return 2.0;
    
    return 2.0; // Fallback
};

/**
 * Calculates load for a single producer
 */
const calculateLoad = (cell: CellData, distanceCost: number): number => {
    const def = BUILDINGS[cell.type];
    // Base load per building type
    let quantity = def?.transportLoad || 10; 
    
    // Merge scaling
    const mergeSize = cell.mergeData && cell.mergeData.isMaster 
        ? (cell.mergeData.width * cell.mergeData.height) 
        : 1;
        
    // Load = Base * Distance (Simulating resource cost of transport)
    return quantity * Math.max(1, distanceCost) * mergeSize;
};

/**
 * Main Calculation Function
 * Returns updated GameState with grid logistics populated
 */
export const calculateLogistics = (state: GameState): GameState => {
    const { grid, workers, playerId } = state;
    const rows = grid.length;
    const cols = grid[0].length;

    // 1. Identify Hubs & Init Stats
    const hubs: Record<string, LogisticsHub> = {};
    const hubList: LogisticsHub[] = [];

    grid.forEach(row => row.forEach(cell => {
        // Hub Types: Warehouse, Camp
        if ((cell.type === CellType.WAREHOUSE || cell.type === CellType.CAMP) && cell.ownerId === playerId) {
            // Only Master calculates
            if (!cell.mergeData || cell.mergeData.isMaster) {
                const hub = calculateHubStats(cell, workers);
                hubs[cell.id] = hub;
                hubList.push(hub);
            }
        }
    }));

    // 2. Prepare Dijkstra Structures
    interface CellCandidate {
        hubId: string;
        cost: number;
        parentId: string | null;
    }
    const candidates: (CellCandidate | null)[][] = Array.from({ length: rows }, () => Array(cols).fill(null));
    const dirs = [{x:0, y:1}, {x:0, y:-1}, {x:1, y:0}, {x:-1, y:0}];

    // 3. Run Dijkstra for EACH Hub
    hubList.forEach(hub => {
        const distMap: number[][] = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
        const startCell = grid.flat().find(c => c.id === hub.cellId);
        if (!startCell) return;

        const pq: { x: number, y: number, cost: number, parentId: string | null }[] = [];
        
        // Init Start
        distMap[startCell.y][startCell.x] = 0;
        pq.push({ x: startCell.x, y: startCell.y, cost: 0, parentId: null });

        // AGI Bonus
        const costMult = 1.0 - hub.agiBonus;

        while (pq.length > 0) {
            pq.sort((a, b) => b.cost - a.cost); 
            const current = pq.pop()!;

            if (current.cost > distMap[current.y][current.x]) continue;

            // Update Global Candidates
            const existing = candidates[current.y][current.x];
            let isBetter = false;
            if (!existing) {
                isBetter = true;
            } else if (current.cost < existing.cost) {
                isBetter = true;
            } else if (Math.abs(current.cost - existing.cost) < 0.1) {
                // Tie-break: Higher Capacity Hub
                const existingHub = hubs[existing.hubId];
                if (existingHub && hub.effectiveCapacity > existingHub.effectiveCapacity) {
                    isBetter = true;
                }
            }

            if (isBetter) {
                candidates[current.y][current.x] = {
                    hubId: hub.cellId,
                    cost: current.cost,
                    parentId: current.parentId
                };
            }

            // Pruning
            if (current.cost >= hub.range) continue;

            // Expand Neighbors
            for (const dir of dirs) {
                const nx = current.x + dir.x;
                const ny = current.y + dir.y;
                
                if (ny >= 0 && ny < rows && nx >= 0 && nx < cols) {
                    const neighbor = grid[ny][nx];
                    const baseMoveCost = getMovementCost(neighbor, playerId);
                    
                    if (baseMoveCost !== Infinity) {
                        const effectiveMoveCost = baseMoveCost * costMult;
                        const newCost = current.cost + effectiveMoveCost;
                        
                        if (newCost < distMap[ny][nx]) {
                            distMap[ny][nx] = newCost;
                            const currentId = grid[current.y][current.x].id;
                            pq.push({ x: nx, y: ny, cost: newCost, parentId: currentId });
                        }
                    }
                }
            }
        }
    });

    // 4. Assign Producers & Calculate Loads
    const newGrid = grid.map((row, r) => row.map((cell, c) => {
        const candidate = candidates[r][c];
        
        let newLogistics = {
            hubId: null,
            distance: 0,
            lastLoad: 0,
            efficiency: 0, 
            parentId: null,
            pathCost: 0
        };

        if (cell.ownerId === playerId && candidate) {
            newLogistics = {
                hubId: candidate.hubId,
                distance: parseFloat(candidate.cost.toFixed(1)),
                lastLoad: 0, 
                efficiency: 1.0, 
                parentId: candidate.parentId,
                pathCost: candidate.cost
            };

            const def = BUILDINGS[cell.type];
            const isProducer = def && (
                def.category === BuildingCategory.FOOD || 
                def.category === BuildingCategory.INDUSTRY || 
                def.category === BuildingCategory.RESOURCE
            );
            
            if (isProducer && (!cell.mergeData || cell.mergeData.isMaster)) {
                const load = calculateLoad(cell, candidate.cost);
                newLogistics.lastLoad = parseFloat(load.toFixed(1));
                
                const hub = hubs[candidate.hubId];
                if (hub) {
                    hub.currentLoad += load;
                    hub.connectedCells.push(cell.id);
                }
            }
        }
        
        return { ...cell, logistics: newLogistics };
    }));

    // 5. Calculate Final Hub Efficiencies
    Object.values(hubs).forEach(hub => {
        if (hub.currentLoad > 0) {
            hub.efficiency = Math.min(1.0, hub.effectiveCapacity / hub.currentLoad);
        } else {
            hub.efficiency = 1.0;
        }
    });

    // 6. Propagate Efficiency back to Grid
    const finalGrid = newGrid.map(row => row.map(cell => {
        if (cell.logistics && cell.logistics.hubId) {
            const hub = hubs[cell.logistics.hubId];
            if (hub) {
                return {
                    ...cell,
                    logistics: {
                        ...cell.logistics,
                        efficiency: parseFloat(hub.efficiency.toFixed(2))
                    }
                };
            }
        }
        return cell;
    }));

    return {
        ...state,
        grid: finalGrid
    };
};
