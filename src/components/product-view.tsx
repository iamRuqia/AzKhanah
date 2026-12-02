"use client";

import { useEffect } from "react";

/** Tells the server a person opened this product. Runs once per browser tab. */
export function ProductViewBeacon({ id }: { id: string }) {
  useEffect(() => {
    const key = `azk-view:${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* private mode still sends this one mount */
    }
    void fetch("/api/view", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
      keepalive: true,
    }).catch(() => {});
  }, [id]);
  return null;
}
