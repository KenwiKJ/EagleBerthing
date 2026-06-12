import GraphCraneManageTop from "@/pages/graphcranemanage/GraphCraneManageTop"
import GraphCraneManageRight from "@/pages/graphcranemanage/GraphCraneManageRight"
import GraphCraneManageLeft from "@/pages/graphcranemanage/GraphCraneManageLeft"
import GraphCraneManage from "@/pages/graphcranemanage/GraphCraneManage"
import { Box } from "@mui/material"

interface GraphCraneManageBerthPageProps {
  viewMode: 'actuals' | 'proformas'
  position: 'Top' | 'Right' | 'Bottom' | 'Left'
}

export default function GraphCraneManageBerthPage({ viewMode, position }: GraphCraneManageBerthPageProps) {
  if (position === 'Top')   return <GraphCraneManageTop viewMode={viewMode} />
  if (position === 'Right') return <GraphCraneManageRight viewMode={viewMode} />
  if (position === 'Left')  return <GraphCraneManageLeft viewMode={viewMode} />
  return (
    <Box style={{ position: "relative" }}>
      <GraphCraneManage viewMode={viewMode} />
    </Box>
  )
}