/**
 * CKB issuance schedule constants from RFC-0015 and the CKB consensus source.
 *
 * Protocol invariants (verified by tests):
 * - Era 0 primary issuance totals 16.8B CKB over 8,760 epochs
 * - Secondary issuance is a constant 1.344B CKB per 4-year era (no halving)
 * - Primary halves each era; secondary does not
 * - Total primary over all time = 33.6B CKB (geometric sum)
 * - Target epoch duration = 14,400 seconds (4 hours)
 */

/** 4 years × 365.25 × 24 / 4 hours = 8,760 epochs per era (halving period). */
export const EPOCHS_PER_ERA = 8_760n;

/** Era 0 primary epoch reward in shannons: 16.8B CKB / 8760 epochs × 1e8 shannons/CKB. */
export const ERA_0_PRIMARY_EPOCH_REWARD = 191_780_821_917_808n;

/**
 * Secondary issuance per epoch in shannons (constant across eras).
 * RFC-0015 defines secondary as 1.344B CKB per YEAR (= 5.376B per 4-year era).
 * Per epoch: 1.344B / 2190 epochs/yr × 1e8 shannons/CKB.
 * Matches CKB consensus constant `DEFAULT_SECONDARY_EPOCH_REWARD`.
 */
export const SECONDARY_EPOCH_REWARD = 61_369_863_013_698n;

/** Genesis total supply in shannons (33.6B CKB). */
export const GENESIS_TOTAL_SUPPLY = 33_600_000_000n * 100_000_000n;

/** Target epoch duration in seconds. Actual duration drifts slightly in practice. */
export const EPOCH_DURATION_SECONDS = 14_400n;

/** Primary epoch reward at a given epoch number. Halves each era. */
export function primaryRewardAtEpoch(epoch: bigint): bigint {
  if (epoch < 0n) throw new RangeError("epoch cannot be negative");
  const era = epoch / EPOCHS_PER_ERA;
  return ERA_0_PRIMARY_EPOCH_REWARD >> era;
}

/**
 * Total issued supply after `epoch` full epochs of issuance.
 * totalIssuedAtEpoch(0) == GENESIS_TOTAL_SUPPLY (no issuance yet).
 * totalIssuedAtEpoch(n) == genesis + sum over [0, n) of (primary(i) + secondary).
 */
export function totalIssuedAtEpoch(epoch: bigint): bigint {
  if (epoch < 0n) throw new RangeError("epoch cannot be negative");
  let total = GENESIS_TOTAL_SUPPLY;
  let remaining = epoch;
  let reward = ERA_0_PRIMARY_EPOCH_REWARD;
  while (remaining > 0n) {
    const take = remaining < EPOCHS_PER_ERA ? remaining : EPOCHS_PER_ERA;
    total += (reward + SECONDARY_EPOCH_REWARD) * take;
    remaining -= take;
    reward = reward >> 1n;
  }
  return total;
}
