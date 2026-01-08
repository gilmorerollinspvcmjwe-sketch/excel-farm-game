
import React from 'react';
import * as LucideIcons from 'lucide-react';
import { 
  Tractor, 
  Home, 
  Trees, 
  Wheat, 
  Egg, 
  Coins, 
  Sprout, 
  Hammer,
  Droplets,
  MousePointer2,
  Table,
  Store,
  Warehouse,
  Recycle,
  Tent,
  GraduationCap,
  HeartPulse,
  Coffee,
  Users,
  Factory,
  Wrench,
  Fan,
  Croissant,
  Flame,
  Anvil
} from 'lucide-react';

export const IconFarm = () => <Tractor size={14} className="text-green-600" />;
export const IconBarn = () => <Home size={14} className="text-amber-700" />;
export const IconHouse = () => <Tent size={14} className="text-blue-600" />;
export const IconWarehouse = () => <Warehouse size={14} className="text-slate-600" />;
export const IconCompost = () => <Recycle size={14} className="text-emerald-700" />;
export const IconMarket = () => <Store size={14} className="text-purple-600" />;
export const IconWell = () => <Droplets size={14} className="text-cyan-600" />;
export const IconSchool = () => <GraduationCap size={14} className="text-indigo-600" />;
export const IconClinic = () => <HeartPulse size={14} className="text-red-600" />;
export const IconPark = () => <Coffee size={14} className="text-pink-600" />;

// Industry & Processing
export const IconSawmill = () => <Factory size={14} className="text-amber-800" />;
export const IconWorkshop = () => <Wrench size={14} className="text-slate-700" />;
export const IconWindmill = () => <Fan size={14} className="text-sky-700" />;
export const IconBakery = () => <Croissant size={14} className="text-orange-600" />;
export const IconSmelter = () => <Flame size={14} className="text-red-700" />;
export const IconSmithy = () => <Anvil size={14} className="text-gray-800" />;

export const IconEmpty = () => <div className="w-3 h-3" />;
export const IconSeed = () => <Sprout size={14} className="text-emerald-500" />;
export const IconHarvest = () => <Wheat size={14} className="text-yellow-600" />;
export const IconAnimal = () => <Egg size={14} className="text-orange-400" />;
export const IconGold = () => <Coins size={14} className="text-yellow-600 inline" />;
export const IconWood = () => <Trees size={14} className="text-amber-800 inline" />;
export const IconBuild = () => <Hammer size={16} />;
export const IconWater = () => <Droplets size={16} />;
export const IconSelect = () => <MousePointer2 size={16} />;
export const IconSheet = () => <Table size={18} className="text-green-700" />;
export const IconWorker = () => <Users size={14} className="text-gray-600" />;

// Dynamic Icon Component
export const DynamicIcon: React.FC<{ name?: string, size?: number, className?: string }> = ({ name, size = 14, className = "" }) => {
    if (!name) return <div className={`w-[${size}px] h-[${size}px]`} />;
    
    // @ts-ignore - Dynamic access to Lucide icons
    const IconComponent = LucideIcons[name] as React.FC<any>;

    if (!IconComponent) {
        return <div className={`w-[${size}px] h-[${size}px] bg-gray-200 rounded-full`} title={name} />;
    }

    return <IconComponent size={size} className={className} />;
};
