
import { TerrainType } from './enums';

export interface TerrainRatios {
    water: number;
    plains: number;
    mountain: number;
}

export interface MapConfig {
  width: number;
  height: number;
  terrainRatios: TerrainRatios;
  resourceRichness: number;
  mysteryFrequency: number;
  seed: string;
}

export interface TerrainDef {
  type: TerrainType;
  name: string;
  buildable: boolean;
  description: string;
}
