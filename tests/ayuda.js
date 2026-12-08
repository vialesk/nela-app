import { readFileSync } from 'node:fs';
import { indexarPlan } from '../js/logic/plan.js';

export const planCrudo = () => JSON.parse(readFileSync(new URL('../data/plan.json', import.meta.url), 'utf8'));
export const plan = indexarPlan(planCrudo());
export const todoHay = (cambios = {}) => {
  const a = new Map(plan.ingredientes.filter((i) => !i.fuente).map((i) => [i.id, 'hay']));
  for (const [id, estado] of Object.entries(cambios)) estado ? a.set(id, estado) : a.delete(id);
  return a;
};
