import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "in.logicintelligencetechnologies.logicsi",
  appName: "Logic SI",
  webDir: "www",
  backgroundColor: "#FFFFFF",
  server: {
    url: "https://www.logicintelligencetechnologies.in/logic?mobile_app=1",
    errorPath: "index.html",
    cleartext: false,
    allowNavigation: [
      "www.logicintelligencetechnologies.in",
      "logicintelligencetechnologies.in",
      "*.supabase.co",
    ],
  },
  android: {
    backgroundColor: "#FFFFFF",
    allowMixedContent: false,
  },
  ios: {
    contentInset: "automatic",
    allowsLinkPreview: false,
    backgroundColor: "#FFFFFF",
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: "LIGHT",
      backgroundColor: "#FFFFFF",
    },
    LocalNotifications: {
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#1565C0",
    },
  },
};

export default config;
