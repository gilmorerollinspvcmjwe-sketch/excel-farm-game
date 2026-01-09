
import React, { useState } from 'react';
import { ToolType, ItemType, ItemCategory } from '../../types';
import { ITEMS } from '../../data/items';
import { MousePointer2, Hammer, Droplets, Sprout, Axe, ArrowRight, Hand, Cookie, ZapOff, FlaskConical, Pickaxe, HardHat, Anchor } from 'lucide-react';
import { IconBarn } from '../Icons';
import { DynamicIcon } from '../Icons';

interface ToolbarProps {
  selectedTool: ToolType;
  selectedSeed: ItemType | null;
  onSelectTool: (tool: ToolType) => void;
  onSelectSeed: (item: ItemType) => void;
  onNextDay: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ selectedTool, selectedSeed, onSelectTool, onSelectSeed, onNextDay }) => {
  const [activeCategory, setActiveCategory] = useState<'NONE' | 'FARM' | 'RANCH' | 'TOOLS'>('NONE');

  const handleCatClick = (cat: 'NONE' | 'FARM' | 'RANCH' | 'TOOLS') => {
      setActiveCategory(activeCategory === cat ? 'NONE' : cat);
  };

  const SubButton = ({ tool, item, icon, label, onClick }: any) => {
      const isSelected = selectedTool === tool && (!item || selectedSeed === item);
      return (
          <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className={`flex flex-col items-center justify-center w-10 h-10 m-1 rounded border shadow-sm transition-all
                ${isSelected ? 'bg-blue-100 border-blue-500' : 'bg-white border-gray-200 hover:bg-gray-50'}
            `}
            title={label}
          >
              <div className="scale-75">{icon}</div>
              <span className="text-[8px] truncate max-w-full px-1">{label}</span>
          </button>
      );
  };

  // Dynamic Item Lists
  const seedItems = Object.values(ITEMS).filter(i => i.category === ItemCategory.SEED && !i.isAnimal);
  const animalItems = Object.values(ITEMS).filter(i => i.category === ItemCategory.ANIMAL || (i.category === ItemCategory.SEED && i.isAnimal));
  const baitItems = Object.values(ITEMS).filter(i => i.category === ItemCategory.BAIT);

  return (
    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex flex-col items-center z-50">
        
        {/* Level 2 Menu (Popup) */}
        {activeCategory !== 'NONE' && (
            <div className="bg-white/95 backdrop-blur border border-gray-300 shadow-xl rounded-lg p-2 mb-2 flex gap-2 animate-in slide-in-from-bottom-2 fade-in duration-200 max-w-[90vw] overflow-x-auto">
                
                {activeCategory === 'FARM' && (
                    <>
                        <SubButton tool={ToolType.HOE} icon={<Hammer className="text-stone-600"/>} label="耕地" onClick={() => onSelectTool(ToolType.HOE)} />
                        <SubButton tool={ToolType.WATER} icon={<Droplets className="text-blue-500"/>} label="浇水" onClick={() => onSelectTool(ToolType.WATER)} />
                        <SubButton tool={ToolType.FERTILIZE} icon={<FlaskConical className="text-purple-500"/>} label="施肥" onClick={() => onSelectTool(ToolType.FERTILIZE)} />
                        <div className="w-[1px] bg-gray-300 mx-1"></div>
                        
                        {/* Dynamic Seeds */}
                        {seedItems.map(item => (
                             <SubButton 
                                key={item.type} 
                                tool={ToolType.SEED} 
                                item={item.type} 
                                icon={item.iconName ? <DynamicIcon name={item.iconName} size={20} className="text-green-600"/> : <Sprout className="text-green-600"/>} 
                                label={item.name} 
                                onClick={() => {onSelectSeed(item.type); onSelectTool(ToolType.SEED);}} 
                             />
                        ))}
                    </>
                )}

                {activeCategory === 'RANCH' && (
                    <>
                        <SubButton tool={ToolType.FEED} icon={<Cookie className="text-amber-600"/>} label="喂食" onClick={() => onSelectTool(ToolType.FEED)} />
                        <SubButton tool={ToolType.INTERACT} icon={<Hand className="text-pink-500"/>} label="抚摸" onClick={() => onSelectTool(ToolType.INTERACT)} />
                        <div className="w-[1px] bg-gray-300 mx-1"></div>
                        
                        {/* Dynamic Animals */}
                        {animalItems.map(item => (
                             <SubButton 
                                key={item.type} 
                                tool={ToolType.SEED} 
                                item={item.type} 
                                icon={item.iconName ? <DynamicIcon name={item.iconName} size={20} className="text-amber-700"/> : <IconBarn/>} 
                                label={item.name} 
                                onClick={() => {onSelectSeed(item.type); onSelectTool(ToolType.SEED);}} 
                             />
                        ))}
                         <div className="w-[1px] bg-gray-300 mx-1"></div>
                         {/* Bait */}
                        {baitItems.map(item => (
                             <SubButton 
                                key={item.type} 
                                tool={ToolType.SEED} 
                                item={item.type} 
                                icon={<Anchor className="text-blue-600"/>} 
                                label={item.name} 
                                onClick={() => {onSelectSeed(item.type); onSelectTool(ToolType.SEED);}} 
                             />
                        ))}
                    </>
                )}

                {activeCategory === 'TOOLS' && (
                    <>
                        <SubButton tool={ToolType.BUILD} icon={<HardHat className="text-yellow-600"/>} label="建造" onClick={() => onSelectTool(ToolType.BUILD)} />
                        <SubButton tool={ToolType.GATHER} icon={<Pickaxe className="text-stone-600"/>} label="采集" onClick={() => onSelectTool(ToolType.GATHER)} />
                        <SubButton tool={ToolType.HARVEST} icon={<Axe className="text-orange-600"/>} label="收获" onClick={() => onSelectTool(ToolType.HARVEST)} />
                        <SubButton tool={ToolType.DESTROY} icon={<ZapOff className="text-red-600"/>} label="铲除" onClick={() => onSelectTool(ToolType.DESTROY)} />
                    </>
                )}
            </div>
        )}

        {/* Level 1 Menu (Main Tabs) */}
        <div className="bg-white/90 backdrop-blur border border-gray-300 shadow-2xl rounded-xl p-2 flex items-end gap-1">
            <button 
                onClick={() => { onSelectTool(ToolType.CURSOR); setActiveCategory('NONE'); }}
                className={`flex flex-col items-center justify-center w-14 h-14 rounded border transition-all ${selectedTool === ToolType.CURSOR ? 'bg-blue-100 border-blue-500' : 'bg-white hover:bg-gray-50'}`}
            >
                <MousePointer2 size={20} />
                <span className="text-[10px] font-bold">选择</span>
            </button>

            <button 
                onClick={() => handleCatClick('FARM')}
                className={`flex flex-col items-center justify-center w-14 h-14 rounded border transition-all ${activeCategory === 'FARM' ? 'bg-green-100 border-green-500' : 'bg-white hover:bg-gray-50'}`}
            >
                <Sprout size={20} className="text-green-600" />
                <span className="text-[10px] font-bold">农业</span>
            </button>

            <button 
                onClick={() => handleCatClick('RANCH')}
                className={`flex flex-col items-center justify-center w-14 h-14 rounded border transition-all ${activeCategory === 'RANCH' ? 'bg-orange-100 border-orange-500' : 'bg-white hover:bg-gray-50'}`}
            >
                <IconBarn />
                <span className="text-[10px] font-bold">畜牧/渔</span>
            </button>

            <button 
                onClick={() => handleCatClick('TOOLS')}
                className={`flex flex-col items-center justify-center w-14 h-14 rounded border transition-all ${activeCategory === 'TOOLS' ? 'bg-gray-200 border-gray-500' : 'bg-white hover:bg-gray-50'}`}
            >
                <Axe size={20} className="text-gray-600" />
                <span className="text-[10px] font-bold">工具</span>
            </button>

            <div className="w-[1px] h-10 bg-gray-300 mx-1 self-center"></div>

            <button 
                onClick={onNextDay}
                className="flex flex-col items-center justify-center w-16 h-14 rounded bg-[#217346] text-white shadow-md hover:bg-[#1a5c38] active:scale-95 transition-all"
            >
                <ArrowRight size={20} />
                <span className="text-[10px] font-bold mt-1">结束一天</span>
            </button>
        </div>
    </div>
  );
};
