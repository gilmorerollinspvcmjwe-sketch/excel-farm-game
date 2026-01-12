
import React, { useState } from 'react';
import { ResourceState, ItemType, ItemCategory } from '../../../types';
import { ITEMS } from '../../../data/items';
import { Coins, Hash } from 'lucide-react';

interface SidebarMarketProps {
    resources: ResourceState;
    onBuyItem: (item: ItemType, amount: number) => void;
    onSellItem: (item: ItemType, amount: number) => void;
}

export const SidebarMarket: React.FC<SidebarMarketProps> = ({ resources, onBuyItem, onSellItem }) => {
    const [marketTab, setMarketTab] = useState<'BUY' | 'SELL'>('BUY');
    const [tradeAmount, setTradeAmount] = useState<number | 'MAX'>(1);

    const buyableItems = Object.values(ITEMS).filter(i => (i.category === ItemCategory.SEED || i.category === ItemCategory.ANIMAL || i.category === ItemCategory.CONSUMABLE || i.category === ItemCategory.MATERIAL || i.category === ItemCategory.BAIT) && i.buyPrice < 999);
    const sellableInventory = Object.entries(resources.inventory).filter(([k, v]) => (v as number) > 0);

    const getActualAmount = (itemPrice: number, maxCanAffordOrSell: number) => {
        if (tradeAmount === 'MAX') return maxCanAffordOrSell;
        return Math.min(tradeAmount, maxCanAffordOrSell);
    };

    return (
        <div className="p-4 h-full">
            <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gray-100 p-2 font-bold text-gray-700 text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2"><Coins size={16} /> 交易市场</div>
                    
                    {/* Amount Toggle */}
                    <div className="flex bg-white rounded border border-gray-300 overflow-hidden">
                        {[1, 10, 'MAX'].map(amt => (
                            <button
                                key={amt}
                                onClick={() => setTradeAmount(amt as any)}
                                className={`px-2 py-0.5 text-[10px] font-bold transition-colors ${tradeAmount === amt ? 'bg-blue-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
                            >
                                {amt === 'MAX' ? 'Max' : `x${amt}`}
                            </button>
                        ))}
                    </div>
                </div>
                
                <div className="flex border-b border-gray-200">
                    <button onClick={() => setMarketTab('BUY')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'BUY' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}>买入</button>
                    <button onClick={() => setMarketTab('SELL')} className={`flex-1 py-2 text-xs font-bold ${marketTab === 'SELL' ? 'bg-green-50 text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:bg-gray-50'}`}>卖出</button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                    {marketTab === 'BUY' ? (
                        buyableItems.map(item => {
                            const maxAfford = Math.floor(resources.gold / item.buyPrice);
                            const spaceLeft = resources.storageCapacity - resources.storageUsed;
                            const limit = Math.min(maxAfford, spaceLeft);
                            
                            const actualAmt = tradeAmount === 'MAX' ? Math.max(1, limit) : tradeAmount;
                            const totalPrice = item.buyPrice * actualAmt;
                            const canAfford = resources.gold >= totalPrice && spaceLeft >= actualAmt;

                            return (
                                <div key={item.type} className="flex justify-between items-center p-2 border border-gray-200 rounded hover:border-blue-300 transition-all bg-white shadow-sm">
                                    <div className="flex-1 min-w-0 mr-2">
                                        <div className="font-bold text-xs truncate">{item.name}</div>
                                        <div className="text-[10px] text-gray-500 flex items-center justify-between">
                                            <span>${item.buyPrice}/个</span>
                                            <span className="text-gray-400">可买: {limit}</span>
                                        </div>
                                    </div>
                                    <button 
                                      onClick={() => onBuyItem(item.type, actualAmt)}
                                      disabled={!canAfford}
                                      className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50 disabled:bg-gray-400 flex flex-col items-center min-w-[70px]"
                                    >
                                        <span>买入 {actualAmt}</span>
                                        <span className="text-[9px] opacity-80">-${totalPrice}</span>
                                    </button>
                                </div>
                            );
                        })
                    ) : (
                        sellableInventory.length > 0 ? (
                          sellableInventory.map(([key, countVal]) => {
                              // Fix: Cast count to number as Object.entries value is unknown in this context
                              const count = countVal as number;
                              const item = ITEMS[key as ItemType];
                              const actualAmt = tradeAmount === 'MAX' ? count : Math.min(tradeAmount as number, count);
                              const totalValue = item.sellPrice * actualAmt;

                              return (
                                  <div key={key} className="flex justify-between items-center p-2 border border-gray-200 rounded hover:border-green-300 transition-all bg-white shadow-sm">
                                      <div className="flex-1 min-w-0 mr-2">
                                          <div className="font-bold text-xs truncate">{item.name}</div>
                                          <div className="text-[10px] text-gray-500">库存: {count}</div>
                                      </div>
                                      <button 
                                          onClick={() => onSellItem(key as ItemType, actualAmt)}
                                          className="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex flex-col items-center min-w-[70px]"
                                      >
                                          <span>卖出 {actualAmt}</span>
                                          <span className="text-[9px] opacity-80">+${totalValue}</span>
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
