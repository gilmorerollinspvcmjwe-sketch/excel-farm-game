
import { TerrainType } from './enums';

export interface TerrainRatios {
    water: number;
    plains: number;
    mountain: number;
    desert: number; // NEW
    snow: number;   // NEW
}

export interface MapConfig {
  width: number;
  height: number;
  terrainRatios: TerrainRatios;
  resourceRichness: number;
  mysteryFrequency: number;
  hazardDensity: number; // NEW: 1-10
  seed: string;
}

export interface TerrainDef {
  type: TerrainType;
  name: string;
  buildable: boolean;
  description: string;
  tempMod?: number; // Microclimate modifier
  baseTemperature?: number; // Base temperature offset
}
