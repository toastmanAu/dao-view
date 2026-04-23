import { NETWORKS, type Network } from "../ckb/network";
import type {
  CellOutput,
  ClientFacade,
  DaoCellStatus,
  DaoDepositInfo,
} from "../ckb/types";

/**
 * Given a deposit outpoint (tx_hash + output_index), fetch and validate the
 * cell, parse its state, and gather the headers needed for accrual math.
 */
export async function lookupDeposit(
  client: ClientFacade,
  network: Network,
  txHash: string,
  outputIndex: number,
): Promise<DaoDepositInfo> {
  const res = await client.getTransactionWithHeader(txHash);
  if (!res) throw new Error(`transaction not found: ${txHash}`);
  if (!res.header) throw new Error(`deposit tx has no confirmed header: ${txHash}`);

  if (outputIndex < 0 || outputIndex >= res.outputs.length) {
    throw new Error(
      `output index ${outputIndex} out of range (tx has ${res.outputs.length} outputs)`,
    );
  }

  const output = res.outputs[outputIndex];
  const outputData = res.outputsData[outputIndex] ?? "0x";

  assertIsDaoCell(output, network);

  const status = parseDaoCellStatus(outputData);
  const occupiedCapacity = computeCellOccupiedCapacity(output, outputData);

  const [withdrawHeader, tipHeader] = await Promise.all([
    status.kind === "phase-1-withdraw"
      ? client.getHeaderByNumber(status.depositBlockNumber)
      : Promise.resolve(undefined),
    client.getTipHeader(),
  ]);

  if (status.kind === "phase-1-withdraw" && !withdrawHeader) {
    throw new Error(
      `phase-1 cell references unknown deposit block ${status.depositBlockNumber}`,
    );
  }

  return {
    network,
    txHash,
    outputIndex,
    totalCapacity: output.capacity,
    occupiedCapacity,
    status,
    depositHeader: res.header,
    withdrawHeader,
    tipHeader,
  };
}

function assertIsDaoCell(output: CellOutput, network: Network): void {
  const cfg = NETWORKS[network];
  if (!output.type) {
    throw new Error("output has no type script — not a DAO cell");
  }
  if (output.type.codeHash.toLowerCase() !== cfg.daoTypeCodeHash.toLowerCase()) {
    throw new Error(
      `type code hash does not match DAO (got ${output.type.codeHash}, expected ${cfg.daoTypeCodeHash})`,
    );
  }
  if (output.type.hashType !== cfg.daoTypeHashType) {
    throw new Error(
      `type hash_type does not match DAO (got ${output.type.hashType}, expected ${cfg.daoTypeHashType})`,
    );
  }
}

/**
 * DAO cell output_data encodes the state:
 *   deposit cell: 8 bytes of zero
 *   phase-1 withdraw: 8 bytes little-endian deposit-block-number
 */
export function parseDaoCellStatus(outputData: string): DaoCellStatus {
  const clean = outputData.startsWith("0x") ? outputData.slice(2) : outputData;
  if (clean.length !== 16) {
    throw new Error(`dao cell data must be 8 bytes, got ${clean.length / 2}`);
  }
  if (/^0+$/.test(clean)) return { kind: "deposited" };
  return { kind: "phase-1-withdraw", depositBlockNumber: readLeU64(clean) };
}

function readLeU64(hex: string): bigint {
  let result = 0n;
  for (let i = 7; i >= 0; i--) {
    result = (result << 8n) | BigInt(Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16));
  }
  return result;
}

/**
 * Compute occupied capacity for a cell: capacity_field(8) + lock_script + type_script + data.
 * Per CKB consensus: scripts contribute code_hash(32) + hash_type(1) + args (variable bytes).
 * Occupied is in shannons = bytes × 1e8.
 */
function computeCellOccupiedCapacity(output: CellOutput, outputData: string): bigint {
  const SHANNONS_PER_BYTE = 100_000_000n;
  const CAPACITY_FIELD_BYTES = 8n;
  const CODE_HASH_BYTES = 32n;
  const HASH_TYPE_BYTES = 1n;

  const hexToByteLen = (hex: string): bigint =>
    BigInt((hex.startsWith("0x") ? hex.length - 2 : hex.length) / 2);

  const lockBytes = CODE_HASH_BYTES + HASH_TYPE_BYTES + hexToByteLen(output.lock.args);
  const typeBytes =
    (output.type
      ? CODE_HASH_BYTES + HASH_TYPE_BYTES + hexToByteLen(output.type.args)
      : 0n);
  const dataBytes = hexToByteLen(outputData);

  const totalBytes = CAPACITY_FIELD_BYTES + lockBytes + typeBytes + dataBytes;
  return totalBytes * SHANNONS_PER_BYTE;
}
