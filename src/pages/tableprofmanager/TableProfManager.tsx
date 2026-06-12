import { useState } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import {
  DataGrid,
  GridColDef,
  GridRowSelectionModel,
  GridRowModesModel,
  GridRowModes,
  GridRowModel,
  GridEventListener,
  GridRowId,
} from '@mui/x-data-grid'
import AddProformaPage from '@/app/page/addproforma/page'

// ─── Design tokens (sama persis dengan TableManageBerth) ──────────────────────
const H           = 40
const RADIUS      = '9px'
const TRANS       = 'background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease'
const PURPLE      = '#7c3aed'
const PURPLE_DARK = '#6d28d9'

// ─── Icon button sx (sama persis dengan TableManageBerth) ─────────────────────
const iconBtnSx = {
  width: H,
  height: H,
  border: '2px solid #e0e0e0',
  borderRadius: RADIUS,
  bgcolor: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#4b5563',
  flexShrink: 0,
  transition: TRANS,
  '&:hover': {
    borderColor: '#9ca3af',
    bgcolor: '#f9fafb',
    boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
  },
} as const

const iconBtnColorSx = (color: string, hoverBg: string) => ({
  ...iconBtnSx,
  color,
  '&:hover': { borderColor: color, bgcolor: hoverBg },
  '&[disabled]': { opacity: 0.38, pointerEvents: 'none' },
} as const)

// ─── Inline SVG Icons (sama persis dengan TableManageBerth) ──────────────────
const SaveIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
)

const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="15" y1="9" x2="9" y2="15" />
    <line x1="9" y1="9" x2="15" y2="15" />
  </svg>
)

// ─── Helper: ambil array GridRowId dari GridRowSelectionModel (v8) ─────────────
const getSelectedIds = (model: GridRowSelectionModel): GridRowId[] => {
  if (Array.isArray(model)) return model as GridRowId[]
  const m = model as { type: string; ids: Set<GridRowId> }
  if (m?.ids instanceof Set) return Array.from(m.ids)
  return []
}

// ─── Type ─────────────────────────────────────────────────────────────────────
type ProfRow = {
  id: number
  serviceCode: string
  serviceName: string
  serviceDirection: string
  operator: string
  etb: string
  etd: string
  berthTime: string
  totalMoves: number
  cmph: number
  ci: number
  bmph: number
  validFrom: string
  validTo: string
}

// ─── Initial Rows (dummy) ─────────────────────────────────────────────────────
const initialRows: ProfRow[] = [
  {
    id: 1,
    serviceCode: 'PF001',
    serviceName: 'Proforma Service A',
    serviceDirection: 'Eastbound',
    operator: 'Operator A',
    etb: '2025-11-10T09:00',
    etd: '2025-11-11T20:00',
    berthTime: '35:00',
    totalMoves: 2800,
    cmph: 28.5,
    ci: 92,
    bmph: 38.5,
    validFrom: '2025-01-01',
    validTo: '2025-12-31',
  },
  {
    id: 2,
    serviceCode: 'PF002',
    serviceName: 'Proforma Service B',
    serviceDirection: 'Westbound',
    operator: 'Operator B',
    etb: '2025-11-12T08:00',
    etd: '2025-11-13T22:00',
    berthTime: '38:00',
    totalMoves: 3100,
    cmph: 31.0,
    ci: 89,
    bmph: 41.0,
    validFrom: '2025-01-01',
    validTo: '2025-12-31',
  },
]

// ─── Columns ──────────────────────────────────────────────────────────────────
const columns: GridColDef<ProfRow>[] = [
  { flex: 0.07, minWidth: 80,  field: 'serviceCode',      headerName: 'Service Code', editable: true },
  { flex: 0.14, minWidth: 130, field: 'serviceName',      headerName: 'Service Name', editable: true },
  { flex: 0.10, minWidth: 100, field: 'serviceDirection', headerName: 'Direction',    editable: true },
  { flex: 0.09, minWidth: 90,  field: 'operator',         headerName: 'Operator',     editable: true },
  {
    flex: 0.10, minWidth: 100, field: 'etb', headerName: 'ETB', type: 'dateTime', editable: true,
    valueGetter: (value: string | null) => value ? new Date(value) : null,
    valueFormatter: (value: Date | null) =>
      value ? value.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '',
  },
  {
    flex: 0.10, minWidth: 100, field: 'etd', headerName: 'ETD', type: 'dateTime', editable: true,
    valueGetter: (value: string | null) => value ? new Date(value) : null,
    valueFormatter: (value: Date | null) =>
      value ? value.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '',
  },
  { flex: 0.07, minWidth: 90,  field: 'berthTime',   headerName: 'Berth Time (hh:mm)', editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.07, minWidth: 75,  field: 'totalMoves',  headerName: 'Total Moves',  type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  {
    flex: 0.06, minWidth: 65, field: 'cmph', headerName: 'CMPH', type: 'number', editable: true, align: 'center', headerAlign: 'center',
    valueFormatter: (value: number | null) => value != null ? Number(value).toFixed(1) : '',
  },
  { flex: 0.05, minWidth: 55,  field: 'ci',   headerName: 'CI',   type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  {
    flex: 0.06, minWidth: 65, field: 'bmph', headerName: 'BMPH', type: 'number', editable: true, align: 'center', headerAlign: 'center',
    valueFormatter: (value: number | null) => value != null ? Number(value).toFixed(1) : '',
  },
  {
    flex: 0.09, minWidth: 95, field: 'validFrom', headerName: 'Valid From', type: 'date', editable: true,
    valueGetter: (value: string | null) => value ? new Date(value) : null,
    valueFormatter: (value: Date | null) =>
      value ? value.toLocaleDateString('id-ID', { dateStyle: 'short' }) : '',
  },
  {
    flex: 0.09, minWidth: 95, field: 'validTo', headerName: 'Valid To', type: 'date', editable: true,
    valueGetter: (value: string | null) => value ? new Date(value) : null,
    valueFormatter: (value: Date | null) =>
      value ? value.toLocaleDateString('id-ID', { dateStyle: 'short' }) : '',
  },
]

// ─── Column Grouping ──────────────────────────────────────────────────────────
const columnGroupingModel = [
  { groupId: 'Service',  children: [{ field: 'serviceCode' }, { field: 'serviceName' }, { field: 'serviceDirection' }, { field: 'operator' }] },
  { groupId: 'Schedule', children: [{ field: 'etb' }, { field: 'etd' }, { field: 'berthTime' }] },
  { groupId: 'Performance', children: [{ field: 'totalMoves' }, { field: 'cmph' }, { field: 'ci' }, { field: 'bmph' }] },
  { groupId: 'Validity', children: [{ field: 'validFrom' }, { field: 'validTo' }] },
]

// ─── TableProfManager ─────────────────────────────────────────────────────────
const TableProfManager = () => {
  const [rows, setRows]                     = useState<ProfRow[]>(initialRows)
  const [rowModesModel, setRowModesModel]   = useState<GridRowModesModel>({})
  const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>(
    { type: 'include', ids: new Set<GridRowId>() }
  )
  const [isEditMode, setIsEditMode]         = useState(false)
  const [openAddProforma, setOpenAddProforma] = useState(false)

  const emptySelection: GridRowSelectionModel = { type: 'include', ids: new Set<GridRowId>() }

  const selectedIds   = getSelectedIds(selectionModel)
  const selectedCount = selectedIds.length

  const isInEditMode = Object.values(rowModesModel).some(
    item => item.mode === GridRowModes.Edit
  )

  // ── Enable Edit Mode ───────────────────────────────────────────────────────
  const handleEnableEditMode = () => {
    setIsEditMode(true)
    setSelectionModel(emptySelection)
  }

  // ── Cancel & Exit Edit Mode ────────────────────────────────────────────────
  const handleCancelEditMode = () => {
    setRowModesModel(prev => {
      const next = { ...prev }
      Object.keys(next).forEach(id => {
        next[id] = { mode: GridRowModes.View, ignoreModifications: true }
      })
      return next
    })
    setIsEditMode(false)
    setSelectionModel(emptySelection)
  }

  // ── Save All Inline Edits ──────────────────────────────────────────────────
  const handleSaveAll = () => {
    setRowModesModel(prev => {
      const next = { ...prev }
      Object.keys(next).forEach(id => { next[id] = { mode: GridRowModes.View } })
      return next
    })
  }

  // ── Double-click to edit row ───────────────────────────────────────────────
  const handleRowDoubleClick: GridEventListener<'rowDoubleClick'> = (params) => {
    if (!isEditMode) return
    setRowModesModel(prev => ({ ...prev, [params.id]: { mode: GridRowModes.Edit } }))
  }

  // ── Delete Selected Rows ───────────────────────────────────────────────────
  const handleDelete = () => {
    if (selectedCount === 0) return
    const selectedSet = new Set<GridRowId>(selectedIds)
    setRows(prev => prev.filter(row => !selectedSet.has(row.id)))
    setSelectionModel(emptySelection)
  }

  const processRowUpdate = (newRow: GridRowModel<ProfRow>): ProfRow => {
    const updatedRow = { ...newRow } as ProfRow
    setRows(prev => prev.map(row => (row.id === newRow.id ? updatedRow : row)))
    return updatedRow
  }

  return (
    <Card sx={{
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 0,
      boxShadow: 'none',
      border: 'none',
    }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <Box sx={{
        bgcolor: 'white',
        borderBottom: '1.5px solid #e5e7eb',
        px: 2.5,
        py: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        flexShrink: 0,
      }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600, color: '#111827', letterSpacing: '0.01em' }}>
          Manage Proforma
        </Typography>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>

          {/* Simpan Perubahan — muncul saat ada baris sedang di-edit inline */}
          {isInEditMode && (
            <Tooltip title="Simpan Perubahan">
              <ButtonBase disableRipple onClick={handleSaveAll}
                sx={iconBtnColorSx('#16a34a', '#f0fdf4')}>
                <SaveIcon />
              </ButtonBase>
            </Tooltip>
          )}

          {/* Tambah Proforma — muncul saat belum dalam edit mode */}
          {!isEditMode && !isInEditMode && (
            <Tooltip title="Tambah Proforma">
              <ButtonBase disableRipple onClick={() => setOpenAddProforma(true)}
                sx={iconBtnColorSx(PURPLE, '#f5f3ff')}>
                <AddIcon sx={{ fontSize: 16 }} />
              </ButtonBase>
            </Tooltip>
          )}

          {/* Aktifkan Mode Edit — muncul saat belum dalam edit mode */}
          {!isEditMode && (
            <Tooltip title="Aktifkan Mode Edit / Hapus">
              <ButtonBase disableRipple onClick={handleEnableEditMode}
                sx={iconBtnColorSx(PURPLE, '#f5f3ff')}>
                <EditIcon sx={{ fontSize: 16 }} />
              </ButtonBase>
            </Tooltip>
          )}

          {/* Hapus Baris Terpilih — muncul saat edit mode aktif */}
          {isEditMode && (
            <Tooltip title={
              selectedCount === 0
                ? 'Pilih baris untuk dihapus'
                : `Hapus ${selectedCount} baris`
            }>
              <span>
                <ButtonBase
                  disableRipple
                  disabled={selectedCount === 0}
                  onClick={handleDelete}
                  sx={iconBtnColorSx('#dc2626', '#fef2f2')}
                >
                  <DeleteIcon sx={{ fontSize: 16 }} />
                </ButtonBase>
              </span>
            </Tooltip>
          )}

          {/* Batalkan Edit — muncul saat edit mode atau inline edit aktif */}
          {(isEditMode || isInEditMode) && (
            <Tooltip title="Batalkan Edit">
              <ButtonBase disableRipple onClick={handleCancelEditMode}
                sx={iconBtnColorSx('#d97706', '#fffbeb')}>
                <XIcon />
              </ButtonBase>
            </Tooltip>
          )}

        </Box>
      </Box>

      {/* ── DataGrid ─────────────────────────────────────────────────────────── */}
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGrid
          rows={rows}
          columns={columns}
          columnGroupingModel={columnGroupingModel}
          editMode="row"
          rowModesModel={rowModesModel}
          onRowModesModelChange={setRowModesModel}
          processRowUpdate={processRowUpdate}
          onRowDoubleClick={handleRowDoubleClick}

          checkboxSelection={isEditMode}
          rowSelectionModel={selectionModel}
          onRowSelectionModelChange={(newModel) => setSelectionModel(newModel)}
          disableRowSelectionOnClick

          pageSizeOptions={[10, 25, 50]}

          sx={{
            border: 'none',
            '& .MuiCheckbox-root.Mui-checked':               { color: PURPLE_DARK },
            '& .MuiCheckbox-root.MuiCheckbox-indeterminate': { color: PURPLE_DARK },
            '& .MuiDataGrid-columnHeaders': { minHeight: '96px !important' },
            '& .MuiDataGrid-columnGroupHeader': {
              bgcolor: PURPLE_DARK,
              color: 'white',
              fontWeight: 'bold',
            },
            '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 'bold', fontSize: '0.75rem' },
            '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' },
            '& .MuiDataGrid-row.Mui-selected': {
              bgcolor: '#f5f3ff',
              '&:hover': { bgcolor: '#ede9fe' },
            },
            '& .MuiDataGrid-row:hover': { bgcolor: '#faf5ff' },
            '& .MuiDataGrid-cell--editing': { bgcolor: '#f5f3ff' },
          }}
        />
      </Box>

      {/* ── AddProforma Popup ── */}
      <AddProformaPage
        open={openAddProforma}
        onClose={() => setOpenAddProforma(false)}
      />
    </Card>
  )
}

export default TableProfManager