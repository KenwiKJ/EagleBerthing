import ProfileView from "@/pages/profileviewterminal/ProfileViewTerminal"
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

interface ProfileViewProps {
  terminal: TerminalData;
}

export default function ProfileViewPage({ terminal }: ProfileViewProps) {
  return (
    <Box style={{ position: "relative" }}>
      <ProfileView terminal={terminal} />
    </Box>
  )
}