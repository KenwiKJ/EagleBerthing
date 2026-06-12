import AddProforma from "@/pages/addproforma/AddProforma"
import { Box } from "@mui/material"

interface AddProformaPageProps {
  open: boolean
  onClose: () => void
}

export default function AddProformaPage({ open, onClose }: AddProformaPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <AddProforma open={open} onClose={onClose}/>
    </Box>
  )
}