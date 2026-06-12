import GraphProforma from "@/pages/graphproforma/GraphProforma"
import { Box } from "@mui/material"
import dayjs, { Dayjs } from "dayjs"

interface GraphProformaPageProps {
  selectedDate?: Dayjs;
  timeFilter?: "week" | "month" | "year";
}

export default function GraphProformaPage({ selectedDate = dayjs(), timeFilter = "week" }: GraphProformaPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <GraphProforma
        selectedDate={selectedDate}
        timeFilter={timeFilter}
      />
    </Box>
  )
}