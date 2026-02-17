
import { WorkerData, ResourceState, CellData, CellType, ItemType, WeatherType, LogEntry, EnvironmentState, BuildingCategory, BiomeType, StatLog, SeasonType } from '../../types';
import { ITEMS } from '../../data/items';
import { BUILDINGS } from '../../data/gameData';
import { TRAITS, PERSONALITY_DEFS } from '../../data/traits';
import { calculateConsumption, HUNGER_THRESHOLD, CRITICAL_HUNGER, calculateWorkerSalary } from './utils';
import { calculateTemperature } from '../environmentSystem';

export interface StructuredLog {
    message: string;
    severity: LogEntry['severity'];
    workerId?: string;
    cellId?: string;
}

export const processWorkerConsumption = (resources: ResourceState, workers: WorkerData[], day: number, environment?: EnvironmentState, grid?: CellData[][]): { updatedWorkers: WorkerData[], newResources: ResourceState, structuredLogs: StructuredLog[] } => {
    let newResources = { ...resources, inventory: {...resources.inventory} };
    const structuredLogs: StructuredLog[] = [];
    let updatedWorkers = [...workers];
    let starvationCount = 0;
    
    // 准备食物列表用于自动搜索
    const allFood = Object.keys(newResources.inventory).filter(key => {
        const item = ITEMS[key as ItemType];
        return (item.category === 'FOOD' || item.category === 'CROP' || item.category === 'PRODUCT') && (item.nutrition || 0) > 0;
    }) as ItemType[];
    const cheapFoodList = [...allFood].sort((a, b) => ITEMS[a].sellPrice - ITEMS[b].sellPrice);

    // 检查天气
    const isBadWeather = environment?.currentWeather === WeatherType.RAIN || 
                       environment?.currentWeather === WeatherType.DROUGHT || 
                       environment?.currentWeather === WeatherType.SNOW;
    
    // Calculate Environment Temp with modifier
    const currentTemp = environment ? calculateTemperature(environment.currentSeason, environment.currentWeather, environment.weatherTempModifier) : 20;

    // Helper: Count coworkers in same building
    const getCoworkerCount = (cellId: string | null) => {
        if (!cellId) return 0;
        return workers.filter(w => w.assignedCellId === cellId).length;
    };

    updatedWorkers = updatedWorkers.map(worker => {
        let w = { ...worker };
        const dailyLogs: StatLog[] = []; // Collect changes for this tick
        
        let diaryEntries: string[] = [];
        let healthChange = 0;
        let moodChange = 0;
        let workDone = false;
        let isOutdoors = false;
        let buildingName = "岗位";
        let localEffectiveTemp = currentTemp; // Default to ambient
        
        // NEW: Increment Tenure
        w.daysEmployed = (w.daysEmployed || 0) + 1;

        const pDef = PERSONALITY_DEFS[w.personality];

        // --- 0. Salary Check (Handled in growthSystem but impacts worker here) ---
        if (w.status === 'UNPAID') {
             // Logic handled elsewhere
        }

        // --- 1. 岗位逻辑与环境检查 (对应截图1) ---
        if (w.assignedCellId && grid) {
            // Find cell
            let cell: CellData | undefined;
            for (const row of grid) {
                const c = row.find(ce => ce.id === w.assignedCellId);
                if (c) { cell = c; break; }
            }

            if (cell) {
                const type = cell.type;
                const bDef = BUILDINGS[type];
                buildingName = bDef?.name || "岗位";
                
                // Use pre-calculated temp from growthSystem (includes heating)
                if (cell.temperature !== undefined) {
                    localEffectiveTemp = cell.temperature;
                }

                // 判断是否在户外
                if (type === CellType.FARM || type === CellType.CONSTRUCTION || type === CellType.EMPTY) {
                    isOutdoors = true;
                }

                // 医疗站特殊恢复
                if (type === CellType.CLINIC) {
                    healthChange += 2;
                    dailyLogs.push({ day, type: 'HEALTH', change: 2, reason: '医疗站休息' });
                    w.consecutiveWorkDays = 0; // 在医疗站休息不计入连续工作
                    diaryEntries.push("在医疗站休息了一整天，身体恢复了一些。");
                } else {
                    // 正常岗位：增加连续工作计数
                    w.consecutiveWorkDays = (w.consecutiveWorkDays || 0) + 1;
                    workDone = true;
                }

                // --- PERSONALITY: INDOOR / OUTDOOR ---
                if (w.personality === 'INDOOR') {
                    if (!isOutdoors) {
                        moodChange += 2; 
                    } else {
                        moodChange -= 10; 
                        dailyLogs.push({ day, type: 'MOOD', change: -10, reason: '讨厌户外 (宅属性)' });
                        diaryEntries.push("外面太阳太大了，我想回屋里。");
                    }
                }
                if (w.personality === 'OUTDOOR') {
                    if (isOutdoors) {
                        moodChange += 2;
                    } else {
                        moodChange -= 10;
                        dailyLogs.push({ day, type: 'MOOD', change: -10, reason: '讨厌室内 (户外属性)' });
                        diaryEntries.push("在屋里憋得慌，想出去透透气。");
                    }
                }

                // --- PERSONALITY: ENVIRONMENT PREF ---
                if (pDef?.behaviorFlags?.environmentPref) {
                    const pref = pDef.behaviorFlags.environmentPref;
                    let satisfied = false;
                    
                    if (pref === 'TECH' && (bDef?.category === BuildingCategory.INDUSTRY || bDef?.category === BuildingCategory.RESOURCE)) {
                        satisfied = true;
                    }
                    if (pref === 'NATURE' && (bDef?.category === BuildingCategory.FOOD || cell.biome === BiomeType.FOREST)) {
                        satisfied = true;
                    }

                    if (satisfied) {
                        moodChange += 5;
                        diaryEntries.push("我很喜欢这里的工作环境。");
                    } else if (pref === 'CLEAN' && (cell.manureCount || 0) > 0) {
                        moodChange -= 10;
                        dailyLogs.push({ day, type: 'MOOD', change: -10, reason: '环境脏乱 (洁癖)' });
                        diaryEntries.push("这里太脏了！我要疯了！");
                    }
                }

                // --- PERSONALITY: SOCIAL NEED ---
                const coworkers = getCoworkerCount(w.assignedCellId);
                if (pDef?.behaviorFlags?.socialNeed === 'NONE') {
                    // GEEK / LONER / GRINDER / TIMID
                    if (coworkers > 1) {
                        moodChange -= 5;
                        dailyLogs.push({ day, type: 'MOOD', change: -5, reason: '人太多 (社恐)' });
                    } else {
                        moodChange += 2; 
                    }
                } else if (pDef?.behaviorFlags?.socialNeed === 'HIGH') {
                    // EXTROVERT / VISIONARY
                    if (coworkers > 1) {
                        moodChange += 5;
                        diaryEntries.push("和同事们一起工作真开心！");
                    } else {
                        moodChange -= 2; // Lonely
                    }
                }
                
                // Trait Effects on Social (Explicit Traits)
                w.traits.forEach(tid => {
                    if (tid === 'EXTROVERT' && coworkers > 1) {
                         moodChange += 5;
                         dailyLogs.push({ day, type: 'MOOD', change: 5, reason: '社牛属性' });
                    }
                    if (tid === 'LONER' && coworkers === 1) {
                         moodChange += 5;
                         dailyLogs.push({ day, type: 'MOOD', change: 5, reason: '独狼属性' });
                    }
                });

            }
        } else {
            w.consecutiveWorkDays = 0;
            // If idle/homeless/wandering, use ambient
            localEffectiveTemp = currentTemp;
        }

        // --- 2. 生存逻辑 (Temperature Check) ---
        // Calculate total warmth from equipment
        let totalWarmth = 0;
        const equip = w.rpg?.equipment;
        if (equip) {
            Object.values(equip).forEach(item => {
                if (item && item.warmth) totalWarmth += item.warmth;
            });
        }
        
        // Effective Temp = Cell Temp + Equipment Warmth
        // NOTE: Cell Temp already includes Ambient + Terrain + Heating/Shelter
        const finalBodyTemp = localEffectiveTemp + totalWarmth;

        if (finalBodyTemp < 0) {
            const damage = Math.ceil(Math.abs(finalBodyTemp) * 0.5); // Damage scales with coldness
            healthChange -= damage;
            moodChange -= 5;
            
            dailyLogs.push({ day, type: 'HEALTH', change: -damage, reason: `低温冻伤 (${finalBodyTemp}°C)` });
            dailyLogs.push({ day, type: 'MOOD', change: -5, reason: '寒冷' });
            diaryEntries.push("太冷了...感觉手指都不听使唤了。");
            
            // Chance to get SICK directly
            if (Math.random() < 0.1 && w.status === 'ACTIVE') {
                w.status = 'SICK';
                structuredLogs.push({ message: `${w.name} 因受冻生病了。`, severity: 'warning', workerId: w.id });
            }
        }

        // --- 3. 生成工作日记 (对应截图2) ---
        if (workDone) {
            const mood = w.mood || 50;
            if (mood > 80) diaryEntries.push(`今天在${buildingName}干劲十足！工作效率很高。`);
            else if (mood < 30) diaryEntries.push(`在${buildingName}磨洋工...这种日子什么时候是个头？`);
            else diaryEntries.push(`在${buildingName}完成了日常工作。`);
        } else if (!w.assignedCellId) {
            diaryEntries.push("今天没有排班，在农场里闲逛。");
        }

        // 环境惩罚
        if (isOutdoors && isBadWeather) {
            healthChange -= 5;
            dailyLogs.push({ day, type: 'HEALTH', change: -5, reason: '恶劣天气工作' });
            diaryEntries.push("该死的天气，淋得浑身湿透。");
        }

        // --- 4. 进食逻辑 (对应截图4) ---
        let consumption = calculateConsumption(w.traits || []);
        
        // TRAIT: PHOTOSYNTH
        if (w.traits.includes('PHOTOSYNTH') && environment?.currentWeather === WeatherType.SUNNY) {
            consumption *= 0.5;
            diaryEntries.push("晒了太阳，感觉不是很饿。");
        }
        
        // Cold increases hunger (Body burning calories to stay warm)
        if (finalBodyTemp < 5) {
             consumption *= 1.5;
        }

        w.satiety -= consumption;
        
        if (w.satiety < HUNGER_THRESHOLD) {
            let chosenFood: ItemType | null = null;
            
            // 优先最爱食物
            if (w.favoriteFood && (newResources.inventory[w.favoriteFood] || 0) > 0 && newResources.foodAllowList[w.favoriteFood] !== false) {
                 chosenFood = w.favoriteFood;
            }
            
            // 否则搜索便宜食物 (对应截图4的循环)
            if (!chosenFood) {
                for (const food of cheapFoodList) {
                    if ((newResources.inventory[food] || 0) > 0 && newResources.foodAllowList[food] !== false) {
                        chosenFood = food;
                        break;
                    }
                }
            }

            if (chosenFood) {
                newResources.inventory[chosenFood] = (newResources.inventory[chosenFood] || 0) - 1;
                newResources.storageUsed -= 1;
                const nutrition = ITEMS[chosenFood].nutrition || 1;
                w.satiety = Math.min(w.maxSatiety, w.satiety + nutrition);
                w.starvationDays = 0;
                
                dailyLogs.push({ day, type: 'SATIETY', change: nutrition, reason: `进食 ${ITEMS[chosenFood].name}` });

                // NARRATIVE TRACKING: Tasted Foods (For GOURMET Goal)
                if (w.narrative) {
                     if (!w.narrative.tastedFoods.includes(chosenFood)) {
                         w.narrative.tastedFoods.push(chosenFood);
                     }
                }

                if (chosenFood === w.favoriteFood) {
                    diaryEntries.push(`晚饭吃到了最爱的 ${ITEMS[chosenFood].name}，太幸福了！`);
                    moodChange += 10;
                    dailyLogs.push({ day, type: 'MOOD', change: 10, reason: '最爱食物' });
                } else {
                    diaryEntries.push(`晚饭吃了 ${ITEMS[chosenFood].name}。`);
                }
                
                // PERSONALITY: GOURMET
                if (w.personality === 'GOURMET') {
                    moodChange += 5; 
                    dailyLogs.push({ day, type: 'MOOD', change: 5, reason: '美食家属性' });
                }

            } else {
                diaryEntries.push("食堂没饭了，肚子空空如也...");
            }
        }

        // 饥饿惩罚 (对应截图2和5)
        if (w.satiety <= 0) {
            w.satiety = 0;
            w.starvationDays += 1;
            healthChange -= 10;
            dailyLogs.push({ day, type: 'HEALTH', change: -10, reason: '极度饥饿' });
            dailyLogs.push({ day, type: 'MOOD', change: -10, reason: '饥饿难忍' });
            moodChange -= 10;

            starvationCount++;
            newResources.satisfaction = Math.max(0, newResources.satisfaction - 10); // 全局满意度惩罚
            diaryEntries.push(`饿得头晕眼花，根本没力气干活。已经饿了 ${w.starvationDays} 天了。`);
        }

        // --- 5. 体力恢复与状态更新 (对应截图3) ---
        let recoveryPct = 0.2; 
        let hasHome = false;
        if (w.homeCellId && grid) {
            for(const row of grid) {
                const home = row.find(c => c.id === w.homeCellId);
                if (home && home.type === CellType.HOUSE) {
                    hasHome = true;
                    recoveryPct = 0.4 + (home.level * 0.2); 
                    break;
                }
            }
        }

        let recoveryAmount = Math.ceil(w.maxStamina * recoveryPct);
        
        // PERSONALITY: CAFFEINE
        if (w.personality === 'CAFFEINE') {
            recoveryAmount += 15; 
            dailyLogs.push({ day, type: 'STAMINA', change: 15, reason: '咖啡因属性' });
            diaryEntries.push("咖啡因让我恢复得更快。");
        }

        w.stamina = Math.min(w.maxStamina, w.stamina + recoveryAmount);
        
        if (!hasHome) {
            moodChange -= 10;
            dailyLogs.push({ day, type: 'MOOD', change: -10, reason: '无家可归' });
            diaryEntries.push("昨晚睡在泥地里，浑身酸痛，体力恢复很慢。");
        } else {
            diaryEntries.push("在舒适的家里睡了一觉，感觉不错。");
        }

        // 过劳减益
        if ((w.consecutiveWorkDays || 0) > 7) {
            if (!pDef?.behaviorFlags?.workaholic) { // Workaholics don't mind overwork
                moodChange -= 20;
                dailyLogs.push({ day, type: 'MOOD', change: -20, reason: '长期过劳' });
                diaryEntries.push("连轴转了这么久，老板是把我们当机器用吗？");
            } else {
                diaryEntries.push("工作使我快乐！");
                moodChange += 2;
                dailyLogs.push({ day, type: 'MOOD', change: 2, reason: '工作狂属性' });
            }
            
            if (w.consecutiveWorkDays === 8 && !pDef?.behaviorFlags?.workaholic) {
                structuredLogs.push({ message: `警告: ${w.name} 已连续工作 8 天，心情极差！`, severity: 'warning', workerId: w.id });
            }
        } else if (!w.assignedCellId) {
            moodChange += 2;
            dailyLogs.push({ day, type: 'MOOD', change: 2, reason: '带薪休假' });
        }

        // 应用数值变化
        w.health = Math.min(w.maxHealth || 100, Math.max(0, (w.health || 100) + healthChange));
        w.mood = Math.min(100, Math.max(0, (w.mood || 50) + moodChange));

        // 状态转换 (对应截图3)
        if (w.health <= 0 && w.status !== 'HOSPITALIZED') {
            w.status = 'HOSPITALIZED';
            dailyLogs.push({ day, type: 'HEALTH', change: 0, reason: '状态恶化: 重病' });
            diaryEntries.push("身体彻底崩溃了，被送进了急救室。");
            structuredLogs.push({ message: `紧急: ${w.name} 病倒了！需送往医疗站。`, severity: 'critical', workerId: w.id });
        } else if (w.health < 30 && w.status === 'ACTIVE') {
            w.status = 'SICK';
            dailyLogs.push({ day, type: 'HEALTH', change: 0, reason: '状态恶化: 虚弱' });
            diaryEntries.push("感觉很不舒服，想请假。");
            structuredLogs.push({ message: `提醒: ${w.name} 身体虚弱，建议休息。`, severity: 'warning', workerId: w.id });
        } else if (w.health >= 50 && w.status === 'HOSPITALIZED') {
            w.status = 'ACTIVE';
            dailyLogs.push({ day, type: 'HEALTH', change: 0, reason: '康复出院' });
        }

        const finalDiary = diaryEntries.join(" ");
        w.diaryHistory = [{ day, content: finalDiary }, ...w.diaryHistory].slice(0, 10); 
        
        // Push Logs (Prepend to keep newest first)
        w.statHistory = [...dailyLogs, ...(w.statHistory || [])].slice(0, 50);

        return w;
    });

    if (starvationCount > 0) {
        structuredLogs.push({ message: `严重: ${starvationCount} 名员工正处于饥饿状态！`, severity: 'critical' });
    }

    return { updatedWorkers, newResources, structuredLogs };
};
