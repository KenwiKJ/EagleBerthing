import GraphManageBerthTop from "@/pages/graphmanageberth/GraphManageBerthTop"
import GraphManageBerthRight from "@/pages/graphmanageberth/GraphManageBerthRight"
import GraphManageBerthLeft from "@/pages/graphmanageberth/GraphManageBerthLeft"
import GraphManageBerth from "@/pages/graphmanageberth/GraphManageBerth"
import { Box } from "@mui/material"
import { TaskDisplayConfig, DEFAULT_TASK_DISPLAY_CONFIG } from "@/pages/filtertask/FilterTask"

interface GraphManageBerthPageProps {
  viewMode: 'actuals' | 'proformas'
  position: 'Top' | 'Right' | 'Bottom' | 'Left'
  displayConfig?: TaskDisplayConfig
}

export default function GraphManageBerthPage({ viewMode, position, displayConfig = DEFAULT_TASK_DISPLAY_CONFIG }: GraphManageBerthPageProps) {
  if (position === 'Top')   return <GraphManageBerthTop   viewMode={viewMode} displayConfig={displayConfig} />
  if (position === 'Right') return <GraphManageBerthRight viewMode={viewMode} displayConfig={displayConfig} />
  if (position === 'Left')  return <GraphManageBerthLeft  viewMode={viewMode} displayConfig={displayConfig} />
  return (
    <Box style={{ position: "relative" }}>
      <GraphManageBerth viewMode={viewMode} displayConfig={displayConfig} />
    </Box>
  )
}