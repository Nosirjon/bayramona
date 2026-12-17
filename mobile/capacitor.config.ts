import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "uz.bayramona.crm",
  appName: "BayramonaCRM",
  webDir: "www",
  backgroundColor: "#fffdfb",
  // The screens come from the app itself; the address only makes the API see the site it already trusts.
  server: { hostname: "bayramona.uz", androidScheme: "https" },
  android: { allowMixedContent: false },
  ios: { contentInset: "never" },
  plugins: {
    SystemBars: { insetsHandling: "css", initialViewportFitValueHint: "cover", style: "LIGHT" },
    SplashScreen: { launchAutoHide: false, backgroundColor: "#fffdfb", showSpinner: false },
    PushNotifications: { presentationOptions: ["alert", "sound"] },
  },
};

export default config;
