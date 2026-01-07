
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
    handleExplore
  } = useGameState();

  // Screen Routing
  if (state.gamePhase === GamePhase.LOADING) {
    return <LoadingScreen />;
  }

  if (state.gamePhase === GamePhase.MAIN_MENU) {
    return <MainMenu onNewGame={() => setGamePhase(GamePhase.GAME_SETUP)} version="v0.3.0" />;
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
    <div className="flex flex-col h-screen w-screen bg-gray-100 overflow-hidden text-gray-800 select-none font-sans">
      <TopBar 
        onMenuClick={() => setGamePhase(GamePhase.MAIN_MENU)}
        title={`我的农场.xlsx - 第 ${state.day} 天 - 金币: ${state.resources.gold}`}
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

      <div className="flex flex-1 overflow-hidden relative">
        <GridMap
          grid={state.grid}
          selectedCell={state.selectedCell}
          gamePhase={state.gamePhase}
          onCellClick={handleCellClick}
          onSpawnSelect={handleSpawnSelect}
        />
        
        <Sidebar
          selectedCell={state.selectedCell}
          grid={state.grid}
          gamePhase={state.gamePhase}
          resources={state.resources}
          workers={state.workers}
          logs={state.logs}
          tickCount={state.tickCount}
          onAssignWorker={handleAssignWorker}
          onRecruitWorker={handleRecruitWorker}
          onBuyItem={handleBuyItem}
          onSellItem={handleSellItem}
          onExplore={handleExplore}
        />
        
        {/* NEW TOOLBAR */}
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
