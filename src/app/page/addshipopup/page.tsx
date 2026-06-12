import AddShipPopUp from "@/pages/addshipopup/AddShipPopUp"
import { Box } from "@mui/material"

export interface TaskServiceData {
  serviceCode: string;
  serviceName: string;
  direction?: string;
  vesselType?: string;
  etbDate?: string;
  etbTime?: string;
  etdDate?: string;
  etdTime?: string;
  section?: string;
}

interface AddShipPopUpPageProps {
  open: boolean;
  onClose: () => void;
  taskData?: TaskServiceData | null;
}

export default function AddShipPopUpPage({ open, onClose, taskData }: AddShipPopUpPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <AddShipPopUp
        open={open}
        onClose={onClose}
        taskData={taskData}
      />
    </Box>
  )
}