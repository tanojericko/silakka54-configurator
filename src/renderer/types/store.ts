export interface StorageType {
  settings: {
    backupFolder: string;
    backupFrequency: number;
    language: string;
    darkMode: string;
    hideBluetoothExperimental?: boolean;
    showDefaults: boolean;
    version: string;
    runInBackground?: boolean;
    trayIcon?: boolean;
  };
  neurons: unknown[];
}
