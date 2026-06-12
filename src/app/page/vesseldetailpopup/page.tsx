import VesselDetailPopup from "@/pages/vesseldetailpopup/VesselDetailPopUp"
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

interface VesselDetailPopupPageProps {
  visible: boolean;
  x: number;
  y: number;
  task: TimelineItem | null;
  onClose: (e: React.MouseEvent) => void;
  getStatusColor: (status: string) => string;
  getDayAbbreviation: (date: Date) => string;
  onAddStop?: (task: TimelineItem) => void;
  onCancelStop?: (task: TimelineItem) => void;
  isUnallocated?: boolean;
}

export default function VesselDetailPopupPage({
  visible,
  x,
  y,
  task,
  onClose,
  getStatusColor,
  getDayAbbreviation,
  onAddStop,
  onCancelStop,
  isUnallocated,
}: VesselDetailPopupPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <VesselDetailPopup
        visible={visible}
        x={x}
        y={y}
        task={task}
        onClose={onClose}
        getStatusColor={getStatusColor}
        getDayAbbreviation={getDayAbbreviation}
        onAddStop={onAddStop}
        onCancelStop={onCancelStop}
        isUnallocated={isUnallocated}
      />
    </Box>
  )
}