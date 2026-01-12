
import React, { useState, useEffect } from 'react';
import { GamePhase, ToolType, ItemType } from './types';
import { ITEMS } from './data/items';
import { useGameState } from './hooks/useGameState';
import { MainMenu } from './components/screens/MainMenu';
import { GameSetup } from './components/screens/GameSetup';
import { LoadingScreen } from './components/screens/LoadingScreen';
import { StaffView } from './components/screens/StaffView'; 
import { TopBar } from './components/ui/TopBar';
import { Ribbon } from './components/ui/Ribbon';
import { GridMap } from './components/ui/GridMap';
import { Sidebar } from './components/ui/Sidebar';
import { Toolbar } from './components/ui/Toolbar';
import { ChatBox } from './components/ui/ChatBox';
import { loadGameConfig } from './services/configService';
import { Loader2 } from 'lucide-react';

export default function App() {
  const {
    state,
    initializeGame,
    setGamePhase,
    setAIProvider, // Exported
    handleCellClick,
    handleBuild,
    handlePlant,
    handleHarvest,
    handleSpawnSelect,
    handleUnlockTech,
    handleAssignWorker,
    handleRecruitWorker,
    handleNextDay,
    handleBuyItem,
    handleSellItem,
    selectTool,
    selectSeed,
    handleDevCheat,
    handleExplore,
    handleDemolish,
    handleCreateZone,
    handleUpdateZonePolicy,
    handleMergeBuildings,
    handleBuyLand,
    handleBatchBuyLand, 
    handleSetPreferredSeed,
    handleToggleFoodPolicy,
    handleRenameWorker, 
    handleFireWorker, 
    handleManualFeed,
    handleHireWorker,
    handlePraiseWorker,
    handleSetHotbarSlot,
    handleJumpToCell,
    handleBoxSelect,
    handleJumpToCamp 
  } = useGameState();

  const [activeView, setActiveView] = useState<'MAP' | 'STAFF'>('MAP');
  const [configLoaded, setConfigLoaded] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("正在连接云端数据库...");

  // Initial Config Load
  useEffect(() => {
      const init = async () => {
          const res = await loadGameConfig();
          if (res.success) {
              setLoadingMsg("配置加载完成");
          } else {
              setLoadingMsg(`离线模式 (${res.message}) - 使用本地数据`);
          }
          setTimeout(() => setConfigLoaded(true), 800);
      };
      init();
  }, []);

  if (!configLoaded) {
      return (
          <div className="flex h-screen w-screen items-center justify-center bg-gray-900 text-white flex-col gap-4">
              <Loader2 className="animate-spin text-green-500" size={32} />
              <div className="text-sm font-mono text-green-400">{loadingMsg}</div>
          </div>
      );
  }

  if (state.gamePhase === GamePhase.LOADING) {
    return <LoadingScreen />;
  }

  if (state.gamePhase === GamePhase.MAIN_MENU) {
    return (
        <MainMenu 
            onNewGame={() => setGamePhase(GamePhase.GAME_SETUP)} 
            version="v1.0.1 (Model Update)" 
            aiProvider={state.aiProvider}
            setAIProvider={setAIProvider}
        />
    );
  }

  if (state.gamePhase === GamePhase.GAME_SETUP) {
    return (
      <GameSetup
        initialConfig={state.mapConfig}
        aiProvider={state.aiProvider}
        onStart={(config, mods) => initializeGame(config, mods)}
        onCancel={() => setGamePhase(GamePhase.MAIN_MENU)}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-white overflow-hidden text-gray-800 select-none font-sans">
      <TopBar 
        onMenuClick={() => setGamePhase(GamePhase.MAIN_MENU)}
        title="我的农场"
        weather={state.environment.currentWeather}
        nextWeather={state.environment.nextWeather}
        resources={state.resources}
        season={state.environment.currentSeason}
        day={state.environment.seasonDay}
      />
      
      <Ribbon
        gamePhase={state.gamePhase}
        resources={state.resources}
        unlockedTechs={state.unlockedTechs}
        resourceHistory={state.resourceHistory}
        workers={state.workers}
        maxPopulation={state.resources.maxPopulation}
        onPlant={handlePlant}
        onHarvest={handleHarvest}
        onBuild={handleBuild}
        onUnlockTech={handleUnlockTech}
        onDevCheat={handleDevCheat}
        hasBase={state.hasBase}
        onViewChange={setActiveView} 
        activeView={activeView}
      />

      <div className="flex flex-1 overflow-hidden relative bg-[#f3f2f1]">
        
        {activeView === 'MAP' ? (
            <>
                <GridMap
                  grid={state.grid}
                  selectedCell={state.selectedCells.length > 0 ? state.selectedCells[state.selectedCells.length - 1] : null}
                  selectedCells={state.selectedCells}
                  gamePhase={state.gamePhase}
                  onCellClick={handleCellClick}
                  onSpawnSelect={handleSpawnSelect}
                  onBoxSelect={handleBoxSelect}
                  onJumpToCamp={handleJumpToCamp}
                  weather={state.environment.currentWeather}
                  zones={state.zones}
                  playerId={state.playerId}
                  activeEffects={state.activeEffects}
                />
                
                <Sidebar
                  selectedCell={state.selectedCells.length > 0 ? state.selectedCells[state.selectedCells.length - 1] : null} 
                  selectedCells={state.selectedCells}
                  grid={state.grid}
                  zones={state.zones}
                  gamePhase={state.gamePhase}
                  resources={state.resources}
                  workers={state.workers}
                  candidates={state.candidates}
                  onAssignWorker={handleAssignWorker}
                  onRecruitWorker={handleRecruitWorker}
                  onHireWorker={handleHireWorker}
                  onBuyItem={handleBuyItem}
                  onSellItem={handleSellItem}
                  onExplore={handleExplore}
                  onDemolish={handleDemolish}
                  onCreateZone={handleCreateZone}
                  onUpdateZonePolicy={handleUpdateZonePolicy}
                  onMergeBuildings={handleMergeBuildings}
                  onBuyLand={handleBuyLand}
                  onBatchBuyLand={handleBatchBuyLand}
                  onSetPreferredSeed={handleSetPreferredSeed}
                  playerId={state.playerId}
                  environment={state.environment}
                />
                
                {state.gamePhase === GamePhase.PLAYING && state.hasBase && (
                    <Toolbar 
                      selectedTool={state.selectedTool}
                      selectedSeed={state.selectedSeed}
                      onSelectTool={selectTool}
                      onSelectSeed={selectSeed}
                      onNextDay={handleNextDay}
                      hotbar={state.hotbar}
                      onSetHotbarSlot={handleSetHotbarSlot}
                      inventory={state.resources.inventory}
                    />
                )}
            </>
        ) : (
            <StaffView 
                workers={state.workers} 
                resources={state.resources}
                grid={state.grid}
                onToggleFoodPolicy={handleToggleFoodPolicy}
                onClose={() => setActiveView('MAP')}
                onRenameWorker={handleRenameWorker}
                onFireWorker={handleFireWorker}
                onManualFeed={handleManualFeed}
                onPraiseWorker={handlePraiseWorker}
            />
        )}
        
        {/* Global ChatBox - Visible in both views if game is playing */}
        {state.gamePhase === GamePhase.PLAYING && (
            <ChatBox 
              logs={state.logs} 
              onJumpToCell={(id) => {
                  setActiveView('MAP');
                  handleJumpToCell(id);
              }}
              onJumpToWorker={(id) => setActiveView('STAFF')}
            />
        )}

      </div>
    </div>
  );
}
