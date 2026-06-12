"use client"

import { useEffect } from "react";
import i18n from "@/i18n";

export default function I18nProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // pastikan i18n sudah terinisialisasi di client
  }, []);

  return <>{children}</>;
}