import VesselTooltipPopup from "@/pages/vesseltooltippopup/VesselTooltipPopUp"
import { Box } from "@mui/material"

interface TimelineItem {
  id: string;
  vesName: string;
  kdTo: string;
  reqStartTs: string;
  reqEndTs: string;
  status: string;
  portCode: string;
  vesselLength: number;
  startMeter: number;
  gangNumbers: number[];
  barPosition: "top" | "bottom";
  company?: string;
  companyCode?: string;
  serviceCode?: string;
  serviceName?: string;
  direction?: string;
  voyageIn?: string;
  voyageOut?: string;
  arrivalDraft?: number;
  departureDraft?: number;
  moves?: number;
  movesPlanned?: number;
  depth?: number;
  bmph?: number;
  bmphPlanned?: number;
  cmph?: number;
  craneLift?: number;
}

interface VesselTooltipPopupPageProps {
  visible: boolean;
  task: TimelineItem | null;
}

export default function VesselTooltipPopupPage({
  visible,
  task,
}: VesselTooltipPopupPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <VesselTooltipPopup
        visible={visible}
        task={task}
      />
    </Box>
  )
}