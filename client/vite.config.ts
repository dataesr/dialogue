// See https://github.com/dataesr/kit/blob/main/packages/create/templates/client/vite.config.ts
import babel from "@rolldown/plugin-babel"
import react, { reactCompilerPreset } from "@vitejs/plugin-react"
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { defineConfig } from "vite"

const CERTS = `${homedir()}/.config/dev-certs`;
const WILDCARD = '_wildcard.local.dev.dataesr.ovh';

function devServer() {
  const cert = `${CERTS}/${WILDCARD}.pem`;
  const key = `${CERTS}/${WILDCARD}-key.pem`;
  if (!existsSync(key) || !existsSync(cert)) {
    console.warn(
      "\n  ⚠ Pas de certs mkcert : l'app tombe sur http://localhost.\n" +
        '    Consultable, mais SANS session — le cookie du SSO y est bloqué\n' +
        `    comme cross-site. Voir ${CERTS} et \`mkcert\`.\n`,
    );
    return {};
  }
  return {
    https: { cert: readFileSync(cert), key: readFileSync(key) },
    host: "dialogue.local.dev.dataesr.ovh",
  };
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    ...(command === 'serve' ? devServer() : {}),
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
}))