"use client"

import BerthMonitoringView from "@/pages/berthmonitoring/BerthMonitoring";
import { Box } from "@mui/material";

export default async function Home() {

  return (
    <Box style={{ position: "relative", minHeight: "100vh" }}>
      <BerthMonitoringView />
    </Box>
  );
}