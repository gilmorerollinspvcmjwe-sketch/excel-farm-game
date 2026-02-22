
# Excel Farm - 核心玩法扩展实施计划

## [ ] Task 1: 作物品质系统
- **Priority**: P0
- **Depends On**: None
- **Description**: 
  - 引入普通、银、金、铱星四个品质等级
  - 在收获时随机roll品质
  - 高品质作物售价提升 20%-200%
  - 新增品质UI显示（边框、图标）
- **Acceptance Criteria Addressed**: 功能1
- **Test Requirements**:
  - `programmatic` TR-1.1: 品质计算函数正确实现
  - `programmatic` TR-1.2: 收获时品质随机分布符合预期概率
  - `programmatic` TR-1.3: 售价正确应用品质倍数
  - `human-judgement` TR-1.4: UI显示清晰可辨识不同品质
- **Notes**: 需要新增 Quality 枚举类型

---

## [ ] Task 2: 动物繁殖系统
- **Priority**: P0
- **Depends On**: None
- **Description**: 
  - 成年动物有概率繁殖产生幼崽
  - 检查条件：成年、心情&gt;80、食槽充足、相邻同种、有空位
  - 繁殖概率10%每天
- **Acceptance Criteria Addressed**: 功能6
- **Test Requirements**:
  - `programmatic` TR-2.1: 繁殖检查逻辑正确
  - `programmatic` TR-2.2: 幼崽正确生成
  - `programmatic` TR-2.3: 畜棚空位检查正确
- **Notes**: 幼崽图标可以使用现有动物的缩小版

---

## [ ] Task 3: 鱼笼/蟹笼系统
- **Priority**: P0
- **Depends On**: None
- **Description**: 
  - 新增 CRAB_POT 建筑类型
  - 每天检查，有概率捕获虾、蟹、贝类
- **Acceptance Criteria Addressed**: 功能12
- **Test Requirements**:
  - `programmatic` TR-3.1: 蟹笼建筑可以建造在水域
  - `programmatic` TR-3.2: 每日捕获逻辑正确
  - `programmatic` TR-3.3: 捕获物正确加入库存
- **Notes**: 类似捕鱼屋的简化版，不需要诱饵

---

## [ ] Task 4: 仓库分类存储
- **Priority**: P0
- **Depends On**: None
- **Description**: 
  - 仓库可以分区，指定存储特定类型物品
  - 添加 storageFilters 字段
- **Acceptance Criteria Addressed**: 功能17
- **Test Requirements**:
  - `programmatic` TR-4.1: 仓库过滤UI可用
  - `programmatic` TR-4.2: 物品只存入对应仓库
  - `human-judgement` TR-4.3: UI操作流畅
- **Notes**: 按物品类别过滤（种子、农产品、畜产品、鱼、建材等）

---

## [ ] Task 5: 多年生作物（果树）
- **Priority**: P1
- **Depends On**: Task 1
- **Description**: 
  - 新增 ORCHARD 建筑类型
  - 果树3年成熟，每年对应季节产出
  - 寿命50年
- **Acceptance Criteria Addressed**: 功能2
- **Test Requirements**:
  - `programmatic` TR-5.1: 果树生长逻辑正确
  - `programmatic` TR-5.2: 季节结果检查正确
  - `programmatic` TR-5.3: 冬季休眠正确
- **Notes**: 需要新增果树种子（苹果、梨、桃、橙、葡萄）

---

## [ ] Task 6: 温室系统
- **Priority**: P1
- **Depends On**: None
- **Description**: 
  - 新增 GREENHOUSE 建筑类型
  - 可反季节种植，不受天气影响
- **Acceptance Criteria Addressed**: 功能3
- **Test Requirements**:
  - `programmatic` TR-6.1: 温室内温度恒定
  - `programmatic` TR-6.2: 任何季节作物都能种植
  - `human-judgement` TR-6.3: UI显示清晰
- **Notes**: 内部温度显示25°C

---

## [ ] Task 7: 自动灌溉系统（洒水器）
- **Priority**: P1
- **Depends On**: None
- **Description**: 
  - 新增 SPRINKLER 建筑类型
  - 三个等级：基础（1格）、优质（3x3）、铱星（5x5）
- **Acceptance Criteria Addressed**: 功能4
- **Test Requirements**:
  - `programmatic` TR-7.1: 洒水器正确覆盖
  - `programmatic` TR-7.2: 自动浇水正确
  - `programmatic` TR-7.3: 等级升级正确
- **Notes**: 需要铜、铁、金、铱等资源

---

## [ ] Task 8: 奶制品加工链
- **Priority**: P1
- **Depends On**: None
- **Description**: 
  - 新增奶酪厂、黄油厂、酸奶厂
  - 牛奶 → 奶酪/黄油/酸奶，价值提升2-3倍
- **Acceptance Criteria Addressed**: 功能8
- **Test Requirements**:
  - `programmatic` TR-8.1: 加工建筑正确建造
  - `programmatic` TR-8.2: 配方正确
  - `programmatic` TR-8.3: 产物价值正确
- **Notes**: 类似厨房的加工系统

---

## [ ] Task 9: 鱼塘养殖
- **Priority**: P1
- **Depends On**: None
- **Description**: 
  - 新增 FISH_POND 建筑类型
  - 可以养殖特定鱼类，定期收获
- **Acceptance Criteria Addressed**: 功能13
- **Test Requirements**:
  - `programmatic` TR-9.1: 鱼塘可以建造在水域
  - `programmatic` TR-9.2: 鱼类养殖逻辑正确
  - `programmatic` TR-9.3: 收获正确
- **Notes**: 类似畜棚的鱼类版本

---

## [ ] Task 10: 运输工具（手推车、马车）
- **Priority**: P1
- **Depends On**: Task 4
- **Description**: 
  - 引入手推车、马车、火车
  - 效率分别x2、x5、x10
- **Acceptance Criteria Addressed**: 功能16
- **Test Requirements**:
  - `programmatic` TR-10.1: 运输工具正确应用
  - `programmatic` TR-10.2: 效率计算正确
  - `programmatic` TR-10.3: 物流系统正确集成
- **Notes**: 需要在物流系统中集成

---

## [ ] Task 11: 订单/请求系统
- **Priority**: P1
- **Depends On**: None
- **Description**: 
  - NPC主动下订单，限时完成
  - 订单奖励比市价高20%-50%
- **Acceptance Criteria Addressed**: 功能18
- **Test Requirements**:
  - `programmatic` TR-11.1: 订单生成正确
  - `programmatic` TR-11.2: 限时检查正确
  - `programmatic` TR-11.3: 奖励发放正确
- **Notes**: 类似任务系统的扩展

---

## [ ] Task 12: 作物杂交系统
- **Priority**: P2
- **Depends On**: Task 1, Task 5
- **Description**: 
  - 相邻不同作物有概率杂交产生新品种
  - 解锁稀有作物
- **Acceptance Criteria Addressed**: 功能5
- **Test Requirements**:
  - `programmatic` TR-12.1: 杂交检测正确
  - `programmatic` TR-12.2: 杂交概率正确
  - `programmatic` TR-12.3: 新品种正确生成
- **Notes**: 需要新增约10种杂交作物

---

## [ ] Task 13: 放牧系统
- **Priority**: P2
- **Depends On**: Task 2
- **Description**: 
  - 新增 PASTURE 建筑类型
  - 放牧减少饲料消耗50%，提升心情
- **Acceptance Criteria Addressed**: 功能7
- **Test Requirements**:
  - `programmatic` TR-13.1: 牧场正确建造
  - `programmatic` TR-13.2: 放牧逻辑正确
  - `programmatic` TR-13.3: 饲料消耗减少正确
- **Notes**: 动物可以外出放牧

---

## [ ] Task 14: 动物竞技/展览会
- **Priority**: P2
- **Depends On**: Task 2
- **Description**: 
  - 每年举办动物展览会
  - 获奖动物价值提升50%，获得奖金和声望
- **Acceptance Criteria Addressed**: 功能9
- **Test Requirements**:
  - `programmatic` TR-14.1: 活动按时举办
  - `programmatic` TR-14.2: 评选逻辑正确
  - `programmatic` TR-14.3: 奖励正确发放
- **Notes**: 节日活动

---

## [ ] Task 15: 宠物系统
- **Priority**: P2
- **Depends On**: None
- **Description**: 
  - 新增 PET_HOUSE 建筑类型
  - 猫减少鼠害，狗看家护院，提升心情
- **Acceptance Criteria Addressed**: 功能10
- **Test Requirements**:
  - `programmatic` TR-15.1: 宠物可以购买
  - `programmatic` TR-15.2: 宠物效果正确
  - `human-judgement` TR-15.3: 宠物UI可爱
- **Notes**: 多种猫狗品种

---

## [ ] Task 16: 钓鱼小游戏
- **Priority**: P2
- **Depends On**: None
- **Description**: 
  - 点击钓鱼时触发迷你游戏
  - 小游戏表现影响渔获品质
- **Acceptance Criteria Addressed**: 功能11
- **Test Requirements**:
  - `programmatic` TR-16.1: 小游戏触发正确
  - `programmatic` TR-16.2: 小游戏逻辑正确
  - `human-judgement` TR-16.3: 小游戏体验流畅
- **Notes**: Excel风格的小游戏

---

## [ ] Task 17: 潮汐/月相系统
- **Priority**: P2
- **Depends On**: None
- **Description**: 
  - 引入月相和潮汐
  - 满月时稀有鱼概率翻倍
- **Acceptance Criteria Addressed**: 功能14
- **Test Requirements**:
  - `programmatic` TR-17.1: 月相计算正确
  - `programmatic` TR-17.2: 渔获概率影响正确
  - `human-judgement` TR-17.3: 月相图标清晰
- **Notes**: 8种月相

---

## [ ] Task 18: 鱼类图鉴
- **Priority**: P2
- **Depends On**: Task 3, Task 9
- **Description**: 
  - 新增鱼类收集图鉴
  - 收集全部鱼类解锁成就和奖励
- **Acceptance Criteria Addressed**: 功能15
- **Test Requirements**:
  - `programmatic` TR-18.1: 捕获记录正确
  - `programmatic` TR-18.2: 图鉴解锁正确
  - `human-judgement` TR-18.3: 图鉴UI美观
- **Notes**: 类似动物森友会的图鉴

---

## [ ] Task 19: 物流可视化增强
- **Priority**: P2
- **Depends On**: Task 10
- **Description**: 
  - 增强物流可视化
  - 显示流动动画和热力图
- **Acceptance Criteria Addressed**: 功能19
- **Test Requirements**:
  - `programmatic` TR-19.1: 物流动画正确
  - `programmatic` TR-19.2: 热力图计算正确
  - `human-judgement` TR-19.3: 可视化清晰直观
- **Notes**: Excel风格的热力图

---

## [ ] Task 20: 物流科技树
- **Priority**: P2
- **Depends On**: Task 10
- **Description**: 
  - 扩展科技树，增加物流相关科技
  - 解锁更高级的物流技术
- **Acceptance Criteria Addressed**: 功能20
- **Test Requirements**:
  - `programmatic` TR-20.1: 科技树正确扩展
  - `programmatic` TR-20.2: 科技解锁正确
  - `programmatic` TR-20.3: 科技效果正确
- **Notes**: LOGISTICS_2 到 LOGISTICS_6

---

## 总体进度

- **P0 Tasks**: 0/4 completed
- **P1 Tasks**: 0/7 completed
- **P2 Tasks**: 0/9 completed
- **Total**: 0/20 completed

