
import React from 'react';
import { CellData, CellType, VisibilityState, TerrainType, BiomeType, DiscoveryType } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { IconFarm, IconBarn, IconHouse, IconWarehouse, IconCompost, IconMarket, IconWell, IconSchool, IconClinic, IconPark, IconBuild } from '../Icons';
import { Flag, Mountain, Trees, Waves, User, Sparkles, Smile, Frown, PackageCheck, Utensils, Zap } from 'lucide-react';

interface CellProps {
  cell: CellData;
  isSelected: boolean;
  onClick: () => void;
  canInteract?: boolean;
  minimal?: boolean; // For preview mode
}

const getLabelCN = (key: string): string => {
  if (BUILDINGS[key]) return BUILDINGS[key].name;
  if (ITEMS[key]) return ITEMS[key].name;
  if (key === CellType.EMPTY) return '空地';
  return key;
};

export const Cell: React.FC<CellProps> = ({ cell, isSelected, onClick, canInteract = true, minimal = false }) => {
  
  const getCellBg = () => {
    if (isSelected && !minimal) return "bg-green-50 border-2 border-green-600 z-10";
    
    // Borders
    const border = minimal ? "" : "border-r border-b border-gray-300";
    
    if (cell.visibility === VisibilityState.HIDDEN && !minimal) return `bg-[#d1d5db] border-r border-b border-gray-400`;

    if (cell.terrain === TerrainType.WATER) return `bg-blue-50 ${minimal ? '' : 'border-r border-b border-blue-200'}`;
    if (cell.terrain === TerrainType.MOUNTAIN) return `bg-stone-200 ${minimal ? '' : 'border-r border-b border-stone-300'}`;

    let base = "bg-white";
    if (cell.biome === BiomeType.DESERT) base = "bg-amber-50";
    else if (cell.biome === BiomeType.FOREST) base = "bg-emerald-50";
    else if (cell.biome === BiomeType.GRASSLAND) base = "bg-lime-50";

    if (!minimal && cell.type !== CellType.EMPTY) {
      switch (cell.type) {
        case CellType.FARM: return "bg-[#e8f5e9] border-r border-b border-green-200";
        case CellType.BARN: return "bg-orange-50 border-r border-b border-orange-200";
        case CellType.HOUSE: return "bg-blue-50 border-r border-b border-blue-200";
        case CellType.WAREHOUSE: return "bg-slate-100 border-r border-b border-slate-300";
        case CellType.COMPOST: return "bg-emerald-100 border-r border-b border-emerald-300";
        case CellType.MARKET: return "bg-purple-50 border-r border-b border-purple-200";
        case CellType.WELL: return "bg-cyan-50 border-r border-b border-cyan-200";
        case CellType.SCHOOL: return "bg-indigo-50 border-r border-b border-indigo-200";
        case CellType.CLINIC: return "bg-red-50 border-r border-b border-red-200";
        case CellType.PARK: return "bg-pink-50 border-r border-b border-pink-200";
        case CellType.SAWMILL: return "bg-amber-100 border-r border-b border-amber-300";
        case CellType.WORKSHOP: return "bg-slate-200 border-r border-b border-slate-400";
        case CellType.CAMP: return "bg-white border-2 border-blue-600";
      }
    }
    return `${base} ${border}`;
  };

  const renderContent = () => {
    if (minimal) return null;
    if (cell.visibility === VisibilityState.HIDDEN) return null;

    if (cell.type === CellType.EMPTY) {
      if (cell.isDiscoveryRevealed) {
        if (cell.discoveryType === DiscoveryType.RUIN) return <div className="flex justify-center items-center h-full opacity-50"><div className="text-[10px] text-gray-600">🏛️</div></div>;
        if (cell.discoveryType === DiscoveryType.WONDER) return <div className="flex justify-center items-center h-full opacity-50"><div className="text-[10px] text-purple-600">✨</div></div>;
        if (cell.discoveryType === DiscoveryType.RESOURCE_CACHE) return <div className="flex justify-center items-center h-full opacity-50"><div className="text-[10px] text-yellow-600">📦</div></div>;
        if (cell.discoveryType === DiscoveryType.ANOMALY) return <div className="flex justify-center items-center h-full opacity-50"><div className="text-[10px] text-red-600">🌀</div></div>;
      }

      if (cell.terrain === TerrainType.MOUNTAIN) return <div className="p-1 opacity-20"><Mountain size={12} /></div>;
      if (cell.terrain === TerrainType.WATER) return <div className="p-1 opacity-20"><Waves size={12} /></div>;
      if (cell.biome === BiomeType.FOREST) return <div className="p-1 opacity-20"><Trees size={12} /></div>;
      return "";
    }

    let label = getLabelCN(cell.type);
    if (cell.type === CellType.FARM || cell.type === CellType.BARN) {
      if (cell.item) label = getLabelCN(cell.item);
      else label = cell.type === CellType.FARM ? '空闲农田' : '空闲畜棚';
    }

    const percent = Math.floor(cell.growth);
    const bgStyle = (cell.readyToHarvest || cell.productReady) ? "bg-green-100 font-bold text-green-800" : "";
    
    // Animal Logic
    const isAnimal = cell.item && ITEMS[cell.item].isAnimal;
    const isHungry = isAnimal && !cell.fedToday;
    const isHappy = isAnimal && (cell.happiness || 0) > 80;
    const isUnhappy = isAnimal && (cell.happiness || 0) < 30;

    // Fertilizer Effect
    const hasFertilizer = (cell.fertilizerTurns || 0) > 0;

    return (
      <div className={`flex flex-col items-start leading-none ${bgStyle} w-full h-full p-1 relative overflow-hidden`}>
        <div className="flex justify-between w-full items-center">
            <span className="text-[10px] uppercase font-semibold text-ellipsis overflow-hidden whitespace-nowrap">{label}</span>
            {hasFertilizer && <Zap size={8} className="text-purple-600 fill-purple-600 animate-pulse" />}
        </div>
        
        {cell.item && (
          <div className="w-full bg-gray-200 h-1 mt-1 rounded-full overflow-hidden">
            <div className={`h-full transition-all ${hasFertilizer ? 'bg-purple-500' : 'bg-green-500'}`} style={{ width: `${percent}%` }}></div>
          </div>
        )}
        
        {/* Status Icons Row */}
        <div className="flex space-x-1 mt-auto">
            {cell.readyToHarvest && !isAnimal && <span className="text-[9px]">就绪</span>}
            
            {cell.productReady && <PackageCheck size={10} className="text-purple-600" />}
            
            {isAnimal && (
                <>
                   {isHungry && <Utensils size={10} className="text-red-500 animate-pulse" />} 
                   {isHappy && <Smile size={10} className="text-green-500" />}
                   {isUnhappy && <Frown size={10} className="text-gray-500" />}
                </>
            )}
            
            {cell.type === CellType.CAMP && <span className="text-[9px] text-blue-600"><Flag size={8} className="inline" /> HQ</span>}
        </div>

        {cell.landmarkDescription && <div className="absolute top-0 right-0 p-0.5"><Sparkles size={8} className="text-purple-500" /></div>}
      </div>
    );
  };

  return (
    <div
      onClick={canInteract ? onClick : undefined}
      className={`w-full h-full relative outline-none transition-colors duration-75 ${getCellBg()} ${canInteract ? 'cursor-cell' : ''}`}
      title={minimal ? cell.terrain : undefined}
    >
      {renderContent()}
      {!minimal && isSelected && <div className="absolute bottom-[-3px] right-[-3px] w-2 h-2 bg-green-600 z-20 border border-white shadow-sm pointer-events-none"></div>}
    </div>
  );
};
