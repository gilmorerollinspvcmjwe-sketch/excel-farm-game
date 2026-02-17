
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CellData, GamePhase, VisibilityState, WeatherType, ZoneData, MapOverlay, EffectEvent, OnlinePlayer, QuestInstance, SeasonType, WorkerData } from '../../types';
import { Cell } from './Cell';
import { Home, MousePointer2, BookOpen } from 'lucide-react';
import { QUESTS } from '../../data/quests';
import { ITEMS } from '../../data/items';
import { formatQuestText } from '../../systems/questSystem';
import { LogisticsOverlay } from './overlays/LogisticsOverlay';

interface GridMapProps {
  grid: CellData[][];
  selectedCell?: { x: number; y: number } | null;
  selectedCells?: { x: number; y: number }[];
  gamePhase: GamePhase;
  onCellClick: (x: number, y: number, isMultiSelect: boolean) => void;
  onSpawnSelect: (x: number, y: number) => void;
  onBoxSelect?: (start: {x: number, y: number}, end: {x: number, y: number}) => void; 
  onJumpToCamp?: () => void; 
  onHoverCell?: (x: number, y: number) => void; 
  onOpenQuestLog?: () => void; 
  hasPendingRewards?: boolean; 
  activeQuests?: QuestInstance[]; 
  weather?: WeatherType;
  season?: SeasonType; 
  weatherTempModifier?: number; 
  zones?: ZoneData[];
  playerId?: string;
  activeEffects: EffectEvent[]; 
  onlinePlayers?: OnlinePlayer[]; 
  zoomLevel: number; 
  overlayMode: MapOverlay; 
  workers?: WorkerData[]; // Added for Logistics Calculation
}

// Generate consistent color from string
const stringToColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
}

// Helper for Column Labels (A, B, ... Z, AA, AB...)
const getColLabel = (index: number) => {
    let label = "";
    index++;
    while (index > 0) {
        let rem = (index - 1) % 26;
        label = String.fromCharCode(65 + rem) + label;
        index = Math.floor((index - 1) / 26);
    }
    return label;
};

export const GridMap: React.FC<GridMapProps> = ({ 
    grid, selectedCell, selectedCells = [], gamePhase, onCellClick, onSpawnSelect, onBoxSelect, onJumpToCamp, onHoverCell, onOpenQuestLog, hasPendingRewards, activeQuests = [], weather, season, weatherTempModifier, zones = [], playerId = "PLAYER_1", activeEffects = [], onlinePlayers = [], zoomLevel, overlayMode, workers = []
}) => {
  const [isCtrlPressed, setIsCtrlPressed] = useState(false);
  
  // Drag Selection State
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{x: number, y: number} | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{x: number, y: number} | null>(null);

  // Pan State (Right Click)
  const isPanning = useRef(false);
  const lastMouse = useRef<{x: number, y: number} | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Cell Dimensions based on Zoom
  const baseW = 96; // w-24
  const baseH = 64; // h-16
  const cellW = baseW * zoomLevel;
  const cellH = baseH * zoomLevel;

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

  // Stop dragging if mouse leaves the grid area entirely
  useEffect(() => {
      const handleGlobalMouseUp = () => {
          if (isDragging) {
              setIsDragging(false);
              setDragStart(null);
              setDragCurrent(null);
          }
          if (isPanning.current) {
              isPanning.current = false;
              lastMouse.current = null;
              if (containerRef.current) containerRef.current.style.cursor = 'cell';
          }
      };
      window.addEventListener('mouseup', handleGlobalMouseUp);
      return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [isDragging]);

  const getWeatherOverlay = () => {
      switch(weather) {
          case WeatherType.RAIN: 
            return "bg-blue-900/10 mix-blend-multiply"; 
          case WeatherType.DROUGHT:
            return "bg-orange-500/10 mix-blend-multiply sepia-[.2]"; 
          case WeatherType.CLOUDY:
            return "bg-gray-800/5"; 
          case WeatherType.SNOW:
            return "bg-white/30 mix-blend-screen contrast-125";
          default: 
            return "";
      }
  }

  // Calculate Zone Labels
  const zoneLabels = useMemo(() => {
      if (overlayMode !== MapOverlay.ZONES || zones.length === 0) return [];
      
      const labels: { x: number, y: number, name: string, color: string }[] = [];
      
      zones.forEach(zone => {
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          let hasCells = false;

          // Find bounds
          grid.forEach((row, r) => {
              row.forEach((cell, c) => {
                  if (cell.zoneId === zone.id) {
                      minX = Math.min(minX, c);
                      maxX = Math.max(maxX, c);
                      minY = Math.min(minY, r);
                      maxY = Math.max(maxY, r);
                      hasCells = true;
                  }
              });
          });

          if (hasCells) {
              // Center coordinates in grid units
              labels.push({
                  x: (minX + maxX + 1) / 2,
                  y: (minY + maxY + 1) / 2,
                  name: zone.name,
                  color: zone.color
              });
          }
      });
      return labels;
  }, [grid, zones, overlayMode]);

  // --- MOUSE HANDLERS (Container Level for Panning) ---
  const handleContainerMouseDown = (e: React.MouseEvent) => {
      // Middle or Right click for Panning
      if (e.button === 2 || e.button === 1) {
          e.preventDefault();
          isPanning.current = true;
          lastMouse.current = { x: e.clientX, y: e.clientY };
          if (containerRef.current) containerRef.current.style.cursor = 'grabbing';
      }
  };

  const handleContainerMouseMove = (e: React.MouseEvent) => {
      if (isPanning.current && lastMouse.current && containerRef.current) {
          const dx = e.clientX - lastMouse.current.x;
          const dy = e.clientY - lastMouse.current.y;
          containerRef.current.scrollLeft -= dx;
          containerRef.current.scrollTop -= dy;
          lastMouse.current = { x: e.clientX, y: e.clientY };
      }
  };

  const handleContainerMouseUp = () => {
      isPanning.current = false;
      lastMouse.current = null;
      if (containerRef.current) containerRef.current.style.cursor = 'cell';
  };

  const handleContextMenu = (e: React.MouseEvent) => {
      e.preventDefault(); // Prevent context menu for right-click pan
  };

  // --- MOUSE HANDLERS (Cell Level for Selection) ---

  const handleCellMouseDown = (x: number, y: number, e: React.MouseEvent) => {
      if (e.button !== 0) return; // Only left click for selection
      e.stopPropagation(); // Stop propagation to prevent conflict with pan
      setIsDragging(true);
      setDragStart({x, y});
      setDragCurrent({x, y});
  };

  const handleCellMouseEnter = (x: number, y: number) => {
      if (isDragging) {
          setDragCurrent({x, y});
      }
      if (onHoverCell) onHoverCell(x, y);
  };

  const handleCellMouseUp = (x: number, y: number, e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      
      // Check if it was a click or a drag
      if (dragStart && (dragStart.x !== x || dragStart.y !== y)) {
          // It was a drag
          if (onBoxSelect) {
              onBoxSelect(dragStart, {x, y});
          }
      } else {
          // It was a static click
          const canInteract = gamePhase === GamePhase.PLAYING || (gamePhase === GamePhase.SPAWN_SELECTION && grid[y][x].visibility === VisibilityState.VISIBLE);
          if (canInteract) {
              if (gamePhase === GamePhase.SPAWN_SELECTION) {
                  onSpawnSelect(x, y);
              } else {
                  onCellClick(x, y, isCtrlPressed);
              }
          }
      }
      
      setIsDragging(false);
      setDragStart(null);
      setDragCurrent(null);
  };

  // Helper to determine if a cell is visually inside the drag box
  const isInDragBox = (x: number, y: number) => {
      if (!isDragging || !dragStart || !dragCurrent) return false;
      const minX = Math.min(dragStart.x, dragCurrent.x);
      const maxX = Math.max(dragStart.x, dragCurrent.x);
      const minY = Math.min(dragStart.y, dragCurrent.y);
      const maxY = Math.max(dragStart.y, dragCurrent.y);
      return x >= minX && x <= maxX && y >= minY && y <= maxY;
  };

  const finalSelectedCells = selectedCells.length > 0 ? selectedCells : (selectedCell ? [selectedCell] : []);

  // QUEST TRACKER COMPONENT (RPG Text Style)
  const renderQuestTracker = () => {
      if (!activeQuests || activeQuests.length === 0) return null;

      // Filter & Sort
      const displayList = activeQuests.slice().sort((a, b) => {
          const defA = QUESTS[a.defId];
          const defB = QUESTS[b.defId];
          if (!defA || !defB) return 0;
          
          // Completed (Claimable) first
          if (a.isCompleted && !b.isCompleted) return -1;
          if (!a.isCompleted && b.isCompleted) return 1;

          // Main Category Priority
          if (defA.category === 'MAIN' && defB.category !== 'MAIN') return -1;
          if (defA.category !== 'MAIN' && defB.category === 'MAIN') return 1;
          
          return 0;
      }).slice(0, 5); // Limit to 5 max

      return (
          <div className="absolute top-12 left-12 z-40 flex flex-col items-start gap-1.5 pointer-events-none font-sans select-none animate-in fade-in slide-in-from-left-4">
              {displayList.map(quest => {
                  const def = QUESTS[quest.defId];
                  if (!def) return null;
                  
                  const catName = def.category === 'MAIN' ? '主线' : '委托';
                  const title = formatQuestText(def.titleTemplate, quest);
                  
                  let goalText = "";
                  if (quest.isCompleted) {
                      goalText = "可领取奖励";
                  } else {
                      const firstIncompleteIdx = quest.progress.findIndex((p, i) => p < def.goals[i].count);
                      if (firstIncompleteIdx !== -1) {
                          const g = def.goals[firstIncompleteIdx];
                          
                          let tName = g.targetId;
                          if (ITEMS[tName]) tName = ITEMS[tName].name;
                          else if (tName === 'LAND_COUNT') tName = '土地';
                          else if (tName === 'WATER') tName = '淡水';
                          
                          const verbs: Record<string, string> = {
                              'HAVE': '收集', 'HARVEST': '收获', 'BUILD': '建造', 'PLANT': '种植', 
                              'ACTION': '执行', 'FEED': '喂食', 'WATER_FARM': '浇水', 'HIRE': '雇佣'
                          };
                          const verb = verbs[g.type] || '目标';
                          
                          goalText = `${verb}${tName}: ${Math.floor(quest.progress[firstIncompleteIdx])}/${g.count}`;
                      } else {
                          goalText = "完成";
                      }
                  }

                  return (
                      <div 
                        key={quest.uid} 
                        className="text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] bg-black/30 px-3 py-1 rounded backdrop-blur-[1px] flex items-center gap-2 border-l-2 border-transparent hover:border-white/50 transition-all pointer-events-auto cursor-pointer"
                        onClick={onOpenQuestLog}
                        title="点击打开任务日志"
                      >
                          <span className={`${def.category === 'MAIN' ? 'text-yellow-300' : 'text-blue-300'}`}>[{catName}]</span>
                          <span className="opacity-90">{title}:</span>
                          <span className={quest.isCompleted ? "text-green-300 animate-pulse" : "text-white"}>{goalText}</span>
                      </div>
                  );
              })}
          </div>
      );
  };

  const hasRows = grid.length > 0;
  const numRows = grid.length;
  const numCols = hasRows ? grid[0].length : 0;

  return (
    <div className="flex-1 relative overflow-hidden flex flex-col">
        {/* HUD Layer */}
        {renderQuestTracker()}

        {/* Floating Controls (Moved inside root but outside scroll to stay visible) */}
        <div className="absolute bottom-24 right-6 flex flex-col gap-3 z-50 pointer-events-auto items-center">
           
           {/* CAMP JUMP */}
           <button 
                onClick={onJumpToCamp} 
                className="w-10 h-10 bg-white/90 rounded-full shadow-lg border border-gray-200 backdrop-blur text-blue-600 hover:bg-blue-50 hover:scale-110 transition-all flex items-center justify-center" 
                title="回到基地"
            >
               <Home size={20}/>
           </button>

           {/* QUEST BOOK BUTTON */}
           <div className="relative group">
                <button 
                    onClick={onOpenQuestLog} 
                    className="w-10 h-10 flex items-center justify-center bg-amber-50 rounded-full shadow-lg border border-amber-200 backdrop-blur text-[#3e2723] hover:bg-amber-100 hover:scale-110 transition-all" 
                    title="开拓者年鉴 (Quests)"
                >
                    <BookOpen size={20}/>
                </button>
                {hasPendingRewards && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-bounce shadow-sm border border-white"></span>
                )}
           </div>
        </div>

        {/* Map Scroll Container */}
        <div 
            className="flex-1 overflow-auto bg-[#f3f2f1] relative select-none cursor-cell" 
            id="grid-container"
            ref={containerRef}
            onMouseDown={handleContainerMouseDown}
            onMouseMove={handleContainerMouseMove}
            onMouseUp={handleContainerMouseUp}
            onMouseLeave={handleContainerMouseUp}
            onContextMenu={handleContextMenu}
        >
          <div className="min-w-max min-h-max relative">
              
              {/* TOP HEADER ROW (Sticky) */}
              <div className="flex sticky top-0 z-[60] bg-[#f3f2f1] shadow-[0_1px_2px_rgba(0,0,0,0.1)]">
                  {/* Corner Piece (Sticky Left as well) */}
                  <div className="w-8 flex-shrink-0 bg-[#f3f2f1] border-b border-r border-gray-300 z-[61] sticky left-0"></div>
                  
                  {/* Column Letters */}
                  {Array.from({ length: numCols }).map((_, c) => (
                      <div 
                        key={c} 
                        className="flex-shrink-0 bg-[#f3f2f1] border-b border-r border-gray-300 text-center text-[10px] font-bold text-gray-500 leading-normal flex items-center justify-center transition-all duration-200"
                        style={{width: cellW, height: 24}}
                      >
                          {getColLabel(c)}
                      </div>
                  ))}
              </div>

              <div className="flex">
                  {/* LEFT HEADER COL (Sticky) */}
                  <div className="flex flex-col sticky left-0 z-[50] shadow-[1px_0_2px_rgba(0,0,0,0.1)] bg-[#f3f2f1]">
                      {Array.from({ length: numRows }).map((_, r) => (
                          <div 
                            key={r} 
                            className="flex-shrink-0 bg-[#f3f2f1] border-b border-r border-gray-300 w-8 text-center text-[10px] font-bold text-gray-500 flex items-center justify-center transition-all duration-200"
                            style={{height: cellH}}
                          >
                              {r + 1}
                          </div>
                      ))}
                  </div>

                  {/* MAIN GRID */}
                  <div className="relative bg-white border border-gray-300">
                    
                    {/* LOGISTICS OVERLAY */}
                    {overlayMode === MapOverlay.LOGISTICS && (
                        <LogisticsOverlay 
                            grid={grid}
                            workers={workers}
                            playerId={playerId}
                            cellWidth={cellW}
                            cellHeight={cellH}
                        />
                    )}

                    {/* WEATHER OVERLAY */}
                    {weather && <div className={`absolute inset-0 z-40 w-full h-full pointer-events-none ${getWeatherOverlay()}`}></div>}

                    {grid.map((row, r) => (
                      <div key={r} className="flex" style={{ height: cellH }}>
                        {row.map((cell, c) => {
                          const isSelected = finalSelectedCells.some(s => s.x === c && s.y === r);
                          const isDragSelected = isInDragBox(c, r);
                          const visuallySelected = isSelected || isDragSelected;
                          const canInteract = gamePhase === GamePhase.PLAYING || (gamePhase === GamePhase.SPAWN_SELECTION && cell.visibility === VisibilityState.VISIBLE);
                          
                          const cellZone = cell.zoneId ? zones.find(z => z.id === cell.zoneId) : null;
                          const effects = activeEffects.filter(e => e.cellId === cell.id);
                          const activeGhosts = onlinePlayers.filter(p => p.uid !== playerId && p.cursorX === c && p.cursorY === r);

                          return (
                            <div 
                                key={cell.id}
                                id={`cell-${cell.id}`} 
                                className="flex-shrink-0 relative transition-all duration-200"
                                style={{ width: cellW, height: cellH }}
                                onMouseDown={(e) => handleCellMouseDown(c, r, e)}
                                onMouseEnter={() => handleCellMouseEnter(c, r)}
                                onMouseUp={(e) => handleCellMouseUp(c, r, e)}
                            >
                              <Cell 
                                cell={cell} 
                                isSelected={visuallySelected} 
                                onClick={() => {}} 
                                canInteract={canInteract}
                                zoneColor={cellZone?.color}
                                zoneName={cellZone?.name} 
                                overlayMode={overlayMode}
                                playerId={playerId}
                                activeEffects={effects}
                                season={season} 
                                weather={weather} 
                                weatherTempModifier={weatherTempModifier} // Pass New Prop
                              />
                              {activeGhosts.map(ghost => {
                                  const color = stringToColor(ghost.uid);
                                  return (
                                      <div key={ghost.uid} className="absolute inset-0 z-50 pointer-events-none border-2 border-dashed flex flex-col items-end justify-end p-1 animate-pulse" style={{ borderColor: color }}>
                                          <div className="flex items-center gap-1 bg-white/90 px-1 rounded shadow-sm scale-75 origin-bottom-right" style={{ color: color }}>
                                              <MousePointer2 size={10} fill={color} />
                                              <span className="text-[8px] font-bold whitespace-nowrap">{ghost.nickname}</span>
                                          </div>
                                      </div>
                                  );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    ))}

                    {/* ZONE LABELS OVERLAY */}
                    {zoneLabels.map((lbl, idx) => (
                        <div 
                            key={idx}
                            className="absolute z-30 pointer-events-none flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2"
                            style={{
                                left: lbl.x * cellW,
                                top: lbl.y * cellH,
                            }}
                        >
                            <div 
                                className="bg-white/90 border-2 px-4 py-2 rounded-lg shadow-lg backdrop-blur-sm flex flex-col items-center"
                                style={{ borderColor: lbl.color, color: lbl.color }}
                            >
                                <span className="text-lg font-black tracking-widest whitespace-nowrap">{lbl.name}</span>
                                <span className="text-[10px] font-bold bg-gray-100 px-1 rounded text-gray-500 uppercase tracking-widest mt-1">ZONE</span>
                            </div>
                        </div>
                    ))}

                  </div>
              </div>
          </div>
        </div>
    </div>
  );
};
