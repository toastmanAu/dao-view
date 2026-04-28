import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ccc } from "@ckb-ccc/connector-react";
import { JoyIDRedirectSignersController } from "@byterent/joyid-connect";
import { JoyIDConnectProvider } from "@byterent/joyid-connect/react";
import { ManualCalculator } from "./components/ManualCalculator";
import { ForecastPanel } from "./components/ForecastPanel";
import { LookupForm } from "./components/LookupForm";
import { Dashboard } from "./components/Dashboard";
import { SettingsPanel } from "./components/SettingsPanel";
import { ConnectButton } from "./components/ConnectButton";
import { StyleSwitcher } from "./components/StyleSwitcher";
import { HudDivider } from "./components/HudDivider";
import { HudPanel } from "./components/HudPanel";
import { createClient } from "./lib/ckb/client";
import { createLocalStorageHeaderCache } from "./lib/ckb/header-cache";
import type { ClientFacade, DaoDepositInfo } from "./lib/ckb/types";
import type { Network } from "./lib/ckb/network";
import { RegistryProvider } from "./lib/registry/context";
import { createLocalRegistry } from "./lib/registry/local";
import { SettingsProvider, useSettings } from "./lib/settings/context";
import { createLocalSettingsStore } from "./lib/settings/storage";
import { WALLET_STORAGE_KEY, isMobileDevice } from "./lib/joyid/config";
import { readStyleMode, type StyleMode } from "./lib/style/mode";

const RELAY_WORKER_URL =
  import.meta.env.VITE_JOYID_RELAY_URL ??
  "https://dao-view-relay.example.workers.dev";

// Public HTTPS URL of the dao-view logo. Shown on JoyID's phone auth screen
// and in CCC's wallet picker, so it must be reachable from anywhere — not
// a localhost or relative path.
const APP_ICON_URL =
  import.meta.env.VITE_APP_ICON_URL ?? "https://daoview.org/logo.png";

// Desktop uses the custom redirect-relay flow (QR → phone → Worker)
// because Chrome's caBLE transport on Linux is flaky. Mobile uses the
// same-device redirect flow (top-level nav to JoyID, back to us) since
// the passkey is already on-device. Detection happens once at module
// load — we don't re-query on every render.
const ON_MOBILE = isMobileDevice();

export function App() {
  const browserStorage = typeof window !== "undefined" ? window.localStorage : undefined;

  const cache = useRef(
    browserStorage ? createLocalStorageHeaderCache(browserStorage) : undefined,
  ).current;

  const registry = useRef(
    browserStorage ? createLocalRegistry(browserStorage) : undefined,
  ).current;

  const settingsStore = useRef(
    browserStorage ? createLocalSettingsStore(browserStorage) : undefined,
  ).current;

  if (!registry || !settingsStore) {
    return (
      <div className="p-6 text-slate-100">DAO View requires a browser environment.</div>
    );
  }

  return (
    <SettingsProvider store={settingsStore}>
      <RegistryProvider registry={registry}>
        <AppShell cache={cache} />
      </RegistryProvider>
    </SettingsProvider>
  );
}

function AppShell({
  cache,
}: {
  cache: Parameters<typeof createClient>[0]["cache"];
}) {
  const { settings } = useSettings();
  const [network, setNetwork] = useState<Network>("mainnet");
  const [prefill, setPrefill] = useState<DaoDepositInfo | null>(null);
  const [styleMode, setStyleModeState] = useState<StyleMode>(() => readStyleMode());

  useEffect(() => {
    document.documentElement.setAttribute("data-style-mode", styleMode);
    return () => {
      document.documentElement.removeAttribute("data-style-mode");
    };
  }, [styleMode]);

  const mainnetClient = useMemo(
    () => createClient({ network: "mainnet", cache, customRpcUrl: settings.rpcUrls.mainnet }),
    [cache, settings.rpcUrls.mainnet],
  );
  const testnetClient = useMemo(
    () => createClient({ network: "testnet", cache, customRpcUrl: settings.rpcUrls.testnet }),
    [cache, settings.rpcUrls.testnet],
  );

  const getClient = (n: Network): ClientFacade =>
    n === "mainnet" ? mainnetClient : testnetClient;

  const activeClient = getClient(network);

  const signersController = useMemo(
    () =>
      new JoyIDRedirectSignersController({
        network,
        storageKey: WALLET_STORAGE_KEY,
        sameDevice: ON_MOBILE,
      }),
    [network],
  );

  const cccDefaultClient = useMemo(
    () => (network === "mainnet" ? new ccc.ClientPublicMainnet() : new ccc.ClientPublicTestnet()),
    [network],
  );

  const handleSelect = (info: DaoDepositInfo) => {
    setPrefill(info);
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  return (
    <ccc.Provider
      defaultClient={cccDefaultClient}
      name="DAO View"
      icon={APP_ICON_URL}
      signersController={signersController}
    >
      <JoyIDBridge network={network}>
        <div className="app-shell min-h-screen bg-slate-950 text-slate-100">
          <header className="flex flex-col gap-3 border-b border-slate-800 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex items-center gap-3">
              <img src="/icon.png" alt="DAO View" className="h-10 w-10 shrink-0" />
              <div className="min-w-0">
                <h1 className="text-xl font-semibold">DAO View</h1>
                <p className="hidden text-sm text-slate-400 sm:block">Nervos DAO deposit tracker</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
              <StyleSwitcher onChange={setStyleModeState} />
              <ConnectButton />
              <NetworkToggle network={network} onChange={setNetwork} />
            </div>
          </header>
          <main className="mx-auto max-w-3xl space-y-8 px-6 py-8 sm:space-y-10">
            <Dashboard network={network} styleMode={styleMode} getClient={getClient} onSelect={handleSelect} />
            <HudDivider mode={styleMode} />
            <HudPanel mode={styleMode}>
              <LookupForm client={activeClient} network={network} onResult={setPrefill} />
            </HudPanel>
            <HudDivider mode={styleMode} />
            <HudPanel mode={styleMode}>
              <ManualCalculator prefill={prefill} />
            </HudPanel>
            <HudDivider mode={styleMode} />
            <HudPanel mode={styleMode}>
              <ForecastPanel prefill={prefill} />
            </HudPanel>
            <HudDivider mode={styleMode} />
            <SettingsPanel />
          </main>
        </div>
      </JoyIDBridge>
    </ccc.Provider>
  );
}

function JoyIDBridge({ network, children }: { network: Network; children: ReactNode }) {
  // On mobile, the redirect flow is a full-page navigation — no custom
  // modal UI needed. CCC's default wallet picker is enough; the
  // signersController (sameDevice: true) drives the redirect itself.
  if (ON_MOBILE) return <>{children}</>;

  return <DesktopJoyIDBridge network={network}>{children}</DesktopJoyIDBridge>;
}

function DesktopJoyIDBridge({
  network,
  children,
}: {
  network: Network;
  children: ReactNode;
}) {
  const { close } = ccc.useCcc();
  return (
    <JoyIDConnectProvider
      appName="DAO View"
      appIcon={APP_ICON_URL}
      network={network}
      workerUrl={RELAY_WORKER_URL}
      onBeginConnect={close}
    >
      {children}
    </JoyIDConnectProvider>
  );
}

interface NetworkToggleProps {
  network: Network;
  onChange: (n: Network) => void;
}

function NetworkToggle({ network, onChange }: NetworkToggleProps) {
  return (
    <div className="flex items-center gap-1 rounded border border-slate-700 p-0.5 text-xs">
      {(["mainnet", "testnet"] as const).map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`rounded px-3 py-1 ${network === n ? "bg-slate-700 text-slate-100" : "text-slate-400"}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
