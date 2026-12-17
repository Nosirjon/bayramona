import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The build runs on drive B:, a second name of the same folder. Only the real path may be used:
// with both, modules such as the router get into the app twice and stop seeing each other.
const here = fs.realpathSync.native(path.dirname(fileURLToPath(import.meta.url)));
const site = path.resolve(here, "../new/src");
const local = (file: string) => path.resolve(here, "src", file);

/** Site modules that work differently inside the app. The app's version may still import the original by path. */
const overrides: Record<string, string> = {
  "@/shared/api/client": local("overrides/client.ts"),
  "@/shared/i18n/dictionaries": local("overrides/dictionaries.ts"),
  "@/modules/vendor-crm/lead-link": local("overrides/lead-link.tsx"),
  "next/link": local("next/link.tsx"),
  "next/image": local("next/image.tsx"),
  "next/navigation": local("next/navigation.ts"),
};

function siteModules(): Plugin {
  return {
    name: "bayramona-site-modules",
    enforce: "pre",
    resolveId(id, importer) {
      if (overrides[id]) return this.resolve(overrides[id], importer, { skipSelf: true });
      if (id.startsWith("@/")) return this.resolve(path.join(site, id.slice(2)), importer, { skipSelf: true });
      return null;
    },
  };
}

export default defineConfig({
  root: here,
  plugins: [siteModules(), tailwindcss(), react()],
  resolve: { dedupe: ["react", "react-dom"] },
  define: {
    "process.env.NEXT_PUBLIC_API_URL": JSON.stringify(process.env.BAYRAMONA_API ?? "https://api.bayramona.uz/api/v1"),
    "process.env.NEXT_PUBLIC_SITE_URL": JSON.stringify("https://bayramona.uz"),
    "process.env.NEXT_PUBLIC_ADMIN_URL": JSON.stringify("https://api.bayramona.uz"),
    // Notifications need the Firebase file of the project; until it is there the app stays silent about them.
    "process.env.BAYRAMONA_PUSH": JSON.stringify(fs.existsSync(path.join(here, "android/app/google-services.json")) ? "on" : "off"),
    "process.env.NEXT_PUBLIC_UZ_ALPHABET": JSON.stringify("new"),
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: { outDir: "www", emptyOutDir: true, target: ["chrome111", "safari16.4"], chunkSizeWarningLimit: 2000 },
});
