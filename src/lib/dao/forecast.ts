import {
  EPOCHS_PER_ERA,
  ERA_0_PRIMARY_EPOCH_REWARD,
  SECONDARY_EPOCH_REWARD,
  EPOCH_DURATION_SECONDS,
  totalIssuedAtEpoch,
} from "./issuance";

/**
 * Forecast AR at a future epoch by applying the exact CKB AR update rule
 * each epoch from `fromEpoch` to `toEpoch`.
 *
 * Update rule (from RFC-0023 and CKB consensus):
 *   AR_{i+1} = AR_i + AR_i × SECONDARY / (total_issued_i − observed_occupied)
 *
 * `observedOccupied` is a required input because there is no protocol-defined
 * way to forecast future occupied capacity — it is chain-observed state.
 * Holding occupied flat-forward is the only assumption; the caller should
 * surface this to users for long horizons.
 */
export interface ForecastArInput {
  fromAr: bigint;
  fromEpoch: bigint;
  toEpoch: bigint;
  observedOccupied: bigint;
}

export function forecastAr({
  fromAr,
  fromEpoch,
  toEpoch,
  observedOccupied,
}: ForecastArInput): bigint {
  if (fromAr <= 0n) throw new RangeError("fromAr must be positive");
  if (fromEpoch < 0n) throw new RangeError("fromEpoch cannot be negative");
  if (toEpoch < fromEpoch) throw new RangeError("toEpoch cannot precede fromEpoch");
  if (observedOccupied < 0n) throw new RangeError("observedOccupied cannot be negative");

  if (toEpoch === fromEpoch) return fromAr;

  let ar = fromAr;
  let totalIssued = totalIssuedAtEpoch(fromEpoch);
  let currentEra = fromEpoch / EPOCHS_PER_ERA;
  let primaryReward = ERA_0_PRIMARY_EPOCH_REWARD >> currentEra;
  let epochInEra = fromEpoch % EPOCHS_PER_ERA;

  for (let i = fromEpoch; i < toEpoch; i++) {
    const freeCapacity = totalIssued - observedOccupied;
    if (freeCapacity <= 0n) {
      throw new RangeError(
        `observed occupied (${observedOccupied}) meets or exceeds total issued (${totalIssued}) at epoch ${i}`,
      );
    }
    const delta = (ar * SECONDARY_EPOCH_REWARD) / freeCapacity;
    ar += delta;

    totalIssued += primaryReward + SECONDARY_EPOCH_REWARD;
    epochInEra += 1n;
    if (epochInEra === EPOCHS_PER_ERA) {
      currentEra += 1n;
      primaryReward = primaryReward >> 1n;
      epochInEra = 0n;
    }
  }

  return ar;
}

/**
 * Map a target date to an epoch number given a known (epoch, timestamp) reference.
 * Uses the target epoch duration — actual epoch duration drifts in practice.
 */
export function dateToEpoch(
  targetDate: Date,
  referenceEpoch: bigint,
  referenceTimestampMs: number,
): bigint {
  const deltaSeconds = (targetDate.getTime() - referenceTimestampMs) / 1000;
  const deltaEpochs = BigInt(Math.round(deltaSeconds / Number(EPOCH_DURATION_SECONDS)));
  const result = referenceEpoch + deltaEpochs;
  if (result < 0n) throw new RangeError("target date resolves to a negative epoch");
  return result;
}

export function epochToDate(
  targetEpoch: bigint,
  referenceEpoch: bigint,
  referenceTimestampMs: number,
): Date {
  const deltaEpochs = targetEpoch - referenceEpoch;
  const deltaMs = Number(deltaEpochs * EPOCH_DURATION_SECONDS) * 1000;
  return new Date(referenceTimestampMs + deltaMs);
}
