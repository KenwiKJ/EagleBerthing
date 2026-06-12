import AddHovicVisitPopUp from "@/pages/addhovicpopup/AddHovicPopUp"
import { Box } from "@mui/material"

interface AddHovicPopUpPageProps {
  open: boolean
  onClose: () => void
}

export default function AddHovicPopUpPage({ open, onClose }: AddHovicPopUpPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <AddHovicVisitPopUp open={open} onClose={onClose} />
    </Box>
  )
}