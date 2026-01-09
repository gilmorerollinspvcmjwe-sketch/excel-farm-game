
import React, { useState, useEffect } from 'react';
import { CellData, GamePhase, VisibilityState, WeatherType, ZoneData, MapOverlay, EffectEvent } from '../../types';
import { Cell } from './Cell';
import { Layers, Sprout, Pickaxe, Map as MapIcon, Shield } from 'lucide-react';

interface GridMapProps {
  grid: CellData[][];
  selectedCell?: { x: number; y: number } | null;
  selectedCells?: { x: number; y: number }[];
  gamePhase: GamePhase;
  onCellClick: (x: number, y: number, isMultiSelect: boolean) => void;
  onSpawnSelect: (x: number, y: number) => void;
  weather?: WeatherType;
  zones?: ZoneData[];
  playerId?: string;
  activeEffects: EffectEvent[]; // Received from parent
}

export const GridMap: React.FC<GridMapProps> = ({ 
    grid, selectedCell, selectedCells = [], gamePhase, onCellClick, onSpawnSelect, weather, zones = [], playerId = "PLAYER_1", activeEffects = []
}) => {
  const [isCtrlPressed, setIsCtrlPressed] = useState(false);
  const [overlayMode, setOverlayMode] = useState<MapOverlay>(MapOverlay.NONE);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) setIsCtrlPressed(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
        setIsCtrlPressed(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    }
  }, []);

  const getWeatherOverlay = () => {
      switch(weather) {
          case WeatherType.RAIN: 
            return "bg-blue-900/10 pointer-events-none mix-blend-multiply"; 
          case WeatherType.DROUGHT:
            return "bg-orange-500/10 pointer-events-none mix-blend-multiply sepia-[.2]"; 
          case WeatherType.CLOUDY:
            return "bg-gray-800/5 pointer-events-none"; 
          case WeatherType.SNOW:
            return "bg-white/30 pointer-events-none mix-blend-screen contrast-125";
          default: 
            return "";
      }
  }

  const finalSelectedCells = selectedCells.length > 0 ? selectedCells : (selectedCell ? [selectedCell] : []);

  return (
    <div className="flex-1 overflow-auto bg-[#e2e8f0] relative select-none shadow-inner" id="grid-container">
      
      {weather && <div className={`absolute inset-0 z-40 w-full h-full min-w-max min-h-max ${getWeatherOverlay()} pointer-events-none`}></div>}

      <div className="p-10 min-w-max min-h-max">
          <div className="relative shadow-xl rounded-sm overflow-visible border border-gray-400 bg-white">
            {grid.map((row, r) => (
              <div key={r} className="flex h-16">
                {row.map((cell, c) => {
                  const isSelected = finalSelectedCells.some(s => s.x === c && s.y === r);
                  const canInteract = gamePhase === GamePhase.PLAYING || (gamePhase === GamePhase.SPAWN_SELECTION && cell.visibility === VisibilityState.VISIBLE);
                  
                  const handleClick = () => {
                    if (!canInteract) return;
                    if (gamePhase === GamePhase.SPAWN_SELECTION) {
                        onSpawnSelect(c, r);
                    } else {
                        onCellClick(c, r, isCtrlPressed);
                    }
                  };
                  
                  const cellZone = cell.zoneId ? zones.find(z => z.id === cell.zoneId) : null;
                  
                  // Filter active effects for this cell
                  const effects = activeEffects.filter(e => e.cellId === cell.id);

                  return (
                    <div key={cell.id} className="w-24 flex-shrink-0 relative">
                      <Cell 
                        cell={cell} 
                        isSelected={isSelected} 
                        onClick={handleClick} 
                        canInteract={canInteract}
                        zoneColor={cellZone?.color}
                        overlayMode={overlayMode}
                        playerId={playerId}
                        activeEffects={effects}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
      </div>

      {/* Map Controls */}
      <div className="fixed bottom-4 right-4 flex gap-2 z-50 bg-white/90 p-1 rounded-full shadow-lg border border-gray-200 backdrop-blur">
           <button 
                onClick={() => setOverlayMode(overlayMode === MapOverlay.NONE ? MapOverlay.NONE : MapOverlay.NONE)} 
                className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.NONE ? 'bg-gray-200 text-black' : 'hover:bg-gray-100 text-gray-500'}`}
                title="默认视图"
           >
               <MapIcon size={16}/>
           </button>
           <button 
                onClick={() => setOverlayMode(overlayMode === MapOverlay.ZONES ? MapOverlay.NONE : MapOverlay.ZONES)} 
                className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.ZONES ? 'bg-indigo-100 text-indigo-600' : 'hover:bg-gray-100 text-gray-500'}`}
                title="显示区划"
           >
               <Layers size={16}/>
           </button>
           <button 
                onClick={() => setOverlayMode(overlayMode === MapOverlay.FERTILITY ? MapOverlay.NONE : MapOverlay.FERTILITY)} 
                className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.FERTILITY ? 'bg-green-100 text-green-600' : 'hover:bg-gray-100 text-gray-500'}`}
                title="显示肥力"
           >
               <Sprout size={16}/>
           </button>
           <button 
                onClick={() => setOverlayMode(overlayMode === MapOverlay.RICHNESS ? MapOverlay.NONE : MapOverlay.RICHNESS)} 
                className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.RICHNESS ? 'bg-amber-100 text-amber-600' : 'hover:bg-gray-100 text-gray-500'}`}
                title="显示资源"
           >
               <Pickaxe size={16}/>
           </button>
           <button 
                onClick={() => setOverlayMode(overlayMode === MapOverlay.OWNERSHIP ? MapOverlay.NONE : MapOverlay.OWNERSHIP)} 
                className={`p-2 rounded-full transition-all ${overlayMode === MapOverlay.OWNERSHIP ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-500'}`}
                title="显示领地"
           >
               <Shield size={16}/>
           </button>
      </div>

    </div>
  );
};
