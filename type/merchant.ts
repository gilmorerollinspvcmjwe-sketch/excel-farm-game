
import { ItemType } from './enums';

export type MerchantType = 'SEED_TRADER' | 'LIVESTOCK_TRADER' | 'FISHERMAN' | 'GENERAL_TRADER' | 'SMUGGLER';

export interface TradeItem {
    itemId: ItemType;
    stock: number;
    price: number;        // The dynamic price for this session
    originalPrice: number;// Base buyPrice for reference (to show discounts)
}

export interface TradeRule {
    category?: string;    // Matches ItemCategory
    itemId?: string;      // Matches specific ItemType
    multiplier: number;   // e.g. 1.2 for 20% markup buying from player
}

export interface Merchant {
    id: string;
    type: MerchantType;
    name: string;
    description: string;
    avatarRef: number;    // Use existing avatar system
    arrivalDay: number;   // Day they arrived
    departDay: number;    // Day they will leave
    
    inventory: TradeItem[]; 
    buyingRules: TradeRule[]; // Rules for buying FROM player
    
    quote: string;        // Flavor text
}
