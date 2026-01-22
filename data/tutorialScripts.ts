
import { ToolType, ItemType, CellType } from '../types';

export interface TutorialStep {
    id: string;
    text: string;
    targetId?: string | ((state: any) => string); // Enhanced to support function
    maskType?: 'CIRCLE' | 'RECT';
    trigger?: 'CLICK' | 'NEXT_DAY' | 'AUTO'; 
    waitForState?: (state: any) => boolean; 
    onStart?: (state: any, setState: any) => void;
}

export const TUTORIAL_SCRIPTS: Record<string, TutorialStep[]> = {
    'FARMING': [
        {
            id: 'intro',
            text: "你好，实习生！我是你的入职导师。这是你的农场基地（位于中央）。首先，我们需要一块能种地的【农田】。",
            trigger: 'CLICK',
            targetId: 'cell-E5' // 4,4
        },
        {
            id: 'select_build_tool',
            text: "点击下方的【建造】工具 (快捷键 7)。",
            targetId: `tool-btn-${ToolType.BUILD}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.BUILD
        },
        {
            id: 'open_build_tab',
            text: "点击顶部的【建设】标签页，打开建筑列表。",
            targetId: 'ribbon-tab-build',
            trigger: 'CLICK',
        },
        {
            id: 'select_farm_building',
            text: "在列表中选择【农田】设施。",
            targetId: `ribbon-btn-${CellType.FARM}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedBuilding === CellType.FARM
        },
        {
            id: 'place_farm',
            text: "很好，现在把农田建在基地旁边的空地上 (例如这里)。",
            targetId: 'cell-C5', // 2,4
            trigger: 'CLICK',
            waitForState: (s) => s.grid[4][2]?.type === CellType.FARM
        },
        {
            id: 'select_hoe',
            text: "有了地，还得松土才能播种。点击【耕地】工具 (HOE)，或者直接按键盘数字 '2'。",
            targetId: `tool-btn-${ToolType.HOE}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.HOE
        },
        {
            id: 'do_hoe',
            text: "对准刚才建造的【农田】点击鼠标左键进行耕作！(只有在农田设施上才能耕作，空地是不行的哦)",
            targetId: 'cell-C5', 
            trigger: 'CLICK',
            waitForState: (s) => s.grid[4][2]?.soilState === 'TILLED'
        },
        {
            id: 'select_seed',
            text: "土壤很松软。公司给你批了一些【小麦种子】，在工具栏里点击选中它 (或按数字键 4)。",
            targetId: `tool-btn-${ItemType.WHEAT_SEED}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedSeed === ItemType.WHEAT_SEED && s.selectedTool === ToolType.SEED
        },
        {
            id: 'plant',
            text: "把种子撒进去。别撒到外面去了！",
            targetId: 'cell-C5',
            trigger: 'CLICK',
            waitForState: (s) => s.grid[4][2]?.item === ItemType.WHEAT
        },
        
        // --- NEW: WELL CONSTRUCTION & GATHERING ---
        {
            id: 'build_well_select_tool',
            text: "干得好！但没有水可不行。我们建个【水井】。再次选择【建造】工具 (快捷键 7)。",
            targetId: `tool-btn-${ToolType.BUILD}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.BUILD
        },
        {
            id: 'build_well_select_tab',
            text: "这次我们不需要农田。点击【建设】标签页查看其它分类。",
            targetId: 'ribbon-tab-build',
            trigger: 'CLICK',
        },
        {
            id: 'build_well_select_item',
            text: "找到【资源】类别的【水井】并选中它。",
            targetId: `ribbon-btn-${CellType.WELL}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedBuilding === CellType.WELL
        },
        {
            id: 'build_well_place',
            text: "把它建在农田旁边，方便取水。",
            targetId: 'cell-D5', // 3,4
            trigger: 'CLICK',
            waitForState: (s) => s.grid[4][3]?.type === CellType.WELL
        },
        {
            id: 'select_gather',
            text: "水井建好了！现在选择【采集】工具 (GATHER，快捷键 6)。",
            targetId: `tool-btn-${ToolType.GATHER}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.GATHER
        },
        {
            id: 'do_gather',
            text: "点击水井，打点水上来！(每次点击消耗体力获取淡水)",
            targetId: 'cell-D5',
            trigger: 'CLICK',
            waitForState: (s) => (s.resources.inventory[ItemType.WATER] || 0) > 0
        },
        // ------------------------------------------

        {
            id: 'select_water',
            text: "有了水资源，就可以浇地了。选中【水壶】工具 (快捷键 3)。",
            targetId: `tool-btn-${ToolType.WATER}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.WATER
        },
        {
            id: 'water',
            text: "这就对了，浇透它！",
            targetId: 'cell-C5',
            trigger: 'CLICK',
            waitForState: (s) => s.grid[4][2]?.isWatered
        },
        {
            id: 'grow_magic',
            text: "在此教程中，我使用了【时间加速魔法】...看，它长大了！",
            trigger: 'AUTO',
            targetId: 'cell-C5',
            onStart: (s, set) => {
                set((prev: any) => {
                    const newGrid = prev.grid.map((row: any) => row.map((c: any) => ({...c})));
                    if(newGrid[4][2]) {
                        newGrid[4][2].growth = 100;
                        newGrid[4][2].readyToHarvest = true;
                    }
                    return { ...prev, grid: newGrid };
                });
            }
        },
        {
            id: 'select_harvest',
            text: "就是现在！拿起【镰刀】，享受丰收的喜悦吧！(快捷键 5)",
            targetId: `tool-btn-${ToolType.HARVEST}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.HARVEST
        },
        {
            id: 'harvest',
            text: "收割它！",
            targetId: 'cell-C5',
            trigger: 'CLICK',
            waitForState: (s) => !s.grid[4][2]?.item // Item gone after harvest
        },
        {
            id: 'done',
            text: "干得漂亮！你已经掌握了生存的本领。点击这里完成本课。",
            trigger: 'CLICK'
        }
    ],
    'RANCHING': [
        {
            id: 'intro',
            text: "光吃素可不行。我们要搞点肉食。这节课学习养殖。",
            trigger: 'CLICK',
            targetId: 'cell-E5'
        },
        {
            id: 'select_build',
            text: "先建个【畜棚】给小动物住。点击建造工具 (快捷键 7)。",
            targetId: `tool-btn-${ToolType.BUILD}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.BUILD
        },
        {
            id: 'open_build_tab',
            text: "点击顶部的【建设】标签页，查看建筑。",
            targetId: 'ribbon-tab-build',
            trigger: 'CLICK'
        },
        {
            id: 'select_barn',
            text: "在列表中选择【畜棚】。",
            targetId: `ribbon-btn-${CellType.BARN}`, 
            trigger: 'CLICK',
            waitForState: (s) => s.selectedBuilding === CellType.BARN
        },
        {
            id: 'place_barn',
            text: "把它建在空地上。",
            targetId: 'cell-C6', // 2,5
            trigger: 'CLICK',
            waitForState: (s) => s.grid[5][2]?.type === CellType.BARN
        },
        {
            id: 'select_chicken',
            text: "这是公司分配的【小鸡007号】。在工具栏选中它 (快捷键 3)。",
            targetId: `tool-btn-${ItemType.CHICKEN}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedSeed === ItemType.CHICKEN
        },
        {
            id: 'place_chicken',
            text: "把它放进畜棚里。",
            targetId: 'cell-C6',
            trigger: 'CLICK',
            waitForState: (s) => s.grid[5][2]?.item === ItemType.CHICKEN
        },
        
        // --- NEW: RESET CURSOR & INTERACTION SETUP ---
        {
            id: 'reset_cursor',
            text: "很好！为了防止误操作，我们要先把手里的鸡放下。系统已自动切换回【选择指针】。",
            targetId: `tool-btn-${ToolType.CURSOR}`,
            trigger: 'AUTO',
            onStart: (s, set) => {
                set((prev: any) => ({ ...prev, selectedTool: ToolType.CURSOR, selectedSeed: null }));
            }
        },
        {
            id: 'inspect',
            text: "现在点击畜棚，查看这只鸡的状态。",
            targetId: 'cell-C6',
            trigger: 'CLICK',
            waitForState: (s) => s.selectedCells.length > 0 && s.selectedCells[s.selectedCells.length-1].x === 2 && s.selectedCells[s.selectedCells.length-1].y === 5
        },
        {
            id: 'select_feed',
            text: "它饿扁了！选中【喂食】工具 (快捷键 4)。",
            targetId: `tool-btn-${ToolType.FEED}`,
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.FEED
        },
        {
            id: 'feed',
            text: "给它点吃的。这能提升心情和成长速度。",
            targetId: 'cell-C6',
            trigger: 'CLICK',
            waitForState: (s) => s.grid[5][2]?.troughAmount > 0
        },
        
        // --- NEW: TEACH CONFIG TOOLBAR ---
        {
            id: 'intro_interaction',
            text: "除了吃，动物也需要关爱。我们需要使用【互动 (抚摸)】工具，但它不在快捷栏上。",
            trigger: 'CLICK',
            targetId: 'cell-E5' // Center
        },
        {
            id: 'open_slot_config',
            text: "点击下方快捷栏的第 8 个空白格子 (或者右键任何格子)，打开配置面板。",
            targetId: 'hotbar-slot-7',
            trigger: 'CLICK',
            // Wait for user to open the selector (which sets editingSlot !== null in component, tricky to check in global state. We rely on Click)
        },
        {
            id: 'select_interact_tool',
            text: "在弹出的面板中，选择粉红色的【互动】手套。",
            targetId: 'selector-btn-INTERACT',
            trigger: 'CLICK',
            // Rely on click
        },
        {
            id: 'use_interact',
            text: "现在，选中你刚配置好的【互动】工具。",
            targetId: 'hotbar-slot-7', // Assuming they put it there
            trigger: 'CLICK',
            waitForState: (s) => s.selectedTool === ToolType.INTERACT
        },
        {
            id: 'do_interact',
            text: "对着鸡使用互动技能，给它一点关爱！",
            targetId: 'cell-C6',
            trigger: 'CLICK',
            waitForState: (s) => s.grid[5][2]?.interactedToday
        },
        // ------------------------------

        {
            id: 'done',
            text: "很好！照顾好它，它会下蛋的。如果它不听话...你知道该怎么做（宰杀）。课程结束！",
            trigger: 'CLICK'
        }
    ],
    'HR': [
        // --- 1. INTRO & TAVERN SETUP ---
        {
            id: 'intro',
            text: "看看你那红色的体力条，再这样亲自干活就要过劳了。真正的农场主懂得利用‘杠杆’——也就是别人的劳动力。",
            trigger: 'CLICK',
            targetId: 'stats-stamina'
        },
        {
            id: 'magic_tavern',
            text: "我已在基地旁为你建好了【酒馆】。记住：酒馆每 7 天刷新一次简历。现在，点击它看看有没有‘牛马’...啊不，人才。",
            trigger: 'AUTO',
            targetId: 'cell-D5', // 3,4
            onStart: (s, set) => {
                set((prev: any) => {
                    const newGrid = prev.grid.map((row: any) => row.map((c: any) => ({...c})));
                    // Use (3,4) D5 next to Camp (4,4)
                    newGrid[4][3] = { ...newGrid[4][3], type: CellType.TAVERN, ownerId: prev.playerId, visibility: 'VISIBLE' };
                    return { ...prev, grid: newGrid };
                });
            }
        },
        {
            id: 'open_tavern',
            text: "点击酒馆查看候选人。",
            targetId: 'cell-D5',
            trigger: 'CLICK',
            waitForState: (s) => s.selectedCells.length > 0 && s.selectedCells[s.selectedCells.length-1].x === 3 && s.selectedCells[s.selectedCells.length-1].y === 4
        },
        
        // --- 2. HIRING & ASSIGNMENT ---
        {
            id: 'hire',
            text: "这里有一位叫【阿强】的求职者。只要 100 金币，他就能为你 24 小时待命。点击【雇佣】按钮！",
            targetId: 'sidebar-hire-btn-0', 
            trigger: 'CLICK',
            // Delay check slightly to prevent instant skip if state updates too fast
            waitForState: (s) => s.workers.length > 0
        },
        {
            id: 'select_job',
            text: "阿强入职了，但他现在处于‘带薪发呆’状态。我们需要给他指派工作。点击那块【农田】。",
            targetId: 'cell-C5', // 2,4 (Pre-built)
            trigger: 'CLICK',
            onStart: (s, set) => {
                // Ensure field is empty BEFORE we ask to assign, to prevent instant auto-skip if user clicked it before
                set((prev: any) => {
                    const newGrid = prev.grid.map((row: any) => row.map((c: any) => ({...c})));
                    // Explicitly clear worker if any exists
                    if (newGrid[4][2].workerId) {
                        const oldId = newGrid[4][2].workerId;
                        newGrid[4][2].workerId = null;
                        const newWorkers = prev.workers.map((w: any) => w.id === oldId ? {...w, assignedCellId: null} : w);
                        return { ...prev, grid: newGrid, workers: newWorkers };
                    }
                    return prev;
                });
            },
            waitForState: (s) => s.selectedCells.length > 0 && s.selectedCells[s.selectedCells.length-1].x === 2 && s.selectedCells[s.selectedCells.length-1].y === 4
        },
        {
            id: 'assign',
            text: "点击侧边栏的【分配空闲员工】。一旦分配，只要有种子和库存，他就会自动进行耕地、播种、浇水。",
            targetId: 'sidebar-assign-btn', 
            trigger: 'CLICK',
            // Fix: Use !! to force boolean conversion. 'undefined !== null' is true, which caused auto-skip.
            waitForState: (s) => !!s.grid[4][2]?.workerId
        },
        {
            id: 'automation_check',
            text: "看到地块左上角的蓝色小人图标了吗？那代表阿强正在负责这块地。点击这个地块确认你已学会。",
            targetId: 'cell-C5', // Require clicking the cell to proceed
            trigger: 'CLICK'
        },

        // --- 3. DEEP MANAGEMENT ---
        {
            id: 'switch_view',
            text: "但员工管理不仅是分配工作。他们会饿、会偷吃、会闹情绪。点击顶部的【员工管理】标签，进入老板驾驶舱。",
            targetId: 'ribbon-tab-STAFF',
            trigger: 'CLICK',
            // Fix: Check for VISIBILITY (offsetParent !== null), not just DOM existence, because React renders it hidden.
            waitForState: (s) => {
                const el = document.getElementById('staff-view-container');
                return el ? el.offsetParent !== null : false;
            }
        },
        {
            id: 'roster_intro',
            text: "欢迎来到监控室。左侧是你的员工名册。点击【阿强】，查看他的详细档案。",
            targetId: 'staff-list-item-0',
            trigger: 'CLICK',
            // Auto-select handles initial state, but explicit click is good reinforcement
        },
        {
            id: 'stats_check',
            text: "看右边的红条和蓝条。【饱食度】归零会饿死，【心情】太低会怠工。作为老板，你要时刻关注这些‘耗材’的损耗率。",
            targetId: 'staff-stats-panel',
            trigger: 'CLICK'
        },
        {
            id: 'policy_mode',
            text: "有些员工会偷吃昂贵的作物。点击下方的【配给政策】按钮，我们要制定规矩。",
            targetId: 'staff-mode-policy',
            trigger: 'CLICK'
        },
        {
            id: 'forbid_food',
            text: "【小麦】是重要的经济作物，不能让他生吃！点击列表中的小麦图标，将其设为禁止食用（变红）。",
            targetId: `staff-item-${ItemType.WHEAT}`,
            trigger: 'CLICK',
            waitForState: (s) => s.resources.foodAllowList[ItemType.WHEAT] === false
        },
        {
            id: 'feed_mode',
            text: "大棒之后要给胡萝卜。点击【投喂/治疗】切换模式，我们得手动给他补补身子。",
            targetId: 'staff-mode-feed',
            trigger: 'CLICK'
        },
        {
            id: 'do_feed',
            text: "选中【浆果】。这是廉价又好用的员工餐，点击它给阿强加餐！",
            targetId: `staff-item-${ItemType.BERRY}`,
            trigger: 'CLICK',
            // We rely on click, checking s.workers[0].satiety is tricky due to timing
        },
        {
            id: 'praise_intro',
            text: "除了食物，廉价的赞美也是维持忠诚度的手段。看到右上角的笑脸按钮了吗？",
            targetId: 'staff-praise-btn',
            trigger: 'CLICK'
        },
        {
            id: 'do_praise',
            text: "点击它，给阿强画个大饼（夸奖）。这能免费提升他的心情，性价比极高。",
            targetId: 'staff-praise-btn',
            trigger: 'CLICK'
        },
        {
            id: 'conclusion',
            text: "完美！你已经掌握了榨取...啊不，是‘高效管理’的精髓。现在去建立你的商业帝国吧！",
            trigger: 'CLICK'
        }
    ]
};
