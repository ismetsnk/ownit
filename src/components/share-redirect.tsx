"use client";

import { useEffect } from "react";

export function ShareRedirect() {
  useEffect(() => {
    window.location.replace(`/${window.location.search}#portfolio`);
  }, []);
  return null;
}
