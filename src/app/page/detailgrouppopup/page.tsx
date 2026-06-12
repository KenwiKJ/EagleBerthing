"use client"
import DetailGraphPopup from "@/pages/detailgrouppopup/DetailGroupPopUp"
import { Box } from "@mui/material"

export interface TimelineItemForPopup {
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

interface DetailGraphPopupPageProps {
  open: boolean;
  onClose: () => void;
  task?: TimelineItemForPopup | null;
  vesselName?: string;
  initialTab?: string;
}

export default function DetailGraphPopupPage({ open, onClose, task, vesselName, initialTab }: DetailGraphPopupPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <DetailGraphPopup
        open={open}
        onClose={onClose}
        task={task}
        vesselName={vesselName}
        initialTab={initialTab}
      />
    </Box>
  )
}