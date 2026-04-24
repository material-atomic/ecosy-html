import register from "@/register";
import { Engine } from "./engine";
import { storable } from "./store";

export interface RendererLike {
  globalStore: InstanceType<ReturnType<typeof storable>>;
  render(): Promise<string>;
}

export type RendererType = new () => RendererLike;

export interface RendererConfigs {}

type RegisterView = Record<string, () => Promise<{
  default: string;
}>>;

export function renderer(configs: RendererConfigs = {}): RendererType {
  const StoreClass = storable({});

  return class Renderer {
    private register: RegisterView = Object.freeze(register());

    // Store toàn cục của Renderer
    public globalStore = new StoreClass();

    // Caching component instances thay vì string thuần
    private contentLoaded = new Map<string, any>();
    private resolvingStack: string[] = [];
    private resolvingSet = new Set<string>();

    private async resolve(name: string) {
      if (this.contentLoaded.has(name)) {
        return this.contentLoaded.get(name)!;
      }

      if (this.resolvingSet.has(name)) {
        const cycleStart = this.resolvingStack.indexOf(name);
        const cycle = [...this.resolvingStack.slice(cycleStart), name].join(" -> ");
        throw new Error(`[Renderer] Circular dependency detected: ${cycle}`);
      }

      this.resolvingStack.push(name);
      this.resolvingSet.add(name);

      try {
        const fn = await this.register[name];
        if (!fn) throw new Error(`[Renderer] View "${name}" does not exist in register.`);
        const content = (await fn()).default;
        
        // Sinh ra 1 class độc lập chứa store riêng
        const StoreClass = storable({});
        class Component {
          public store = new StoreClass();
          public content = content;
        }

        const instance = new Component();
        this.contentLoaded.set(name, instance);
        return instance;
      } finally {
        this.resolvingStack.pop();
        this.resolvingSet.delete(name);
      }
    }

    async render() {
      try {
        const root = await this.resolve("template");
        if (!root.content) return "";

        return await Engine.compile(
          root.content, 
          root.store.get(), 
          async (componentName, scopeName) => {
             const comp = await this.resolve(componentName);
             let componentLocals = comp.store.get() || {};

             // Lấy scope từ Global Store của Renderer
             if (scopeName) {
               const globalData = this.globalStore.get(scopeName);
               if (typeof globalData === 'object' && globalData !== null) {
                 componentLocals = { ...componentLocals, ...globalData };
               } else {
                 componentLocals = { ...componentLocals, [scopeName]: globalData };
               }
             }

             return { content: comp.content, locals: componentLocals };
          }
        );
      } catch (e) {
        return String(e);
      }
    }
  }
}
