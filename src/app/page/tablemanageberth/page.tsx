import TableManageBerth from "@/pages/tablemanageberth/TableManageBerth"
import { Box } from "@mui/material"

// Tambah props interface
interface TableManageBerthPageProps {
  viewMode: 'actuals' | 'proformas'
}

// Hapus async, tambah props
export default function TableManageBerthPage({ viewMode }: TableManageBerthPageProps) {
  return (
    <Box style={{ position: "relative" }}>
      <TableManageBerth viewMode={viewMode} />
    </Box>
  )
}