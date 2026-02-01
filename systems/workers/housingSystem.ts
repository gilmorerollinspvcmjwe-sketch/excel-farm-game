import { GameState, CellType } from '../../types';
import { BUILDINGS } from '../../data/gameData';

/**
 * 重新计算当前所有建筑提供的总人口上限
 */
export const recalculateMaxPopulation = (grid: any[][]): number => {
    let cap = 0;
    grid.forEach(row => {
        row.forEach(cell => {
            // 只有主地块(Master)才提供人口加成，避免合并建筑重复计算
            if (cell.type !== CellType.EMPTY && (!cell.mergeData || cell.mergeData.isMaster)) {
                const def = BUILDINGS[cell.type];
                if (def && def.popCapBonus) {
                    // 考虑合并后的倍率
                    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
                    cap += (def.popCapBonus * mergeSize);
                }
            }
        });
    });
    // 基础人口上限 (无房流浪汉容量? 暂时设为0，必须有房才能招更多人，初始资源里的5是初始容量)
    // 根据 getInitialState，初始 maxPopulation 是 5。这里我们假设基础是 0，全靠建筑。
    // 但为了游戏体验，给予一个基础值 2。
    return Math.max(2, cap);
};

export const assignResident = (state: GameState, cellId: string, workerId: string): { success: boolean, newState: GameState, message: string } => {
    // 1. Find Cell
    let cellX = -1, cellY = -1;
    let targetCell = null;
    
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === cellId) {
                targetCell = state.grid[r][c];
                cellX = c; cellY = r;
                break;
            }
        }
    }

    if (!targetCell) return { success: false, newState: state, message: "房间不存在。" };

    const def = BUILDINGS[targetCell.type];
    if (!def || !def.residentCapacity) return { success: false, newState: state, message: "这不是一个居住设施。" };

    // 2. Check Capacity (Consider Merge Size)
    const mergeSize = targetCell.mergeData ? (targetCell.mergeData.width * targetCell.mergeData.height) : 1;
    const maxCapacity = def.residentCapacity * mergeSize;
    // Robustness Check
    const currentResidents = targetCell.residentIds || [];

    if (currentResidents.length >= maxCapacity) {
        return { success: false, newState: state, message: "房间已满。" };
    }

    // 3. Find Worker
    const workerIdx = state.workers.findIndex(w => w.id === workerId);
    if (workerIdx === -1) return { success: false, newState: state, message: "员工不存在。" };
    
    const worker = state.workers[workerIdx];
    
    // 4. Update Previous Home (if any)
    let newGrid = state.grid.map(row => row.map(c => ({...c})));
    
    if (worker.homeCellId) {
        // Find old home and remove workerId from its list
        for(let r=0; r<newGrid.length; r++) {
            for(let c=0; c<newGrid[0].length; c++) {
                if (newGrid[r][c].id === worker.homeCellId) {
                    const oldResidents = newGrid[r][c].residentIds || [];
                    newGrid[r][c].residentIds = oldResidents.filter(id => id !== workerId);
                }
            }
        }
    }

    // 5. Update New Home
    const newResidents = [...currentResidents, workerId];
    newGrid[cellY][cellX] = { ...newGrid[cellY][cellX], residentIds: newResidents };

    // 6. Update Worker
    const newWorkers = [...state.workers];
    newWorkers[workerIdx] = { ...worker, homeCellId: cellId };

    return {
        success: true,
        newState: {
            ...state,
            grid: newGrid,
            workers: newWorkers
        },
        message: `${worker.name} 已入住 ${def.name}。`
    };
};

export const evictResident = (state: GameState, workerId: string): { success: boolean, newState: GameState, message: string } => {
    const workerIdx = state.workers.findIndex(w => w.id === workerId);
    if (workerIdx === -1) return { success: false, newState: state, message: "员工不存在。" };
    const worker = state.workers[workerIdx];

    if (!worker.homeCellId) return { success: false, newState: state, message: "该员工本来就无家可归。" };

    let newGrid = state.grid.map(row => row.map(c => ({...c})));
    let foundHome = false;

    // Remove from home cell
    for(let r=0; r<newGrid.length; r++) {
        for(let c=0; c<newGrid[0].length; c++) {
            if (newGrid[r][c].id === worker.homeCellId) {
                const oldResidents = newGrid[r][c].residentIds || [];
                newGrid[r][c].residentIds = oldResidents.filter(id => id !== workerId);
                foundHome = true;
                break;
            }
        }
    }

    const newWorkers = [...state.workers];
    newWorkers[workerIdx] = { ...worker, homeCellId: null };

    return {
        success: true,
        newState: {
            ...state,
            grid: newGrid,
            workers: newWorkers
        },
        message: `${worker.name} 已搬离住所。`
    };
};