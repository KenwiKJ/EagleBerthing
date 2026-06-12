import BerthView from "@/pages/berthview/BerthViewTerminal"
import { Box } from "@mui/material"

interface TerminalData {
  portName: string;
  country: string;
  timeZone: string;
  portUnLocode: string;
  region: string;
  terminalId: string;
  terminalName: string;
  alias: string;
  maxLoa: number;
  maxAirDraft: number;
  minDepthApproach: number;
  maxDraftApproach: number;
  terminalColor: string;
  latitude: number;
  longitude: number;
}

interface BerthViewPageProps {
  terminal: TerminalData;
}

export default function BerthViewPage({ terminal }: BerthViewPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <BerthView terminal={terminal} />
    </Box>
  )
}