import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { hydrateJoyIDRedirect } from "@byterent/joyid-connect";
import "./index.css";
import { App } from "./App";
import { WALLET_STORAGE_KEY } from "./lib/joyid/config";

// Consume any JoyID return-redirect in the URL before CCC mounts. On
// mobile same-device connect, JoyID lands us back here with
// `?_data_=…&joyid-redirect=true` — this writes the auth into
// localStorage so CCC picks it up on first render. No-op on every
// normal page load.
hydrateJoyIDRedirect({ storageKey: WALLET_STORAGE_KEY });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
