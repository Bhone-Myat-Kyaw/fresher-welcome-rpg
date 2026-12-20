export type MapConfig = {
  key: string;
  displayName: string;
  tiledJsonUrl?: string;

  tilesetBaseUrl?: string;

  collectionBaseUrl?: string;
  width?: number;
  height?: number;
  backgroundUrl?: string;
};

export const MAP_CONFIG: Record<string, MapConfig> = {
  "beginning-fields": {
    key: "beginning-fields",
    displayName: "Beginning Fields",
    tiledJsonUrl: "/assets/maps/Beginning Fields.json",
    tilesetBaseUrl: "/assets/tilesets/",
    collectionBaseUrl: "/assets/objects/",
  },
};
