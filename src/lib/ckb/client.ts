import { ClientPublicMainnet, ClientPublicTestnet } from "@ckb-ccc/core";
import type { Client as CccClient, ClientBlockHeader } from "@ckb-ccc/core";
import type { Network } from "./network";
import type { CellOutput, ClientFacade, DaoHeaderSnapshot } from "./types";
import type { HeaderCache } from "./header-cache";

export interface ClientOptions {
  network: Network;
  customRpcUrl?: string;
  cache?: HeaderCache;
}

export function createClient({ network, customRpcUrl, cache }: ClientOptions): ClientFacade {
  const ccc = buildCccClient(network, customRpcUrl);

  const wrapHeader = (h: ClientBlockHeader): DaoHeaderSnapshot => ({
    blockHash: h.hash,
    blockNumber: BigInt(h.number),
    epochNumber: BigInt(h.epoch[0]),
    timestamp: Number(h.timestamp),
    ar: BigInt(h.dao.ar),
    occupiedCapacity: BigInt(h.dao.u),
  });

  const withCache = <T extends DaoHeaderSnapshot>(snap: T): T => {
    if (cache) cache.set(snap.blockHash, snap);
    return snap;
  };

  return {
    async getTransactionWithHeader(txHash) {
      const res = await ccc.getTransactionWithHeader(txHash);
      if (!res) return undefined;
      const tx = res.transaction.transaction;
      const outputs: CellOutput[] = tx.outputs.map((o) => ({
        capacity: BigInt(o.capacity),
        lock: {
          codeHash: o.lock.codeHash,
          hashType: o.lock.hashType,
          args: o.lock.args,
        },
        type: o.type
          ? { codeHash: o.type.codeHash, hashType: o.type.hashType, args: o.type.args }
          : null,
      }));
      const outputsData = tx.outputsData.map((d) => d);
      return {
        outputs,
        outputsData,
        header: res.header ? withCache(wrapHeader(res.header)) : undefined,
      };
    },

    async getHeaderByNumber(blockNumber) {
      const h = await ccc.getHeaderByNumber(blockNumber);
      if (!h) return undefined;
      const cached = cache?.get(h.hash);
      if (cached) return cached;
      return withCache(wrapHeader(h));
    },

    async getTipHeader() {
      const h = await ccc.getTipHeader();
      return withCache(wrapHeader(h));
    },
  };
}

function buildCccClient(network: Network, customRpcUrl?: string): CccClient {
  if (network === "mainnet") {
    return customRpcUrl
      ? new ClientPublicMainnet({ url: customRpcUrl })
      : new ClientPublicMainnet();
  }
  return customRpcUrl
    ? new ClientPublicTestnet({ url: customRpcUrl })
    : new ClientPublicTestnet();
}
