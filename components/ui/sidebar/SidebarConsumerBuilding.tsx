
import React, { useState, useMemo } from 'react';
import { CellData, ResourceState, GameState, ItemType } from '../../../types';
import { VisitorData, BuildingStorage, StoredItem, ConsumerBuildingCategory } from '../../../type/visitor';
import { ConsumerBuildingDef } from '../../../type/visitor';
import { getConsumerBuildingDef, calculateBuildingCapacity, calculateBuildingQuality } from '../../../data/consumerBuildings';
import { RARITY_CONFIG } from '../../../config/visitorConfig';
import { 
  Users, Coins, Star, Heart, TrendingUp, Home, UtensilsCrossed, ShoppingBag, 
  Package, AlertTriangle, RefreshCw, Settings, BarChart3, CheckCircle2, 
  XCircle, ChevronDown, ChevronRight
} from 'lucide-react';
import { CollapsibleSection } from '../CollapsibleSection';
import { ITEMS } from '../../../data/items';

interface SidebarConsumerBuildingProps {
  cell: CellData;
  state: GameState;
  resources: ResourceState;
  visitors: VisitorData[];
  onRestock: (buildingId: string, items?: Record<ItemType, number>) => void;
  onSetAutoRestock: (buildingId: string, enabled: boolean) => void;
  onSetRestockThreshold: (buildingId: string, threshold: number) => void;
  onUpgrade?: (cellId: string) => void;
  onDemolish: () => void;
  onRelocate?: (cellId: string) => void;
  playerId: string;
}

// 获取库存状态颜色
const getInventoryStatusColor = (percentage: number): string => {
  if (percentage >= 60) return 'bg-green-500';
  if (percentage >= 30) return 'bg-yellow-500';
  return 'bg-red-500';
};

// 获取库存状态文本
const getInventoryStatusText = (percentage: number): string => {
  if (percentage >= 60) return '充足';
  if (percentage >= 30) return '正常';
  return '不足';
};

// 获取物品定义
const getItemDef = (itemType: ItemType) => ITEMS[itemType];

// 获取物品图标组件
const ItemIcon: React.FC<{ itemType: ItemType; size?: number }> = ({ itemType, size = 16 }) => {
  const itemDef = getItemDef(itemType);
  const iconName = itemDef?.iconName || 'Package';
  
  // 动态导入lucide图标
  const iconMap: Record<string, React.ReactNode> = {
    'Trees': <span style={{ fontSize: size }}>🌲</span>,
    'Box': <span style={{ fontSize: size }}>📦</span>,
    'Droplets': <span style={{ fontSize: size }}>💧</span>,
    'Diamond': <span style={{ fontSize: size }}>💎</span>,
    'Flame': <span style={{ fontSize: size }}>🔥</span>,
    'Hexagon': <span style={{ fontSize: size }}>⬡</span>,
    'Triangle': <span style={{ fontSize: size }}>△</span>,
    'Scroll': <span style={{ fontSize: size }}>📜</span>,
    'Cloud': <span style={{ fontSize: size }}>☁️</span>,
    'Wrench': <span style={{ fontSize: size }}>🔧</span>,
    'Hammer': <span style={{ fontSize: size }}>🔨</span>,
    'Settings': <span style={{ fontSize: size }}>⚙️</span>,
    'Shirt': <span style={{ fontSize: size }}>👕</span>,
    'Droplet': <span style={{ fontSize: size }}>💧</span>,
    'Skull': <span style={{ fontSize: size }}>💀</span>,
    'Package': <span style={{ fontSize: size }}>📦</span>,
    'FileText': <span style={{ fontSize: size }}>📄</span>,
    'Book': <span style={{ fontSize: size }}>📖</span>,
    'Swords': <span style={{ fontSize: size }}>⚔️</span>,
    'Shield': <span style={{ fontSize: size }}>🛡️</span>,
    'FlaskConical': <span style={{ fontSize: size }}>🧪</span>,
    'Bone': <span style={{ fontSize: size }}>🦴</span>,
    'Feather': <span style={{ fontSize: size }}>🪶</span>,
    'Ghost': <span style={{ fontSize: size }}>👻</span>,
    'Gem': <span style={{ fontSize: size }}>💎</span>,
    'Sparkles': <span style={{ fontSize: size }}>✨</span>,
    'Heart': <span style={{ fontSize: size }}>❤️</span>,
    'Cookie': <span style={{ fontSize: size }}>🍪</span>,
    'Bug': <span style={{ fontSize: size }}>🐛</span>,
    'Biohazard': <span style={{ fontSize: size }}>☣️</span>,
    'Flower': <span style={{ fontSize: size }}>🌸</span>,
    'CircleDot': <span style={{ fontSize: size }}>🔘</span>,
    'Fish': <span style={{ fontSize: size }}>🐟</span>,
    'Wheat': <span style={{ fontSize: size }}>🌾</span>,
    'Beef': <span style={{ fontSize: size }}>🥩</span>,
    'Egg': <span style={{ fontSize: size }}>🥚</span>,
    'Milk': <span style={{ fontSize: size }}>🥛</span>,
    'Beer': <span style={{ fontSize: size }}>🍺</span>,
    'Wine': <span style={{ fontSize: size }}>🍷</span>,
    'Coffee': <span style={{ fontSize: size }}>☕</span>,
  };
  
  return <>{iconMap[iconName] || <Package size={size} />}</>;
};

// 库存物品项组件
const InventoryItemRow: React.FC<{
  item: StoredItem;
}> = ({ item }) => {
  const itemDef = getItemDef(item.itemType);
  const percentage = item.maxQuantity > 0 ? (item.quantity / item.maxQuantity) * 100 : 0;
  const isLowStock = percentage < 30;
  
  return (
    <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
      <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center">
        <ItemIcon itemType={item.itemType} size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm text-gray-800 truncate">
            {itemDef?.name || item.itemType}
          </span>
          <div className="flex items-center gap-1">
            {isLowStock && (
              <AlertTriangle size={14} className="text-red-500" />
            )}
            <span className={`text-xs font-medium ${isLowStock ? 'text-red-600' : 'text-gray-600'}`}>
              {item.quantity}/{item.maxQuantity}
            </span>
          </div>
        </div>
        <div className="mt-1">
          <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${getInventoryStatusColor(percentage)}`}
              style={{ width: `${Math.min(100, percentage)}%` }}
            />
          </div>
        </div>
        {item.dailyConsumption > 0 && (
          <div className="text-[10px] text-gray-400 mt-0.5">
            日消耗: {item.dailyConsumption.toFixed(1)}
          </div>
        )}
      </div>
    </div>
  );
};

export const SidebarConsumerBuilding: React.FC<SidebarConsumerBuildingProps> = ({
  cell,
  state,
  resources,
  visitors,
  onRestock,
  onSetAutoRestock,
  onSetRestockThreshold,
  onUpgrade,
  onDemolish,
  onRelocate,
  playerId
}) => {
  const def = getConsumerBuildingDef(cell.type as any);
  const [showRestockFeedback, setShowRestockFeedback] = useState(false);
  const [restockResult, setRestockResult] = useState<{
    success: boolean;
    transferred: Record<string, number>;
    shortages: Record<string, number>;
  } | null>(null);
  
  if (!def) return null;

  const level = cell.level || 1;
  const capacity = calculateBuildingCapacity(cell.type as any, level);
  const quality = calculateBuildingQuality(cell.type as any, level);
  
  // 获取当前建筑中的游客
  const visitorsInBuilding = visitors.filter(v => v.currentLocation === cell.id);
  const currentVisitors = visitorsInBuilding.length;
  const occupancyRate = capacity > 0 ? (currentVisitors / capacity) * 100 : 0;

  // 计算今日收入
  const todayRevenue = visitorsInBuilding.reduce((sum, v) => {
    const basePrice = def.basePrice;
    const rarityMultiplier = RARITY_CONFIG[v.rarity]?.baseMultiplier || 1;
    return sum + Math.floor(basePrice * rarityMultiplier * level * 0.1);
  }, 0);

  // 获取建筑存储数据
  const storage = useMemo(() => {
    return state.buildingStorages?.storages?.find(s => s.buildingId === cell.id);
  }, [state.buildingStorages, cell.id]);

  // 计算库存统计
  const inventoryStats = useMemo(() => {
    if (!storage) return null;
    const totalCapacity = storage.capacity;
    const usedCapacity = storage.usedCapacity;
    const capacityPercentage = totalCapacity > 0 ? (usedCapacity / totalCapacity) * 100 : 0;
    
    // 计算预计可用天数
    let totalDailyConsumption = 0;
    storage.items.forEach(item => {
      totalDailyConsumption += item.dailyConsumption;
    });
    const daysRemaining = totalDailyConsumption > 0 ? usedCapacity / totalDailyConsumption : 999;
    
    return {
      totalCapacity,
      usedCapacity,
      capacityPercentage,
      daysRemaining,
      totalDailyConsumption,
      itemCount: storage.items.length
    };
  }, [storage]);

  // 获取建筑图标
  const getBuildingIcon = (category: ConsumerBuildingCategory) => {
    switch (category) {
      case 'ACCOMMODATION': return <Home size={20} className="text-blue-500" />;
      case 'FOOD': return <UtensilsCrossed size={20} className="text-orange-500" />;
      case 'SHOPPING': return <ShoppingBag size={20} className="text-green-500" />;
      default: return <Star size={20} className="text-gray-500" />;
    }
  };

  // 获取建筑类型名称
  const getCategoryName = (category: ConsumerBuildingCategory) => {
    switch (category) {
      case 'ACCOMMODATION': return '住宿';
      case 'FOOD': return '餐饮';
      case 'SHOPPING': return '购物';
      default: return '其他';
    }
  };

  // 处理补货
  const handleRestock = () => {
    onRestock(cell.id);
    // 模拟补货结果反馈
    setRestockResult({
      success: true,
      transferred: { 'FOOD': 10, 'WATER': 20 },
      shortages: {}
    });
    setShowRestockFeedback(true);
    setTimeout(() => setShowRestockFeedback(false), 3000);
  };

  // 处理自动补货开关
  const handleAutoRestockToggle = (enabled: boolean) => {
    onSetAutoRestock(cell.id, enabled);
  };

  // 处理阈值调整
  const handleThresholdChange = (threshold: number) => {
    onSetRestockThreshold(cell.id, threshold);
  };

  const isOwner = playerId && cell?.ownerId === playerId;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* 头部 */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-gray-100 rounded-lg">
            {getBuildingIcon(def.category)}
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-900">{def.name}</h3>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span>等级 {level}</span>
              <span>·</span>
              <span>{getCategoryName(def.category)}</span>
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-600">{def.description}</p>
      </div>

      {/* 基础信息 */}
      <div className="p-4 border-b border-gray-200">
        <h4 className="text-sm font-medium text-gray-700 mb-3">基础信息</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">容量</span>
            <span className="font-medium">{currentVisitors}/{capacity}人</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">服务质量</span>
            <span className="font-medium">{quality}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">维护成本</span>
            <span className="font-medium text-red-600">{def.maintenanceCost}G/天</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">基础价格</span>
            <span className="font-medium text-green-600">{def.basePrice}G</span>
          </div>
        </div>

        {/* 入住率进度条 */}
        <div className="mt-3">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-500">入住率</span>
            <span className="font-medium">{occupancyRate.toFixed(0)}%</span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                occupancyRate >= 80 ? 'bg-green-500' : 
                occupancyRate >= 50 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(100, occupancyRate)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* 库存面板 */}
        <CollapsibleSection title="存储库存" icon={Package} defaultOpen={true}>
          <div className="p-3 space-y-3">
            {storage && inventoryStats ? (
              <>
                {/* 总容量进度条 */}
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">总容量</span>
                    <span className="font-medium">
                      {inventoryStats.usedCapacity}/{inventoryStats.totalCapacity}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${getInventoryStatusColor(inventoryStats.capacityPercentage)}`}
                      style={{ width: `${Math.min(100, inventoryStats.capacityPercentage)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className={`${inventoryStats.capacityPercentage < 30 ? 'text-red-500' : 'text-gray-400'}`}>
                      {getInventoryStatusText(inventoryStats.capacityPercentage)}
                    </span>
                    <span className="text-gray-400">
                      {inventoryStats.capacityPercentage.toFixed(0)}%
                    </span>
                  </div>
                </div>

                {/* 物品列表 */}
                {storage.items.length > 0 ? (
                  <div className="space-y-2">
                    {storage.items.map((item, index) => (
                      <InventoryItemRow key={`${item.itemType}-${index}`} item={item} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-gray-400 text-sm">
                    暂无存储物品
                  </div>
                )}

                {/* 立即补货按钮 */}
                {isOwner && (
                  <button
                    onClick={handleRestock}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <RefreshCw size={16} />
                    立即补货
                  </button>
                )}

                {/* 补货反馈 */}
                {showRestockFeedback && restockResult && (
                  <div className={`p-3 rounded-lg text-sm ${
                    restockResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {restockResult.success ? (
                        <CheckCircle2 size={16} className="text-green-600" />
                      ) : (
                        <XCircle size={16} className="text-red-600" />
                      )}
                      <span className={restockResult.success ? 'text-green-700' : 'text-red-700'}>
                        {restockResult.success ? '补货成功' : '补货失败'}
                      </span>
                    </div>
                    {Object.keys(restockResult.transferred).length > 0 && (
                      <div className="text-xs text-gray-600">
                        <span className="font-medium">已转移物品:</span>
                        {Object.entries(restockResult.transferred).map(([item, count]) => (
                          <span key={item} className="ml-1">
                            {getItemDef(item as ItemType)?.name || item}×{count}
                          </span>
                        ))}
                      </div>
                    )}
                    {Object.keys(restockResult.shortages).length > 0 && (
                      <div className="text-xs text-red-600 mt-1">
                        <span className="font-medium">短缺物品:</span>
                        {Object.entries(restockResult.shortages).map(([item, count]) => (
                          <span key={item} className="ml-1">
                            {getItemDef(item as ItemType)?.name || item}×{count}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-4 text-gray-400 text-sm">
                暂无库存数据
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* 自动补货设置 */}
        {isOwner && storage && (
          <CollapsibleSection title="自动补货设置" icon={Settings} defaultOpen={false}>
            <div className="p-3 space-y-4">
              {/* 自动补货开关 */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-700">自动补货</span>
                <button
                  onClick={() => handleAutoRestockToggle(!storage.autoRestock)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    storage.autoRestock ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      storage.autoRestock ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* 补货阈值滑块 */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-700">补货阈值</span>
                  <span className="font-medium text-blue-600">{storage.restockThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="90"
                  step="5"
                  value={storage.restockThreshold}
                  onChange={(e) => handleThresholdChange(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>10%</span>
                  <span>50%</span>
                  <span>90%</span>
                </div>
              </div>

              {/* 补货策略选择 */}
              <div>
                <span className="text-sm text-gray-700 block mb-2">补货策略</span>
                <div className="space-y-2">
                  {(['THRESHOLD', 'SCHEDULED', 'MANUAL'] as const).map((strategy) => (
                    <label
                      key={strategy}
                      className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                        storage.restockStrategy === strategy
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="restockStrategy"
                        checked={storage.restockStrategy === strategy}
                        onChange={() => {}}
                        className="text-blue-600"
                      />
                      <span className="text-sm">
                        {strategy === 'THRESHOLD' && '阈值触发'}
                        {strategy === 'SCHEDULED' && '定时补货'}
                        {strategy === 'MANUAL' && '手动补货'}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </CollapsibleSection>
        )}

        {/* 消耗统计 */}
        {storage && inventoryStats && (
          <CollapsibleSection title="消耗统计" icon={BarChart3} defaultOpen={false}>
            <div className="p-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-500 mb-1">今日消耗</div>
                  <div className="text-lg font-bold text-gray-800">
                    {inventoryStats.totalDailyConsumption.toFixed(1)}
                  </div>
                  <div className="text-xs text-gray-400">单位/天</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-500 mb-1">预计可用</div>
                  <div className={`text-lg font-bold ${
                    inventoryStats.daysRemaining < 3 ? 'text-red-600' : 
                    inventoryStats.daysRemaining < 7 ? 'text-yellow-600' : 'text-green-600'
                  }`}>
                    {inventoryStats.daysRemaining >= 999 ? '∞' : inventoryStats.daysRemaining.toFixed(1)}
                  </div>
                  <div className="text-xs text-gray-400">天</div>
                </div>
              </div>

              {/* 上次补货时间 */}
              <div className="text-xs text-gray-500">
                上次补货: 第{storage.lastRestock}天
                <span className="ml-2 text-gray-400">
                  ({state.day - storage.lastRestock}天前)
                </span>
              </div>

              {/* 消耗趋势提示 */}
              {inventoryStats.daysRemaining < 3 && (
                <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                  <AlertTriangle size={16} className="text-red-500" />
                  <span className="text-xs text-red-700">
                    库存即将耗尽，建议立即补货
                  </span>
                </div>
              )}
            </div>
          </CollapsibleSection>
        )}

        {/* 当前游客 */}
        <CollapsibleSection title={`当前游客 (${currentVisitors}人)`} icon={Users} defaultOpen={false}>
          <div className="p-3">
            {visitorsInBuilding.length === 0 ? (
              <div className="text-center py-4 text-gray-400 text-sm">
                暂无游客在此
              </div>
            ) : (
              <div className="space-y-2">
                {visitorsInBuilding.map((visitor) => (
                  <div
                    key={visitor.id}
                    className="p-2 bg-gray-50 rounded-lg flex items-center gap-2"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center text-sm">
                      {visitor.gender === '男' ? '👨' : '👩'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-medium text-sm truncate">{visitor.name}</span>
                        <span className={`text-xs px-1 rounded ${
                          visitor.rarity === 'UR' ? 'bg-yellow-100 text-yellow-700' :
                          visitor.rarity === 'SSR' ? 'bg-purple-100 text-purple-700' :
                          visitor.rarity === 'SR' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {visitor.rarity}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Heart size={10} className="text-red-400" />
                          {visitor.satisfaction.toFixed(0)}%
                        </span>
                        <span>第{visitor.stayDays}天</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CollapsibleSection>
      </div>

      {/* 底部信息 */}
      <div className="border-t border-gray-200">
        {/* 今日收入 */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-green-500" />
              <span className="text-sm text-gray-600">今日收入</span>
            </div>
            <span className="text-lg font-bold text-green-600">{todayRevenue}G</span>
          </div>
        </div>

        {/* 操作按钮 */}
        {isOwner && (
          <div className="p-4 space-y-2">
            {onUpgrade && (
              <button
                onClick={() => onUpgrade(cell.id)}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                升级建筑
              </button>
            )}
            <div className="flex gap-2">
              {onRelocate && (
                <button
                  onClick={() => onRelocate(cell.id)}
                  className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
                >
                  搬迁
                </button>
              )}
              <button
                onClick={onDemolish}
                className="flex-1 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-sm font-medium transition-colors"
              >
                拆除
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
