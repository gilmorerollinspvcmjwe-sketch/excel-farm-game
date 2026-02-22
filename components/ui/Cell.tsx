
import React, { useMemo } from 'react';
import { CellData, CellType, VisibilityState, TerrainType, BiomeType, DisasterType, MapOverlay, EffectEvent, HazardType, AnimalTag, SoilState, SeasonType, WeatherType, RoadLevel } from '../../types';
import { BUILDINGS, ITEMS, TERRAINS } from '../../data/gameData';
import { Flag, Mountain, Trees, Waves, PackageCheck, Utensils, Zap, Flame, Hammer, User, AlertTriangle, Snowflake, Sun, Castle, Skull, Thermometer, Construction } from 'lucide-react';
import { FloatingBubble } from './FloatingBubble';
import { RoamingAnimal, AnimalStatus } from './RoamingAnimal';
import { calculateTemperature } from '../../systems/environmentSystem';

interface CellProps {
  cell: CellData;
  isSelected: boolean;
  onClick: () => void;
  canInteract?: boolean;
  minimal?: boolean; 
  zoneColor?: string;
  zoneName?: string; 
  overlayMode?: MapOverlay;
  playerId?: string;
  activeEffects?: EffectEvent[]; 
  season?: SeasonType; 
  weather?: WeatherType; 
  weatherTempModifier?: number; // New Prop
}

const getLabelCN = (key: string): string => {
  if (BUILDINGS[key]) return BUILDINGS[key].name;
  if (ITEMS[key]) return ITEMS[key].name;
  if (key === CellType.EMPTY) return '';
  if (key === CellType.CONSTRUCTION) return '施工中';
  if (key === CellType.DUNGEON_ENTRANCE) return '危险区域';
  return key;
};

export const Cell: React.FC<CellProps> = ({ cell, isSelected, onClick, canInteract = true, minimal = false, zoneColor, zoneName, overlayMode = MapOverlay.NONE, playerId, activeEffects = [], season = SeasonType.SPRING, weather = WeatherType.SUNNY, weatherTempModifier }) => {
  
  const isMerged = !!cell.mergeData;
  const isMaster = cell.mergeData?.isMaster;
  
  const animDelay = minimal ? 0 : ((cell.x * 3 + cell.y * 7) % 20) * 0.2; 
  const delayStyle = { animationDelay: `-${animDelay}s` };

  const mergeW = cell.mergeData?.width || 1;
  const mergeH = cell.mergeData?.height || 1;

  const visualRandom = useMemo(() => {
      const seed = cell.x * 13 + cell.y * 7; 
      const flipMain = (seed % 2) === 0; 
      return { flipMain };
  }, [cell.x, cell.y]);

  // --- LOCAL TEMP CALC (Visual) ---
  const terrainMod = TERRAINS[cell.terrain]?.baseTemperature || 0;
  // Pass weatherTempModifier to calculation
  const baseAmbient = calculateTemperature(season, weather, weatherTempModifier);
  const localTemp = baseAmbient + terrainMod;
  
  const isFrozen = localTemp < 0 && (cell.terrain === TerrainType.WATER || cell.type === CellType.FISHING_HUT);
  // Using explicit Heat Wave check OR temp > 35 for visual dry effect
  const isDry = (weather === WeatherType.HEAT_WAVE || localTemp > 35) && (cell.terrain === TerrainType.WATER || cell.type === CellType.FISHING_HUT);

  // --- ROAD & BRIDGE CHECK ---
  const hasRoad = cell.roadLevel !== RoadLevel.NONE;
  const isBridge = hasRoad && cell.terrain === TerrainType.WATER;
  const isMountainPath = hasRoad && cell.terrain === TerrainType.MOUNTAIN;

  // --- INFRA TASK CHECK ---
  const hasInfraTask = !!cell.infrastructureTask;

  // --- DYNAMIC SEASONAL PALETTE ---
  const getCellBg = () => {
    if (minimal) {
        if (cell.terrain === TerrainType.WATER) return 'bg-blue-400';
        if (cell.terrain === TerrainType.MOUNTAIN) return 'bg-gray-500';
        if (cell.terrain === TerrainType.DESERT) return 'bg-orange-300';
        if (cell.terrain === TerrainType.SNOW) return 'bg-white';
        return 'bg-green-400';
    }

    if (cell.visibility === VisibilityState.HIDDEN) return `bg-slate-200`; 
    
    if (cell.type === CellType.DUNGEON_ENTRANCE) return "bg-purple-900"; 

    if (playerId && cell.ownerId !== playerId && cell.type === CellType.EMPTY) {
        return "bg-gray-200"; 
    }

    if (cell.type === CellType.CONSTRUCTION) {
        return "bg-[repeating-linear-gradient(45deg,#fcd34d,#fcd34d_10px,#fbbf24_10px,#fbbf24_20px)]"; 
    }
    
    // --- 1. SPECIAL TERRAINS (Water, Mountain, etc) ---
    if (cell.terrain === TerrainType.WATER) {
        // Bridges override water color slightly to look like foundation, but renderRoadLayer handles texture
        if (isBridge) return "bg-cyan-50"; 
        
        if (isFrozen) return "bg-blue-100"; // Frozen White-ish
        if (isDry) return "bg-stone-300";   // Dried Mud
        if (season === SeasonType.WINTER) return "bg-blue-200"; // Icy
        if (season === SeasonType.AUTUMN) return "bg-cyan-200"; // Cooler
        return "bg-cyan-100"; // Default
    }
    
    if (cell.terrain === TerrainType.MOUNTAIN) {
        if (isMountainPath) return "bg-stone-300"; // Slightly lighter for path
        if (season === SeasonType.WINTER) return "bg-slate-300"; // Snowy peaks
        if (season === SeasonType.AUTUMN) return "bg-stone-300";
        return "bg-stone-200"; 
    }

    if (cell.terrain === TerrainType.DESERT) {
        if (season === SeasonType.WINTER) return "bg-orange-50"; // Cold sand
        return "bg-orange-100";
    }

    if (cell.terrain === TerrainType.SNOW) return "bg-slate-100";

    // --- 2. BIOME COLORS (Plains/Forest) ---
    // Autumn
    if (season === SeasonType.AUTUMN) {
        if (cell.biome === BiomeType.FOREST) return "bg-orange-100"; // Fall colors
        return "bg-amber-100"; // Withered grass
    }

    // Winter
    if (season === SeasonType.WINTER) {
        if (cell.biome === BiomeType.FOREST) return "bg-stone-200"; // Dead forest
        return "bg-slate-100"; // Snow covered plains
    }

    // Spring / Summer (Default Green)
    if (cell.biome === BiomeType.FOREST) return "bg-green-50";
    if (cell.biome === BiomeType.GRASSLAND) return "bg-emerald-50/30";
    
    return "bg-white"; // Fallback
  };

  const getCellBorder = () => {
     if (minimal) return "";
     // Stone roads get specific borders to look like paved blocks
     if (cell.roadLevel === RoadLevel.STONE && !isBridge) {
         return "border border-slate-300/50";
     }
     return "border-r border-b border-gray-300"; 
  }

  // --- 2.5D ELEVATION LOGIC ---
  const getElevationStyle = (): React.CSSProperties => {
    if (overlayMode !== MapOverlay.ELEVATION || minimal || cell.visibility === VisibilityState.HIDDEN) return {};
    
    // Config: Height (px) and Side Color (Darker variant of top)
    let y = 0;
    let sideColor = '#9ca3af'; // default gray-400
    let isWater = false;

    // 1. Terrain Base
    if (cell.terrain === TerrainType.WATER) { 
        if (isBridge) {
            // Bridges are elevated slightly above water
            y = 2; 
            sideColor = cell.roadLevel === RoadLevel.STONE ? '#64748b' : '#78350f'; // Stone vs Wood color
        } else {
            isWater = true; 
            // Water doesn't go up, it stays flat but gets depth via inset shadow
            sideColor = '#06b6d4'; // cyan-500
        }
    } 
    else if (cell.terrain === TerrainType.MOUNTAIN) { y = 12; sideColor = '#78716c'; } // stone-500
    else if (cell.terrain === TerrainType.DESERT) { y = 2; sideColor = '#fdba74'; } // orange-300
    else if (cell.terrain === TerrainType.SNOW) { y = 2; sideColor = '#cbd5e1'; } // slate-300
    else { y = 0; sideColor = '#d1d5db'; } // plains/grass

    // 2. Buildings & Features (Add to terrain height)
    if (cell.type === CellType.FARM) { y += 3; sideColor = '#86efac'; } // green-300
    else if (cell.type === CellType.WELL) { y += 6; sideColor = '#67e8f9'; } // cyan-300
    else if (cell.type === CellType.CAMP) { y += 14; sideColor = '#fcd34d'; } // amber-300
    else if (cell.type === CellType.MUSEUM) { y += 16; sideColor = '#f59e0b'; } // amber-500
    else if (cell.type === CellType.FISHING_HUT || cell.type === CellType.CRAB_TRAP || cell.type === CellType.FISHING_NET || cell.type === CellType.LONGLINE) { 
        y += 6; sideColor = '#93c5fd'; // blue-300
    }
    else if (cell.type === CellType.DUNGEON_ENTRANCE) { y += 8; sideColor = '#581c87'; } // purple-900
    else if (( [CellType.BARN, CellType.HOUSE, CellType.WAREHOUSE, CellType.SAWMILL, CellType.KITCHEN] as string[] ).includes(cell.type)) { 
        y += 10; sideColor = '#d1d5db'; // gray-300
    }
    else if (cell.type === CellType.CONSTRUCTION) { y += 2; sideColor = '#fde047'; } // yellow-300
    
    // Hazards
    if (cell.hazardType === HazardType.BOULDER) { y += 8; sideColor = '#57534e'; }

    // Merge Bonus (Massive structures feeling)
    if (isMerged && isMaster) y += 6;

    // --- STYLE GENERATION ---
    const style: React.CSSProperties = {
        transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s',
        zIndex: isSelected ? 100 : undefined, 
    };

    if (isWater) {
        // Water Effect: Inner Shadow for depth, no translation
        style.boxShadow = 'inset 0 0 12px rgba(6,182,212, 0.4)'; // Cyan glow/depth
        style.transform = 'translateY(0)';
    } else if (y > 0) {
        // Solid Block Effect
        style.transform = `translateY(-${y}px)`;
        style.boxShadow = `
            0 ${y}px 0 ${sideColor},
            0 ${y + 4}px 6px rgba(0,0,0,0.15)
        `;
        style.borderTop = '1px solid rgba(255,255,255,0.6)';
    }

    return style;
  };

  // --- RENDER ROAD LAYER ---
  const renderRoadLayer = () => {
      if (minimal || cell.visibility === VisibilityState.HIDDEN) return null;
      
      const renderTaskBlueprint = () => {
          if (!hasInfraTask) return null;
          // Blueprint style: Dashed border + Overlay
          return (
              <div className="absolute inset-0 z-10 pointer-events-none">
                  <div className="w-full h-full border-2 border-dashed border-yellow-400 bg-yellow-100/20 flex items-center justify-center">
                       <Construction size={16} className="text-yellow-600 animate-pulse opacity-70"/>
                  </div>
              </div>
          );
      };

      // 1. Dirt Road (Level 1)
      if (cell.roadLevel === RoadLevel.DIRT) {
          if (isBridge) {
              // Wooden Bridge Look (Horizontal stripes)
              return (
                  <div className="absolute inset-0 z-0 opacity-80"
                       style={{
                          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(120, 53, 15, 0.2) 3px, rgba(120, 53, 15, 0.2) 4px)',
                          backgroundColor: 'rgba(236, 254, 255, 0.4)' // Keep some water tint
                       }}
                  />
              );
          }
          if (isMountainPath) {
              // Mountain Path (Gravel texture)
              return <div className="absolute inset-0 z-0 bg-amber-900/10 mix-blend-multiply" />;
          }
          // Standard Dirt Path
          return <div className="absolute inset-0 z-0 bg-amber-900/5 border-2 border-dashed border-amber-900/20" />;
      }

      // 2. Stone Road (Level 2)
      if (cell.roadLevel === RoadLevel.STONE) {
          if (isBridge) {
              // Stone Bridge (Solid with edges)
              return <div className="absolute inset-0 z-0 bg-slate-200 border-x-2 border-slate-400" />;
          }
          if (isMountainPath) {
             // Paved Mountain Path
             return <div className="absolute inset-0 z-0 bg-slate-600/10 border border-slate-500/20" />;
          }
          // Standard Stone Pavement (Dots/Grid)
          return (
              <div className="absolute inset-0 z-0 bg-slate-500/5"
                   style={{
                      backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.15) 1px, transparent 1px)',
                      backgroundSize: '4px 4px'
                   }}
              />
          );
      }
      
      // If roadLevel is NONE but task exists, show blueprint overlay ON TOP of terrain but underneath content
      if (cell.roadLevel === RoadLevel.NONE && hasInfraTask) {
          return renderTaskBlueprint();
      }

      return null;
  };

  const renderOverlay = () => {
      // ... (Overlay Logic remains same)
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
      if (overlayMode === MapOverlay.LOGISTICS) {
          if (cell.logistics?.hubId) {
             const maxVisRange = 10;
             const intensity = Math.max(0.1, 1.0 - (cell.logistics.distance / maxVisRange));
             const baseColor = hasRoad ? (cell.roadLevel === RoadLevel.STONE ? 'bg-indigo-500' : 'bg-amber-500') : 'bg-green-500';
             
             return (
                 <div className={`absolute inset-0 z-20 pointer-events-none ${baseColor}`} style={{opacity: intensity * 0.4}}>
                     <div className="absolute bottom-0 right-0 text-[8px] text-white font-mono bg-black/50 px-1 rounded-tl">
                         {cell.logistics.distance.toFixed(0)}
                     </div>
                 </div>
             );
          } else if (cell.type !== CellType.EMPTY && cell.type !== CellType.CAMP && !isMountainPath && !isBridge && (cell.terrain === TerrainType.MOUNTAIN || cell.terrain === TerrainType.WATER)) {
              return <div className="absolute inset-0 z-20 pointer-events-none bg-red-500/30 flex items-center justify-center text-[10px] text-white font-bold">X</div>;
          } else if (cell.logistics && !cell.logistics.hubId) {
               return <div className="absolute inset-0 z-20 pointer-events-none bg-red-500/30 flex items-center justify-center text-[10px] text-white font-bold">!</div>;
          }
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

  // --- DYNAMIC ICON COLORS ---
  const getTreeColor = () => {
      if (season === SeasonType.AUTUMN) return "text-orange-700";
      if (season === SeasonType.WINTER) return "text-stone-500";
      return "text-green-800";
  };

  const getWaterColor = () => {
      if (isFrozen) return "text-white opacity-80";
      if (isDry) return "text-stone-500";
      if (season === SeasonType.WINTER) return "text-blue-300";
      return "text-cyan-600";
  };

  const renderContent = () => {
    if (minimal) return null;
    if (cell.visibility === VisibilityState.HIDDEN) return null;
    if (isMerged && !isMaster) return null;

    if (cell.type === CellType.DUNGEON_ENTRANCE) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-purple-200 animate-pulse">
                <Castle size={28} className="drop-shadow-lg filter"/>
                <div className="absolute top-1 right-1"><Skull size={10} className="text-red-400"/></div>
            </div>
        );
    }

    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        const { currentProgress, totalDuration, mode } = cell.constructionData;
        const pct = Math.min(100, Math.floor((currentProgress / totalDuration) * 100));
        let label = "施工";
        if (mode === 'UPGRADE') label = "升级中";
        else if (mode === 'DEMOLISH') label = "拆除中";
        else if (mode === 'RELOCATE') label = "搬迁中";

        return (
            <div className="flex flex-col items-center justify-center w-full h-full p-1 relative z-10 bg-white/80 m-1 rounded shadow-sm">
                <div className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                    <Hammer size={10} className={cell.workerId ? "animate-hammer" : ""} /> {label}
                </div>
                <div className="w-full h-1.5 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-amber-500" style={{width: `${pct}%`}}></div>
                </div>
            </div>
        );
    }

    if (cell.type === CellType.EMPTY) {
      if (cell.isDiscoveryRevealed) {
        return <div className="flex justify-center items-center h-full opacity-60 text-[10px] animate-pulse">?</div>;
      }
      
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

      if (cell.terrain === TerrainType.MOUNTAIN && !isMountainPath) return <div className="flex items-center justify-center h-full opacity-20"><Mountain size={24} className="text-stone-600"/></div>;
      if (cell.terrain === TerrainType.DESERT && !hasRoad) return <div className="flex items-center justify-center h-full opacity-20"><Sun size={24} className="text-orange-500"/></div>;
      if (cell.terrain === TerrainType.SNOW && !hasRoad) return <div className="flex items-center justify-center h-full opacity-20"><Snowflake size={24} className="text-blue-300"/></div>;
      
      if (cell.terrain === TerrainType.WATER && !isBridge) {
          if (isFrozen) return <div className="flex items-center justify-center h-full opacity-60"><Snowflake size={20} className="text-white drop-shadow-sm"/></div>;
          if (isDry) return <div className="flex items-center justify-center h-full opacity-30"><AlertTriangle size={20} className="text-amber-800"/></div>;

          return (
              <div className="flex items-center justify-center h-full opacity-20 animate-float" style={delayStyle}>
                  <Waves size={24} className={getWaterColor()}/>
              </div>
          );
      }
      
      if (cell.biome === BiomeType.FOREST && !hasRoad) return (
          <div className="flex items-center justify-center h-full opacity-15 animate-sway" style={delayStyle}>
              <Trees size={24} className={getTreeColor()}/>
          </div>
      );
      
      if (cell.disasterType === DisasterType.FIRE) {
          return <div className="absolute inset-0 flex items-center justify-center bg-red-500/10"><Flame size={24} className="text-red-500 animate-bounce" /></div>;
      }
      return null;
    }
    return null;
  };

    let label = getLabelCN(cell.type);
    const itemDef = cell.item ? ITEMS[cell.item] : null;

    if (cell.type === CellType.FARM || cell.type === CellType.BARN) {
      if (cell.item) {
          label = getLabelCN(cell.item);
      } else {
          label = cell.type === CellType.FARM ? '空闲' : '空棚';
      }
    }

    if (cell.type === CellType.FISHING_HUT) {
        if (cell.fishingData) {
            if (isFrozen) { label = "已结冰"; }
            else if (isDry) { label = "已干涸"; }
            else if (cell.fishingData.caughtItem) { label = "有鱼!"; } 
            else if (cell.fishingData.isFishing) { label = "捕鱼中"; } 
            else { label = "需诱饵"; }
        }
    }

    if (cell.type === CellType.DUNGEON_ENTRANCE) {
        label = "副本入口";
    }

    // EMPTY CELLS WITH ROAD OR BLUEPRINT
    if (cell.type === CellType.EMPTY) {
        if (hasRoad) {
            if (isBridge) label = cell.roadLevel === RoadLevel.STONE ? "石桥" : "木桥";
            else if (isMountainPath) label = cell.roadLevel === RoadLevel.STONE ? "隧道" : "山道";
            else label = cell.roadLevel === RoadLevel.STONE ? "石路" : "土路";
        } else if (hasInfraTask) {
             label = "规划中";
        }
    }

    if (overlayMode === MapOverlay.ZONES) {
        label = ""; 
    }

    const isReady = cell.readyToHarvest || cell.productReady;
    const isAnimal = cell.item && ITEMS[cell.item].isAnimal;
    const isHungry = isAnimal && !cell.fedToday;
    
    // Check Temperature Stress on Plant
    let tempStress = 'NORMAL';
    if (itemDef?.tempConfig) {
        if (localTemp < itemDef.tempConfig.optimal[0]) tempStress = 'COLD';
        if (localTemp > itemDef.tempConfig.optimal[1]) tempStress = 'HOT';
    }
    
    // --- Animal Status Logic ---
    let animalStatus: AnimalStatus = 'ROAMING';
    if (cell.type === CellType.BARN && cell.processingData?.recipeId === 'SLAUGHTER') {
        if (cell.productReady) {
            animalStatus = 'DEAD';
        } else if (cell.processingData.isWorking) {
            animalStatus = 'SLAUGHTERING';
        }
    }

    let mainIconClass = "";
    if (isReady && animalStatus !== 'DEAD') mainIconClass = "animate-breathe";
    else if (cell.type === CellType.FARM && cell.item && !isAnimal) mainIconClass = "animate-sway";

    let showProgress = false;
    let progressPct = 0;
    let progressColor = "bg-green-500";

    if (!isReady && cell.type !== CellType.CONSTRUCTION && cell.type !== CellType.DUNGEON_ENTRANCE && overlayMode !== MapOverlay.ZONES) {
        if (cell.item && cell.growth > 0) {
            showProgress = true;
            progressPct = cell.growth;
            if (isAnimal) progressColor = "bg-orange-500";
        }
        else if (cell.processingData && cell.processingData.isWorking) {
            showProgress = true;
            progressPct = (cell.processingData.currentProgress / cell.processingData.maxProgress) * 100;
            
            // Set Color based on type
            if (cell.processingData.recipeId === 'SLAUGHTER') progressColor = "bg-red-500";
            else if (cell.type === CellType.SMITHY) progressColor = "bg-slate-500";
            else if (cell.type === CellType.KITCHEN) progressColor = "bg-yellow-500";
            else progressColor = "bg-blue-500";
        } else if (hasInfraTask) {
             // Show Infra Progress
             const task = cell.infrastructureTask;
             if (task) {
                showProgress = true;
                progressPct = (task.progress / task.totalWork) * 100;
                progressColor = "bg-yellow-500";
             }
        } else if (cell.aquacultureData?.isActive && !cell.aquacultureData.readyToHarvest) {
            // Aquaculture growth progress
            showProgress = true;
            progressPct = (cell.aquacultureData.growthDays / cell.aquacultureData.totalGrowthDays) * 100;
            progressColor = "bg-blue-400";
        }
    }

    const sortedEffects = [...activeEffects].sort((a, b) => a.createdAt - b.createdAt);

    return (
      <div 
        className={`flex flex-col items-center justify-center w-full h-full p-1 relative transition-all duration-300 ${getCellBg()} ${getCellBorder()} ${isSelected ? 'ring-2 ring-blue-500 z-40' : ''}`}
        style={{
            ...(isMerged && isMaster ? { 
                width: `${cell.mergeData!.width * 100}%`, 
                height: `${cell.mergeData!.height * 100}%`,
                position: 'absolute', top: 0, left: 0,
                background: 'inherit', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                borderRadius: '0.2rem', border: '2px solid rgba(0,0,0,0.1)',
                backgroundColor: (zoneColor && overlayMode === MapOverlay.ZONES) ? `${zoneColor}20` : '#fff',
                pointerEvents: 'none' 
            } : {}),
            ...getElevationStyle(),
            zIndex: isSelected ? 100 : (isMerged && isMaster ? 30 : undefined)
        }}
        onClick={onClick}
      >
        {renderRoadLayer()}
        {renderOverlay()}
        {renderZoneOverlay()}
        {renderContent()}

        <div className={`flex flex-col items-center z-10 relative w-full h-full justify-end ${mainIconClass}`} style={delayStyle}>
            {itemDef?.imageUrl ? (
                <div className="relative w-full h-full flex items-end justify-center pointer-events-none">
                    {isAnimal ? (
                        <>
                            {(() => {
                                let baseCount = isMerged ? Math.max(2, Math.floor(mergeW * mergeH * 1.5)) : 1;
                                if (itemDef.animalTags?.includes(AnimalTag.SMALL)) {
                                    baseCount = Math.max(3, baseCount * 2);
                                }
                                const animals = [];
                                for(let i=0; i<baseCount; i++) {
                                    animals.push(
                                        <RoamingAnimal 
                                            key={`${cell.id}-anim-${i}`}
                                            src={itemDef.imageUrl!}
                                            label={label}
                                            containerW={mergeW}
                                            containerH={mergeH}
                                            seed={(cell.x * 13 + cell.y * 7) + (i * 999)}
                                            happiness={cell.happiness}
                                            status={animalStatus} 
                                        />
                                    );
                                }
                                return animals;
                            })()}
                        </>
                    ) : (
                        <img 
                            src={itemDef.imageUrl} 
                            alt={label}
                            className="absolute bottom-0 w-[100%] h-[150%] object-contain object-bottom select-none filter drop-shadow-sm pointer-events-none"
                            style={{ 
                                imageRendering: 'pixelated',
                                transform: visualRandom.flipMain ? 'scaleX(-1)' : 'none' 
                            }} 
                        />
                    )}
                    
                    {label && (
                        <span 
                            className={`absolute ${showProgress ? 'bottom-2' : 'bottom-1'} text-[10px] font-bold text-slate-700 z-20 whitespace-nowrap pointer-events-none transition-all ${overlayMode === MapOverlay.ZONES ? 'bg-white/80 px-1 rounded shadow-sm' : ''}`}
                        >
                            {label}
                        </span>
                    )}
                    
                    {/* Temperature Stress Icon (Only for crops) */}
                    {!isAnimal && cell.type === CellType.FARM && (
                         <>
                            {tempStress === 'COLD' && <div className="absolute top-1 right-1 text-blue-500 bg-white/80 rounded-full p-0.5 animate-pulse"><Snowflake size={10}/></div>}
                            {tempStress === 'HOT' && <div className="absolute top-1 right-1 text-red-500 bg-white/80 rounded-full p-0.5 animate-pulse"><Thermometer size={10}/></div>}
                         </>
                    )}
                </div>
            ) : (
                <>
                    {label && (
                        <span className={`text-[12px] font-bold text-slate-700 truncate ${isReady ? 'text-green-700' : ''} mb-4 pointer-events-none ${overlayMode === MapOverlay.ZONES ? 'bg-white/80 px-1 rounded shadow-sm text-black' : ''} ${cell.type === CellType.DUNGEON_ENTRANCE ? 'text-purple-100' : ''}`}>
                            {label}
                        </span>
                    )}
                </>
            )}
            
            {cell.type === CellType.FARM && overlayMode !== MapOverlay.ZONES && (
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 flex flex-col gap-0.5 pointer-events-none z-30 items-center w-full">
                    {cell.soilState === SoilState.UNTILLED && (
                        <span className="text-[8px] bg-gray-200/90 text-gray-600 px-1 rounded-b border-x border-b border-gray-300 shadow-sm whitespace-nowrap">需耕作</span>
                    )}
                    {cell.soilState === SoilState.TILLED && !cell.item && (
                        <span className="text-[8px] bg-yellow-100/90 text-yellow-700 px-1 rounded-b border-x border-b border-yellow-200 shadow-sm whitespace-nowrap">缺种子</span>
                    )}
                    {cell.item && !cell.isWatered && !cell.readyToHarvest && (
                        <span className="text-[8px] bg-blue-100/90 text-blue-600 px-1 rounded-b border-x border-b border-blue-200 shadow-sm whitespace-nowrap animate-pulse">需浇水</span>
                    )}
                </div>
            )}

            {(cell.fertilizerTurns || 0) > 0 && overlayMode !== MapOverlay.ZONES && <Zap size={10} className="text-purple-600 fill-purple-600 absolute top-0 right-0 z-30 pointer-events-none" />}
        </div>
        
        {showProgress && (
            <div className="absolute bottom-1 w-[80%] h-1 bg-black/10 rounded-full overflow-hidden z-40 pointer-events-none backdrop-blur-sm shadow-sm ring-1 ring-white/30">
                <div className={`h-full ${progressColor} transition-all duration-500`} style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}></div>
            </div>
        )}
        
        {/* Render worker if assigned to cell OR to task */}
        {(cell.workerId || (cell.infrastructureTask && cell.infrastructureTask.workerIds && cell.infrastructureTask.workerIds.length > 0)) && overlayMode !== MapOverlay.ZONES && (
            <div className="absolute top-1 left-1 z-30 bg-blue-100 rounded-full p-0.5 border border-blue-200 shadow-sm animate-work pointer-events-none" style={delayStyle}>
                <User size={8} className="text-blue-600" />
            </div>
        )}

        {/* Indicators */}
        {overlayMode !== MapOverlay.ZONES && (
            <div className="absolute top-1 right-1 flex flex-col items-end space-y-0.5 z-30 pointer-events-none">
                {cell.readyToHarvest && !isAnimal && <div className="p-0.5 bg-green-100 rounded-full"><PackageCheck size={12} className="text-green-600" /></div>}
                {(cell.productReady || (cell.fishingData?.caughtItem) || (cell.aquacultureData?.readyToHarvest)) && <PackageCheck size={12} className="text-purple-600 animate-bounce" />}
                {isAnimal && (cell.troughAmount || 0) <= 0 && <Utensils size={12} className="text-red-500 animate-pulse" />}
                {isHungry && (cell.troughAmount || 0) <= 0 && <AlertTriangle size={10} className="text-amber-500" />}
                {cell.type === CellType.CAMP && <Flag size={12} className="text-blue-600 fill-blue-600" />}
            </div>
        )}

        {/* Disaster Overlays */}
        {cell.disasterType === DisasterType.FIRE && <div className="absolute inset-0 flex items-center justify-center bg-red-500/30 z-20 pointer-events-none"><Flame size={24} className="text-red-600 animate-bounce" /></div>}
        
        {sortedEffects.map((eff, index) => (
            <FloatingBubble key={eff.id} effect={eff} index={index} />
        ))}
      </div>
    );
};
