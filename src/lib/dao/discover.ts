import { NETWORKS, type Network } from "../ckb/network";
import type { ClientFacade, DaoCellStatus, ScriptShape } from "../ckb/types";
import { entryId } from "../registry/types";
import { parseDaoCellStatus } from "./lookup";

/**
 * Projection of an on-chain DAO cell, ready for the auto-detect review UI.
 * Pure data — no header lookups or accrual math here. The user picks which
 * to import; the existing lookup/registry pipeline does the rest.
 */
export interface DiscoveredDeposit {
  txHash: string;
  outputIndex: number;
  totalCapacity: bigint;
  status: DaoCellStatus;
  /** True if this exact (network, txHash, outputIndex) is already tracked. */
  alreadyInRegistry: boolean;
}

/**
 * Walk all DAO cells under a lock and project them into review-ready
 * deposits. Skips non-DAO and malformed cells defensively — the on-chain
 * filter should already exclude them, but indexer behaviour varies.
 */
export async function discoverDaoDeposits(
  client: ClientFacade,
  network: Network,
  lock: ScriptShape,
  existingIds: ReadonlySet<string>,
): Promise<DiscoveredDeposit[]> {
  const cfg = NETWORKS[network];
  const results: DiscoveredDeposit[] = [];

  for await (const cell of client.findDaoCellsByLock(lock)) {
    const type = cell.output.type;
    if (!type) continue;
    if (type.codeHash.toLowerCase() !== cfg.daoTypeCodeHash.toLowerCase()) continue;
    if (type.hashType !== cfg.daoTypeHashType) continue;

    const status = tryParseStatus(cell.outputData);
    if (!status) continue;

    const id = entryId(network, cell.txHash, cell.outputIndex);
    results.push({
      txHash: cell.txHash,
      outputIndex: cell.outputIndex,
      totalCapacity: cell.output.capacity,
      status,
      alreadyInRegistry: existingIds.has(id),
    });
  }

  return results;
}

function tryParseStatus(outputData: string): DaoCellStatus | null {
  try {
    return parseDaoCellStatus(outputData);
  } catch {
    return null;
  }
}
