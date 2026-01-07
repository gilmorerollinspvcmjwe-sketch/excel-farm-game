
import React from 'react';
import { IconSheet } from '../Icons';
import { Loader2 } from 'lucide-react';

export const LoadingScreen: React.FC = () => {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-[#217346] text-white flex-col">
      <IconSheet />
      <div className="mt-4 font-bold text-2xl">Office Tycoon</div>
      <div className="mt-2 text-sm opacity-80">正在根据宏定义生成地形...</div>
      <div className="mt-8">
        <Loader2 className="animate-spin" size={32} />
      </div>
    </div>
  );
};
