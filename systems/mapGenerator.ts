
import { CellData, CellType, TerrainType, BiomeType, VisibilityState, MapConfig, DiscoveryType, SoilState, HazardType } from '../types';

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
  const { width, height, terrainRatios, resourceRichness, mysteryFrequency, hazardDensity = 5, seed } = config;
  const grid: CellData[][] = [];
  const colLabels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; 
  
  let seedVal = 0;
  const seedStr = seed || "default_seed";
  for (let i = 0; i < seedStr.length; i++) seedVal += seedStr.charCodeAt(i);
  
  const elevationSeed = seedVal + 101;
  const tempSeed = seedVal + 202; // Used for Desert/Snow logic
  const resourceSeed = seedVal + 303;
  const hazardSeed = seedVal + 404;
  const rng = new SeededRandom(seedVal + 999);

  // --- Dynamic Percentile Logic for 5 Terrains ---
  // Strategy:
  // 1. Sort by Elevation. Lowest = Water. Highest = Mountain.
  // 2. Remaining Middle = Land.
  // 3. Sort Land by Temperature. Lowest = Snow. Highest = Desert. Middle = Plains.

  const tempMap: {x: number, y: number, elev: number, temp: number}[] = [];
  const scale = 0.08; 

  for(let r=0; r<height; r++){
      for(let c=0; c<width; c++){
          const elev = fractalNoise(c * scale, r * scale, elevationSeed, 3, 0.4);
          const temp = fractalNoise(c * scale, r * scale, tempSeed, 3, 0.4);
          tempMap.push({x: c, y: r, elev, temp});
      }
  }

  // Normalize ratios to ensure they sum to ~100 (basic safety)
  const totalWeight = terrainRatios.water + terrainRatios.plains + terrainRatios.mountain + (terrainRatios.desert || 0) + (terrainRatios.snow || 0);
  const ratio = 100 / (totalWeight || 100);
  
  const countWater = Math.floor(width * height * (terrainRatios.water * ratio / 100));
  const countMountain = Math.floor(width * height * (terrainRatios.mountain * ratio / 100));
  const countSnow = Math.floor(width * height * ((terrainRatios.snow || 0) * ratio / 100));
  const countDesert = Math.floor(width * height * ((terrainRatios.desert || 0) * ratio / 100));
  // Plains is remainder

  // 1. Elevation Sort
  tempMap.sort((a, b) => a.elev - b.elev);
  
  // Assign Water (Lowest Elev)
  const waterCells = new Set<string>();
  for(let i=0; i<countWater; i++) {
      waterCells.add(`${tempMap[i].x},${tempMap[i].y}`);
  }

  // Assign Mountain (Highest Elev)
  const mountainCells = new Set<string>();
  for(let i=tempMap.length - 1; i >= tempMap.length - countMountain; i--) {
      mountainCells.add(`${tempMap[i].x},${tempMap[i].y}`);
  }

  // Remaining are "Land Candidates" (Plains/Snow/Desert)
  const landCandidates = tempMap.filter(t => !waterCells.has(`${t.x},${t.y}`) && !mountainCells.has(`${t.x},${t.y}`));

  // 2. Temp Sort for Land
  landCandidates.sort((a, b) => a.temp - b.temp); // Low temp to High temp

  const snowCells = new Set<string>();
  for(let i=0; i<countSnow; i++) {
      snowCells.add(`${landCandidates[i].x},${landCandidates[i].y}`);
  }

  const desertCells = new Set<string>();
  for(let i=landCandidates.length - 1; i >= landCandidates.length - countDesert; i--) {
      desertCells.add(`${landCandidates[i].x},${landCandidates[i].y}`);
  }

  // Initialize Grid
  for (let r = 0; r < height; r++) {
    const row: CellData[] = [];
    for (let c = 0; c < width; c++) {
        row.push(null as any); 
    }
    grid.push(row);
  }

  const resourceMult = 0.5 + ((resourceRichness - 1) / 9) * 1.5;
  const mysteryChance = ((mysteryFrequency - 1) / 9) * 0.10;
  const hazardChance = (hazardDensity / 20); // 0.05 to 0.5 max

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const key = `${c},${r}`;
      
      let terrain = TerrainType.PLAINS;
      let biome = BiomeType.GRASSLAND;
      let fertility = 1.0;

      if (waterCells.has(key)) {
          terrain = TerrainType.WATER;
          biome = BiomeType.GRASSLAND; // Water typically in grassland visually
          fertility = 0;
      } else if (mountainCells.has(key)) {
          terrain = TerrainType.MOUNTAIN;
          biome = BiomeType.GRASSLAND; // Alpine?
          fertility = 0;
      } else if (snowCells.has(key)) {
          terrain = TerrainType.SNOW;
          biome = BiomeType.SNOW;
          fertility = 0.7; // Harder
      } else if (desertCells.has(key)) {
          terrain = TerrainType.DESERT;
          biome = BiomeType.DESERT;
          fertility = 0.5; // Very Hard
      } else {
          // Plains
          terrain = TerrainType.PLAINS;
          // Determine biome (Forest vs Grassland) based on remaining temp/random
          // Simple noise check again for Forest
          const forestNoise = valueNoise(c * 0.2, r * 0.2, tempSeed + 50);
          if (forestNoise > 0.6) {
              biome = BiomeType.FOREST;
              fertility = 1.2;
          } else {
              biome = BiomeType.GRASSLAND;
              fertility = 1.0;
          }
      }

      // Resource Generation
      const resNoise = fractalNoise(c * 0.15, r * 0.15, resourceSeed, 2, 0.5);
      let rawResourceVal = (resNoise * 0.8 + rng.next() * 0.2); 
      let resourceValue = Math.floor(rawResourceVal * 100 * resourceMult); 
      resourceValue = Math.min(200, Math.max(0, resourceValue)); 

      if (terrain === TerrainType.WATER) resourceValue = Math.floor(resourceValue * 0.5); 
      
      let resourceAmount = 0;
      if (terrain === TerrainType.MOUNTAIN) resourceAmount = Math.floor(resourceValue * 2.5) + 50; 
      else if (biome === BiomeType.FOREST && terrain !== TerrainType.WATER) resourceAmount = Math.floor(resourceValue * 3.0) + 20;
      else if (terrain === TerrainType.PLAINS) resourceAmount = Math.floor(resourceValue * 0.5) + 10;
      else if (terrain === TerrainType.DESERT) resourceAmount = Math.floor(resourceValue * 0.3); // Scarce
      else if (terrain === TerrainType.SNOW) resourceAmount = Math.floor(resourceValue * 0.4);

      // Discovery
      let discoveryType = DiscoveryType.NONE;
      if (terrain !== TerrainType.WATER && rng.next() < mysteryChance) {
          const typeRoll = rng.next();
          if (typeRoll < 0.3) discoveryType = DiscoveryType.RESOURCE_CACHE;
          else if (typeRoll < 0.7) discoveryType = DiscoveryType.RUIN;
          else if (typeRoll < 0.9) discoveryType = DiscoveryType.ANOMALY;
          else discoveryType = DiscoveryType.WONDER;
      }

      // Hazard Generation
      let hazardType = HazardType.NONE;
      let hazardDurability = 0;
      
      if (terrain !== TerrainType.WATER && discoveryType === DiscoveryType.NONE) {
          const hNoise = valueNoise(c * 0.4, r * 0.4, hazardSeed);
          // If noise + density > threshold
          if (hNoise < hazardChance) {
              if (terrain === TerrainType.MOUNTAIN) {
                  hazardType = HazardType.BOULDER;
                  hazardDurability = 50;
              } else if (terrain === TerrainType.DESERT) {
                  hazardType = HazardType.QUICKSAND;
                  hazardDurability = 30;
              } else if (terrain === TerrainType.SNOW) {
                  hazardType = HazardType.FROST;
                  hazardDurability = 40;
              } else if (biome === BiomeType.FOREST) {
                  hazardType = HazardType.THORNS;
                  hazardDurability = 20;
              }
          }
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
        hazardType,
        hazardDurability,
        fertility: parseFloat(fertility.toFixed(2)),
        resourceValue,
        resourceAmount, 
        visibility: VisibilityState.HIDDEN, 
        discoveryType,
        isDiscoveryRevealed: false,
        ownerId: null
      };
    }
  }

  // --- Start Location Algorithm ---
  let bestScore = -Infinity;
  const centerX = Math.floor(width / 2);
  const centerY = Math.floor(height / 2);
  let bestX = centerX;
  let bestY = centerY;

  for (let r = 1; r < height - 1; r++) {
      for (let c = 1; c < width - 1; c++) {
          const center = grid[r][c];
          if (center.terrain !== TerrainType.PLAINS) continue;
          if (center.hazardType !== HazardType.NONE) continue; 

          let totalFertility = 0;
          let blockedNeighbors = 0;

          const dist = Math.sqrt(Math.pow(c - centerX, 2) + Math.pow(r - centerY, 2));
          const distancePenalty = dist * 20; 

          for (let nr = r - 1; nr <= r + 1; nr++) {
              for (let nc = c - 1; nc <= c + 1; nc++) {
                  const neighbor = grid[nr][nc];
                  totalFertility += neighbor.fertility;
                  if (neighbor.terrain !== TerrainType.PLAINS || neighbor.hazardType !== HazardType.NONE) {
                      blockedNeighbors++;
                  }
              }
          }
          const score = (totalFertility * 100) - (blockedNeighbors * 50) - distancePenalty;

          if (score > bestScore) {
              bestScore = score;
              bestX = c;
              bestY = r;
          }
      }
  }
  
  // Force clearing safe zone (3x3)
  const safeRadius = 1;
  for(let dy = -safeRadius; dy <= safeRadius; dy++){
      for(let dx = -safeRadius; dx <= safeRadius; dx++){
          const ny = bestY + dy;
          const nx = bestX + dx;
          if (grid[ny] && grid[ny][nx]) {
              grid[ny][nx].terrain = TerrainType.PLAINS;
              grid[ny][nx].biome = BiomeType.GRASSLAND;
              grid[ny][nx].hazardType = HazardType.NONE; 
          }
      }
  }

  // --- SPAWN DUNGEON ENTRANCE (Slime Plains) ---
  // Try to find a spot at radius 2 or 3 from bestX, bestY
  let dungeonSpawned = false;
  const spawnRadii = [2, 3, 4];
  
  for (const r of spawnRadii) {
      if (dungeonSpawned) break;
      // Check coordinates at distance r
      const candidates: {x: number, y: number}[] = [];
      for (let y = -r; y <= r; y++) {
          for (let x = -r; x <= r; x++) {
              if (Math.abs(x) !== r && Math.abs(y) !== r) continue; // Only ring
              const cx = bestX + x;
              const cy = bestY + y;
              if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
                  // Must be empty, no hazard, preferably land
                  const cell = grid[cy][cx];
                  if (cell.type === CellType.EMPTY && cell.hazardType === HazardType.NONE && cell.terrain !== TerrainType.WATER) {
                      candidates.push({x: cx, y: cy});
                  }
              }
          }
      }
      
      if (candidates.length > 0) {
          // Pick random
          const chosen = candidates[Math.floor(rng.next() * candidates.length)];
          grid[chosen.y][chosen.x].type = CellType.DUNGEON_ENTRANCE;
          grid[chosen.y][chosen.x].dungeonId = 'DUNGEON_SLIME_PLAINS';
          grid[chosen.y][chosen.x].visibility = VisibilityState.VISIBLE; // Make it visible initially or let them explore? 
          // Prompt says "discovered by player exploration". But to make it easier to find in "ring outside 3x3", let's leave it hidden but ensure it's there. 
          // Actually, if it's hidden, user might not find it easily. 
          // Let's set it to hidden, but close enough to explore.
          grid[chosen.y][chosen.x].visibility = VisibilityState.HIDDEN;
          dungeonSpawned = true;
      }
  }

  return { grid, suggestedStart: { x: bestX, y: bestY } };
};
