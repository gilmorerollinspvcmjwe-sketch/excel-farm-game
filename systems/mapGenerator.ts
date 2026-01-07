
import { CellData, CellType, TerrainType, BiomeType, VisibilityState, MapConfig, DiscoveryType, SoilState } from '../types';

// Deterministic pseudo-random number generator
class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }

  // Returns 0-1
  next(): number {
    const x = Math.sin(this.seed++) * 10000;
    return x - Math.floor(x);
  }
}

// Basic interpolation
const lerp = (a: number, b: number, t: number) => a + t * (b - a);
const smoothStep = (t: number) => t * t * (3 - 2 * t);

// Value Noise 2D
const valueNoise = (x: number, y: number, seed: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;

    // Hash function
    const getHash = (lx: number, ly: number) => {
        const n = lx * 57 + ly * 131 + seed * 17;
        return Math.abs((Math.sin(n) * 43758.5453) % 1); 
    };

    const n00 = getHash(xi, yi);
    const n10 = getHash(xi + 1, yi);
    const n01 = getHash(xi, yi + 1);
    const n11 = getHash(xi + 1, yi + 1);

    const u = smoothStep(Math.abs(xf));
    const v = smoothStep(Math.abs(yf));

    const x1 = lerp(n00, n10, u);
    const x2 = lerp(n01, n11, u);

    return lerp(x1, x2, v); 
};

// Fractal Noise (Octaves)
const fractalNoise = (x: number, y: number, seed: number, octaves: number, persistence: number): number => {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0;

    for(let i=0; i<octaves; i++) {
        total += valueNoise(x * frequency, y * frequency, seed) * amplitude;
        maxValue += amplitude;
        amplitude *= persistence;
        frequency *= 2;
    }
    
    return total / maxValue;
};

// Helper: Flood Fill to count reachable tiles (BFS)
const calculateConnectivity = (grid: CellData[][], startX: number, startY: number, maxSteps: number): number => {
    const rows = grid.length;
    const cols = grid[0].length;
    const visited = new Set<string>();
    const queue: {x: number, y: number, steps: number}[] = [{x: startX, y: startY, steps: 0}];
    visited.add(`${startX},${startY}`);
    
    let count = 0;

    while (queue.length > 0) {
        const current = queue.shift()!;
        if (current.steps >= maxSteps) continue;

        const neighbors = [
            {x: current.x + 1, y: current.y},
            {x: current.x - 1, y: current.y},
            {x: current.x, y: current.y + 1},
            {x: current.x, y: current.y - 1},
        ];

        for (const n of neighbors) {
            if (n.x >= 0 && n.x < cols && n.y >= 0 && n.y < rows) {
                const key = `${n.x},${n.y}`;
                const cell = grid[n.y][n.x];
                // Blocking Terrain
                const isBlocked = cell.terrain === TerrainType.MOUNTAIN || cell.terrain === TerrainType.WATER;

                if (!visited.has(key) && !isBlocked) {
                    visited.add(key);
                    count++;
                    queue.push({x: n.x, y: n.y, steps: current.steps + 1});
                }
            }
        }
    }
    return count;
};

interface GeneratorOutput {
    grid: CellData[][];
    suggestedStart: { x: number; y: number };
}

export const generateWorld = (config: MapConfig): GeneratorOutput => {
  const { width, height, terrainRatios, resourceRichness, mysteryFrequency, seed } = config;
  const grid: CellData[][] = [];
  const colLabels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; 
  
  // Use config.seed primarily
  let seedVal = 0;
  const seedStr = seed || "default_seed";
  for (let i = 0; i < seedStr.length; i++) seedVal += seedStr.charCodeAt(i);
  
  const elevationSeed = seedVal + 101;
  const moistureSeed = seedVal + 202;
  const resourceSeed = seedVal + 303;
  const rng = new SeededRandom(seedVal + 999);

  // --- Dynamic Percentile Logic ---
  const tempMap: {x: number, y: number, val: number}[] = [];
  const scale = 0.08; 

  for(let r=0; r<height; r++){
      for(let c=0; c<width; c++){
          const val = fractalNoise(c * scale, r * scale, elevationSeed, 3, 0.4);
          tempMap.push({x: c, y: r, val});
      }
  }

  tempMap.sort((a, b) => a.val - b.val);

  const totalCells = width * height;
  const waterCount = Math.floor(totalCells * (terrainRatios.water / 100));
  const plainsCount = Math.floor(totalCells * (terrainRatios.plains / 100));

  const waterThreshold = tempMap[Math.min(waterCount, totalCells - 1)].val;
  const plainsThreshold = tempMap[Math.min(waterCount + plainsCount, totalCells - 1)].val;

  for (let r = 0; r < height; r++) {
    const row: CellData[] = [];
    for (let c = 0; c < width; c++) {
        row.push(null as any); 
    }
    grid.push(row);
  }

  // --- Main Generation Loop ---
  const resourceMult = 0.5 + ((resourceRichness - 1) / 9) * 1.5;
  const mysteryChance = ((mysteryFrequency - 1) / 9) * 0.10;

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      
      const elevation = fractalNoise(c * scale, r * scale, elevationSeed, 3, 0.4); 

      let terrain = TerrainType.MOUNTAIN;
      if (elevation <= waterThreshold) terrain = TerrainType.WATER;
      else if (elevation <= plainsThreshold) terrain = TerrainType.PLAINS;

      const moisture = fractalNoise(c * scale, r * scale, moistureSeed, 3, 0.5);
      let biome = BiomeType.GRASSLAND;
      if (moisture < 0.30) biome = BiomeType.DESERT;
      else if (moisture > 0.60) biome = BiomeType.FOREST;
      if (terrain === TerrainType.WATER) biome = BiomeType.GRASSLAND; 

      // Fertility
      let fertility = 1.0;
      if (biome === BiomeType.DESERT) fertility = 0.6;
      if (biome === BiomeType.FOREST) fertility = 1.3;
      if (biome === BiomeType.GRASSLAND) fertility = 1.0;
      if (terrain === TerrainType.MOUNTAIN || terrain === TerrainType.WATER) fertility = 0;

      // Resource Layer
      const resNoise = fractalNoise(c * 0.15, r * 0.15, resourceSeed, 2, 0.5);
      let rawResourceVal = (resNoise * 0.8 + rng.next() * 0.2); 
      let resourceValue = Math.floor(rawResourceVal * 100 * resourceMult); 
      resourceValue = Math.min(200, Math.max(0, resourceValue)); 

      if (terrain === TerrainType.WATER) resourceValue = Math.floor(resourceValue * 0.5); 
      
      // Calculate Initial Resource Amount based on Type/Richness
      let resourceAmount = 0;
      if (terrain === TerrainType.MOUNTAIN) {
          // Mountains have high stone capacity
          resourceAmount = Math.floor(resourceValue * 2.5) + 50; 
      } else if (biome === BiomeType.FOREST && terrain !== TerrainType.WATER) {
          // Forests have high wood capacity
          resourceAmount = Math.floor(resourceValue * 3.0) + 20;
      } else if (terrain === TerrainType.PLAINS) {
          // Plains have scattered resources
          resourceAmount = Math.floor(resourceValue * 0.5) + 10;
      }

      // Mystery / Discovery
      let discoveryType = DiscoveryType.NONE;
      if (terrain !== TerrainType.WATER && rng.next() < mysteryChance) {
          const typeRoll = rng.next();
          if (typeRoll < 0.3) discoveryType = DiscoveryType.RESOURCE_CACHE;
          else if (typeRoll < 0.7) discoveryType = DiscoveryType.RUIN;
          else if (typeRoll < 0.9) discoveryType = DiscoveryType.ANOMALY;
          else discoveryType = DiscoveryType.WONDER;
      }

      let label = "";
      if (c < 26) label = colLabels[c];
      else label = colLabels[Math.floor(c/26)-1] + colLabels[c%26];

      grid[r][c] = {
        id: `${label}${r + 1}`,
        x: c,
        y: r,
        type: CellType.EMPTY,
        growth: 0,
        soilState: SoilState.UNTILLED,
        isWatered: false,
        currentStage: 0,
        witheringCount: 0,
        readyToHarvest: false,
        terrain,
        biome,
        fertility: parseFloat(fertility.toFixed(2)),
        resourceValue,
        resourceAmount, // Initial capacity
        visibility: VisibilityState.HIDDEN, 
        discoveryType,
        isDiscoveryRevealed: false,
        ownerId: null
      };
    }
  }

  // --- Start Location Algorithm ---
  let bestScore = -Infinity;
  let bestX = Math.floor(width / 2);
  let bestY = Math.floor(height / 2);

  for (let r = 1; r < height - 1; r++) {
      for (let c = 1; c < width - 1; c++) {
          const center = grid[r][c];
          if (center.terrain !== TerrainType.PLAINS) continue;

          let totalFertility = 0;
          let totalResource = 0;
          let blockedNeighbors = 0;

          for (let nr = r - 1; nr <= r + 1; nr++) {
              for (let nc = c - 1; nc <= c + 1; nc++) {
                  const neighbor = grid[nr][nc];
                  totalFertility += neighbor.fertility;
                  totalResource += neighbor.resourceValue;
                  if (neighbor.terrain === TerrainType.MOUNTAIN || neighbor.terrain === TerrainType.WATER) {
                      blockedNeighbors++;
                  }
              }
          }
          const reachableTiles = calculateConnectivity(grid, c, r, 5);
          const score = (totalFertility * 100) + (totalResource * 1) + (reachableTiles * 30) - (blockedNeighbors * 100);

          if (score > bestScore) {
              bestScore = score;
              bestX = c;
              bestY = r;
          }
      }
  }

  if (bestScore === -Infinity) {
      let foundFallback = false;
      for (let r = 1; r < height - 1; r++) {
          for (let c = 1; c < width - 1; c++) {
              if (grid[r][c].terrain === TerrainType.PLAINS) {
                  bestX = c;
                  bestY = r;
                  foundFallback = true;
                  break;
              }
          }
          if (foundFallback) break;
      }
  }

  if (grid[bestY][bestX].terrain !== TerrainType.PLAINS) {
      grid[bestY][bestX].terrain = TerrainType.PLAINS;
      grid[bestY][bestX].biome = BiomeType.GRASSLAND;
      grid[bestY][bestX].fertility = 1.0;
      if (grid[bestY][bestX+1]) grid[bestY][bestX+1].terrain = TerrainType.PLAINS;
      if (grid[bestY][bestX-1]) grid[bestY][bestX-1].terrain = TerrainType.PLAINS;
      if (grid[bestY+1] && grid[bestY+1][bestX]) grid[bestY+1][bestX].terrain = TerrainType.PLAINS;
      if (grid[bestY-1] && grid[bestY-1][bestX]) grid[bestY-1][bestX].terrain = TerrainType.PLAINS;
  }

  return { grid, suggestedStart: { x: bestX, y: bestY } };
};
