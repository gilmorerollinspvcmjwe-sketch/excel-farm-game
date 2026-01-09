
import React from 'react';
import { IconSheet } from '../Icons';
import { WeatherType, ResourceState, SeasonType } from '../../types';
import { Minus, Square, X, Save, Calendar, Sun, Cloud, CloudRain, CloudSnow, Flame } from 'lucide-react';
import { getWeatherName, getSeasonName, SEASON_DURATION } from '../../systems/environmentSystem';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
  weather?: WeatherType;
  nextWeather?: WeatherType;
  resources: ResourceState;
  season?: SeasonType;
  day?: number;
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title, weather, season, day }) => {
  const getWeatherIcon = (w?: WeatherType) => {
      switch(w) {
          case WeatherType.SUNNY: return <Sun size={14} className="text-yellow-300"/>;
          case WeatherType.RAIN: return <CloudRain size={14} className="text-blue-300"/>;
          case WeatherType.CLOUDY: return <Cloud size={14} className="text-gray-300"/>;
          case WeatherType.SNOW: return <CloudSnow size={14} className="text-white"/>;
          case WeatherType.DROUGHT: return <Flame size={14} className="text-orange-400"/>;
          default: return <Sun size={14}/>;
      }
  }

  const getSeasonColor = (s?: SeasonType) => {
      switch(s) {
          case SeasonType.SPRING: return "bg-green-600";
          case SeasonType.SUMMER: return "bg-orange-600";
          case SeasonType.AUTUMN: return "bg-amber-600";
          case SeasonType.WINTER: return "bg-blue-800";
          default: return "bg-[#217346]";
      }
  }

  return (
    <div className={`${getSeasonColor(season)} text-white px-2 h-8 flex justify-between items-center z-50 flex-shrink-0 relative select-none transition-colors duration-1000`}>
      {/* Title Area */}
      <div className="flex items-center space-x-4">
         <div className="flex items-center gap-2">
            <IconSheet />
            <span className="font-semibold text-xs tracking-wide">自动保存已开启</span>
         </div>
      </div>

      {/* Center Status */}
      <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-4">
           <div className="flex items-center bg-white/10 rounded px-4 py-0.5 text-xs font-normal border border-white/20">
               {title}.xlsx - Excel
           </div>
           
           {season && (
               <div className="flex items-center gap-3 text-xs font-bold text-white/90 bg-black/20 px-3 py-0.5 rounded-full">
                   <span className="flex items-center gap-1"><Calendar size={12}/> 第 {day}/{SEASON_DURATION} 天</span>
                   <span className="opacity-50">|</span>
                   <span>{getSeasonName(season)}</span>
                   <span className="opacity-50">|</span>
                   <span className="flex items-center gap-1">{getWeatherIcon(weather)} {getWeatherName(weather || WeatherType.SUNNY)}</span>
               </div>
           )}
      </div>
      
      {/* Window Controls (Mockup) */}
      <div className="flex items-center gap-4">
         <div className="flex items-center gap-2 text-white/80">
            <div className="flex items-center gap-1 cursor-pointer hover:bg-white/20 px-1 rounded">
                <span className="text-[10px]">管理员</span>
            </div>
         </div>
         <div className="flex items-center">
             <button className="p-2 hover:bg-white/20"><Minus size={14}/></button>
             <button className="p-2 hover:bg-white/20"><Square size={12}/></button>
             <button className="p-2 hover:bg-red-500" onClick={onMenuClick}><X size={14}/></button>
         </div>
      </div>
    </div>
  );
};
