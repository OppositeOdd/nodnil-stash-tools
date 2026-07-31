declare global {
  const FunUtil: FunUtilAPI;
  const PluginApi: PluginAPI;
}

interface FunUtilAPI {
  fetchSceneData(sceneId: string): Promise<{oshash: string} | null>;
  getHeatmapUrl(oshash: string, type: string, plugin: string): string | null;
  heatmapExists(url: string): Promise<boolean>;
  callPluginOperation(pluginId: string, args: any): Promise<any>;
  getSceneFunscripts(sceneId: string): Promise<any>;
  getFunscriptContent(sceneId: string, group: string, key: string): Promise<any>;
  setFunscriptMetadata(sceneId: string, group: string, key: string, metadata: any): Promise<any>;
  mergeScene(sceneId: string, variant?: string | null): Promise<any>;
  splitScene(sceneId: string, variant?: string | null): Promise<any>;
  setActiveVariant(sceneId: string, variant: string): Promise<any>;
  regenerateSceneHeatmap(sceneId: string): Promise<any>;
  waitForStashLibrary(callback: () => void): void;
}

interface PluginAPI {
  React: any;
  patch: {
    before(component: string, fn: (...args: any[]) => any[]): void;
    instead(component: string, fn: (...args: any[]) => any): void;
    after(component: string, fn: (...args: any[]) => any): void;
  };
  libraries: {
    Bootstrap: any;
    [key: string]: any;
  };
  Event: {
    addEventListener(event: string, callback: () => void): void;
  };
}

export {};
