
// This file is now a facade for backward compatibility.
// Core logic has been moved to systems/actions/* and systems/simulation/growthSystem.ts

export { handleToolAction } from './actions/toolHandler';
export { processDayCycle } from './simulation/growthSystem';
export { getPotentialDrops } from './actions/harvestActions';

// Re-export shared types if needed by legacy consumers
export type { ToolResult } from './actions/utils';
