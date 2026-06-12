import BerthAdmin from "@/pages/berthadmin/BerthAdmin"
import { Box } from "@mui/material"

interface BerthAdminPageProps {
  onExitAdmin: () => void
}

export default function BerthAdminPage({ onExitAdmin }: BerthAdminPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <BerthAdmin onExitAdmin={onExitAdmin} />
    </Box>
  )
}