"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { lockPageScroll, requestOptionalFullscreen, exitOptionalFullscreen } from "./scrollLock";
import { createWakeLockController } from "./wakeLock";

type Props = {
  children: ReactNode;
  extraStatus?: ReactNode;
  extraMenu?: ReactNode;
  active: boolean;
  onResume: () => void;
  connection: "connected" | "reconnecting" | "restored" | "offline";
  showNetwork?: boolean;
};

export function GameplayFocus({
  children,
  extraStatus,
  extraMenu,
  active,
  onResume,
  connection,
  showNetwork = true,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [wake, setWake] = useState<"on" | "off" | "unsupported">("unsupported");
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);

  useEffect(() => {
    setFullscreenSupported(typeof document.documentElement.requestFullscreen === "function");
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    if (!active) {
      return;
    }
    const root = document.documentElement;
    const unlock = lockPageScroll(root);
    const wakeLock = createWakeLockController(() => navigator.wakeLock);
    void wakeLock.request().then((ok) => {
      setWake(wakeLock.supported ? (ok ? "on" : "off") : "unsupported");
    });

    const resume = () => {
      onResume();
      void wakeLock.handleVisibility();
    };

    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    window.addEventListener("focus", resume);

    return () => {
      unlock();
      void wakeLock.release();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("focus", resume);
    };
  }, [active, onResume]);

  return (
    <div ref={rootRef} className="focus-root" data-focus={active ? "on" : "off"}>
      {active ? (
        <div className="table-menu">
          <button
            type="button"
            className="menu-fab"
            aria-expanded={open}
            aria-label="Table settings"
            onClick={() => setOpen((value) => !value)}
          >
            ···
          </button>
          {open ? (
            <div
              className="table-menu-panel"
              role="menu"
              onClick={(event) => {
                if ((event.target as Element).closest("button")) {
                  window.setTimeout(() => setOpen(false), 0);
                }
              }}
            >
              {showNetwork ? (
                <p className="menu-meta">
                  {wake === "on" ? "Awake" : wake === "off" ? "No wake lock" : ""}
                  {wake !== "unsupported" ? " · " : ""}
                  {connection === "connected"
                    ? "Live"
                    : connection === "reconnecting"
                      ? "Reconnecting…"
                      : connection === "restored"
                        ? "Restored"
                        : "Offline"}
                </p>
              ) : null}
              {!fullscreenSupported ? (
                <p className="menu-help">For full screen on iPhone/iPad, use Share → Add to Home Screen, then open Natural Ludo from its icon.</p>
              ) : fullscreen ? (
                <button type="button" className="menu-item" onClick={() => void exitOptionalFullscreen()}>
                  Exit full screen
                </button>
              ) : (
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    const node = rootRef.current;
                    if (node) void requestOptionalFullscreen(node).then(setFullscreen);
                  }}
                >
                  Full screen
                </button>
              )}
              {extraStatus}
              {extraMenu}
            </div>
          ) : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}
