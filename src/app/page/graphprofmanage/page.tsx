import GraphProfManageBerthTop from "@/pages/graphprofmanage/GraphProfManageBerthTop"
import GraphProfManageBerthRight from "@/pages/graphprofmanage/GraphProfManageBerthRight"
import GraphProfManageBerthLeft from "@/pages/graphprofmanage/GraphProfManageBerthLeft"
import GraphProfManageBerth from "@/pages/graphprofmanage/GraphProfManageBerth"
import { Box } from "@mui/material"

interface GraphProfManageBerthPageProps {
  viewMode: 'actuals' | 'proformas'
  position: 'Top' | 'Right' | 'Bottom' | 'Left'
}

export default function GraphProfManageBerthPage({ viewMode, position }: GraphProfManageBerthPageProps) {
  if (position === 'Top')   return <GraphProfManageBerthTop   viewMode={viewMode} />
  if (position === 'Right') return <GraphProfManageBerthRight viewMode={viewMode} />
  if (position === 'Left')  return <GraphProfManageBerthLeft  viewMode={viewMode} />
  return (
    <Box style={{ position: "relative" }}>
      <GraphProfManageBerth viewMode={viewMode} />
    </Box>
  )
}