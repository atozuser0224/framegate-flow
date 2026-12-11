import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.framegate.flow",
  appName: "FrameGate Flow",
  webDir: "web/dist",
  server: {
    androidScheme: "http",
    cleartext: true
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
