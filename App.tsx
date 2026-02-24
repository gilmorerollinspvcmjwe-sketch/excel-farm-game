import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GamePhase, SeasonType, CellType } from './types';
import { useGameState } from './hooks/useGameState';
import { MainMenu } from './components/screens/MainMenu';
import { GameSetup } from './components/screens/GameSetup';
import { LoadingScreen } from './components/screens/LoadingScreen';
import { LobbyScreen } from './components/screens/LobbyScreen';
import { TopBar } from './components/ui/TopBar';
import { Ribbon } from './components/ui/Ribbon';
import { StatsBar } from './components/ui/StatsBar';
import { GridMap } from './components/ui/GridMap';
import { Sidebar } from './components/ui/Sidebar';
import { Toolbar } from './components/ui/Toolbar';
import { ChatBox } from './components/ui/ChatBox';
import { SheetTabs, SheetView } from './components/ui/SheetTabs'; 
import { DashboardView } from './components/screens/DashboardView'; 
import { ExchangeView } from './components/screens/ExchangeView'; 
import { FacilityManager } from './components/screens/FacilityManager'; 
import { StaffView } from './components/screens/StaffView';
import { ExplorationView } from './components/screens/ExplorationView';
import { SmithyView } from './components/screens/SmithyView'; 
import { SocialMediaView } from './components/screens/SocialMediaView'; 
import { LogisticsView } from './components/screens/LogisticsView'; // NEW
import { VisitorManagement } from './components/visitor/VisitorManagement'; // NEW
import { TechTreeView } from './components/screens/TechTreeView';
import { PolicyView } from './components/screens/PolicyView'; // NEW
import { SeasonalReport } from './components/ui/SeasonalReport'; 
import { QuestLog } from './components/ui/QuestLog'; 
import { BossModeOverlay } from './components/ui/BossModeOverlay'; 
import { ShareModal } from './components/ui/ShareModal'; 
import { TutorialOverlay } from './components/ui/TutorialOverlay'; 
import { DayTransitionOverlay } from './components/ui/DayTransitionOverlay'; 
import { InterviewModal } from './components/ui/InterviewModal';
import { WorkerSelectionModal } from './components/ui/WorkerSelectionModal';
import { CheatMenu } from './components/ui/CheatMenu'; 
import { loadGameConfig } from './services/configService';
import { onAuthStateChange } from './services/authService'; 
import { Loader2 } from 'lucide-react';
import { openLootBox } from './systems/lootSystem';

export default function App() {
  const {
    state,
    initializeGame,
    startTutorial, 
    hydrateGame,
    setGamePhase,
    setAIProvider, 
    handleCellClick,
    handleBuild,
    handlePlant,
    handleHarvest,
    handleSpawnSelect,
    handleUnlockTech,
    handleAssignWorker,
    cancelAssignWorker,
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
    handleSplit,
    handleBuyLand,
    handleBatchBuyLand, 
    handleSetPreferredSeed,
    handleToggleFoodPolicy,
    handleRenameWorker, 
    handleFireWorker, 
    handleManualFeed,
    handleHireWorker,
    confirmHireWorker, 
    cancelInterview, 
    handleInvestigateCandidate, 
    handleInvestigateWorker, 
    handleGenerateAllResumes, 
    loadingWorkerIds,
    handlePraiseWorker,
    handleEquipItem, 
    handleUnequipItem, 
    handleSetHotbarSlot,
    handleJumpToCell,
    handleBoxSelect,
    handleJumpToCamp,
    handleCreateRoom, 
    handleJoinRoom,
    handleLeaveRoom, 
    handleHoverCell,
    handlePlaceOrder,
    handleFillOrder,
    handleCancelOrder,
    handleClaimEarnings,
    handleManualSave,
    handleCloseReport, 
    fetchRooms,
    publicRooms,
    lastSession,
    handleCraft,
    handleCancelCraft, 
    handleClaimQuest, 
    handleRenameAnimal,
    handleTrainWorker,
    handleAssignResident,
    handleEvictResident,
    handleRelocateStart,
    handleUpgrade,
    handleAssist, 
    handleAddFuel,
    handlePaveRoad, 
    handleAllocateAttribute,
    handleRemoveWorker, 
    handleLikePost,
    handleReadPosts,
    handlePostComment,
    handleToggleFollow,
    handlePlayerPost,
    handleVote,
    handleJoinGroupBuy,
    handleReplyComment,
    handleLikeComment,
    setOverlayMode,
    addLog,
    setState,
    handleRecruitVisitor,
    transitionStage,
    handleCopy,
    handlePaste,
    // Cheat Handlers
    toggleCheatMenu,
    toggleInfiniteStamina,
    handleCheatAddItem,
    handleCheatAddResource,
    handleRevealMap,
    handleCheatUnlockAllTech,
    handleCheatSetDay,
    handleCheatSetWeather
  } = useGameState();

  const [activeView, setActiveView] = useState<SheetView | 'STAFF' | 'TECH' | 'POLICY' | 'LOGISTICS' | 'VISITOR'>('MAP'); 
  const [configLoaded, setConfigLoaded] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("正在连接云端数据库...");
  const [zoomLevel, setZoomLevel] = useState(1.0); 
  const [showQuestLog, setShowQuestLog] = useState(false); 
  const [showBossMode, setShowBossMode] = useState(false); 
  const [showShareModal, setShowShareModal] = useState(false);
  const [screenshotUrl, setScreenshotUrl] = useState<string>('');
  
  const [pendingJumpId, setPendingJumpId] = useState<string | null>(null);
  const appContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      const handleGlobalKeyDown = (e: KeyboardEvent) => {
          if (e.key === 'Escape') {
              if (showBossMode) {
                  setShowBossMode(false);
                  e.stopPropagation(); 
                  return;
              }
              const target = e.target as HTMLElement;
              const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
              
              if (!isInput) {
                  if (state.showReport || showQuestLog || showShareModal || state.tutorial.isActive || state.cheatMode.uiOpen) {
                      return; 
                  }
                  setShowBossMode(true);
              }
          }

          // Toggle Cheat Menu
          if (e.key.toLowerCase() === 'u' && state.cheatMode.enabled) {
              const target = e.target as HTMLElement;
              const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA';
              if (!isInput) {
                  toggleCheatMenu();
              }
          }
      };

      window.addEventListener('keydown', handleGlobalKeyDown);
      return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [showBossMode, state.showReport, showQuestLog, showShareModal, state.tutorial.isActive, state.cheatMode.enabled, state.cheatMode.uiOpen, toggleCheatMenu]);

  useEffect(() => {
      if (state.gamePhase === GamePhase.MAIN_MENU) {
          setActiveView('MAP');
      }
  }, [state.gamePhase]);

  const handleShare = async () => {
      // @ts-ignore
      if (typeof html2canvas === 'undefined') {
          addLog("截图组件未加载，请刷新重试。", { severity: 'warning' });
          return;
      }
      
      const target = document.body; 
      
      try {
          addLog("正在生成截图...", { type: 'system' });
          // @ts-ignore
          const canvas = await html2canvas(target, {
              useCORS: true,
              ignoreElements: (element) => {
                  return element.classList.contains('z-[100]') || element.classList.contains('z-[200]') || element.classList.contains('z-[9999]') || element.classList.contains('z-[99999]');
              }
          });
          setScreenshotUrl(canvas.toDataURL('image/png'));
          setShowShareModal(true);
      } catch (e) {
          console.error(e);
          addLog("截图失败。", { severity: 'warning' });
      }
  };

  useEffect(() => {
      const { data: { subscription } } = onAuthStateChange((user) => {
          if (user) {
              console.log("App: User logged in:", user.email);
              setState(prev => ({
                  ...prev,
                  playerId: user.id,
                  userEmail: user.email
              }));
          } else {
              console.log("App: User logged out");
          }
      });

      return () => {
          subscription.unsubscribe();
      };
  }, [setState]);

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

  useEffect(() => {
      if (state.gamePhase === GamePhase.PLAYING) {
          if (pendingJumpId && activeView === 'MAP') {
              const timer = setTimeout(() => {
                  handleJumpToCell(pendingJumpId);
                  setPendingJumpId(null);
              }, 300);
              return () => clearTimeout(timer);
          }

          if (!pendingJumpId && state.selectedCells.length > 0 && state.tickCount === 0) {
              const centerCell = state.selectedCells[0]; 
              if (state.grid[centerCell.y] && state.grid[centerCell.y][centerCell.x]) {
                  const id = state.grid[centerCell.y][centerCell.x].id;
                  setTimeout(() => handleJumpToCell(id), 100);
              }
          } else if (!pendingJumpId && state.tickCount === 0) {
              setTimeout(() => handleJumpToCamp(), 1000); 
          }
      }
  }, [state.gamePhase, activeView, pendingJumpId]);

  const landCount = useMemo(() => {
      if (!state.grid || state.grid.length === 0) return 0;
      let count = 0;
      state.grid.forEach(row => {
          row.forEach(cell => {
              if (cell.ownerId === state.playerId) count++;
          });
      });
      return count;
  }, [state.grid, state.playerId]);

  const hasPendingRewards = state.quests.some(q => q.isCompleted && !q.isClaimed);

  const activeQuests = useMemo(() => {
      return state.quests.filter(q => !q.isClaimed);
  }, [state.quests]);

  // WRAPPER FOR CELL CLICK
  const onMapCellClick = (x: number, y: number, isMultiSelect: boolean) => {
      handleCellClick(x, y, isMultiSelect);
  }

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
            onLoadGame={hydrateGame}
            version="v1.3.5 (Social Update)" 
            aiProvider={state.aiProvider}
            setAIProvider={setAIProvider}
            onMultiplayer={() => setGamePhase(GamePhase.LOBBY)} 
            userEmail={state.userEmail} 
            userId={state.playerId}
            onStartTutorial={startTutorial}
        />
    );
  }

  if (state.gamePhase === GamePhase.LOBBY) {
      return (
          <LobbyScreen 
              networkState={state.network}
              onCreateRoom={handleCreateRoom}
              onJoinRoom={handleJoinRoom}
              onBack={handleLeaveRoom}
              onStartGame={() => setGamePhase(GamePhase.GAME_SETUP)}
              publicRooms={publicRooms}
              fetchRooms={fetchRooms}
              lastSession={lastSession}
              playerId={state.playerId}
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
    <div ref={appContainerRef} className="flex flex-col h-screen w-screen bg-white overflow-hidden text-gray-800 select-none font-sans relative">
      
      {showBossMode && <BossModeOverlay />}
      
      {/* Cheat Menu Overlay */}
      {state.cheatMode.uiOpen && (
          <CheatMenu 
              state={state}
              onClose={toggleCheatMenu}
              onAddItem={handleCheatAddItem}
              onAddResource={handleCheatAddResource}
              onToggleInfiniteStamina={toggleInfiniteStamina}
              onRevealMap={handleRevealMap}
              onUnlockAllTech={handleCheatUnlockAllTech}
              onSetDay={handleCheatSetDay}
              onSetWeather={handleCheatSetWeather}
          />
      )}
      
      {/* Day Transition Overlay */}
      <DayTransitionOverlay stage={transitionStage} day={state.day} />

      {state.tutorial.isActive && (
          <TutorialOverlay 
              state={state} 
              setState={setState} 
              onComplete={() => {
                  setState(prev => ({ 
                      ...prev, 
                      tutorial: { ...prev.tutorial, isActive: false, isComplete: true },
                      gamePhase: GamePhase.MAIN_MENU 
                  }));
                  setActiveView('MAP'); 
                  addLog("教程已完成！", { type: 'system', severity: 'success' });
              }}
          />
      )}

      {state.showReport && (
          <SeasonalReport 
              season={state.environment.currentSeason} 
              nextSeason={state.environment.currentSeason}
              day={state.day}
              profit={state.resources.gold - state.seasonalStartGold}
              totalGold={state.resources.gold}
              onClose={handleCloseReport}
              aiProvider={state.aiProvider}
              reportData={state.reportData}
              workers={state.workers}
          />
      )}

      {showQuestLog && (
          <QuestLog 
              quests={state.quests}
              completedIds={state.completedQuestIds}
              onClose={() => setShowQuestLog(false)}
              onClaim={handleClaimQuest}
          />
      )}

      {showShareModal && (
          <ShareModal 
              screenshotUrl={screenshotUrl}
              onClose={() => setShowShareModal(false)}
              day={state.day}
              gold={state.resources.gold}
              workers={state.workers.length}
              land={landCount}
              aiProvider={state.aiProvider}
          />
      )}

      <TopBar 
        onMenuClick={() => {
            if (state.network.isConnected) {
                handleLeaveRoom();
            } else {
                setGamePhase(GamePhase.MAIN_MENU);
            }
        }}
        title={state.network.isConnected ? `[联机] 房间 ${state.network.roomId}` : "我的农场"}
        weather={state.environment.currentWeather}
        nextWeather={state.environment.nextWeather}
        resources={state.resources}
        season={state.environment.currentSeason}
        day={state.environment.seasonDay}
        onlineCount={state.network.isConnected ? state.network.activePlayers.length : undefined}
        players={state.network.activePlayers} 
        strikes={state.network.turnState?.strikes}
        hostId={state.network.hostId} 
        onManualSave={handleManualSave}
        isConnected={state.network.isConnected}
        userEmail={state.userEmail}
        onToggleBossMode={() => setShowBossMode(true)}
        onShare={handleShare}
        weatherTempModifier={state.environment.weatherTempModifier} // Pass modifier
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
        onViewChange={(view) => setActiveView(view as any)} 
        activeView={activeView} 
        onOpenBox={(itemId) => {
            const res = openLootBox(state, itemId);
            if (res.success) {
                setState(res.newState);
                addLog(`${res.message} 获得: ${res.rewards.join(', ')}`, { severity: 'success' });
            } else {
                addLog(res.message, { severity: 'warning' });
            }
        }}
      />

      <StatsBar resources={state.resources} landCount={landCount} />

      <div className="flex flex-1 overflow-hidden relative bg-[#f3f2f1]">
        
        <div className={`w-full h-full ${activeView === 'DASHBOARD' ? 'block' : 'hidden'}`}>
            <DashboardView 
                resources={state.resources} 
                environment={state.environment} 
                day={state.day}
                playerCount={state.network.activePlayers.length || 1}
            />
        </div>

        <div className={`w-full h-full flex ${activeView === 'MAP' ? '' : 'hidden'}`}>
            <GridMap
              grid={state.grid}
              selectedCell={state.selectedCells.length > 0 ? state.selectedCells[state.selectedCells.length - 1] : null}
              selectedCells={state.selectedCells}
              gamePhase={state.gamePhase}
              onCellClick={onMapCellClick} 
              onSpawnSelect={handleSpawnSelect}
              onBoxSelect={handleBoxSelect}
              onJumpToCamp={handleJumpToCamp}
              onHoverCell={handleHoverCell} 
              onOpenQuestLog={() => setShowQuestLog(true)} 
              hasPendingRewards={hasPendingRewards}
              activeQuests={activeQuests} 
              weather={state.environment.currentWeather}
              season={state.environment.currentSeason} 
              weatherTempModifier={state.environment.weatherTempModifier} // Pass modifier
              zones={state.zones}
              playerId={state.playerId}
              activeEffects={state.activeEffects}
              onlinePlayers={state.network.activePlayers} 
              zoomLevel={zoomLevel} 
              overlayMode={state.overlayMode} 
              workers={state.workers} // Pass workers for logistics overlay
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
              manualRefreshCount={state.tavernManualRefreshCount}
              merchant={state.merchant} 
              currentDay={state.day}
              visitors={state.visitors}
              state={state}
              onAssignWorker={handleAssignWorker}
              onRemoveWorker={handleRemoveWorker} 
              onRecruitWorker={handleRecruitWorker}
              onHireWorker={handleHireWorker}
              onInvestigateCandidate={handleInvestigateCandidate} 
              onBuyItem={handleBuyItem}
              onSellItem={handleSellItem}
              onExplore={handleExplore}
              onDevCheat={handleDevCheat}
              onDemolish={handleDemolish}
              onCreateZone={handleCreateZone}
              onUpdateZonePolicy={handleUpdateZonePolicy}
              onMergeBuildings={handleMergeBuildings}
              onBuyLand={handleBuyLand}
              onBatchBuyLand={handleBatchBuyLand}
              onSetPreferredSeed={handleSetPreferredSeed}
              onCraft={handleCraft}
              onCancelCraft={handleCancelCraft} 
              onSplit={handleSplit}
              onRenameAnimal={handleRenameAnimal}
              onTrainWorker={handleTrainWorker}
              onAssignResident={handleAssignResident}
              onEvictResident={handleEvictResident}
              onRelocateStart={handleRelocateStart}
              onUpgrade={handleUpgrade}
              onAssist={handleAssist} 
              onAddFuel={handleAddFuel}
              onPaveRoad={handlePaveRoad} // Pass
              onOpenView={(view) => setActiveView(view as any)} 
              playerId={state.playerId}
              environment={state.environment}
              onlinePlayers={state.network.activePlayers} 
              selectedTool={state.selectedTool}
            />
            
            {state.gamePhase === GamePhase.PLAYING && (
                <Toolbar 
                  selectedTool={state.selectedTool}
                  selectedSeed={state.selectedSeed}
                  onSelectTool={selectTool}
                  onSelectSeed={selectSeed}
                  onNextDay={handleNextDay}
                  hotbar={state.hotbar}
                  onSetHotbarSlot={handleSetHotbarSlot}
                  inventory={state.resources.inventory}
                  networkState={state.network} 
                  playerId={state.playerId} 
                />
            )}
        </div>

        <div className={`w-full h-full ${activeView === 'EXCHANGE' ? 'block' : 'hidden'}`}>
            <ExchangeView 
                resources={state.resources}
                onBuyItem={handleBuyItem}
                onSellItem={handleSellItem}
                networkRoomId={state.network.roomId}
                playerId={state.playerId}
                onPlaceOrder={handlePlaceOrder}
                onFillOrder={handleFillOrder}
                onCancelOrder={handleCancelOrder}
                handleClaimEarnings={handleClaimEarnings}
            />
        </div>

        {/* LOGISTICS VIEW */}
        <div className={`w-full h-full ${activeView === 'LOGISTICS' ? 'block' : 'hidden'}`}>
            <LogisticsView 
                state={state}
                onJumpToCell={(id) => {
                    setPendingJumpId(id);
                    setActiveView('MAP');
                }}
            />
        </div>

        <div className={`w-full h-full ${activeView === 'MANAGEMENT' ? 'block' : 'hidden'}`}>
            <FacilityManager 
                state={state} 
                setState={setState} 
                addLog={addLog}
                onJumpToCell={(id) => {
                    setPendingJumpId(id); 
                    setActiveView('MAP'); 
                }}
            />
        </div>

        <div className={`w-full h-full ${activeView === 'STAFF' ? 'block' : 'hidden'}`}>
            <StaffView 
                workers={state.workers} 
                resources={state.resources} 
                grid={state.grid}
                onToggleFoodPolicy={handleToggleFoodPolicy}
                onRenameWorker={handleRenameWorker}
                onFireWorker={handleFireWorker}
                onManualFeed={handleManualFeed}
                onPraiseWorker={handlePraiseWorker}
                onEquipItem={handleEquipItem}
                onUnequipItem={handleUnequipItem}
                onAllocateAttribute={handleAllocateAttribute}
                onInvestigateWorker={handleInvestigateWorker}
                onGenerateAllResumes={handleGenerateAllResumes} 
                loadingWorkerIds={loadingWorkerIds} 
                onJumpToCell={(id: string) => {
                    setPendingJumpId(id);
                    setActiveView('MAP');
                }}
            />
        </div>

        <div className={`w-full h-full ${activeView === 'EXPLORATION' ? 'block' : 'hidden'}`}>
            <ExplorationView 
                state={state} 
                setState={setState} 
                addLog={addLog}
            />
        </div>

        <div className={`w-full h-full ${activeView === 'SMITHY' ? 'block' : 'hidden'}`}>
            <SmithyView 
                state={state} 
                setState={setState} 
                addLog={addLog}
                onCraft={handleCraft} 
            />
        </div>

        {/* NEW: SOCIAL MEDIA VIEW */}
        <div className={`w-full h-full ${activeView === 'COMMUNITY' ? 'block' : 'hidden'}`}>
            <SocialMediaView 
                social={state.social}
                workers={state.workers}
                onLikePost={handleLikePost}
                onReadPosts={handleReadPosts}
                onCommentPost={handlePostComment}
                onToggleFollow={handleToggleFollow}
                onPlayerPost={handlePlayerPost}
                onVote={handleVote}
                onJoinGroupBuy={handleJoinGroupBuy}
                onReplyComment={handleReplyComment}
                onLikeComment={handleLikeComment}
            />
        </div>

        {/* NEW: VISITOR MANAGEMENT VIEW */}
        <div className={`w-full h-full ${activeView === 'VISITOR' ? 'block' : 'hidden'}`}>
            <VisitorManagement
                state={state}
                onRecruitVisitor={handleRecruitVisitor}
            />
        </div>

        {/* NEW: TECH TREE VIEW */}
        <div className={`w-full h-full ${activeView === 'TECH' ? 'block' : 'hidden'}`}>
            <TechTreeView
                gameState={state}
                setGameState={setState}
            />
        </div>

        {/* NEW: POLICY VIEW */}
        <div className={`w-full h-full ${activeView === 'POLICY' ? 'block' : 'hidden'}`}>
            <PolicyView
                state={state}
                setState={setState}
            />
        </div>
        
        {state.gamePhase === GamePhase.PLAYING && activeView !== 'EXPLORATION' && activeView !== 'SMITHY' && activeView !== 'COMMUNITY' && activeView !== 'LOGISTICS' && activeView !== 'TECH' && (
            <ChatBox 
              logs={state.logs} 
              social={state.social}
              onJumpToCell={(id) => {
                  setPendingJumpId(id);
                  setActiveView('MAP');
              }}
              onJumpToWorker={(id) => setActiveView('STAFF')}
              onLikePost={handleLikePost}
              onReadPosts={handleReadPosts}
              onCommentPost={handlePostComment}
              onSwitchToSocialView={() => setActiveView('COMMUNITY')}
            />
        )}

      </div>

      <SheetTabs 
          activeView={activeView === 'STAFF' ? 'MAP' : activeView} 
          onViewChange={setActiveView}
          networkState={state.network}
          playerId={state.playerId}
          onNextDay={handleNextDay}
          zoomLevel={zoomLevel}
          onZoomChange={setZoomLevel}
          overlayMode={state.overlayMode} 
          setOverlayMode={setOverlayMode} 
      />

      {/* RE-POSITIONED MODAL: Rendered at the very end of App body for highest layer priority */}
      {state.interviewTarget && (
          <InterviewModal 
              worker={state.interviewTarget} 
              resources={state.resources}
              aiProvider={state.aiProvider}
              onClose={cancelInterview}
              onHire={confirmHireWorker}
              onReject={cancelInterview}
          />
      )}

      {/* Worker Selection Modal */}
      {state.targetAssignmentCellId && (
          <WorkerSelectionModal 
              isOpen={true}
              onClose={cancelAssignWorker}
              onSelect={(workerId) => handleAssignWorker(state.targetAssignmentCellId!, workerId)}
              workers={state.workers.filter(w => !w.assignedCellId && w.status === 'ACTIVE')}
              targetBuildingType={state.grid.flat().find(c => c.id === state.targetAssignmentCellId)?.type}
          />
      )}

    </div>
  );
}