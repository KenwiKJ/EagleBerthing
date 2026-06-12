// SectionView.tsx
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Checkbox from '@mui/material/Checkbox'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import CancelIcon from '@mui/icons-material/Cancel'
import SaveIcon from '@mui/icons-material/Save'
import {
  DataGrid,
  GridColDef,
  GridRowModesModel,
  GridRowModes,
  GridRowId,
  GridRowModel,
  GridEventListener
} from '@mui/x-data-grid'
import { useState, useCallback } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────
type SectionRow = {
  id: number
  sectionName: string
  length: number
  bollards: number
  startLat: number
  startLng: number
  endLat: number
  endLng: number
}

const initialRows: SectionRow[] = [
  {
    id: 1,
    sectionName: 'Section A1',
    length: 350,
    bollards: 12,
    startLat: -6.123456,
    startLng: 106.845678,
    endLat: -6.124567,
    endLng: 106.846789
  },
  {
    id: 2,
    sectionName: 'Section B2',
    length: 420,
    bollards: 15,
    startLat: -6.125678,
    startLng: 106.847890,
    endLat: -6.126789,
    endLng: 106.849012
  },
  {
    id: 3,
    sectionName: 'Section C Very Long Name Example',
    length: 280,
    bollards: 10,
    startLat: -6.127890,
    startLng: 106.850123,
    endLat: -6.128901,
    endLng: 106.851234
  }
]

const baseColumns: GridColDef<SectionRow>[] = [
  {
    flex: 0.25,
    minWidth: 160,
    field: 'sectionName',
    headerName: 'Section Name',
    editable: true
  },
  {
    flex: 0.15,
    minWidth: 110,
    field: 'length',
    headerName: 'Length (m)',
    type: 'number',
    editable: true,
    align: 'center',
    headerAlign: 'center'
  },
  {
    flex: 0.18,
    minWidth: 140,
    field: 'bollards',
    headerName: 'Number of Bollards',
    type: 'number',
    editable: true,
    align: 'center',
    headerAlign: 'center',
    renderHeader: () => (
      <div style={{ whiteSpace: 'normal', lineHeight: '1.3', textAlign: 'center', padding: '4px 0' }}>
        <strong>Number of</strong>
        <br />
        <strong>Bollards</strong>
      </div>
    )
  },
  {
    flex: 0.16,
    minWidth: 130,
    field: 'startLat',
    headerName: 'Latitude',
    type: 'number',
    editable: true,
    align: 'center',
    headerAlign: 'center',
    valueFormatter: (value: number | null) => value?.toFixed(6) ?? ''
  },
  {
    flex: 0.16,
    minWidth: 130,
    field: 'startLng',
    headerName: 'Longitude',
    type: 'number',
    editable: true,
    align: 'center',
    headerAlign: 'center',
    valueFormatter: (value: number | null) => value?.toFixed(6) ?? ''
  },
  {
    flex: 0.16,
    minWidth: 130,
    field: 'endLat',
    headerName: 'Latitude',
    type: 'number',
    editable: true,
    align: 'center',
    headerAlign: 'center',
    valueFormatter: (value: number | null) => value?.toFixed(6) ?? ''
  },
  {
    flex: 0.16,
    minWidth: 130,
    field: 'endLng',
    headerName: 'Longitude',
    type: 'number',
    editable: true,
    align: 'center',
    headerAlign: 'center',
    valueFormatter: (value: number | null) => value?.toFixed(6) ?? ''
  }
]

const columnGroupingModel = [
  {
    groupId: 'sectionInfo',
    headerName: '',
    children: [{ field: 'sectionName' }, { field: 'length' }, { field: 'bollards' }]
  },
  {
    groupId: 'startCoord',
    headerName: 'Start Coordinate',
    children: [{ field: 'startLat' }, { field: 'startLng' }]
  },
  {
    groupId: 'endCoord',
    headerName: 'End Coordinate',
    children: [{ field: 'endLat' }, { field: 'endLng' }]
  }
]

interface SectionViewProps {
  terminal?: any
}

const SectionView: React.FC<SectionViewProps> = ({ terminal }) => {
  const [rows, setRows] = useState<SectionRow[]>(initialRows)
  const [rowModesModel, setRowModesModel] = useState<GridRowModesModel>({})
  // ✅ Ganti GridRowSelectionModel → Set<GridRowId> biasa
  const [selectedIds, setSelectedIds] = useState<Set<GridRowId>>(new Set())
  const [isEditMode, setIsEditMode] = useState(false)

  const isInEditMode = Object.values(rowModesModel).some(mode => mode.mode === GridRowModes.Edit)

  const toggleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedIds(checked ? new Set(rows.map(r => r.id)) : new Set())
    },
    [rows]
  )

  const toggleSelectRow = useCallback((id: GridRowId, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      checked ? next.add(id) : next.delete(id)
      return next
    })
  }, [])

  // ✅ Kolom checkbox manual
  const checkboxColumn: GridColDef<SectionRow> = {
    field: '__check__',
    width: 50,
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    headerName: '',
    renderHeader: () => (
      <Checkbox
        size="small"
        checked={selectedIds.size === rows.length && rows.length > 0}
        indeterminate={selectedIds.size > 0 && selectedIds.size < rows.length}
        onChange={e => toggleSelectAll(e.target.checked)}
      />
    ),
    renderCell: params => (
      <Checkbox
        size="small"
        checked={selectedIds.has(params.id)}
        onChange={e => toggleSelectRow(params.id, e.target.checked)}
      />
    )
  }

  // ✅ Sisipkan checkbox hanya saat edit mode aktif
  const columns = isEditMode ? [checkboxColumn, ...baseColumns] : baseColumns

  const handleRowDoubleClick: GridEventListener<'rowDoubleClick'> = params => {
    setRowModesModel(prev => ({
      ...prev,
      [params.id]: { mode: GridRowModes.Edit }
    }))
  }

  const handleSaveAll = () => {
    setRowModesModel(prev => {
      const newModel = { ...prev }
      Object.keys(newModel).forEach(id => {
        newModel[id] = { mode: GridRowModes.View }
      })
      return newModel
    })
  }

  const handleCancelAll = () => {
    setRowModesModel(prev => {
      const newModel = { ...prev }
      Object.keys(newModel).forEach(id => {
        newModel[id] = { mode: GridRowModes.View, ignoreModifications: true }
      })
      return newModel
    })
  }

  const processRowUpdate = (newRow: GridRowModel<SectionRow>): SectionRow => {
    const updatedRow = { ...newRow } as SectionRow
    setRows(prev => prev.map(row => (row.id === newRow.id ? updatedRow : row)))
    return updatedRow
  }

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', boxShadow: 3 }}>
      <CardHeader
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            {isInEditMode && (
              <Tooltip title="Simpan Semua Perubahan">
                <IconButton color="success" onClick={handleSaveAll}>
                  <SaveIcon />
                </IconButton>
              </Tooltip>
            )}

            {(isInEditMode || isEditMode) && (
              <Tooltip title="Batalkan">
                <IconButton
                  color="warning"
                  onClick={() => {
                    handleCancelAll()
                    setIsEditMode(false)
                    setSelectedIds(new Set())
                  }}
                >
                  <CancelIcon />
                </IconButton>
              </Tooltip>
            )}

            {!isEditMode && !isInEditMode && (
              <Tooltip title="Aktifkan Mode Edit / Hapus">
                <IconButton color="primary" onClick={() => setIsEditMode(true)}>
                  <EditIcon />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title="Hapus Section Terpilih">
              <IconButton
                color="error"
                disabled={selectedIds.size === 0}
                onClick={() => {
                  setRows(prev => prev.filter(row => !selectedIds.has(row.id)))
                  setSelectedIds(new Set())
                  setIsEditMode(false)
                }}
              >
                <DeleteIcon />
              </IconButton>
            </Tooltip>
          </Box>
        }
      />

      <Box sx={{ flex: 1, minHeight: 0, p: 2, pt: 0 }}>
        <DataGrid
          rows={rows}
          columns={columns}
          editMode="row"
          rowModesModel={rowModesModel}
          onRowModesModelChange={setRowModesModel}
          processRowUpdate={processRowUpdate}
          onRowDoubleClick={handleRowDoubleClick}
          // ✅ Tidak pakai checkboxSelection & rowSelectionModel bawaan MUI
          disableRowSelectionOnClick
          pageSizeOptions={[5, 10, 25, 50]}
          columnGroupingModel={columnGroupingModel}
          sx={{
            height: '100%',
            minHeight: 400,
            border: 'none',
            '& .MuiDataGrid-withBorderColor': { borderColor: '#e0e0e0' },
            '& .MuiDataGrid-columnHeaders': { backgroundColor: '#f8fafc', borderBottom: '2px solid #e0e0e0' },
            '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 'bold', fontSize: '0.82rem', whiteSpace: 'normal', lineHeight: '1.4', textAlign: 'center' },
            '& .MuiDataGrid-columnGroupHeader': { backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 'bold', fontSize: '0.9rem', textAlign: 'center' },
            '& .MuiDataGrid-cell': { py: 1.5, fontSize: '0.875rem' },
            '& .MuiDataGrid-row:hover': { backgroundColor: '#f5f5f5' }
          }}
        />
      </Box>
    </Card>
  )
}

export default SectionView