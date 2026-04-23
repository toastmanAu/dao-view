export type Network = "mainnet" | "testnet";

export interface NetworkConfig {
  name: Network;
  daoTypeCodeHash: `0x${string}`;
  daoTypeHashType: "type" | "data";
  publicRpcUrl: string;
}

const DAO_TYPE_CODE_HASH =
  "0x82d76d1b75fe2fd9a27dfbaa65a039221a380d76c926f378d3f81cf3e7e13f2e" as const;

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet: {
    name: "mainnet",
    daoTypeCodeHash: DAO_TYPE_CODE_HASH,
    daoTypeHashType: "type",
    publicRpcUrl: "https://mainnet.ckb.dev/rpc",
  },
  testnet: {
    name: "testnet",
    daoTypeCodeHash: DAO_TYPE_CODE_HASH,
    daoTypeHashType: "type",
    publicRpcUrl: "https://testnet.ckb.dev/rpc",
  },
};

export function isNetwork(value: string): value is Network {
  return value === "mainnet" || value === "testnet";
}
