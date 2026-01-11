
import { WorkerData, ResourceState, CellData, CellType, ItemType, WeatherType, LogEntry } from '../../types';
import { ITEMS } from '../../data/items';
import { calculateConsumption, HUNGER_THRESHOLD, CRITICAL_HUNGER } from './utils';

// 定义结构化日志接口
export interface StructuredLog {
    message: string;
    severity: LogEntry['severity'];
    workerId?: string;
    cellId?: string;
}

export const processWorkerConsumption = (resources: ResourceState, workers: WorkerData[], day: number, environment?: any, grid?: CellData[][]): { updatedWorkers: WorkerData[], newResources: ResourceState, structuredLogs: StructuredLog[] } => {
    let newResources = { ...resources, inventory: {...resources.inventory} };
    const structuredLogs: StructuredLog[] = [];
    let updatedWorkers = [...workers];
    
    const allFood = Object.keys(newResources.inventory).filter(key => {
        const item = ITEMS[key as ItemType];
        return (item.category === 'FOOD' || item.category === 'CROP' || item.category === 'PRODUCT') && (item.nutrition || 0) > 0;
    }) as ItemType[];
    const cheapFoodList = [...allFood].sort((a, b) => ITEMS[a].sellPrice - ITEMS[b].sellPrice);

    let starvationCount = 0;
    const isBadWeather = environment?.currentWeather === WeatherType.RAIN || environment?.currentWeather === WeatherType.SNOW;

    updatedWorkers = updatedWorkers.map(worker => {
        let w = { ...worker };
        let diary = "";
        
        // --- 1. HEALTH DECAY ---
        let healthChange = -0.5;
        let isOutdoors = false;
        if (w.assignedCellId && grid) {
            for(const row of grid) {
                for(const c of row) {
                    if (c.id === w.assignedCellId) {
                        const type = c.type;
                        if (type === CellType.FARM || type === CellType.CONSTRUCTION || type === CellType.EMPTY || type === CellType.CAMP || type === CellType.FISHING_HUT) {
                            isOutdoors = true;
                        }
                        if (type === CellType.CLINIC) {
                            healthChange += 2;
                            w.consecutiveWorkDays = 0;
                        } else {
                            w.consecutiveWorkDays = (w.consecutiveWorkDays || 0) + 1;
                        }
                    }
                }
            }
        } else {
            w.consecutiveWorkDays = 0;
        }

        if (isOutdoors && isBadWeather) healthChange -= 5;
        if (w.satiety <= 0) healthChange -= 10;

        w.health = Math.min(w.maxHealth || 100, Math.max(0, (w.health || 100) + healthChange));

        if (w.health <= 0 && w.status !== 'HOSPITALIZED') {
            w.status = 'HOSPITALIZED';
            diary += "身体彻底垮了，被送进了急救室。";
            structuredLogs.push({ message: `警告: ${w.name} 病倒了！需送往医疗站。`, severity: 'critical', workerId: w.id });
        } else if (w.health < 30 && w.status === 'ACTIVE') {
            w.status = 'SICK';
            diary += "感觉很不舒服，干活没力气。";
            structuredLogs.push({ message: `提醒: ${w.name} 身体虚弱，建议休息。`, severity: 'warning', workerId: w.id });
        }

        // --- 2. MOOD DECAY ---
        let moodChange = 0;
        if ((w.consecutiveWorkDays || 0) > 7) {
            moodChange -= 20;
            diary += "连轴转了这么久，我想我会疯掉。";
            if ((w.consecutiveWorkDays || 0) === 8) {
                structuredLogs.push({ message: `警告: ${w.name} 已连续工作 8 天，心情极差！`, severity: 'warning', workerId: w.id });
            }
        } else if (!w.assignedCellId) {
            moodChange += 2;
        }

        // --- 3. CONSUMPTION ---
        const consumption = calculateConsumption(w.traits || []);
        w.satiety -= consumption;
        
        if (w.satiety < HUNGER_THRESHOLD) {
            let chosenFood: ItemType | null = null;
            if (w.favoriteFood && (newResources.inventory[w.favoriteFood] || 0) > 0 && newResources.foodAllowList[w.favoriteFood] !== false) {
                 chosenFood = w.favoriteFood;
            }
            if (!chosenFood) {
                for (const food of cheapFoodList) {
                    if ((newResources.inventory[food] || 0) > 0 && newResources.foodAllowList[food] !== false) {
                        chosenFood = food;
                        break;
                    }
                }
            }
            if (!chosenFood && w.satiety < CRITICAL_HUNGER) {
                for (const food of cheapFoodList) {
                    if ((newResources.inventory[food] || 0) > 0) {
                        chosenFood = food;
                        diary += "饿得受不了了，偷吃了仓库里的东西。";
                        break;
                    }
                }
            }

            if (chosenFood) {
                newResources.inventory[chosenFood] = (newResources.inventory[chosenFood] || 0) - 1;
                if (newResources.inventory[chosenFood] === 0) delete newResources.inventory[chosenFood];
                newResources.storageUsed -= 1;
                const nutrition = ITEMS[chosenFood].nutrition || 1;
                w.satiety = Math.min(w.maxSatiety, w.satiety + nutrition);
                w.starvationDays = 0;
                if (chosenFood === w.favoriteFood) {
                    diary = `吃到了最爱的 ${ITEMS[chosenFood].name}，心情大好！`;
                    moodChange += 10;
                } else {
                    diary = `吃了 ${ITEMS[chosenFood].name}。`;
                }
            } else {
                diary = "找不到吃的，肚子好饿...";
            }
        }

        if (w.satiety <= 0) {
            w.satiety = 0;
            w.starvationDays += 1;
            newResources.satisfaction = Math.max(0, newResources.satisfaction - 10);
            diary = `已经饿了 ${w.starvationDays} 天了。`;
            starvationCount++;
        }

        w.mood = Math.min(100, Math.max(0, (w.mood || 50) + moodChange));

        if (!diary) {
            if (w.assignedCellId) diary = "又是辛勤工作的一天。";
            else diary = "今天休息。";
        }
        w.diaryHistory = [{ day, content: diary }, ...w.diaryHistory].slice(0, 10); 
        return w;
    });

    if (starvationCount > 0) {
        structuredLogs.push({ message: `严重: ${starvationCount} 名员工正处于饥饿状态！`, severity: 'critical' });
    }

    return { updatedWorkers, newResources, structuredLogs };
};
