import type { LiteralObject, PartialLiteral } from "@ecosy/core";
import { JSONQuery } from "@ecosy/json";
import { createStore, PayloadAction } from "@ecosy/store";

export function store<State extends LiteralObject = LiteralObject>(initialState: State | PartialLiteral<State>) {
  const s = createStore({
    initialState,
    reducers: {
      set(state, action: PayloadAction<unknown, string, string>) {
        state[action.meta] = action.payload;
      }
    }
  });

  return { store: s.store, set: s.actions.set };
}

export function storable<State extends LiteralObject = LiteralObject>(initialState: State | PartialLiteral<State>) {
  return class Storable {
    private query = new JSONQuery();
    private redux = store(initialState);
    private store = this.redux.store;
    private reduxSet = this.redux.set;

    private queryListeners = new Set<(state: State) => void>();

    constructor() {
      this.store.onStateChange(() => {
        const nextState = this.store.getState();
        const currentState = this.query.get();

        if (this.store.shallow.isEqual(currentState, nextState)) {
          this.query.set(nextState);
          this.dispatch(nextState);
        }
      });
    }

    set(path: string, value: any) {
      this.store.dispatch(this.reduxSet(value, path) as any);
    }

    private dispatch(state: State) {
      for (const handle of this.queryListeners.values()) {
        handle(state);
      }
    }

    onStateChange(handle: (state: State) => void) {
      this.queryListeners.add(handle);
      return () => {
        this.queryListeners.delete(handle);
      }
    }

    get(path: string) {
      // Forward hàm eval của JSONQuery
      return this.query.eval(path);
    }
  }
}
