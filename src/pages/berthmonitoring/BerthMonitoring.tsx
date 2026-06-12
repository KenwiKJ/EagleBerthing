"use client"

import {
  Box,
  Typography,
  IconButton,
  Paper,
  ButtonBase,
} from "@mui/material";
import { Dashboard, Language, Check } from "@mui/icons-material";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";

import BerthManagePage from "@/app/page/berthmanage/page";
import TerminalLibraryPage from "@/app/page/terminallibrary/page";
import BerthAdminPage from "@/app/page/berthadmin/page";
import TimeLinePage from "@/app/page/timeline/page";

type ActiveView = "berth" | "terminal" | "ship" | "admin-coming-soon" | "admin-full";
type Lang = "en" | "id" | "ch" | "ar";

const LANGUAGE_OPTIONS: { code: Lang; label: string }[] = [
  { code: "en", label: "English"          },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "ch", label: "中文"              },
  { code: "ar", label: "العربية"           },
];

const MENU_ITEMS: { view: ActiveView; label: string }[] = [
  { view: "berth",             label: "Kelola Dermaga"        },
  { view: "terminal",          label: "Perpustakaan Terminal" },
  { view: "ship",              label: "Perpustakaan Kapal"    },
  { view: "admin-coming-soon", label: "Administrator"         },
];

const BerthMonitoringView = () => {
  const { t } = useTranslation("common");
  const [menuOpen,   setMenuOpen]   = useState(false);
  const [langOpen,   setLangOpen]   = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>("berth");
  const [activeLang, setActiveLang] = useState<Lang>("en");

  const rootRef    = useRef<HTMLDivElement>(null);
  const menuRef    = useRef<HTMLDivElement>(null);
  const btnRef     = useRef<HTMLButtonElement>(null);
  const langRef    = useRef<HTMLDivElement>(null);
  const langBtnRef = useRef<HTMLButtonElement>(null);

  /* ── Click outside + Escape: menu navigasi ── */
  useEffect(() => {
    if (!menuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        btnRef.current?.contains(e.target as Node)
      ) return;
      setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown",   onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown",   onKey);
    };
  }, [menuOpen]);

  /* ── Click outside + Escape: dropdown bahasa ── */
  useEffect(() => {
    if (!langOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        langRef.current?.contains(e.target as Node) ||
        langBtnRef.current?.contains(e.target as Node)
      ) return;
      setLangOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLangOpen(false); };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown",   onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown",   onKey);
    };
  }, [langOpen]);

  /* ── Ganti bahasa ── */
  const handleLangChange = (code: Lang) => {
    setActiveLang(code);
    i18n.changeLanguage(code);
    setLangOpen(false);
  };

  /* ── Navigasi ── */
  const goToView = (view: ActiveView) => {
    setActiveView(view);
    setMenuOpen(false);
  };

  const renderContent = () => {
    switch (activeView) {
      case "berth":    return <BerthManagePage onEnterAdmin={() => goToView("admin-full")} />;
      case "terminal": return <TerminalLibraryPage />;
      case "ship":     return <TimeLinePage />;
      case "admin-coming-soon":
        return (
          <Box sx={{ p: 4 }}>
            <Typography>{t("Administrator – Segera Hadir")}</Typography>
          </Box>
        );
      case "admin-full": return <BerthAdminPage onExitAdmin={() => goToView("berth")} />;
      default:           return <BerthManagePage onEnterAdmin={() => goToView("admin-full")} />;
    }
  };

  const getTitle = () => {
    switch (activeView) {
      case "berth": return t("Kelola Dermaga");
      case "terminal": return t("Perpustakaan Terminal");
      case "ship": return t("Perpustakaan Kapal");
      case "admin-coming-soon": return t("Administrator");
      case "admin-full": return t("Kelola Dermaga");
      default: return "";
    }
  };

  return (
    <Box
      ref={rootRef}
      sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "#fafafa" }}
    >
      {/* ── Navbar ── */}
      <Box sx={{
        bgcolor: "white",
        borderBottom: "2px solid #e0e0e0",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        zIndex: 1300,
      }}>
        <Box sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 3,
          py: 1.5,
        }}>

          {/* ── Left: menu trigger + title ── */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, position: "relative" }}>

            <IconButton
              ref={btnRef}
              onClick={() => setMenuOpen(v => !v)}
              sx={{
                border: `2px solid ${menuOpen ? "#9ca3af" : "#e0e0e0"}`,
                borderRadius: "10px",
                width: 35,
                height: 35,
                transition: "border-color 0.14s ease, box-shadow 0.14s ease",
                bgcolor: menuOpen ? "#f3f4f6" : "white",
                boxShadow: menuOpen ? "0 0 0 3px rgba(124,58,237,0.08)" : "none",
                "&:hover": {
                  borderColor: "#9ca3af",
                  bgcolor: "#f9fafb",
                  boxShadow: "0 0 0 3px rgba(124,58,237,0.08)",
                },
              }}
            >
              <Dashboard sx={{ fontSize: 19, color: "#4b5563" }} />
            </IconButton>

            {/* ── Dropdown navigasi ── */}
            {menuOpen && (
              <Paper
                ref={menuRef}
                elevation={0}
                sx={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  left: 0,
                  minWidth: 240,
                  border: "1.5px solid #e5e7eb",
                  borderRadius: "12px",
                  boxShadow: "0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)",
                  zIndex: 1400,
                  overflow: "hidden",
                  py: "4px",
                  bgcolor: "#fff",
                }}
              >
                {MENU_ITEMS.map(({ view, label }) => {
                  const isActive = activeView === view;
                  return (
                    <ButtonBase
                      key={view}
                      disableRipple
                      onClick={() => goToView(view)}
                      sx={{
                        width: "100%",
                        px: 2,
                        py: "10px",
                        fontSize: 15,
                        fontWeight: isActive ? 600 : 500,
                        fontFamily: "inherit",
                        color: isActive ? "#111827" : "#374151",
                        justifyContent: "flex-start",
                        bgcolor: isActive ? "#f3f4f6" : "transparent",
                        transition: "background 0.12s",
                        "&:hover": { bgcolor: "#f3f4f6" },
                      }}
                    >
                      {t(label)}
                    </ButtonBase>
                  );
                })}
              </Paper>
            )}

            <Typography sx={{ fontWeight: 600, fontSize: 16, color: "#374151" }}>
              {getTitle()}
            </Typography>
          </Box>

          {/* ── Right: Language dropdown ── */}
          <Box sx={{ position: "relative" }}>
            <IconButton
              ref={langBtnRef}
              onClick={() => setLangOpen(v => !v)}
              sx={{
                border: `2px solid ${langOpen ? "#9ca3af" : "#e0e0e0"}`,
                borderRadius: "10px",
                width: 35,
                height: 35,
                transition: "border-color 0.14s ease, box-shadow 0.14s ease",
                bgcolor: langOpen ? "#f3f4f6" : "white",
                boxShadow: langOpen ? "0 0 0 3px rgba(124,58,237,0.08)" : "none",
                "&:hover": {
                  borderColor: "#9ca3af",
                  bgcolor: "#f9fafb",
                  boxShadow: "0 0 0 3px rgba(124,58,237,0.08)",
                },
              }}
            >
              <Language sx={{ fontSize: 19, color: "#4b5563" }} />
            </IconButton>

            {/* ── Dropdown bahasa ── */}
            {langOpen && (
              <Paper
                ref={langRef}
                elevation={0}
                sx={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  right: 0,
                  minWidth: 210,
                  border: "1.5px solid #e5e7eb",
                  borderRadius: "12px",
                  boxShadow: "0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)",
                  zIndex: 1400,
                  overflow: "hidden",
                  bgcolor: "#fff",
                }}
              >
                {/* Header */}
                <Box sx={{ px: 2, py: "10px", borderBottom: "1px solid #f3f4f6" }}>
                  <Typography sx={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "#9ca3af",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}>
                    {t("Pilih Bahasa")}
                  </Typography>
                </Box>

                {/* List */}
                <Box sx={{ py: "4px" }}>
                  {LANGUAGE_OPTIONS.map(({ code, label }) => {
                    const isActive = activeLang === code;
                    return (
                      <ButtonBase
                        key={code}
                        disableRipple
                        onClick={() => handleLangChange(code)}
                        sx={{
                          width: "100%",
                          px: 2,
                          py: "10px",
                          justifyContent: "space-between",
                          bgcolor: isActive ? "#f3f4f6" : "transparent",
                          transition: "background 0.12s",
                          "&:hover": { bgcolor: "#f3f4f6" },
                        }}
                      >
                        <Typography sx={{
                          fontSize: 14,
                          fontWeight: isActive ? 600 : 500,
                          color: isActive ? "#111827" : "#374151",
                          fontFamily: "inherit",
                        }}>
                          {label}
                        </Typography>
                        {isActive && <Check sx={{ fontSize: 16, color: "#6366f1" }} />}
                      </ButtonBase>
                    );
                  })}
                </Box>
              </Paper>
            )}
          </Box>

        </Box>
      </Box>

      {/* ── Content ── */}
      <Box sx={{ flex: 1, overflow: "hidden" }}>
        {renderContent()}
      </Box>
    </Box>
  );
};

export default BerthMonitoringView;