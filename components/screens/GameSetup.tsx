
import React, { useState } from 'react';
import { MapConfig, CellData, VisibilityState, TerrainRatios, AIModPack } from '../../types';
import { Dices, Eye, ArrowRight, Flag, Waves, Mountain, Sparkles, Download, CheckCircle, Loader2, Package, Trash2, Plus } from 'lucide-react';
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
}

export const GameSetup: React.FC<GameSetupProps> = ({ initialConfig, onStart, onCancel }) => {
  const [setupConfig, setSetupConfig] = useState<MapConfig>(initialConfig);
  const [showPreview, setShowPreview] = useState(false);
  const [previewGrid, setPreviewGrid] = useState<CellData[][] | null>(null);
  
  // AI Mod State
  const [modPrompt, setModPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPack, setGeneratedPack] = useState<AIModPack | null>(null);
  const [modsList, setModsList] = useState<AIModPack[]>([]);

  const randomizeSeed = () => {
    setSetupConfig(prev => ({ ...prev, seed: 'seed_' + Date.now() }));
  };

  const handleTerrainChange = (changedKey: keyof TerrainRatios, newValue: number) => {
    const safeValue = Math.max(10, Math.min(80, newValue));
    const prevRatios = setupConfig.terrainRatios;
    if (prevRatios[changedKey] === safeValue) return;

    const keys: (keyof TerrainRatios)[] = ['water', 'plains', 'mountain'];
    const otherKeys = keys.filter(k => k !== changedKey);
    const k1 = otherKeys[0];
    const k2 = otherKeys[1];
    const remainingForOthers = 100 - safeValue;
    const currentTotalOthers = prevRatios[k1] + prevRatios[k2];
    
    let val1, val2;
    if (currentTotalOthers === 0) {
      val1 = Math.floor(remainingForOthers / 2);
      val2 = remainingForOthers - val1;
    } else {
      const ratio1 = prevRatios[k1] / currentTotalOthers;
      val1 = Math.round(remainingForOthers * ratio1);
      val2 = remainingForOthers - val1;
    }

    if (val1 < 10) { val1 = 10; val2 = remainingForOthers - 10; }
    else if (val2 < 10) { val2 = 10; val1 = remainingForOthers - 10; }

    setSetupConfig(prev => ({
      ...prev,
      terrainRatios: {
        ...prev.terrainRatios,
        [changedKey]: safeValue,
        [k1]: val1,
        [k2]: val2
      }
    }));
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

      const pack = await generateModPack(modPrompt);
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
      // Register all mods before starting
      // NOTE: We also pass them to onStart to persist in State
      modsList.forEach(pack => {
          pack.items.forEach(item => registerItem(item));
          pack.buildings.forEach(b => registerBuilding(b));
          pack.techs.forEach(t => registerTech(t));
      });
      onStart(setupConfig, modsList);
  }

  const terrainTotal = setupConfig.terrainRatios.plains + setupConfig.terrainRatios.water + setupConfig.terrainRatios.mountain;

  return (
    <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans relative">
      <div className="bg-white shadow-xl w-[900px] h-[600px] flex border border-gray-300 rounded overflow-hidden relative z-10">
        
        {/* Left Panel: Settings */}
        <div className="flex-1 flex flex-col border-r border-gray-200">
             <div className="bg-[#217346] py-3 px-6 text-white font-bold flex justify-between items-center">
                <span>页面布局设置 (游戏设置)</span>
                <button onClick={onCancel} className="text-xs hover:underline opacity-80">取消</button>
            </div>
            <div className="p-8 space-y-6 overflow-y-auto">
                {/* Map Size & Seed */}
                <div className="flex justify-between items-end">
                    <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">工作表大小 (地图尺寸)</label>
                    <div className="flex gap-2">
                        {[
                        { w: 15, h: 15, l: "小型 (15x15)" },
                        { w: 20, h: 15, l: "标准 (20x15)" },
                        { w: 30, h: 20, l: "大型 (30x20)" }
                        ].map(opt => (
                        <button
                            key={opt.l}
                            onClick={() => setSetupConfig({ ...setupConfig, width: opt.w, height: opt.h })}
                            className={`px-4 py-2 text-xs border rounded transition-colors ${setupConfig.width === opt.w ? 'bg-green-50 border-green-500 text-green-700 font-bold' : 'hover:bg-gray-50'}`}
                        >
                            {opt.l}
                        </button>
                        ))}
                    </div>
                    </div>
                    <div className="flex flex-col items-end">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">随机种子 (Seed)</label>
                    <button
                        onClick={randomizeSeed}
                        className="px-3 py-2 text-xs border rounded bg-gray-50 hover:bg-gray-100 flex items-center gap-2 font-mono"
                        title="生成新的随机地图种子"
                    >
                        <Dices size={14} /> {setupConfig.seed.slice(-6)}
                    </button>
                    </div>
                </div>

                {/* Terrain Ratios Config */}
                <div className="bg-gray-50 p-4 rounded border border-gray-200">
                    <div className="flex justify-between items-center mb-4">
                    <label className="block text-xs font-bold text-gray-500 uppercase">地形分布比例 (自动平衡, Min 10%)</label>
                    <div className="text-xs font-mono font-bold text-green-600">
                        总计: {terrainTotal}%
                    </div>
                    </div>
                    <div className="space-y-4">
                    <div>
                        <div className="flex justify-between text-xs mb-1">
                        <span className="flex items-center gap-1"><Waves size={12} className="text-blue-500" /> 水域</span>
                        <span>{setupConfig.terrainRatios.water}%</span>
                        </div>
                        <input
                        type="range" min="10" max="80" value={setupConfig.terrainRatios.water}
                        onChange={(e) => handleTerrainChange('water', parseInt(e.target.value))}
                        className="w-full accent-blue-500"
                        />
                    </div>
                    <div>
                        <div className="flex justify-between text-xs mb-1">
                        <span className="flex items-center gap-1"><Flag size={12} className="text-green-600" /> 平原 (可建设)</span>
                        <span>{setupConfig.terrainRatios.plains}%</span>
                        </div>
                        <input
                        type="range" min="10" max="80" value={setupConfig.terrainRatios.plains}
                        onChange={(e) => handleTerrainChange('plains', parseInt(e.target.value))}
                        className="w-full accent-green-600"
                        />
                    </div>
                    <div>
                        <div className="flex justify-between text-xs mb-1">
                        <span className="flex items-center gap-1"><Mountain size={12} className="text-stone-500" /> 山脉</span>
                        <span>{setupConfig.terrainRatios.mountain}%</span>
                        </div>
                        <input
                        type="range" min="10" max="80" value={setupConfig.terrainRatios.mountain}
                        onChange={(e) => handleTerrainChange('mountain', parseInt(e.target.value))}
                        className="w-full accent-stone-500"
                        />
                    </div>
                    </div>
                </div>

                {/* Advanced Config */}
                <div className="grid grid-cols-2 gap-6">
                    <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                        资源丰富度: <span className="text-green-600">{setupConfig.resourceRichness}</span>
                    </label>
                    <input
                        type="range" min="1" max="10"
                        value={setupConfig.resourceRichness}
                        onChange={(e) => setSetupConfig({ ...setupConfig, resourceRichness: parseInt(e.target.value) })}
                        className="w-full accent-green-600"
                    />
                    <div className="flex justify-between text-[9px] text-gray-400 mt-1">
                        <span>贫瘠</span>
                        <span>富饶</span>
                    </div>
                    </div>
                    <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">
                        神秘事件频率: <span className="text-purple-600">{setupConfig.mysteryFrequency}</span>
                    </label>
                    <input
                        type="range" min="1" max="10"
                        value={setupConfig.mysteryFrequency}
                        onChange={(e) => setSetupConfig({ ...setupConfig, mysteryFrequency: parseInt(e.target.value) })}
                        className="w-full accent-purple-600"
                    />
                    <div className="flex justify-between text-[9px] text-gray-400 mt-1">
                        <span>无</span>
                        <span>频繁</span>
                    </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-gray-200 flex justify-between">
                    <button
                    onClick={generatePreview}
                    className="px-4 py-2 text-xs border rounded flex items-center gap-2 transition-colors hover:bg-gray-50 text-gray-700"
                    >
                    <Eye size={14} /> 打印预览
                    </button>
                    <button
                    onClick={handleStart}
                    className="bg-[#217346] text-white px-6 py-2 rounded shadow-sm font-bold flex items-center gap-2 hover:bg-[#1a5c38]"
                    >
                    开始生成 <ArrowRight size={16} />
                    </button>
                </div>
            </div>
        </div>

        {/* Right Panel: AI Workshop */}
        <div className="w-[320px] bg-gray-50 flex flex-col border-l border-gray-200">
             <div className="bg-purple-700 py-3 px-4 text-white font-bold flex items-center gap-2">
                 <Sparkles size={16} />
                 <span>AI 创意工坊 (Beta)</span>
             </div>
             
             <div className="p-4 flex-1 flex flex-col overflow-y-auto custom-scrollbar">
                 <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                     输入主题生成“内容模组”。模组可以叠加，点击“添加”保存到列表，进入游戏后自动生效。
                 </p>
                 
                 {/* Input Area */}
                 <div className="space-y-2 mb-4">
                     <textarea 
                        className="w-full p-2 border border-gray-300 rounded text-xs h-20 focus:outline-none focus:border-purple-500 resize-none"
                        placeholder="例如：咖啡种植、养蜂场、外星科技..."
                        value={modPrompt}
                        onChange={(e) => setModPrompt(e.target.value)}
                        disabled={isGenerating || !!generatedPack}
                     />
                     {!generatedPack && (
                         <button 
                            onClick={handleGenerateMod}
                            disabled={isGenerating || !modPrompt.trim()}
                            className="w-full py-2 bg-purple-600 text-white rounded text-xs font-bold hover:bg-purple-700 flex items-center justify-center gap-2 disabled:opacity-50"
                         >
                             {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                             {isGenerating ? "正在构思中..." : "生成新模组"}
                         </button>
                     )}
                 </div>

                 {/* Preview Area (Unconfirmed) */}
                 {generatedPack && (
                     <div className="mb-4 bg-white border border-purple-200 rounded p-3 shadow-sm animate-in fade-in slide-in-from-bottom-2">
                         <div className="flex justify-between items-center mb-2 border-b border-gray-100 pb-2">
                             <span className="font-bold text-xs text-purple-700">{generatedPack.packName}</span>
                         </div>
                         <div className="grid grid-cols-5 gap-1 mb-3">
                             {generatedPack.items.map(i => (
                                 <div key={i.type} className="flex items-center justify-center p-1 bg-gray-50 rounded" title={i.name}>
                                     <DynamicIcon name={i.iconName} size={14} className="text-gray-600" />
                                 </div>
                             ))}
                             {generatedPack.buildings.map(b => (
                                 <div key={b.type} className="flex items-center justify-center p-1 bg-gray-50 rounded border border-blue-100" title={b.name}>
                                     <DynamicIcon name={b.iconName} size={14} className="text-blue-600" />
                                 </div>
                             ))}
                         </div>
                         <div className="flex gap-2">
                            <button onClick={() => setGeneratedPack(null)} className="flex-1 py-1 border text-xs text-gray-500 rounded">丢弃</button>
                            <button onClick={handleAddMod} className="flex-[2] py-1 bg-green-600 text-white text-xs font-bold rounded flex items-center justify-center gap-1">
                                <Plus size={12} /> 添加到列表
                            </button>
                         </div>
                     </div>
                 )}

                 {/* Mods List */}
                 {modsList.length > 0 && (
                     <div className="space-y-2 border-t border-gray-200 pt-3">
                         <div className="flex justify-between items-center">
                             <span className="text-xs font-bold text-gray-600">已加载模组 ({modsList.length})</span>
                         </div>
                         {modsList.map((pack, idx) => (
                             <div key={idx} className="bg-white border border-gray-200 rounded p-2 flex justify-between items-center">
                                 <div>
                                     <div className="font-bold text-xs text-gray-800">{pack.packName}</div>
                                     <div className="text-[10px] text-gray-400">{pack.items.length} 物品, {pack.buildings.length} 建筑</div>
                                 </div>
                                 <button onClick={() => handleRemoveMod(idx)} className="text-gray-400 hover:text-red-500">
                                     <Trash2 size={14} />
                                 </button>
                             </div>
                         ))}
                     </div>
                 )}
             </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && previewGrid && (
        <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-10 backdrop-blur-sm">
          <div className="bg-white p-4 shadow-2xl rounded max-h-full flex flex-col border border-gray-300">
            <div className="flex justify-between items-center mb-2 border-b border-gray-200 pb-2">
              <h3 className="font-bold text-gray-700 flex items-center gap-2"><Eye size={16} /> 地形预览模式 (Seed: {setupConfig.seed.slice(-6)})</h3>
              <button onClick={() => setShowPreview(false)} className="text-gray-500 hover:text-black">关闭</button>
            </div>
            <div className="overflow-auto bg-gray-100 p-4 border border-gray-300">
              <div className="grid gap-[1px] bg-gray-300" style={{ gridTemplateColumns: `repeat(${setupConfig.width}, 20px)` }}>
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
