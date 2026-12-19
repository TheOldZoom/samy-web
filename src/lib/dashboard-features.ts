export type FeatureConfig = {
  message?: string;
  channelId?: string | null;
  messages?: { channelId: string; message: string }[];
  disabledPlatforms?: string[];
  userIds?: string[];
  roleIds?: string[];
  channelIds?: string[];
  cooldown?: number;
};

export type DashboardModule = {
  id: string;
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
  available: boolean;
  settings?: string;
  requirements?: string[];
  dependencies: string[];
  adminOnly?: boolean;
  config: FeatureConfig;
};

export type DashboardCommand = {
  id: string;
  name: string;
  description: string;
  category: string;
  module: string | null;
  cooldown: number | null;
  enabled: boolean;
  categoryEnabled: boolean;
  moduleEnabled: boolean;
  essential: boolean;
  config: FeatureConfig;
};

export type DashboardFeatures = {
  modules: DashboardModule[];
  categories: { id: string; name: string; enabled: boolean }[];
  commands: DashboardCommand[];
  isAdmin: boolean;
};

export type FeatureChange = {
  target: "module" | "category" | "command";
  id?: string;
  ids?: string[];
  enabled?: boolean;
  reset?: boolean;
  sticky?:
    | {
        action: "upsert";
        channelId: string;
        message: string;
        sourceChannelId?: string;
      }
    | { action: "remove"; channelId: string };
  config?: Omit<FeatureConfig, "cooldown"> & { cooldown?: number | null };
};

export type SaveFeature = (change: FeatureChange) => Promise<boolean>;
