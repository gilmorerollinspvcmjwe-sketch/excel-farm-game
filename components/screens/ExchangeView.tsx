
import React, { useState, useEffect } from 'react';
import { Coins, TrendingUp, TrendingDown, ArrowRightLeft, ShoppingBag, List, Plus, Trash2, Loader2, User } from 'lucide-react';
import { ResourceState, ItemType, MarketOrder } from '../../types';
import { ITEMS } from '../../data/items';
import * as NetworkSystem from '../../systems/networkSystem';

interface ExchangeViewProps {
    resources: ResourceState;
    onBuyItem: (item: ItemType, amount: number) => void;
    onSellItem: (item: ItemType, amount: number) => void;
    networkRoomId: string | null;
    playerId: string;
    onPlaceOrder: (item: ItemType, amount: number, price: number) => void;
    onFillOrder: (order: MarketOrder) => void;
    onCancelOrder: (order: MarketOrder) => void; // Changed signature
}

export const ExchangeView: React.FC<ExchangeViewProps> = ({ 
    resources, onBuyItem, onSellItem, networkRoomId, playerId, onPlaceOrder, onFillOrder, onCancelOrder 
}) => {
    const [viewMode, setViewMode] = useState<'NPC' | 'P2P'>('NPC');
    const [orders, setOrders] = useState<MarketOrder[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    
    // Create Order State
    const [showCreate, setShowCreate] = useState(false);
    const [newOrderType, setNewOrderType] = useState<ItemType>(ItemType.WHEAT);
    const [newOrderAmount, setNewOrderAmount] = useState(1);
    const [newOrderPrice, setNewOrderPrice] = useState(10);

    const refreshOrders = async () => {
        if (!networkRoomId) return;
        setIsLoading(true);
        const data = await NetworkSystem.fetchMarketOrders(networkRoomId);
        setOrders(data);
        setIsLoading(false);
    };

    useEffect(() => {
        if (viewMode === 'P2P') refreshOrders();
    }, [viewMode, networkRoomId]);

    const marketItems = Object.values(ITEMS).filter(i => i.buyPrice < 9999);
    // Fix: Cast count to number for comparison to avoid unknown type error
    const inventoryItems = Object.entries(resources.inventory).filter(([_, count]) => ((count as number) || 0) > 0);

    return (
        <div className="flex-1 bg-white p-6 overflow-y-auto font-sans flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <ArrowRightLeft className="text-blue-600" /> 
                        物资交易中心 (Exchange)
                    </h1>
                    <div className="flex bg-gray-100 p-1 rounded-md mt-2 w-fit border border-gray-200">
                        <button 
                            onClick={() => setViewMode('NPC')}
                            className={`px-4 py-1 text-xs font-bold rounded transition-all flex items-center gap-2 ${viewMode === 'NPC' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <ShoppingBag size={14}/> 全球直营 (NPC)
                        </button>
                        <button 
                            onClick={() => setViewMode('P2P')}
                            className={`px-4 py-1 text-xs font-bold rounded transition-all flex items-center gap-2 ${viewMode === 'P2P' ? 'bg-white shadow-sm text-purple-600' : 'text-gray-500 hover:text-gray-700'}`}
                            disabled={!networkRoomId}
                        >
                            <List size={14}/> 公开征购单 (P2P)
                            {!networkRoomId && <span className="text-[9px] opacity-50">(离线不可用)</span>}
                        </button>
                    </div>
                </div>
                <div className="text-xl font-mono font-bold text-yellow-600 flex items-center gap-2 bg-yellow-50 px-4 py-2 rounded border border-yellow-200">
                    <Coins size={20}/> ${resources.gold.toLocaleString()}
                </div>
            </div>

            {viewMode === 'NPC' ? (
                <div className="border border-gray-300 rounded-lg overflow-hidden shadow-sm animate-in fade-in slide-in-from-left-2">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 text-gray-600 font-bold uppercase text-xs">
                            <tr>
                                <th className="p-4 border-b border-gray-200">商品名称 (Item)</th>
                                <th className="p-4 border-b border-gray-200">类别 (Type)</th>
                                <th className="p-4 border-b border-gray-200 text-right">买入价 (Bid)</th>
                                <th className="p-4 border-b border-gray-200 text-right">卖出价 (Ask)</th>
                                <th className="p-4 border-b border-gray-200 text-center">趋势 (Trend)</th>
                                <th className="p-4 border-b border-gray-200 text-right">库存 (Stock)</th>
                                <th className="p-4 border-b border-gray-200 text-center">操作 (Action)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {marketItems.map(item => {
                                const stock = resources.inventory[item.type] || 0;
                                const trend = Math.random(); 
                                return (
                                    <tr key={item.type} className="hover:bg-blue-50 transition-colors group">
                                        <td className="p-3 pl-4 font-bold text-gray-800">{item.name}</td>
                                        <td className="p-3 text-gray-500 text-xs">{item.category}</td>
                                        <td className="p-3 text-right font-mono text-red-600">${item.buyPrice}</td>
                                        <td className="p-3 text-right font-mono text-green-600">${item.sellPrice}</td>
                                        <td className="p-3 text-center">
                                            {trend > 0.5 ? 
                                                <span className="text-green-500 flex items-center justify-center gap-1 text-xs"><TrendingUp size={12}/> +{(trend*5).toFixed(1)}%</span> : 
                                                <span className="text-red-500 flex items-center justify-center gap-1 text-xs"><TrendingDown size={12}/> -{(trend*5).toFixed(1)}%</span>
                                            }
                                        </td>
                                        <td className="p-3 text-right font-mono font-bold">{stock > 0 ? stock : '-'}</td>
                                        <td className="p-2 text-center">
                                            <div className="flex justify-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                                <button 
                                                    onClick={() => onBuyItem(item.type, 1)}
                                                    className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 disabled:opacity-40"
                                                    disabled={resources.gold < item.buyPrice}
                                                >买入</button>
                                                <button 
                                                    onClick={() => onSellItem(item.type, 1)}
                                                    className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-40"
                                                    disabled={stock <= 0}
                                                >卖出</button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-right-2">
                    {/* Toolbar for P2P */}
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setShowCreate(!showCreate)}
                            className="bg-purple-600 text-white px-4 py-2 rounded text-xs font-bold flex items-center gap-2 hover:bg-purple-700 shadow-sm"
                        >
                            <Plus size={14}/> 发布新订单
                        </button>
                        <button 
                            onClick={refreshOrders}
                            className="bg-white border border-gray-300 text-gray-600 px-4 py-2 rounded text-xs font-bold flex items-center gap-2 hover:bg-gray-50"
                        >
                            刷新列表
                        </button>
                    </div>

                    {/* Create Form */}
                    {showCreate && (
                        <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg grid grid-cols-4 gap-4 items-end shadow-inner">
                            <div>
                                <label className="block text-[10px] font-bold text-purple-700 uppercase mb-1">选择物资</label>
                                <select 
                                    className="w-full p-2 text-xs border border-purple-300 rounded"
                                    value={newOrderType}
                                    onChange={(e) => setNewOrderType(e.target.value as ItemType)}
                                >
                                    {inventoryItems.map(([type, _]) => (
                                        <option key={type} value={type}>{ITEMS[type].name} (库存: {resources.inventory[type as ItemType]})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-purple-700 uppercase mb-1">数量</label>
                                <input 
                                    type="number" 
                                    min="1"
                                    value={newOrderAmount}
                                    onChange={(e) => setNewOrderAmount(parseInt(e.target.value) || 1)}
                                    className="w-full p-2 text-xs border border-purple-300 rounded"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-purple-700 uppercase mb-1">单价 ($)</label>
                                <input 
                                    type="number" 
                                    min="1"
                                    value={newOrderPrice}
                                    onChange={(e) => setNewOrderPrice(parseInt(e.target.value) || 1)}
                                    className="w-full p-2 text-xs border border-purple-300 rounded"
                                />
                            </div>
                            <button 
                                onClick={() => {
                                    onPlaceOrder(newOrderType, newOrderAmount, newOrderPrice);
                                    setShowCreate(false);
                                    setTimeout(refreshOrders, 500);
                                }}
                                className="w-full bg-purple-600 text-white py-2 rounded text-xs font-bold hover:bg-purple-700"
                            >
                                确认挂单
                            </button>
                        </div>
                    )}

                    {/* Order List */}
                    <div className="border border-gray-300 rounded-lg overflow-hidden shadow-sm bg-white">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-500 font-bold uppercase text-[10px]">
                                <tr>
                                    <th className="p-3 border-b">发布人 (Seller)</th>
                                    <th className="p-3 border-b">物资 (Item)</th>
                                    <th className="p-3 border-b text-right">数量 (Qty)</th>
                                    <th className="p-3 border-b text-right">单价 (Bid)</th>
                                    <th className="p-3 border-b text-right">总额 (Total)</th>
                                    <th className="p-3 border-b text-center">操作 (Action)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {isLoading ? (
                                    <tr><td colSpan={6} className="p-10 text-center text-gray-400"><Loader2 className="animate-spin inline mr-2"/> 加载订单中...</td></tr>
                                ) : orders.length === 0 ? (
                                    <tr><td colSpan={6} className="p-10 text-center text-gray-400 italic">当前没有公开征购单</td></tr>
                                ) : (
                                    orders.map(order => {
                                        const isMyOrder = order.seller_id === playerId;
                                        const total = order.amount * order.price_per_unit;
                                        return (
                                            <tr key={order.id} className={`hover:bg-purple-50/30 transition-colors ${isMyOrder ? 'bg-amber-50/30' : ''}`}>
                                                <td className="p-3 font-bold text-gray-700 flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-[10px] border border-gray-300">
                                                        <User size={12}/>
                                                    </div>
                                                    {order.seller_name} {isMyOrder && <span className="text-[9px] bg-amber-100 text-amber-700 px-1 rounded ml-1">我</span>}
                                                </td>
                                                <td className="p-3">{ITEMS[order.item_type]?.name || order.item_type}</td>
                                                <td className="p-3 text-right font-mono font-bold">{order.amount}</td>
                                                <td className="p-3 text-right font-mono text-purple-600">${order.price_per_unit}</td>
                                                <td className="p-3 text-right font-mono font-bold text-gray-800">${total}</td>
                                                <td className="p-2 text-center">
                                                    {isMyOrder ? (
                                                        <button 
                                                            onClick={() => { onCancelOrder(order); setTimeout(refreshOrders, 500); }}
                                                            className="px-3 py-1 bg-red-50 text-red-600 border border-red-200 rounded text-xs hover:bg-red-100"
                                                        >撤单</button>
                                                    ) : (
                                                        <button 
                                                            onClick={() => { onFillOrder(order); setTimeout(refreshOrders, 500); }}
                                                            className="px-3 py-1 bg-purple-600 text-white rounded text-xs hover:bg-purple-700 disabled:opacity-40"
                                                            disabled={resources.gold < total}
                                                        >购买物资</button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};
