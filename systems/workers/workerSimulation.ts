
import { WorkerData, ResourceState, CellData, CellType, ItemType, WeatherType, LogEntry } from '../../types';
import { ITEMS } from '../../data/items';
import { BUILDINGS } from '../../data/gameData';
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
        let diaryEntries: string[] = []; // Collect multiple entries for one day
        
        // --- 1. HEALTH DECAY & WORK LOGGING ---
        let healthChange = -0.5;
        let isOutdoors = false;
        let workDone = false;
        let buildingName = "";

        if (w.assignedCellId && grid) {
            for(const row of grid) {
                for(const c of row) {
                    if (c.id === w.assignedCellId) {
                        const type = c.type;
                        buildingName = BUILDINGS[type]?.name || "岗位";
                        
                        if (type === CellType.FARM || type === CellType.CONSTRUCTION || type === CellType.EMPTY || type === CellType.CAMP || type === CellType.FISHING_HUT) {
                            isOutdoors = true;
                        }
                        if (type === CellType.CLINIC) {
                            healthChange += 2;
                            w.consecutiveWorkDays = 0;
                            diaryEntries.push("在医疗站休息了一整天，身体恢复了一些。");
                        } else {
                            w.consecutiveWorkDays = (w.consecutiveWorkDays || 0) + 1;
                            workDone = true;
                        }
                    }
                }
            }
        } else {
            w.consecutiveWorkDays = 0;
        }

        // Generate Work Diary
        if (workDone) {
            const mood = w.mood || 50;
            if (mood > 80) diaryEntries.push(`今天在${buildingName}干劲十足！工作效率很高。`);
            else if (mood < 30) diaryEntries.push(`在${buildingName}磨洋工...这种日子什么时候是个头？`);
            else diaryEntries.push(`在${buildingName}完成了日常工作。`);
        } else if (!w.assignedCellId) {
            diaryEntries.push("今天没有排班，在农场里闲逛。");
        }

        if (isOutdoors && isBadWeather) {
            healthChange -= 5;
            diaryEntries.push("该死的天气，淋得浑身湿透。");
        }
        if (w.satiety <= 0) {
            healthChange -= 10;
            diaryEntries.push("饿得头晕眼花，根本没力气干活。");
        }

        w.health = Math.min(w.maxHealth || 100, Math.max(0, (w.health || 100) + healthChange));

        if (w.health <= 0 && w.status !== 'HOSPITALIZED') {
            w.status = 'HOSPITALIZED';
            diaryEntries.push("身体彻底垮了，被送进了急救室。");
            structuredLogs.push({ message: `警告: ${w.name} 病倒了！需送往医疗站。`, severity: 'critical', workerId: w.id });
        } else if (w.health < 30 && w.status === 'ACTIVE') {
            w.status = 'SICK';
            diaryEntries.push("感觉很不舒服，想请假。");
            structuredLogs.push({ message: `提醒: ${w.name} 身体虚弱，建议休息。`, severity: 'warning', workerId: w.id });
        }

        // --- 2. MOOD DECAY ---
        let moodChange = 0;
        if ((w.consecutiveWorkDays || 0) > 7) {
            moodChange -= 20;
            diaryEntries.push("连轴转了这么久，老板是把我们当机器用吗？");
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
                        diaryEntries.push("实在太饿了，偷吃了仓库里的存货。");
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
                    diaryEntries.push(`晚饭吃到了最爱的 ${ITEMS[chosenFood].name}，太幸福了！`);
                    moodChange += 10;
                } else {
                    diaryEntries.push(`晚饭吃了 ${ITEMS[chosenFood].name}。`);
                }
            } else {
                diaryEntries.push("食堂没饭了，肚子空空如也...");
            }
        }

        if (w.satiety <= 0) {
            w.satiety = 0;
            w.starvationDays += 1;
            newResources.satisfaction = Math.max(0, newResources.satisfaction - 10);
            diaryEntries.push(`已经饿了 ${w.starvationDays} 天了，我还能坚持多久？`);
            starvationCount++;
        }

        w.mood = Math.min(100, Math.max(0, (w.mood || 50) + moodChange));

        // Combine entries
        const finalDiary = diaryEntries.join(" ");
        w.diaryHistory = [{ day, content: finalDiary }, ...w.diaryHistory].slice(0, 10); 
        return w;
    });

    if (starvationCount > 0) {
        structuredLogs.push({ message: `严重: ${starvationCount} 名员工正处于饥饿状态！`, severity: 'critical' });
    }

    return { updatedWorkers, newResources, structuredLogs };
};
