
import React from 'react';
import { CellData, CellType, VisibilityState, TerrainType, BiomeType, DiscoveryType, DisasterType, MapOverlay, EffectEvent, HazardType } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { Flag, Mountain, Trees, Waves, Sparkles, PackageCheck, Utensils, Zap, Flame, Bug, Lock, Hammer, User, Anchor, Clock, Skull, AlertTriangle, Snowflake, Sun } from 'lucide-react';
import { FloatingBubble } from './FloatingBubble';

interface CellProps {
  cell: CellData;
  isSelected: boolean;
  onClick: () => void;
  canInteract?: boolean;
  minimal?: boolean; 
  zoneColor?: string;
  overlayMode?: MapOverlay;
  playerId?: string;
  activeEffects?: EffectEvent[]; 
}

const getLabelCN = (key: string): string => {
  if (BUILDINGS[key]) return BUILDINGS[key].name;
  if (ITEMS[key]) return ITEMS[key].name;
  if (key === CellType.EMPTY) return '';
  if (key === CellType.CONSTRUCTION) return '施工中';
  return key;
};

export const Cell: React.FC<CellProps> = ({ cell, isSelected, onClick, canInteract = true, minimal = false, zoneColor, overlayMode = MapOverlay.NONE, playerId, activeEffects = [] }) => {
  
  const isMerged = !!cell.mergeData;
  const isMaster = cell.mergeData?.isMaster;
  
  const animDelay = minimal ? 0 : ((cell.x * 3 + cell.y * 7) % 20) * 0.2; 
  const delayStyle = { animationDelay: `-${animDelay}s` };

  // Base Styling
  const getCellBg = () => {
    // PREVIEW MODE (MINIMAL) - STRICT 5 COLORS
    if (minimal) {
        if (cell.terrain === TerrainType.WATER) return 'bg-blue-400';
        if (cell.terrain === TerrainType.MOUNTAIN) return 'bg-gray-500';
        if (cell.terrain === TerrainType.DESERT) return 'bg-orange-300';
        if (cell.terrain === TerrainType.SNOW) return 'bg-white';
        return 'bg-green-400'; // Default Plains
    }

    // GAMEPLAY MODE
    if (cell.visibility === VisibilityState.HIDDEN) return `bg-slate-200`; 
    
    if (playerId && cell.ownerId !== playerId && cell.type === CellType.EMPTY) {
        return "bg-gray-200"; 
    }

    if (cell.type === CellType.CONSTRUCTION) {
        return "bg-[repeating-linear-gradient(45deg,#fcd34d,#fcd34d_10px,#fbbf24_10px,#fbbf24_20px)]"; 
    }

    // Terrain Colors
    if (cell.terrain === TerrainType.WATER) return `bg-cyan-100`; 
    if (cell.terrain === TerrainType.MOUNTAIN) return `bg-stone-200`; 
    if (cell.terrain === TerrainType.DESERT) return `bg-orange-100`;
    if (cell.terrain === TerrainType.SNOW) return `bg-slate-100`;

    let base = "bg-white"; 
    if (cell.biome === BiomeType.DESERT) base = "bg-yellow-100";
    else if (cell.biome === BiomeType.FOREST) base = "bg-green-50";
    else if (cell.biome === BiomeType.GRASSLAND) base = "bg-emerald-50/30";
    else if (cell.biome === BiomeType.SNOW) base = "bg-blue-50";

    return base;
  };

  const getCellBorder = () => {
     if (minimal) return "";
     return "border-r border-b border-gray-300"; 
  }

  const renderOverlay = () => {
      if (overlayMode === MapOverlay.FERTILITY) {
          const opacity = cell.fertility * 0.5;
          return <div className="absolute inset-0 z-20 pointer-events-none bg-green-500" style={{opacity}} />;
      }
      if (overlayMode === MapOverlay.RICHNESS) {
          const opacity = (cell.resourceValue / 200) * 0.5;
          return <div className="absolute inset-0 z-20 pointer-events-none bg-amber-500" style={{opacity}} />;
      }
      if (overlayMode === MapOverlay.OWNERSHIP && cell.ownerId === playerId) {
          return <div className="absolute inset-0 z-20 pointer-events-none border-2 border-blue-500/50 bg-blue-500/10" />;
      }
      return null;
  };

  const renderZoneOverlay = () => {
      if (!zoneColor || minimal) return null;
      if (overlayMode === MapOverlay.ZONES) {
           return <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{backgroundColor: zoneColor}} />;
      }
      return null;
  };

  const renderContent = () => {
    if (minimal) return null;
    if (cell.visibility === VisibilityState.HIDDEN) return null;
    if (isMerged && !isMaster) return null;

    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        // ... Construction rendering logic same as before ...
        const { currentProgress, totalDuration, targetBuildingType } = cell.constructionData;
        const pct = Math.min(100, Math.floor((currentProgress / totalDuration) * 100));
        return (
            <div className="flex flex-col items-center justify-center w-full h-full p-1 relative z-10 bg-white/80 m-1 rounded shadow-sm">
                <div className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                    <Hammer size={10} className={cell.workerId ? "animate-hammer" : ""} /> 施工
                </div>
                <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-amber-500" style={{width: `${pct}%`}}></div>
                </div>
            </div>
        );
    }

    // EMPTY CELLS + HAZARDS
    if (cell.type === CellType.EMPTY) {
      if (cell.isDiscoveryRevealed) {
        return <div className="flex justify-center items-center h-full opacity-60 text-[10px] animate-pulse">?</div>;
      }
      
      // HAZARDS (Highest Priority visual on Empty)
      if (cell.hazardType && cell.hazardType !== HazardType.NONE) {
          let icon = null;
          let color = "";
          if (cell.hazardType === HazardType.THORNS) { icon = <AlertTriangle size={20}/>; color = "text-purple-800"; }
          if (cell.hazardType === HazardType.BOULDER) { icon = <Mountain size={20}/>; color = "text-gray-600"; }
          if (cell.hazardType === HazardType.QUICKSAND) { icon = <Waves size={20}/>; color = "text-orange-400"; }
          if (cell.hazardType === HazardType.FROST) { icon = <Snowflake size={20}/>; color = "text-blue-400"; }
          
          return (
              <div className={`flex items-center justify-center h-full ${color} animate-pulse`} title={cell.hazardType}>
                  {icon}
              </div>
          );
      }

      if (cell.terrain === TerrainType.MOUNTAIN) return <div className="flex items-center justify-center h-full opacity-20"><Mountain size={24} className="text-stone-600"/></div>;
      if (cell.terrain === TerrainType.DESERT) return <div className="flex items-center justify-center h-full opacity-20"><Sun size={24} className="text-orange-500"/></div>;
      if (cell.terrain === TerrainType.SNOW) return <div className="flex items-center justify-center h-full opacity-20"><Snowflake size={24} className="text-blue-300"/></div>;
      
      if (cell.terrain === TerrainType.WATER) return (
          <div className="flex items-center justify-center h-full opacity-20 animate-float" style={delayStyle}>
              <Waves size={24} className="text-cyan-600"/>
          </div>
      );
      
      if (cell.biome === BiomeType.FOREST) return (
          <div className="flex items-center justify-center h-full opacity-15 animate-sway" style={delayStyle}>
              <Trees size={24} className="text-green-800"/>
          </div>
      );
      
      if (cell.disasterType === DisasterType.FIRE) {
          return <div className="absolute inset-0 flex items-center justify-center bg-red-500/10"><Flame size={24} className="text-red-500 animate-bounce" /></div>;
      }
      return "";
    }

    // BUILDINGS & ITEMS
    let label = getLabelCN(cell.type);
    let subLabel = "";
    
    if (cell.type === CellType.FARM || cell.type === CellType.BARN) {
      if (cell.item) {
          label = getLabelCN(cell.item);
          if (ITEMS[cell.item].maxStages) {
              const maxS = ITEMS[cell.item].maxStages || 1;
              const curS = cell.currentStage || 0;
              if (curS >= maxS) subLabel = "成熟";
              else subLabel = `${Math.floor(cell.growth)}% (S${curS})`;
          } else {
              subLabel = `${Math.floor(cell.growth)}%`;
          }
      } else {
          label = cell.type === CellType.FARM ? '空闲' : '空棚';
          subLabel = "";
      }
    }

    // Fishing Logic (Condensed for brevity in XML output)
    if (cell.type === CellType.FISHING_HUT) {
        if (cell.fishingData) {
            if (cell.fishingData.caughtItem) { label = "有鱼!"; subLabel = "可收获"; } 
            else if (cell.fishingData.isFishing) { label = "捕鱼中"; subLabel = `${Math.ceil(cell.fishingData.catchTimer)}天`; } 
            else { label = "空闲"; subLabel = "需诱饵"; }
        }
    }

    const isReady = cell.readyToHarvest || cell.productReady;
    const isAnimal = cell.item && ITEMS[cell.item].isAnimal;
    const isHungry = isAnimal && !cell.fedToday;
    
    let mainIconClass = "";
    if (isReady) mainIconClass = "animate-breathe";
    else if (cell.type === CellType.FARM && cell.item && !isAnimal) mainIconClass = "animate-sway";
    else if (isAnimal && (cell.happiness || 0) > 50) mainIconClass = "animate-sway";

    const sortedEffects = [...activeEffects].sort((a, b) => a.createdAt - b.createdAt);

    return (
      <div 
        className={`flex flex-col items-center justify-center w-full h-full p-1 relative transition-all duration-300`}
        style={isMerged && isMaster ? { 
            width: `calc(${cell.mergeData!.width * 6}rem)`, 
            height: `calc(${cell.mergeData!.height * 4}rem)`,
            zIndex: 30, position: 'absolute', top: 0, left: 0,
            background: 'inherit', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            borderRadius: '0.2rem', border: '2px solid rgba(0,0,0,0.1)',
            backgroundColor: (zoneColor && overlayMode === MapOverlay.ZONES) ? `${zoneColor}20` : '#fff' 
        } : {}}
      >
        <div className={`flex flex-col items-center z-10 relative w-full ${mainIconClass}`} style={delayStyle}>
            <span className={`text-[12px] font-bold text-slate-700 truncate ${isReady ? 'text-green-700' : ''}`}>
                {label}
            </span>
            {(cell.fertilizerTurns || 0) > 0 && <Zap size={10} className="text-purple-600 fill-purple-600 absolute top-0 right-0" />}
        </div>
        
        {subLabel && (
             <div className="w-full text-center">
                 <div className={`w-10 h-1 rounded-full mx-auto mt-1 overflow-hidden relative ${cell.type === CellType.FISHING_HUT ? 'bg-blue-200' : 'bg-gray-200'}`}>
                     <div 
                        className={`h-full ${cell.type === CellType.FISHING_HUT ? 'bg-blue-600' : 'bg-green-500'}`} 
                        style={{width: cell.type === CellType.FISHING_HUT && cell.fishingData?.isFishing ? '100%' : (cell.item ? `${cell.growth}%` : '0%')}}
                     ></div>
                 </div>
                 <div className="text-[7px] text-gray-400 mt-0.5 scale-90">{subLabel}</div>
             </div>
        )}

        {cell.workerId && (
            <div className="absolute top-1 left-1 z-10 bg-blue-100 rounded-full p-0.5 border border-blue-200 shadow-sm animate-work" style={delayStyle}>
                <User size={8} className="text-blue-600" />
            </div>
        )}

        {/* Indicators */}
        <div className="absolute top-1 right-1 flex flex-col items-end space-y-0.5 z-10">
            {cell.readyToHarvest && !isAnimal && <div className="p-0.5 bg-green-100 rounded-full"><PackageCheck size={12} className="text-green-600" /></div>}
            {(cell.productReady || (cell.fishingData?.caughtItem)) && <PackageCheck size={12} className="text-purple-600 animate-bounce" />}
            {isHungry && <Utensils size={12} className="text-red-500 animate-pulse" />}
            {cell.type === CellType.CAMP && <Flag size={12} className="text-blue-600 fill-blue-600" />}
        </div>

        {/* Disaster Overlays */}
        {cell.disasterType === DisasterType.FIRE && <div className="absolute inset-0 flex items-center justify-center bg-red-500/30 z-20"><Flame size={24} className="text-red-600 animate-bounce" /></div>}
        
        {sortedEffects.map((eff, index) => (
            <FloatingBubble key={eff.id} effect={eff} index={index} />
        ))}
      </div>
    );
  };

  return (
    <div 
        onClick={onClick}
        className={`w-full h-full relative box-border ${getCellBg()} ${getCellBorder()} ${isSelected ? 'ring-2 ring-blue-600 z-50' : (canInteract ? 'hover:brightness-95' : '')} ${!canInteract ? 'cursor-default' : 'cursor-pointer'}`}
    >
        {renderZoneOverlay()}
        {renderOverlay()}
        {renderContent()}
    </div>
  );
};
