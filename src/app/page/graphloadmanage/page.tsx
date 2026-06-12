import GraphLoadManageTop from "@/pages/graphloadmanage/GraphLoadManageTop"
import GraphLoadManageRight from "@/pages/graphloadmanage/GraphLoadManageRight"
import GraphLoadManageLeft from "@/pages/graphloadmanage/GraphLoadManageLeft"
import GraphLoadManage from "@/pages/graphloadmanage/GraphLoadManage"
import { Box } from "@mui/material"

interface GraphLoadManageBerthPageProps {
  viewMode: 'actuals' | 'proformas'
  position: 'Top' | 'Right' | 'Bottom' | 'Left'
}

export default function GraphLoadManageBerthPage({ viewMode, position }: GraphLoadManageBerthPageProps) {
  if (position === 'Top')   return <GraphLoadManageTop viewMode={viewMode} />
  if (position === 'Right') return <GraphLoadManageRight viewMode={viewMode} />
  if (position === 'Left')  return <GraphLoadManageLeft viewMode={viewMode} />
  return (
    <Box style={{ position: "relative" }}>
      <GraphLoadManage viewMode={viewMode} />
    </Box>
  )
}