import GraphProfManager from "@/pages/graphprofmanager/GraphProfManager"
import GraphProfManagerTop from "@/pages/graphprofmanager/GraphProfManagerTop"
import GraphProfManagerRight from "@/pages/graphprofmanager/GraphProfManagerRight"
import GraphProfManagerLeft from "@/pages/graphprofmanager/GraphProfManagerLeft"
import { Box } from "@mui/material"
import { Dayjs } from "dayjs"

type TimeFilterValue = "week" | "month" | "year"
type RotationValue = "Top" | "Right" | "Bottom" | "Left"

interface GraphProfManagerPageProps {
  position: RotationValue
  timeFilter: TimeFilterValue
  rangeStart: Dayjs
  rangeEnd: Dayjs
  selectedDate: Dayjs
}

export default function GraphProfManagerPage({
  position,
  timeFilter,
  rangeStart,
  rangeEnd,
  selectedDate,
}: GraphProfManagerPageProps) {
  const props = { timeFilter, rangeStart, rangeEnd, selectedDate }

  if (position === "Top")   return <GraphProfManagerTop   {...props} />
  if (position === "Right") return <GraphProfManagerRight {...props} />
  if (position === "Left")  return <GraphProfManagerLeft  {...props} />
  return (
    <Box style={{ position: "relative" }}>
      <GraphProfManager {...props} />
    </Box>
  )
}