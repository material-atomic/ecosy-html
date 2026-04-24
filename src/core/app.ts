import { server, type ServerLike } from "./server";

export interface AppConfigs {}

export interface AppLike {
  start(): ServerLike;
}

const appKey = Symbol.for("@ecosy/edge/app");
const serverKey = Symbol.for("@ecosy/edge/server");

declare const globalThis: {
  [appKey]?: AppLike;
  [serverKey]?: ServerLike;
}

export function app(configs: AppConfigs = {}): AppLike {
  if (!globalThis[appKey]) {
    globalThis[appKey] = class Application {
      private static configs = Object.freeze(configs);

      static start() {
        if (!globalThis[serverKey]) {
          const Server = server();
          globalThis[serverKey] = new Server();
        }

        return globalThis[serverKey];
      }
    }
  }

  return globalThis[appKey];
}
