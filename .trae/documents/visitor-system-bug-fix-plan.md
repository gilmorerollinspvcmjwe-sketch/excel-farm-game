# 游客系统Bug修复计划（修订版）

## 核心设计原则

**游客 = 未招募的员工**

游客和员工应该是完全相同的实体，使用相同的：
- 命名方式（姓氏+名字）
- 特质系统（getRandomTrait）
- 性格系统（getRandomPersonality）
- 薪资计算（calculateWorkerSalary）
- RPG属性（等级、属性点等）
- 简历和面试系统

游客只是处于"候选"状态的员工，存储在 `state.visitors` 中而非 `state.candidates`。

## 需要修复的7个Bug

### Bug 1: 游客系统未集成到主循环 [P0]
**位置**: `hooks/useGameLoop.ts`  
**修复**: 在 `runSimulation` 函数中，第10步（MERCHANT LIFECYCLE）之后添加游客系统调用

### Bug 2: 游客状态未在DayCycleResult中返回 [P0]
**位置**: `systems/simulation/growthSystem.ts`  
**修复**: 确保 `buildResult` 返回完整的游客状态

### Bug 3: 游客消费计算逻辑错误 - 重复累加 [P0]
**位置**: `visitorEconomy.ts`  
**修复**: 分离本次消费计算和累计消费记录

### Bug 4: 游客永远不会离开 [P0]
**位置**: `visitorAI.ts`  
**修复**: 重构游客离开处理逻辑

### Bug 5: 建筑容量检查不准确 [P1]
**位置**: `visitorAI.ts`  
**修复**: 改进容量计算逻辑

### Bug 6: 任务系统未与现有任务系统集成 [P1]
**位置**: `visitorQuests.ts`  
**修复**: 将游客任务合并到 `state.quests`

### Bug 7: 资金收入失衡 [P1]
**位置**: `visitorEconomy.ts` 和 `config/visitorConfig.ts`  
**修复**: 收入减少为1/10

## 重大重构：统一游客和员工生成逻辑

### 分析现有员工生成逻辑

从 `systems/workers/workerManager.ts` 的 `generateCandidates` 函数分析：

```typescript
// 员工生成使用以下系统：
1. 稀有度抽取 - TAVERN_RATES 根据酒馆等级
2. 命名 - BIO_DATA.surnames + BIO_DATA.male/female.single/double
3. 特质 - getRandomTrait() 从 data/traits.ts
4. 性格 - getRandomPersonality() 从 PERSONALITY_DEFS
5. RPG数据 - createInitialRPGData('NOVICE')
6. 薪资 - calculateWorkerSalary()
7. 简历 - WorkerProfile 包含 MBTI、生日等
8. 面试 - 可以生成面试脚本
```

### 重构方案

#### 1. 修改游客数据结构

**当前**: `VisitorData` 是独立接口  
**改为**: 游客就是 `WorkerData`，只是状态不同

```typescript
// type/visitor.ts - 重新定义
export type VisitorData = WorkerData & {
    // 游客特有字段
    currentLocation: string | null;
    satisfaction: number;
    moneySpent: number;
    stayDays: number;
    maxStayDays: number;
    isRecruitable: boolean;
    currentActivity: VisitorActivity;
    visitDate: number;
};
```

#### 2. 重构游客生成函数

**当前**: `generateSingleVisitor` 自定义生成逻辑  
**改为**: 复用 `generateCandidates` 的核心逻辑

```typescript
// systems/visitor/visitorGenerator.ts
export function generateDailyVisitors(
    state: GameState,
    currentDay: number
): VisitorGenerationResult {
    // 1. 计算区域吸引力（基础设施、美观度）
    const attraction = calculateAttraction(state);
    const visitorCount = calculateVisitorCount(attraction);
    
    // 2. 复用员工生成逻辑
    const visitors: VisitorData[] = [];
    for (let i = 0; i < visitorCount; i++) {
        // 使用员工生成逻辑，但添加游客特有字段
        const baseWorker = generateVisitorAsWorker(currentDay);
        const visitor: VisitorData = {
            ...baseWorker,
            // 游客特有字段
            currentLocation: null,
            satisfaction: 50,
            moneySpent: 0,
            stayDays: 0,
            maxStayDays: generateStayDays(baseWorker.rarity),
            isRecruitable: false,
            currentActivity: 'ARRIVING',
            visitDate: currentDay
        };
        visitors.push(visitor);
    }
    
    return { visitors, logs };
}

// 复用员工生成逻辑
function generateVisitorAsWorker(day: number): WorkerData {
    // 直接复用 workerManager.ts 中的生成逻辑
    // 1. 抽取稀有度（使用固定概率，不依赖酒馆等级）
    const rarity = rollVisitorRarity();
    
    // 2. 生成基础信息（复用BIO_DATA）
    const gender = Math.random() > 0.5 ? '男' : '女';
    const name = generateWorkerName(gender); // 复用现有函数
    
    // 3. 生成特质（复用getRandomTrait）
    const traits = generateWorkerTraits(rarity);
    
    // 4. 生成性格（复用getRandomPersonality）
    const personality = getRandomPersonality();
    
    // 5. 生成RPG数据（复用createInitialRPGData）
    const rpg = createInitialRPGData('NOVICE');
    
    // 6. 生成简历（复用generateLocalProfile）
    const profile = generateLocalProfile(personality, traits, rpg);
    
    // 7. 计算薪资（复用calculateWorkerSalary）
    const tempWorker = { rpg, traits, personality } as WorkerData;
    const expectedSalary = calculateWorkerSalary(tempWorker);
    
    // 组装WorkerData
    return {
        id: `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name,
        gender,
        rarity,
        traits,
        personality,
        rpg,
        profile,
        // ... 其他必需字段
    };
}
```

#### 3. 重构招募系统

**当前**: `createTempWorkerFromVisitor` 创建临时WorkerData  
**改为**: 游客本身就是WorkerData，直接转换

```typescript
// systems/visitor/recruitmentGenerator.ts
export function convertVisitorToWorker(
    visitor: VisitorData,
    hiredDay: number
): WorkerData {
    // 游客本身就是WorkerData，只需更新状态字段
    return {
        ...visitor,
        id: `worker_${visitor.id}`, // 更新ID
        status: 'ACTIVE',
        daysEmployed: 0,
        diaryHistory: [{ day: hiredDay, content: "今天正式入职，成为农场的一员。" }],
        // 保留所有原有属性：特质、性格、RPG数据、简历等
    };
}
```

#### 4. 简历和面试系统

游客应该具备完整的简历和面试能力：

```typescript
// 游客生成时创建简历
const visitor: VisitorData = {
    ...baseWorker,
    profile: {
        mbti: generateMBTI(personality),
        resume: generateWorkerResume(baseWorker), // 复用现有简历生成
        interviewScript: null // 面试时生成
    }
};

// 招募时可以进行面试
export function generateVisitorInterview(
    visitor: VisitorData,
    state: GameState
): Promise<{ speaker: string, text: string }[]> {
    // 复用现有的 generateInterviewScript
    return generateInterviewScript(visitor, state);
}
```

## 资金平衡调整

### 调整方案
1. **消费倍率**: 所有消费计算结果 × 0.1
2. **建筑基础价格**:
   - 简易旅馆: 50G → 5G
   - 舒适旅馆: 100G → 10G
   - 豪华旅馆: 200G → 20G
   - 餐厅: 30G → 3G
   - 小吃摊: 10G → 1G
   - 酒馆: 25G → 3G
3. **稀有度倍率**:
   - UR: 2.0 → 1.2
   - SSR: 1.5 → 1.15
   - SR: 1.2 → 1.1
   - R: 1.0 → 1.05

## 文件修改清单

### 需要修改的文件
1. `type/visitor.ts` - 重新定义VisitorData为WorkerData扩展
2. `hooks/useGameLoop.ts` - 集成游客系统到主循环
3. `systems/simulation/growthSystem.ts` - 修复buildResult返回游客状态
4. `systems/visitor/visitorGenerator.ts` - 完全重构，复用员工生成逻辑
5. `systems/visitor/visitorEconomy.ts` - 修复消费计算，调整收入倍率
6. `systems/visitor/visitorAI.ts` - 修复游客离开逻辑，修复容量检查
7. `systems/visitor/recruitmentGenerator.ts` - 简化，游客本身就是WorkerData
8. `systems/visitor/visitorQuests.ts` - 集成到现有任务系统
9. `config/visitorConfig.ts` - 调整建筑价格和稀有度倍率
10. `data/consumerBuildings.ts` - 调整建筑基础价格

### 删除内容
- `visitorGenerator.ts` 中的自定义命名逻辑（使用BIO_DATA）
- `recruitmentGenerator.ts` 中的自定义特质生成
- `type/visitor.ts` 中的独立VisitorData接口（改为WorkerData扩展）

## 实施步骤

### 步骤1: 重构游客数据结构
1. 修改 `type/visitor.ts` - 重新定义VisitorData
2. 修改 `visitorGenerator.ts` - 复用员工生成逻辑

### 步骤2: 修复核心集成问题
3. 修改 `useGameLoop.ts` - 添加游客系统调用
4. 修改 `growthSystem.ts` - 确保游客状态返回

### 步骤3: 修复逻辑错误
5. 修改 `visitorEconomy.ts` - 修复消费计算
6. 修改 `visitorAI.ts` - 修复游客离开逻辑
7. 修改 `visitorAI.ts` - 修复容量检查

### 步骤4: 系统整合
8. 修改 `recruitmentGenerator.ts` - 简化招募逻辑
9. 修改 `visitorQuests.ts` - 集成任务系统

### 步骤5: 平衡性调整
10. 修改 `visitorConfig.ts` - 调整倍率
11. 修改 `consumerBuildings.ts` - 调整价格
12. 修改 `visitorEconomy.ts` - 应用收入倍率

## 验证清单

- [ ] 游客使用员工相同的命名方式（姓氏+名字）
- [ ] 游客特质使用getRandomTrait生成
- [ ] 游客性格使用getRandomPersonality生成
- [ ] 游客RPG数据使用createInitialRPGData生成
- [ ] 游客薪资使用calculateWorkerSalary计算
- [ ] 游客具备完整的WorkerProfile（MBTI、简历等）
- [ ] 游客可以生成面试脚本
- [ ] 招募后游客转为员工，保留所有属性
- [ ] 游客每日正常生成
- [ ] 游客正常消费并产生收入
- [ ] 游客满意度正常变化
- [ ] 游客正常离开
- [ ] 收入平衡（游客收入 ≈ 农业收入）
- [ ] TypeScript编译无错误

## 注意事项

1. **完全复用员工系统** - 不要引入任何新的生成逻辑
2. **保持向后兼容** - 确保旧存档能正常加载
3. **简历和面试** - 游客应该具备和员工相同的简历和面试能力
4. **入职流程** - 游客入职时应该和酒馆招募的员工完全一致
