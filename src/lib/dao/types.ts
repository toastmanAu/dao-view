export type Shannons = bigint;
export type ArValue = bigint;
export type TxHash = `0x${string}`;

export interface DepositOutpoint {
  txHash: TxHash;
  index: number;
}

export type DepositStatus =
  | "deposited"
  | "phase-1-withdraw"
  | "unlockable";

export interface DaoAccrualInput {
  totalCapacity: Shannons;
  occupiedCapacity: Shannons;
  depositAr: ArValue;
  targetAr: ArValue;
}

export interface DaoAccrualResult {
  countedCapacity: Shannons;
  compensation: Shannons;
  maxWithdrawable: Shannons;
}
