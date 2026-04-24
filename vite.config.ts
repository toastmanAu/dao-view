import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    // Allow HTTPS tunnel hostnames for mobile phone-testing. Vite
    // otherwise rejects unknown Host headers as a DNS-rebinding guard.
    // Leading dot = all subdomains under each suffix.
    allowedHosts: [".trycloudflare.com", ".ts.net"],
  },
});
