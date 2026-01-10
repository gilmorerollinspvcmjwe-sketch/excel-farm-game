
import React, { useState } from 'react';
import { ResourceState, ItemType, ItemCategory } from '../../../types';
import { ITEMS } from '../../../data/items';
import { Coins } from 'lucide-react';

interface SidebarMarketProps {
    resources: ResourceState;
    onBuyItem: (item: ItemType, amount: number) => void;
    onSellItem: (item: ItemType, amount: number) => void;
}

export const SidebarMarket: React.FC<SidebarMarketProps> = ({ resources, onBuyItem, onSellItem }) => {
    const [marketTab, setMarketTab] = useState<'BUY' | 'SELL'>('BUY');

    const buyableItems = Object.values(ITEMS).filter(i => (i.category === ItemCategory.SEED || i.category === ItemCategory.ANIMAL || i.category === ItemCategory.CONSUMABLE || i.category === ItemCategory.MATERIAL || i.category === ItemCategory.BAIT) && i.buyPrice < 999);
    const sellableInventory = Object.entries(resources.inventory).filter(([k, v]) => (v as number) > 0);

    return (
        <div className="p-4 h-full">
            <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gray-100 p-2 font-bold text-gray-700 text-sm flex items-center gap-2">
                    <Coins size={16} /> 交易市场
                </div>
                <div className="flex border-b border-gray-200">
                    <button onClick={() => setMarketTab('BUY')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'BUY' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}>买入</button>
                    <button onClick={() => setMarketTab('SELL')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'SELL' ? 'bg-green-50 text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:bg-gray-50'}`}>卖出</button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                    {marketTab === 'BUY' ? (
                        buyableItems.map(item => (
                            <div key={item.type} className="flex justify-between items-center p-2 border border-gray-200 rounded hover:border-blue-300 transition-all bg-white shadow-sm">
                                <div>
                                    <div className="font-bold text-xs">{item.name}</div>
                                    <div className="text-[10px] text-gray-500 line-clamp-1">{item.description}</div>
                                </div>
                                <button 
                                  onClick={() => onBuyItem(item.type, 1)}
                                  disabled={resources.gold < item.buyPrice || resources.storageUsed >= resources.storageCapacity}
                                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50 flex flex-col items-center min-w-[60px]"
                                >
                                    <span>买入</span>
                                    <span className="text-[9px] opacity-80">${item.buyPrice}</span>
                                </button>
                            </div>
                        ))
                    ) : (
                        sellableInventory.length > 0 ? (
                          sellableInventory.map(([key, count]) => {
                              const item = ITEMS[key as ItemType];
                              return (
                                  <div key={key} className="flex justify-between items-center p-2 border border-gray-200 rounded hover:border-green-300 transition-all bg-white shadow-sm">
                                      <div>
                                          <div className="font-bold text-xs">{item.name}</div>
                                          <div className="text-[10px] text-gray-500">库存: {count}</div>
                                      </div>
                                      <button 
                                          onClick={() => onSellItem(key as ItemType, 1)}
                                          className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex flex-col items-center min-w-[60px]"
                                      >
                                          <span>卖出</span>
                                          <span className="text-[9px] opacity-80">+${item.sellPrice}</span>
                                      </button>
                                  </div>
                              );
                          })
                        ) : <div className="text-center text-xs text-gray-400 py-4">无物品可卖</div>
                    )}
                </div>
            </div>
        </div>
    );
};
