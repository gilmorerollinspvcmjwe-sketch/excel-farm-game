
import React, { useState, useEffect } from 'react';
import { MapConfig, CellData, VisibilityState, TerrainRatios, AIModPack, TerrainType, AIProvider } from '../../types';
import { Dices, Eye, ArrowRight, Flag, Waves, Mountain, Sparkles, Download, CheckCircle, Loader2, Package, Trash2, Plus, AlertTriangle, Snowflake, Sun, Grid3X3, Zap } from 'lucide-react';
import { generateWorld } from '../../systems/mapGenerator';
import { Cell } from '../ui/Cell';
import { generateModPack } from '../../services/geminiService';
import { registerItem } from '../../data/items';
import { registerBuilding, registerTech } from '../../data/gameData';
import { DynamicIcon } from '../Icons';

interface GameSetupProps {
  initialConfig: MapConfig;
  onStart: (config: MapConfig, activeMods: AIModPack[]) => void;
  onCancel: () => void;
  aiProvider: AIProvider;
}

export const GameSetup: React.FC<GameSetupProps> = ({ initialConfig, onStart, onCancel, aiProvider }) => {
  const [setupConfig, setSetupConfig] = useState<MapConfig>({
      ...initialConfig,
      width: 20,
      height: 20,
      terrainRatios: { 
          plains: 40, 
          water: 20, 
          mountain: 20, 
          desert: 10, 
          snow: 10 
      }, 
      hazardDensity: 5,
      resourceRichness: 5,
      mysteryFrequency: 5
  });
  const [showPreview, setShowPreview] = useState(false);
  const [previewGrid, setPreviewGrid] = useState<CellData[][] | null>(null);
  
  const [modPrompt, setModPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPack, setGeneratedPack] = useState<AIModPack | null>(null);
  const [modsList, setModsList] = useState<AIModPack[]>([]);

  const randomizeSeed = () => {
    setSetupConfig(prev => ({ ...prev, seed: 'seed_' + Date.now() }));
  };

  // Auto-balance logic with MINIMUM 10% constraint
  const handleTerrainChange = (changedKey: keyof TerrainRatios, newValue: number) => {
    const MIN_RATIO = 10;
    // The max value one slider can have is 100 - (10 * 4) = 60
    const clampedValue = Math.max(MIN_RATIO, Math.min(60, newValue));
    
    setSetupConfig(prev => {
        const currentRatios = { ...prev.terrainRatios };
        const oldValue = currentRatios[changedKey];
        
        // Calculate the delta we want to apply
        const delta = clampedValue - oldValue;
        if (delta === 0) return prev;

        const otherKeys = (Object.keys(currentRatios) as Array<keyof TerrainRatios>).filter(k => k !== changedKey);
        
        // We need to subtract 'delta' from the other keys combined.
        // If delta is positive (increasing current slider), we subtract from others.
        // If delta is negative (decreasing current slider), we add to others.
        
        let remainingToDistribute = -delta; // The amount we need to ADD to others (negative if we increased the main slider)
        
        let newRatios = { ...currentRatios, [changedKey]: clampedValue };
        
        // First pass: try to distribute proportionally
        // We need to know how much "room" each other slider has to move
        // If decreasing others: room = current - 10
        // If increasing others: room = 100 - current (simplified, actually unbound until total 100)
        
        let availablePool = 0;
        otherKeys.forEach(k => {
             if (remainingToDistribute < 0) {
                 // We are removing from others
                 availablePool += (currentRatios[k] - MIN_RATIO);
             } else {
                 // We are adding to others
                 availablePool += currentRatios[k]; // Proportional to size
             }
        });

        // Safety for div by zero
        if (availablePool === 0 && remainingToDistribute < 0) {
             // Can't reduce others any further, so we can't increase the target
             return prev; 
        }

        let distributedSoFar = 0;
        
        otherKeys.forEach((key, idx) => {
            if (idx === otherKeys.length - 1) {
                // Last one takes the rounding error/remainder to ensure sum is exactly 100
                // But we must enforce min limit
                let finalVal = currentRatios[key] + (remainingToDistribute - distributedSoFar);
                if (finalVal < MIN_RATIO) finalVal = MIN_RATIO;
                newRatios[key] = finalVal;
            } else {
                let share = 0;
                if (remainingToDistribute < 0) {
                     // Removing: weight by how much they can spare
                     const canSpare = currentRatios[key] - MIN_RATIO;
                     const ratio = canSpare / availablePool;
                     share = Math.floor(remainingToDistribute * ratio);
                } else {
                     // Adding: weight by size (or evenly if size 0)
                     const ratio = availablePool > 0 ? (currentRatios[key] / availablePool) : (1/otherKeys.length);
                     share = Math.floor(remainingToDistribute * ratio);
                }
                
                let newVal = currentRatios[key] + share;
                if (newVal < MIN_RATIO) {
                    // correct if math floor messed up
                    const diff = MIN_RATIO - newVal;
                    newVal = MIN_RATIO;
                    distributedSoFar -= diff; // Adjust distributed total
                }
                newRatios[key] = newVal;
                distributedSoFar += share;
            }
        });

        return {
            ...prev,
            terrainRatios: newRatios
        };
    });
  };

  const generatePreview = () => {
    const { grid } = generateWorld(setupConfig);
    grid.forEach(row => row.forEach(cell => cell.visibility = VisibilityState.VISIBLE));
    setPreviewGrid(grid);
    setShowPreview(true);
  };

  const handleGenerateMod = async () => {
      if (!modPrompt.trim()) return;
      setIsGenerating(true);
      setGeneratedPack(null);

      // PASS PROVIDER HERE
      const pack = await generateModPack(modPrompt, aiProvider);
      setGeneratedPack(pack);
      setIsGenerating(false);
  };

  const handleAddMod = () => {
      if (!generatedPack) return;
      setModsList([...modsList, generatedPack]);
      setGeneratedPack(null);
      setModPrompt('');
  };

  const handleRemoveMod = (index: number) => {
      const newList = [...modsList];
      newList.splice(index, 1);
      setModsList(newList);
  }

  const handleStart = () => {
      modsList.forEach(pack => {
          pack.items.forEach(item => registerItem(item));
          pack.buildings.forEach(b => registerBuilding(b));
          pack.techs.forEach(t => registerTech(t));
      });
      onStart(setupConfig, modsList);
  }

  // Fix: Explicitly cast values to number[] to avoid unknown type error during reduction
  const terrainTotal = (Object.values(setupConfig.terrainRatios) as number[]).reduce((a,b)=>a+b, 0);

  const gridSizeOptions = [
      { w: 15, h: 15, label: "小型", desc: "15x15" },
      { w: 20, h: 20, label: "中型", desc: "20x20" },
      { w: 25, h: 25, label: "大型", desc: "25x25" },
      { w: 30, h: 30, label: "特大", desc: "30x30" },
  ];

  return (
    <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans relative">
      <div className="bg-white shadow-xl w-[960px] h-[750px] flex border border-gray-300 rounded overflow-hidden relative z-10">
        
        <div className="flex-1 flex flex-col border-r border-gray-200">
             <div className="bg-[#217346] py-3 px-6 text-white font-bold flex justify-between items-center flex-shrink-0">
                <span>页面布局设置 (游戏设置)</span>
                <button onClick={onCancel} className="text-xs hover:underline opacity-80">取消</button>
            </div>
            
            {/* Scrollable Content Area */}
            <div className="p-8 space-y-8 flex-1 overflow-y-auto custom-scrollbar">
                
                {/* 1. Grid Size & Seed */}
                <div className="flex justify-between items-start border-b border-gray-100 pb-6">
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-1">
                            <Grid3X3 size={14}/> 工作表大小
                        </label>
                        <div className="flex gap-2">
                            {gridSizeOptions.map(opt => (
                            <button
                                key={opt.label}
                                onClick={() => setSetupConfig({ ...setupConfig, width: opt.w, height: opt.h })}
                                className={`px-4 py-2 border rounded transition-all flex flex-col items-center min-w-[70px]
                                    ${setupConfig.width === opt.w 
                                        ? 'bg-green-50 border-green-500 text-green-700 shadow-sm ring-1 ring-green-200' 
                                        : 'hover:bg-gray-50 border-gray-200 text-gray-600'
                                    }`}
                            >
                                <span className="font-bold text-sm">{opt.label}</span>
                                <span className="text-[10px] opacity-70 font-mono">{opt.desc}</span>
                            </button>
                            ))}
                        </div>
                    </div>
                    <div className="flex flex-col items-end">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-3">随机种子 (Seed)</label>
                        <button
                            onClick={randomizeSeed}
                            className="px-3 py-2 text-xs border border-gray-300 rounded bg-gray-50 hover:bg-gray-100 flex items-center gap-2 font-mono text-gray-600 shadow-sm"
                        >
                            <Dices size={14} /> {setupConfig.seed.slice(-8)}
                        </button>
                    </div>
                </div>

                {/* 2. Terrain Config */}
                <div className="bg-gray-50 p-5 rounded-lg border border-gray-200">
                    <div className="flex justify-between items-center mb-4">
                        <label className="block text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                            <Mountain size={14}/> 地形分布 (最少 10%)
                        </label>
                        <div className={`text-xs font-mono font-bold ${terrainTotal === 100 ? 'text-green-600' : 'text-amber-600'}`}>
                            总计: {terrainTotal}%
                        </div>
                    </div>
                    <div className="space-y-5">
                        {[
                            { k: 'plains', l: '平原 (标准)', i: <Flag size={12} className="text-green-600"/>, c: 'accent-green-600' },
                            { k: 'water', l: '水域 (渔业)', i: <Waves size={12} className="text-blue-500"/>, c: 'accent-blue-500' },
                            { k: 'mountain', l: '山脉 (矿产)', i: <Mountain size={12} className="text-stone-500"/>, c: 'accent-stone-500' },
                            { k: 'desert', l: '荒漠 (耐旱)', i: <Sun size={12} className="text-orange-500"/>, c: 'accent-orange-500' },
                            { k: 'snow', l: '雪地 (极寒)', i: <Snowflake size={12} className="text-blue-300"/>, c: 'accent-blue-300' },
                        ].map(({k, l, i, c}) => (
                            <div key={k} className="relative">
                                <div className="flex justify-between text-xs mb-1.5">
                                    <span className="flex items-center gap-1.5 font-semibold text-gray-700">{i} {l}</span>
                                    <span className="bg-white border border-gray-200 px-1.5 py-0.5 rounded font-mono text-gray-600">
                                        {setupConfig.terrainRatios[k as keyof TerrainRatios] || 0}%
                                    </span>
                                </div>
                                <input
                                    type="range" min="10" max="60" step="5"
                                    value={setupConfig.terrainRatios[k as keyof TerrainRatios] || 10}
                                    onChange={(e) => handleTerrainChange(k as keyof TerrainRatios, parseInt(e.target.value))}
                                    className={`w-full cursor-pointer h-1.5 bg-gray-200 rounded-lg appearance-none ${c}`}
                                />
                                <div className="absolute top-6 left-0 text-[9px] text-gray-400 pl-1">10%</div>
                                <div className="absolute top-6 right-0 text-[9px] text-gray-400 pr-1">最大</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* 3. AI Generation Config */}
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-4 flex items-center gap-1">
                        <Zap size={14}/> AI 生产点/事件分布
                    </label>
                    <div className="grid grid-cols-3 gap-6">
                        <div>
                            <div className="flex justify-between text-[10px] text-gray-600 mb-1 font-bold">
                                <span>资源丰富度</span>
                                <span className="text-green-600">{setupConfig.resourceRichness}</span>
                            </div>
                            <input
                                type="range" min="1" max="10"
                                value={setupConfig.resourceRichness}
                                onChange={(e) => setSetupConfig({ ...setupConfig, resourceRichness: parseInt(e.target.value) })}
                                className="w-full accent-green-600 h-1.5 bg-gray-200 rounded-lg appearance-none"
                            />
                        </div>
                        <div>
                            <div className="flex justify-between text-[10px] text-gray-600 mb-1 font-bold">
                                <span>神秘/奇观频率</span>
                                <span className="text-purple-600">{setupConfig.mysteryFrequency}</span>
                            </div>
                            <input
                                type="range" min="0" max="10"
                                value={setupConfig.mysteryFrequency}
                                onChange={(e) => setSetupConfig({ ...setupConfig, mysteryFrequency: parseInt(e.target.value) })}
                                className="w-full accent-purple-600 h-1.5 bg-gray-200 rounded-lg appearance-none"
                            />
                        </div>
                        <div>
                            <div className="flex justify-between text-[10px] text-gray-600 mb-1 font-bold">
                                <span>环境危机密度</span>
                                <span className="text-red-600">{setupConfig.hazardDensity ?? 5}</span>
                            </div>
                            <input
                                type="range" min="0" max="10"
                                value={setupConfig.hazardDensity ?? 5}
                                onChange={(e) => setSetupConfig({ ...setupConfig, hazardDensity: parseInt(e.target.value) })}
                                className="w-full accent-red-600 h-1.5 bg-gray-200 rounded-lg appearance-none"
                            />
                        </div>
                    </div>
                </div>

                {/* AI PROVIDER HINT */}
                <div className="text-[10px] text-gray-400 text-right">
                    当前 AI 模型: {aiProvider}
                </div>
            </div>

            {/* FIXED FOOTER */}
            <div className="p-6 border-t border-gray-200 flex justify-between items-center bg-white flex-shrink-0 z-20">
                <button onClick={generatePreview} className="px-5 py-2.5 text-xs font-bold border border-gray-300 rounded bg-white text-gray-700 flex items-center gap-2 hover:bg-gray-50 transition-colors shadow-sm">
                    <Eye size={16} /> 预览地形
                </button>
                <button onClick={handleStart} className="bg-[#217346] text-white px-8 py-2.5 rounded shadow-md font-bold flex items-center gap-2 hover:bg-[#1a5c38] transition-all hover:scale-105 active:scale-95">
                    开始生成表格 <ArrowRight size={16} />
                </button>
            </div>
        </div>

        {/* Right Panel: AI Workshop */}
        <div className="w-[320px] bg-gray-50 flex flex-col border-l border-gray-200">
             <div className="bg-purple-700 py-3 px-4 text-white font-bold flex items-center gap-2">
                 <Sparkles size={16} />
                 <span>AI 创意工坊</span>
             </div>
             
             <div className="p-4 flex-1 flex flex-col overflow-y-auto custom-scrollbar">
                 <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                     让 AI 为你设计独特的模组内容。
                 </p>
                 <div className="space-y-2 mb-4">
                     <textarea 
                        className="w-full p-3 border border-gray-300 rounded text-xs h-24 focus:outline-none focus:border-purple-500 resize-none shadow-sm"
                        placeholder="例如：赛博朋克农场、魔法草药、中世纪酿酒..."
                        value={modPrompt}
                        onChange={(e) => setModPrompt(e.target.value)}
                        disabled={isGenerating || !!generatedPack}
                     />
                     {!generatedPack && (
                         <button 
                            onClick={handleGenerateMod}
                            disabled={isGenerating || !modPrompt.trim()}
                            className="w-full py-2 bg-purple-600 text-white rounded text-xs font-bold hover:bg-purple-700 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-sm"
                         >
                             {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                             {isGenerating ? "正在构思..." : "生成新模组"}
                         </button>
                     )}
                 </div>

                 {/* Preview & List */}
                 {generatedPack && (
                     <div className="mb-4 bg-white border border-purple-200 rounded p-3 shadow-sm animate-in fade-in slide-in-from-right-4">
                         <div className="font-bold text-xs text-purple-700 mb-2 flex items-center gap-2">
                             <Package size={14}/> {generatedPack.packName}
                         </div>
                         <div className="text-[10px] text-gray-500 mb-3 space-y-1">
                             <div>包含: {generatedPack.items.length} 物品, {generatedPack.buildings.length} 建筑</div>
                             <div className="italic">"{generatedPack.items[0]?.name}..."</div>
                         </div>
                         <div className="flex gap-2">
                            <button onClick={() => setGeneratedPack(null)} className="flex-1 py-1.5 border border-gray-300 text-xs text-gray-600 rounded hover:bg-gray-50 font-bold">丢弃</button>
                            <button onClick={handleAddMod} className="flex-[2] py-1.5 bg-green-600 text-white text-xs font-bold rounded hover:bg-green-700 shadow-sm flex items-center justify-center gap-1"><Plus size={12}/> 添加模组</button>
                         </div>
                     </div>
                 )}
                 
                 <div className="flex-1 overflow-y-auto">
                    {modsList.length > 0 && <div className="text-[10px] font-bold text-gray-400 uppercase mb-2">已加载模组 ({modsList.length})</div>}
                    {modsList.map((pack, idx) => (
                        <div key={idx} className="bg-white border border-gray-200 rounded p-3 flex justify-between items-center mb-2 shadow-sm group">
                            <div className="flex items-center gap-2">
                                <Package size={14} className="text-gray-400 group-hover:text-purple-500"/>
                                <div className="font-bold text-xs text-gray-700">{pack.packName}</div>
                            </div>
                            <button onClick={() => handleRemoveMod(idx)} className="text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14}/></button>
                        </div>
                    ))}
                 </div>
             </div>
        </div>
      </div>

      {showPreview && previewGrid && (
        <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-10 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white p-4 shadow-2xl rounded-lg max-h-full flex flex-col border border-gray-300 w-auto">
            <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-2">
              <h3 className="font-bold text-gray-700 flex items-center gap-2"><Eye size={16} /> 地形预览 ({setupConfig.width}x{setupConfig.height})</h3>
              <button onClick={() => setShowPreview(false)} className="text-gray-500 hover:text-black hover:bg-gray-100 rounded px-2">关闭</button>
            </div>
            
            {/* LEGEND */}
            <div className="flex gap-4 mb-4 justify-center text-xs bg-gray-50 p-2 rounded">
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-400 border border-gray-300 rounded-sm"></div> 平原</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-400 border border-gray-300 rounded-sm"></div> 水域</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-gray-500 border border-gray-300 rounded-sm"></div> 山脉</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-orange-300 border border-gray-300 rounded-sm"></div> 荒漠</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 bg-white border border-gray-300 rounded-sm"></div> 雪地</div>
            </div>

            <div className="overflow-auto bg-gray-200 p-8 border border-gray-300 rounded shadow-inner custom-scrollbar">
              <div className="grid gap-[1px] bg-gray-300 shadow-xl" style={{ gridTemplateColumns: `repeat(${setupConfig.width}, 20px)` }}>
                {previewGrid.map((row, r) => row.map((cell, c) => (
                  <div key={cell.id} className="w-5 h-5">
                      <Cell cell={cell} isSelected={false} onClick={() => {}} minimal={true} />
                  </div>
                )))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
