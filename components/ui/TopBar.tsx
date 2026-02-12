
import React, { useState } from 'react';
import { IconSheet } from '../Icons';
import { WeatherType, ResourceState, SeasonType, OnlinePlayer } from '../../types';
import { Minus, Square, X, Calendar, Sun, Cloud, CloudRain, CloudSnow, Flame, Users, Wifi, Crown, Save, Briefcase, Camera, Thermometer, Wind, AlertOctagon } from 'lucide-react';
import { getWeatherName, getSeasonName, SEASON_DURATION, calculateTemperature } from '../../systems/environmentSystem';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
  weather?: WeatherType;
  nextWeather?: WeatherType;
  resources: ResourceState;
  season?: SeasonType;
  day?: number;
  onlineCount?: number; 
  players?: OnlinePlayer[]; 
  strikes?: Record<string, number>; 
  hostId?: string | null; 
  onManualSave?: () => void;
  isConnected?: boolean;
  userEmail?: string | null;
  onToggleBossMode?: () => void;
  onShare?: () => void;
  weatherTempModifier?: number; // New Prop
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title, weather, season, day, onlineCount, players = [], strikes, hostId, onManualSave, isConnected, userEmail, onToggleBossMode, onShare, weatherTempModifier }) => {
  const [showRoster, setShowRoster] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveClick = async () => {
      if (onManualSave) {
          setIsSaving(true);
          await onManualSave();
          setTimeout(() => setIsSaving(false), 1000);
      }
  };

  const getWeatherIcon = (w?: WeatherType) => {
      switch(w) {
          case WeatherType.SUNNY: return <Sun size={14} className="text-yellow-300"/>;
          case WeatherType.RAIN: return <CloudRain size={14} className="text-blue-300"/>;
          case WeatherType.CLOUDY: return <Cloud size={14} className="text-gray-300"/>;
          case WeatherType.SNOW: return <CloudSnow size={14} className="text-white"/>;
          case WeatherType.DROUGHT: return <Sun size={14} className="text-orange-300"/>; 
          case WeatherType.HEAT_WAVE: return <Flame size={14} className="text-red-400 animate-pulse"/>; 
          case WeatherType.COLD_WAVE: return <Wind size={14} className="text-blue-200 animate-pulse"/>;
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

  const currentTemp = (season && weather) ? calculateTemperature(season, weather, weatherTempModifier) : 20;

  return (
    <div className={`${getSeasonColor(season)} text-white px-2 h-8 flex justify-between items-center z-50 flex-shrink-0 relative select-none transition-colors duration-1000`}>
      {/* Title Area */}
      <div className="flex items-center space-x-4">
         <div className="flex items-center gap-2">
            <IconSheet />
            <span className="font-semibold text-xs tracking-wide">摸鱼农场</span>
            {!isConnected && (
                <button 
                    onClick={handleSaveClick}
                    className="ml-2 hover:bg-white/20 p-1 rounded transition-colors"
                    title={userEmail ? "手动保存到云端" : "导出存档文件 (Download Save)"}
                >
                    <Save size={14} className={isSaving ? "animate-spin" : ""}/>
                </button>
            )}
            
            {/* New Buttons */}
            <button 
                onClick={onToggleBossMode}
                className="hover:bg-white/20 p-1 rounded transition-colors"
                title="老板键 (Esc)"
            >
                <Briefcase size={14}/>
            </button>
            
            <button 
                onClick={onShare}
                className="hover:bg-white/20 p-1 rounded transition-colors"
                title="摸鱼留念 (Share)"
            >
                <Camera size={14}/>
            </button>
         </div>
      </div>

      {/* Center Status */}
      <div className="absolute left-1/2 transform -translate-x-1/2 flex items-center gap-4">
           <div className="flex items-center bg-white/10 rounded px-4 py-0.5 text-xs font-normal border border-white/20 min-w-[200px] justify-center relative">
               {title}.xlsx - Excel
               {typeof onlineCount === 'number' && (
                   <div 
                        className="absolute right-[-40px] group"
                        onMouseEnter={() => setShowRoster(true)}
                        onMouseLeave={() => setShowRoster(false)}
                   >
                       <div className="flex items-center gap-1 text-[10px] bg-blue-500/80 px-2 py-0.5 rounded cursor-help">
                           <Users size={10}/> {onlineCount}
                       </div>
                       
                       {/* Online Roster Dropdown */}
                       {showRoster && players.length > 0 && (
                           <div className="absolute top-full right-0 mt-2 bg-white text-gray-800 rounded shadow-xl border border-gray-200 w-48 p-2 z-[60] flex flex-col gap-1">
                               <div className="text-[10px] font-bold text-gray-400 px-1 mb-1 border-b border-gray-100 pb-1 flex justify-between">
                                   <span>在线玩家</span>
                                   <Wifi size={10} className="text-green-500"/>
                               </div>
                               {players.map(p => (
                                   <div key={p.uid} className="flex items-center gap-2 text-xs p-1 hover:bg-gray-100 rounded">
                                       <div className="w-5 h-5 rounded-full bg-gray-200 overflow-hidden">
                                            {p.avatarRef ? (
                                                <img src={`https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/PLAYERS/${p.avatarRef}.jpg`} className="w-full h-full object-cover"/>
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-blue-100 text-blue-600 font-bold text-[9px]">{p.nickname[0]}</div>
                                            )}
                                       </div>
                                       <span className="truncate flex-1 text-left">{p.nickname}</span>
                                       <div className="flex gap-1 items-center">
                                           {p.isAfk && <span className="text-[8px] bg-yellow-100 text-yellow-700 px-1 rounded">AFK</span>}
                                           {p.uid === hostId && <Crown size={12} className="text-yellow-500 fill-yellow-500" />}
                                           {strikes && strikes[p.uid] > 0 && (
                                               <span className="text-[8px] bg-red-100 text-red-700 px-1 rounded font-bold" title="连续未投票次数">
                                                   {strikes[p.uid]}X
                                               </span>
                                           )}
                                       </div>
                                   </div>
                               ))}
                           </div>
                       )}
                   </div>
               )}
           </div>
           
           {season && (
               <div className="flex items-center gap-3 text-xs font-bold text-white/90 bg-black/20 px-3 py-0.5 rounded-full">
                   <span className="flex items-center gap-1"><Calendar size={12}/> 第 {day}/{SEASON_DURATION} 天</span>
                   <span className="opacity-50">|</span>
                   <span>{getSeasonName(season)}</span>
                   <span className="opacity-50">|</span>
                   <span className="flex items-center gap-1">{getWeatherIcon(weather)} {getWeatherName(weather || WeatherType.SUNNY)}</span>
                   <span className="opacity-50">|</span>
                   <span className={`flex items-center gap-0.5 ${currentTemp < 0 ? 'text-blue-200 animate-pulse' : (currentTemp > 30 ? 'text-red-200' : 'text-white')}`}>
                       <Thermometer size={12}/> {currentTemp}°C
                   </span>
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
