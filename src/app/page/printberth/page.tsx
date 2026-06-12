import PrintBerthPopUp from "@/pages/printberth/PrintBerth";
import type { TimelineItem } from "@/pages/printberth/PrintBerth"; // ← import type
import { Box } from "@mui/material";

interface PrintBerthPageProps {
  open: boolean;
  onClose: () => void;
  tasks?: TimelineItem[];                               // ← tambah
  graphPosition?: "Top" | "Right" | "Bottom" | "Left"; // ← tambah
}

export default function PrintBerthPage({ open, onClose, tasks, graphPosition }: PrintBerthPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <PrintBerthPopUp
        open={open}
        onClose={onClose}
        tasks={tasks}
        graphPosition={graphPosition}
      />
    </Box>
  );
}