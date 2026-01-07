
import React from 'react';
import { IconSheet } from '../Icons';
import { ChevronDown } from 'lucide-react';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title = "我的农场.xlsx" }) => {
  return (
    <div className="bg-[#217346] text-white px-4 py-1 text-xs flex justify-between items-center shadow-sm z-20 h-8 flex-shrink-0">
      <div className="flex items-center space-x-4">
        <span className="font-semibold flex items-center gap-2 cursor-pointer" onClick={onMenuClick}>
          <IconSheet />
          摸鱼农场
        </span>
        <span className="opacity-80 border-l border-green-600 pl-4">{title}</span>
      </div>
      <div className="flex space-x-4 items-center">
        <div className="flex items-center space-x-1 hover:bg-[#1a5c38] px-2 py-0.5 rounded cursor-pointer">
          <span>管理员</span>
          <ChevronDown size={12} />
        </div>
      </div>
    </div>
  );
};
