
import React from 'react';
import { GamePhase, ToolType, ItemType } from './types';
import { ITEMS } from './data/items';
import { useGameState } from './hooks/useGameState';
import { MainMenu } from './components/screens/MainMenu';
import { GameSetup } from './components/screens/GameSetup';
import { LoadingScreen } from './components/screens/LoadingScreen';
import { TopBar } from './components/ui/TopBar';
import { Ribbon } from './components/ui/Ribbon';
import { GridMap } from './components/ui/GridMap';
import { Sidebar } from './components/ui/Sidebar';
import { Toolbar } from './components/ui/Toolbar';
import { ChatBox } from './components/ui/ChatBox';

export default function App() {
  const {
    state,
    initializeGame,
    setGamePhase,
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
    handleBuyLand
  } = useGameState();

  // Screen Routing
  if (state.gamePhase === GamePhase.LOADING) {
    return <LoadingScreen />;
  }

  if (state.gamePhase === GamePhase.MAIN_MENU) {
    return <MainMenu onNewGame={() => setGamePhase(GamePhase.GAME_SETUP)} version="v0.6.0 (Excel Style)" />;
  }

  if (state.gamePhase === GamePhase.GAME_SETUP) {
    return (
      <GameSetup
        initialConfig={state.mapConfig}
        onStart={(config, mods) => initializeGame(config, mods)}
        onCancel={() => setGamePhase(GamePhase.MAIN_MENU)}
      />
    );
  }

  // Main Game Layout
  return (
    <div className="flex flex-col h-screen w-screen bg-white overflow-hidden text-gray-800 select-none font-sans">
      <TopBar 
        onMenuClick={() => setGamePhase(GamePhase.MAIN_MENU)}
        title="我的农场"
        weather={state.environment.currentWeather}
        nextWeather={state.environment.nextWeather}
        resources={state.resources}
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
      />

      <div className="flex flex-1 overflow-hidden relative bg-[#f3f2f1]">
        
        {/* Main Game Area */}
        <GridMap
          grid={state.grid}
          selectedCell={state.selectedCells.length > 0 ? state.selectedCells[state.selectedCells.length - 1] : null}
          selectedCells={state.selectedCells}
          gamePhase={state.gamePhase}
          onCellClick={handleCellClick}
          onSpawnSelect={handleSpawnSelect}
          weather={state.environment.currentWeather}
          zones={state.zones}
          playerId={state.playerId}
        />
        
        {/* Chat Box (Status Bar) */}
        {state.gamePhase === GamePhase.PLAYING && (
            <ChatBox logs={state.logs} />
        )}

        {/* Right Sidebar Inspector */}
        <Sidebar
          selectedCell={state.selectedCells.length > 0 ? state.selectedCells[state.selectedCells.length - 1] : null} 
          selectedCells={state.selectedCells}
          grid={state.grid}
          zones={state.zones}
          gamePhase={state.gamePhase}
          resources={state.resources}
          workers={state.workers}
          onAssignWorker={handleAssignWorker}
          onRecruitWorker={handleRecruitWorker}
          onBuyItem={handleBuyItem}
          onSellItem={handleSellItem}
          onExplore={handleExplore}
          onDemolish={handleDemolish}
          onCreateZone={handleCreateZone}
          onUpdateZonePolicy={handleUpdateZonePolicy}
          onMergeBuildings={handleMergeBuildings}
          onBuyLand={handleBuyLand}
          playerId={state.playerId}
        />
        
        {/* Bottom Toolbar */}
        {state.gamePhase === GamePhase.PLAYING && state.hasBase && (
            <Toolbar 
              selectedTool={state.selectedTool}
              selectedSeed={state.selectedSeed}
              onSelectTool={selectTool}
              onSelectSeed={selectSeed}
              onNextDay={handleNextDay}
            />
        )}
      </div>
    </div>
  );
}
