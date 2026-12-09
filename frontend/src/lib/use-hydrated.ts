"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false на сервере и во время гидратации, true после неё. Первый кадр клиента совпадает с HTML сервера. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}