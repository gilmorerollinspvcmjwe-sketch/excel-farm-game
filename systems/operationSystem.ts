
import { CellData, ItemType } from '../types';

export const startOperation = (
    cell: CellData, 
    type: string, 
    recipeId: string, 
    duration: number, 
    payload: { outputItem: ItemType }
): CellData => {
    return {
        ...cell,
        processingData: {
            recipeId,
            currentProgress: 0,
            maxProgress: duration,
            outputItem: payload.outputItem,
            isWorking: true
        }
    };
};
