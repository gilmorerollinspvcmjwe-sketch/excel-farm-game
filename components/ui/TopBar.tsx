
import React from 'react';
import { IconSheet } from '../Icons';
import { WeatherType, ResourceState } from '../../types';
import { Minus, Square, X, Save } from 'lucide-react';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
  weather?: WeatherType;
  nextWeather?: WeatherType;
  resources: ResourceState;
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title }) => {
  return (
    <div className="bg-[#217346] text-white px-2 h-8 flex justify-between items-center z-50 flex-shrink-0 relative select-none">
      {/* Title Area */}
      <div className="flex items-center space-x-4">
         <div className="flex items-center gap-2">
            <IconSheet />
            <span className="font-semibold text-xs tracking-wide">自动保存已开启</span>
         </div>
      </div>

      {/* Center File Name */}
      <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center bg-white/10 rounded px-4 py-0.5 text-xs font-normal border border-white/20">
           {title}.xlsx - Excel
      </div>
      
      {/* Window Controls (Mockup) */}
      <div className="flex items-center gap-4">
         <div className="flex items-center gap-2 text-white/80">
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/20 px-1 rounded">
                <span className="text-[10px]">管理员</span>
            </div>
         </div>
         <div className="flex items-center">
             <button className="p-2 hover:bg-[#105c38]"><Minus size={14}/></button>
             <button className="p-2 hover:bg-[#105c38]"><Square size={12}/></button>
             <button className="p-2 hover:bg-red-500" onClick={onMenuClick}><X size={14}/></button>
         </div>
      </div>
    </div>
  );
};
