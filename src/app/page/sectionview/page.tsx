import SectionView from "@/pages/sectionview/SectionViewTerminal"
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

interface SectionViewPageProps {
  terminal: TerminalData;
}

export default function SectionViewPage({ terminal }: SectionViewPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <SectionView terminal={terminal} />
    </Box>
  )
}