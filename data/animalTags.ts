
import { AnimalTagDef } from '../types';

// Registry for Animal Tags loaded from Database
export const ANIMAL_TAGS: Record<string, AnimalTagDef> = {};

export const registerAnimalTag = (def: AnimalTagDef) => {
    ANIMAL_TAGS[def.id] = def;
};

export const overrideAnimalTags = (newTags: Record<string, AnimalTagDef>) => {
    Object.assign(ANIMAL_TAGS, newTags);
};
