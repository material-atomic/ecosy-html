import { renderer } from "./renderer";
import { EcosyResponse } from "./response";

export interface ServerLike {
  fetch(req: Request): Promise<Response>;
}

export type ServerType = new () => ServerLike;

export function server(): ServerType {
  return class Server {
    private Renderer = renderer();

    async fetch(req: Request) {
      const rendererInstance = new this.Renderer();
      
      // Mock data for CMS Dashboard
      rendererInstance.globalStore.set("user", { name: "Admin", role: "Superuser", avatar: "A" });
      rendererInstance.globalStore.set("stats", [
        { label: "Total Users", value: "12,450", trend: "+15%" },
        { label: "Revenue", value: "$45,200", trend: "+8%" },
        { label: "Active Sessions", value: "3,210", trend: "-2%" },
        { label: "Server Load", value: "24%", trend: "Stable" }
      ]);
      rendererInstance.globalStore.set("activities", [
        { message: "User John Doe registered", time: "2 mins ago" },
        { message: "Database backup completed", time: "1 hour ago" },
        { message: "Server updated to v1.2", time: "3 hours ago" }
      ]);

      return EcosyResponse.html(await rendererInstance.render());
    }
  }
}