
import { CellData, CellType, SoilState, WeatherType } from '../../types';
import { SimulationContext } from './dayCycleTypes';

/**
 * 处理天气效果阶段
 * 包括自动灌溉等天气相关效果
 */
export function processWeatherEffects(ctx: SimulationContext): void {
    const { currentWeather, playerId } = ctx;
    let wateredCount = 0;
    
    ctx.grid = ctx.grid.map(row => row.map(cell => {
        let c = { ...cell };
        if (currentWeather === WeatherType.RAIN && c.type === CellType.FARM && c.soilState === SoilState.TILLED) {
            if (!c.isWatered) {
                c.isWatered = true;
                if (c.ownerId === playerId) wateredCount++;
            }
        }
        return c;
    }));
    
    if (wateredCount > 0) {
        ctx.logs.push({ message: `🌧️ 降雨自动灌溉了 ${wateredCount} 块农田。`, severity: 'success' });
    }
}
