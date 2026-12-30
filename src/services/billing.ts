/** Billing hook. Phase 1 has no purchases; wire Google Play Billing in here later. */
export type Plan = 'free' | 'pro';
export const billing = {
  currentPlan: async (): Promise<Plan> => 'free',
  isAvailable: false,
};
