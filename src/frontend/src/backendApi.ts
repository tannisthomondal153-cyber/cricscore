/**
 * Lazy backend singleton — creates an anonymous actor on first use.
 */
import type { backendInterface } from "./backend.d";
import { createActorWithConfig } from "./config";

let actorPromise: Promise<backendInterface> | null = null;

function getActor(): Promise<backendInterface> {
  if (!actorPromise) {
    actorPromise = createActorWithConfig() as Promise<backendInterface>;
  }
  return actorPromise;
}

type MethodNames = keyof backendInterface;

export const backend = new Proxy({} as backendInterface, {
  get(_target, prop: string) {
    return (...args: unknown[]) =>
      getActor().then((actor) =>
        (actor as unknown as Record<string, (...a: unknown[]) => unknown>)[
          prop
        ](...args),
      );
  },
}) as { [K in MethodNames]: backendInterface[K] };
