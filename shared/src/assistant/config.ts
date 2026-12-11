// Rollout gate for the Ami assistant. While piloting, only these businesses
// see the FAB and may call the endpoints (the api enforces the same list —
// KEEP IN SYNC with api/src/lib/assistant/types.ts ASSISTANT_ENABLED_BUSINESS_IDS).
// Set to null to enable for everyone.
export const ASSISTANT_ENABLED_BUSINESS_IDS: string[] | null = [
  '47c79845-eb2b-498a-8eb1-94dbac56a5ae', // Prime Solutions
  '27e313fa-fd2f-44e8-b47d-31041a16b09f', // Champion Built
  'b9e348d6-3ea6-42dd-9697-0211b6b376b8', // App Review demo account
];

// Private tests inside a live business: for a business listed here, ONLY these
// users (auth user ids) get Ami — everyone else in it sees nothing. Wins over
// the business list above, so a business needs no entry there too.
export const ASSISTANT_USER_PILOTS: Record<string, string[]> = {
  'd0f73474-b503-41d5-a33f-8a95fff94c17': ['fea51641-002b-4555-960a-8ccc3cc62770'], // The Pivot Builders & Construction — owner test only
};

export function isAssistantEnabled(businessId: string | null | undefined, userId?: string | null): boolean {
  if (!businessId) return false;
  const only = ASSISTANT_USER_PILOTS[businessId];
  if (only) return !!userId && only.includes(userId);
  return ASSISTANT_ENABLED_BUSINESS_IDS === null || ASSISTANT_ENABLED_BUSINESS_IDS.includes(businessId);
}
