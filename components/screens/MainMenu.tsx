
import React from 'react';
import { IconSheet } from '../Icons';
import { Play, Users } from 'lucide-react';

interface MainMenuProps {
  onNewGame: () => void;
  version: string;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onNewGame, version }) => {
  return (
    <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
      <div className="bg-white shadow-xl w-[800px] h-[500px] flex flex-col border border-gray-300">
        <div className="bg-[#217346] h-12 flex items-center px-4 text-white font-bold gap-2">
          <IconSheet /> 摸鱼农场: 电子表格版
        </div>
        <div className="flex flex-1">
          <div className="w-1/3 bg-[#f3f2f1] p-6 space-y-4 border-r border-gray-200">
            <button onClick={onNewGame} className="w-full py-3 px-4 bg-[#217346] text-white rounded hover:bg-[#1a5c38] flex items-center gap-3 shadow-sm transition-all">
              <div className="p-1 bg-white/20 rounded"><Play size={18} /></div>
              <div className="text-left">
                <div className="text-sm font-bold">开始新游戏</div>
                <div className="text-[10px] opacity-80">单人模式</div>
              </div>
            </button>
            <button disabled className="w-full py-3 px-4 bg-white text-gray-500 rounded border border-gray-300 flex items-center gap-3 cursor-not-allowed">
              <div className="p-1 bg-gray-100 rounded"><Users size={18} /></div>
              <div className="text-left">
                <div className="text-sm font-bold">多人联机</div>
                <div className="text-[10px] opacity-80">敬请期待</div>
              </div>
            </button>
            <div className="mt-auto pt-10 text-xs text-gray-400">
              {version}<br />AI Model: Gemini 3 Flash
            </div>
          </div>
          <div className="w-2/3 p-10 flex flex-col justify-center items-start">
            <h1 className="text-3xl font-light text-gray-700 mb-4">早上好，农场主</h1>
            <p className="text-gray-500 mb-8 max-w-sm">
              欢迎回到摸鱼农场。这里看起来像是个Excel表格，但实际上是你的私人天地。
              请点击左侧的“开始新游戏”创建你的世界。
            </p>
            <div className="grid grid-cols-2 gap-4 w-full">
              <div className="p-4 bg-gray-50 border border-gray-200 rounded">
                <h3 className="font-bold text-gray-700 text-sm mb-1">最近存档</h3>
                <div className="text-xs text-gray-400 italic">无最近记录</div>
              </div>
              <div className="p-4 bg-gray-50 border border-gray-200 rounded">
                <h3 className="font-bold text-gray-700 text-sm mb-1">游戏公告</h3>
                <div className="text-xs text-gray-600">新增了绵羊、鸭子和猪。</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
