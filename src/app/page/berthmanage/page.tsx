"use client"
import BerthManage from "@/pages/berthmanage/BerthManage"
import { Box } from "@mui/material"

interface BerthManagePageProps {
  onEnterAdmin: () => void
}

export default function BerthManagePage({ onEnterAdmin }: BerthManagePageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <BerthManage onEnterAdmin={onEnterAdmin} />
    </Box>
  )
}