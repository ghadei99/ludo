export type WakeLockLike = {
  request(type: "screen"): Promise<{
    released: boolean;
    release(): Promise<void>;
    addEventListener(type: "release", listener: () => void): void;
  }>;
};

export type WakeLockController = {
  supported: boolean;
  active: boolean;
  request(): Promise<boolean>;
  release(): Promise<void>;
  handleVisibility(): Promise<void>;
};

/**
 * Screen Wake Lock is best-effort. It is never used as game-state storage.
 */
export function createWakeLockController(getWakeLock: () => WakeLockLike | undefined): WakeLockController {
  let sentinel: {
    released: boolean;
    release(): Promise<void>;
    addEventListener(type: "release", listener: () => void): void;
  } | null = null;
  const controller: WakeLockController = {
    supported: false,
    active: false,
    async request() {
      const api = getWakeLock();
      controller.supported = Boolean(api);
      if (!api) {
        return false;
      }
      try {
        sentinel = await api.request("screen");
        sentinel.addEventListener("release", () => {
          controller.active = false;
        });
        controller.active = !sentinel.released;
        return controller.active;
      } catch {
        controller.active = false;
        return false;
      }
    },
    async release() {
      if (sentinel && !sentinel.released) {
        await sentinel.release();
      }
      sentinel = null;
      controller.active = false;
    },
    async handleVisibility() {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        await controller.request();
      }
    },
  };
  controller.supported = Boolean(getWakeLock());
  return controller;
}
