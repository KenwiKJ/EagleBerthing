import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import CancelIcon from '@mui/icons-material/Cancel'
import SaveIcon from '@mui/icons-material/Save'
import Checkbox from '@mui/material/Checkbox'
import {
  DataGrid,
  GridColDef,
  GridRowModesModel,
  GridRowModes,
  GridEventListener,
  GridRowModel,
  GridRowId,
} from '@mui/x-data-grid'
import { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

// ─── Types ────────────────────────────────────────────────────────────────────
type BerthRow = {
  id: number
  berthName: string
  section: string
  code: string
  startsFrom: number
  endsAt: number
  length: number
  minDepth: number
  maxDraft: number
}

const initialRows: BerthRow[] = [
  {
    id: 1,
    berthName: 'Berth 101',
    section: 'Section A1',
    code: 'B101',
    startsFrom: 0,
    endsAt: 200,
    length: 200,
    minDepth: 12.5,
    maxDraft: 11.8,
  },
  {
    id: 2,
    berthName: 'Berth 102',
    section: 'Section A1',
    code: 'B102',
    startsFrom: 200,
    endsAt: 350,
    length: 150,
    minDepth: 12.8,
    maxDraft: 12.0,
  },
  {
    id: 3,
    berthName: 'Berth 201',
    section: 'Section B2',
    code: 'B201',
    startsFrom: 0,
    endsAt: 420,
    length: 420,
    minDepth: 14.2,
    maxDraft: 13.5,
  },
]

interface BerthViewProps {
  terminal?: any
}

const BerthView: React.FC<BerthViewProps> = ({ terminal }) => {
  const { t } = useTranslation('common')
  const [rows, setRows] = useState<BerthRow[]>(initialRows)
  const [rowModesModel, setRowModesModel] = useState<GridRowModesModel>({})
  // ✅ Ganti GridRowSelectionModel → Set<GridRowId> biasa (tidak pakai API MUI)
  const [selectedIds, setSelectedIds] = useState<Set<GridRowId>>(new Set())
  const [isEditMode, setIsEditMode] = useState(false)

  const isInEditMode = Object.values(rowModesModel).some(
    (mode) => mode.mode === GridRowModes.Edit
  )

  const toggleSelectAll = useCallback(
    (checked: boolean) => {
      setSelectedIds(checked ? new Set(rows.map((r) => r.id)) : new Set())
    },
    [rows]
  )

  const toggleSelectRow = useCallback((id: GridRowId, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      checked ? next.add(id) : next.delete(id)
      return next
    })
  }, [])

  // Kolom checkbox manual — ditampilkan hanya saat isEditMode
  const checkboxColumn: GridColDef<BerthRow> = {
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
        onChange={(e) => toggleSelectAll(e.target.checked)}
      />
    ),
    renderCell: (params) => (
      <Checkbox
        size="small"
        checked={selectedIds.has(params.id)}
        onChange={(e) => toggleSelectRow(params.id, e.target.checked)}
      />
    ),
  }

  const baseColumns: GridColDef<BerthRow>[] = [
    { flex: 0.22, minWidth: 140, field: 'berthName', headerName: t('Berth Name'), editable: true },
    { flex: 0.18, minWidth: 120, field: 'section', headerName: t('Section'), editable: true },
    {
      flex: 0.12,
      minWidth: 100,
      field: 'code',
      headerName: t('Code'),
      editable: true,
      align: 'center',
      headerAlign: 'center',
    },
    {
      flex: 0.13,
      minWidth: 110,
      field: 'startsFrom',
      headerName: t('Starts from (m)'),
      type: 'number',
      editable: true,
      align: 'center',
      headerAlign: 'center',
    },
    {
      flex: 0.13,
      minWidth: 110,
      field: 'endsAt',
      headerName: t('Ends at (m)'),
      type: 'number',
      editable: true,
      align: 'center',
      headerAlign: 'center',
    },
    {
      flex: 0.13,
      minWidth: 110,
      field: 'length',
      headerName: t('Length (m)'),
      type: 'number',
      editable: true,
      align: 'center',
      headerAlign: 'center',
    },
    {
      flex: 0.15,
      minWidth: 140,
      field: 'minDepth',
      headerName: t('Min Depth Alongside (m)'),
      type: 'number',
      editable: true,
      align: 'center',
      headerAlign: 'center',
      valueFormatter: (value: number | null) => value?.toFixed(1) ?? '',
    },
    {
      flex: 0.15,
      minWidth: 140,
      field: 'maxDraft',
      headerName: t('Max Draft Alongside (m)'),
      type: 'number',
      editable: true,
      align: 'center',
      headerAlign: 'center',
      valueFormatter: (value: number | null) => value?.toFixed(1) ?? '',
    },
  ]

  // ✅ Sisipkan kolom checkbox di depan hanya saat edit mode aktif
  const columns = isEditMode ? [checkboxColumn, ...baseColumns] : baseColumns

  const handleRowDoubleClick: GridEventListener<'rowDoubleClick'> = (params) => {
    setRowModesModel((prev) => ({
      ...prev,
      [params.id]: { mode: GridRowModes.Edit },
    }))
  }

  const handleSaveAll = () => {
    setRowModesModel((prev) => {
      const newModel = { ...prev }
      Object.keys(newModel).forEach((id) => {
        newModel[id] = { mode: GridRowModes.View }
      })
      return newModel
    })
  }

  const handleCancelAll = () => {
    setRowModesModel((prev) => {
      const newModel = { ...prev }
      Object.keys(newModel).forEach((id) => {
        newModel[id] = { mode: GridRowModes.View, ignoreModifications: true }
      })
      return newModel
    })
  }

  const processRowUpdate = (newRow: GridRowModel<BerthRow>): BerthRow => {
    const updatedRow = { ...newRow } as BerthRow
    setRows((prev) => prev.map((row) => (row.id === newRow.id ? updatedRow : row)))
    return updatedRow
  }

  const columnGroupingModel = [
    {
      groupId: 'position',
      headerName: t('Position along Section'),
      children: [{ field: 'startsFrom' }, { field: 'endsAt' }, { field: 'length' }],
    },
    {
      groupId: 'depth',
      headerName: t('Depth & Draft'),
      children: [{ field: 'minDepth' }, { field: 'maxDraft' }],
    },
  ]

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', boxShadow: 3 }}>
      <CardHeader
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            {isInEditMode && (
              <Tooltip title={t('Simpan Semua Perubahan')}>
                <IconButton color="success" onClick={handleSaveAll}>
                  <SaveIcon />
                </IconButton>
              </Tooltip>
            )}

            {(isInEditMode || isEditMode) && (
              <Tooltip title={t('Batalkan')}>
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
              <Tooltip title={t('Aktifkan Mode Edit / Hapus')}>
                <IconButton color="primary" onClick={() => setIsEditMode(true)}>
                  <EditIcon />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title={t('Hapus Berth Terpilih')}>
              <IconButton
                color="error"
                disabled={selectedIds.size === 0}
                onClick={() => {
                  setRows((prev) => prev.filter((row) => !selectedIds.has(row.id)))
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
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: '#f8fafc',
              borderBottom: '2px solid #e0e0e0',
            },
            '& .MuiDataGrid-columnHeaderTitle': {
              fontWeight: 'bold',
              fontSize: '0.82rem',
              whiteSpace: 'normal',
              lineHeight: '1.4',
            },
            '& .MuiDataGrid-columnGroupHeader': {
              backgroundColor: '#e8f5e9',
              color: '#2e7d32',
              fontWeight: 'bold',
              fontSize: '0.9rem',
            },
            '& .MuiDataGrid-cell': { py: 1.5, fontSize: '0.875rem' },
            '& .MuiDataGrid-row:hover': { backgroundColor: '#f5f5f5' },
          }}
        />
      </Box>
    </Card>
  )
}

export default BerthView