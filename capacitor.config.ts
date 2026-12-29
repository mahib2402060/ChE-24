import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.classhub.cr',
  appName: 'ClassHub CR',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
