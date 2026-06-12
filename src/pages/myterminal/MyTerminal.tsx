"use client"

import React from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Tooltip from '@mui/material/Tooltip'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import EditNoteIcon from '@mui/icons-material/EditNote'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import Paper from '@mui/material/Paper'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import {
  DataGrid,
  GridColDef,
  GridRowModesModel,
  GridRowModes,
  GridRowModel,
  GridEventListener,
  GridRowId,
  GridRowSelectionModel,
  useGridApiRef,
} from '@mui/x-data-grid'
import { HexColorPicker } from 'react-colorful'
import { Portal } from '@mui/material'
import ProfileViewPage from '@/app/page/profileviewterminal/page'
import SectionViewPage from '@/app/page/sectionview/page'
import BerthViewPage from '@/app/page/berthview/page'

// ─── Design tokens ────────────────────────────────────────────────────────────
const H           = 40
const RADIUS      = '9px'
const BTN_RADIUS  = '7px'
const TRANS       = 'background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease'
const PURPLE      = '#7c3aed'
const PURPLE_DARK = '#6d28d9'
const FONT_SIZE   = 13
const FONT_W      = 500

// ─── Icon button sx ───────────────────────────────────────────────────────────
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

// ─── Type ─────────────────────────────────────────────────────────────────────
type TerminalRow = {
  id: number
  portName: string
  country: string
  timeZone: string
  portUnLocode: string
  region: string
  terminalId: string
  terminalName: string
  alias: string
  maxLoa: number
  maxAirDraft: number
  minDepthApproach: number
  maxDraftApproach: number
  terminalColor: string
  latitude: number
  longitude: number
}

const initialRows: TerminalRow[] = [
  {
    id: 1,
    portName: 'Tanjung Priok',
    country: 'Indonesia',
    timeZone: 'Asia/Jakarta',
    portUnLocode: 'IDTPP',
    region: 'Southeast Asia',
    terminalId: 'TPK01',
    terminalName: 'Jakarta International Container Terminal',
    alias: 'JICT',
    maxLoa: 400,
    maxAirDraft: 52,
    minDepthApproach: 14,
    maxDraftApproach: 16,
    terminalColor: '#e91e63',
    latitude: -6.1056,
    longitude: 106.8794,
  },
  {
    id: 2,
    portName: 'Singapore',
    country: 'Singapore',
    timeZone: 'Asia/Singapore',
    portUnLocode: 'SGSIN',
    region: 'Southeast Asia',
    terminalId: 'PSA01',
    terminalName: 'PSA Singapore Terminal',
    alias: 'PSA',
    maxLoa: 400,
    maxAirDraft: 55,
    minDepthApproach: 18,
    maxDraftApproach: 18.5,
    terminalColor: '#4caf50',
    latitude: 1.2646,
    longitude: 103.8441,
  },
  {
    id: 3,
    portName: 'Port Klang',
    country: 'Malaysia',
    timeZone: 'Asia/Kuala_Lumpur',
    portUnLocode: 'MYPKG',
    region: 'Southeast Asia',
    terminalId: 'WPKL',
    terminalName: 'Westports Malaysia',
    alias: 'Westport',
    maxLoa: 400,
    maxAirDraft: 52,
    minDepthApproach: 16.5,
    maxDraftApproach: 18,
    terminalColor: '#ff9800',
    latitude: 2.9996,
    longitude: 101.3927,
  },
]

// ─── Helper: Get selected row IDs ─────────────────────────────────────────────
const getSelectedIds = (model: GridRowSelectionModel): GridRowId[] => {
  if (Array.isArray(model)) return model as GridRowId[]
  const m = model as { type: string; ids: Set<GridRowId> }
  if (m?.ids instanceof Set) return Array.from(m.ids)
  return []
}

// ─── ColorPickerPopup ─────────────────────────────────────────────────────────
type ColorPickerPopupProps = {
  open: boolean
  color: string
  onChange: (color: string) => void
  onClose: () => void
  anchorEl?: HTMLElement | null
}

const ColorPickerPopup: React.FC<ColorPickerPopupProps> = ({
  open, color, onChange, onClose, anchorEl,
}) => {
  if (!open || !anchorEl) return null
  const anchorRect = anchorEl.getBoundingClientRect()
  return (
    <Portal container={document.fullscreenElement || document.body}>
      <ClickAwayListener onClickAway={onClose}>
        <Paper
          elevation={0}
          sx={{
            position: 'fixed',
            top: anchorRect.bottom + 8,
            left: anchorRect.left,
            zIndex: 1301,
            p: 1,
            borderRadius: RADIUS,
            border: '1.5px solid #e5e7eb',
            boxShadow: '0 8px 28px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)',
            bgcolor: '#fff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Box sx={{
            '& .react-colorful': { width: 180, height: 180 },
            '& .react-colorful__saturation': { borderRadius: '6px 6px 0 0' },
            '& .react-colorful__hue': { height: 12, borderRadius: '0 0 6px 6px' },
            '& .react-colorful__hue-pointer, & .react-colorful__saturation-pointer': {
              width: 14, height: 14, borderRadius: '50%',
              border: '2px solid white', boxShadow: '0 0 0 2px rgba(0,0,0,0.3)',
            },
          }}>
            <HexColorPicker color={color} onChange={onChange} />
          </Box>
          <Typography variant="caption" sx={{ mt: 1, fontWeight: FONT_W, color: 'text.secondary', userSelect: 'none' }}>
            Pick color
          </Typography>
        </Paper>
      </ClickAwayListener>
    </Portal>
  )
}

// ─── Base columns ─────────────────────────────────────────────────────────────
const baseColumns: GridColDef<TerminalRow>[] = [
  { field: 'portName',         headerName: 'Port Name',         flex: 1,    minWidth: 160, editable: true },
  { field: 'country',          headerName: 'Country',           flex: 0.8,  minWidth: 100, editable: true },
  { field: 'timeZone',         headerName: 'Time Zone',         flex: 1,    minWidth: 130, editable: true },
  { field: 'portUnLocode',     headerName: 'UN/LOCODE',         flex: 0.8,  minWidth: 100, editable: true },
  { field: 'region',           headerName: 'Region',            flex: 0.9,  minWidth: 110, editable: true },
  { field: 'terminalId',       headerName: 'ID',                flex: 0.7,  minWidth: 80,  editable: true },
  { field: 'terminalName',     headerName: 'Terminal Name',     flex: 1.4,  minWidth: 240, editable: true },
  { field: 'alias',            headerName: 'Alias',             flex: 0.7,  minWidth: 90,  editable: true },
  {
    field: 'terminalColor',
    headerName: 'Color',
    flex: 0.8,
    minWidth: 110,
    editable: true,
    align: 'center',
    headerAlign: 'center',
    renderCell: (params) => (
      <Box sx={{
        width: 28, height: 28, borderRadius: '50%',
        backgroundColor: params.value || '#999',
        border: '3px solid white', boxShadow: 3,
        mx: 'auto', my: '7px', cursor: 'pointer', transition: '0.2s',
        '&:hover': { transform: 'scale(1.2)' },
      }} />
    ),
  },
  { field: 'maxLoa',           headerName: 'Max LOA (m)',       type: 'number', flex: 0.85, minWidth: 115, editable: true, align: 'center', headerAlign: 'center' },
  { field: 'maxAirDraft',      headerName: 'Max Air Draft (m)', type: 'number', flex: 0.9,  minWidth: 125, editable: true, align: 'center', headerAlign: 'center' },
  { field: 'minDepthApproach', headerName: 'Min Depth (m)',     type: 'number', flex: 0.85, minWidth: 115, editable: true, align: 'center', headerAlign: 'center' },
  { field: 'maxDraftApproach', headerName: 'Max Draft (m)',     type: 'number', flex: 0.85, minWidth: 115, editable: true, align: 'center', headerAlign: 'center' },
  {
    field: 'latitude', headerName: 'Latitude', type: 'number', flex: 0.85, minWidth: 115, editable: true,
    valueFormatter: (value: number | null) => value?.toFixed(6) ?? '',
  },
  {
    field: 'longitude', headerName: 'Longitude', type: 'number', flex: 0.85, minWidth: 115, editable: true,
    valueFormatter: (value: number | null) => value?.toFixed(6) ?? '',
  },
]

const columnGroupingModel = [
  { groupId: 'Port Information', children: [{ field: 'portName' }, { field: 'country' }, { field: 'timeZone' }, { field: 'portUnLocode' }, { field: 'region' }] },
  { groupId: 'Terminal Details', children: [{ field: 'terminalId' }, { field: 'terminalName' }, { field: 'alias' }, { field: 'terminalColor' }] },
  { groupId: 'Vessel Limitations', children: [{ field: 'maxLoa' }, { field: 'maxAirDraft' }, { field: 'minDepthApproach' }, { field: 'maxDraftApproach' }] },
  { groupId: 'Coordinates', children: [{ field: 'latitude' }, { field: 'longitude' }] },
]

// ─── Inline SVG Icons ─────────────────────────────────────────────────────────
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

// ─── MyTerminal Component ─────────────────────────────────────────────────────
const MyTerminal: React.FC = () => {
  const apiRef = useGridApiRef()
  const [rows, setRows]                   = React.useState<TerminalRow[]>(initialRows)
  const [rowModesModel, setRowModesModel] = React.useState<GridRowModesModel>({})
  const [isEditMode, setIsEditMode]       = React.useState(false)

  const [selectionModel, setSelectionModel] = React.useState<GridRowSelectionModel>(
    { type: 'include', ids: new Set<GridRowId>() }
  )

  const [openDialog, setOpenDialog]             = React.useState(false)
  const [selectedTerminal, setSelectedTerminal] = React.useState<TerminalRow | null>(null)
  const [tabValue, setTabValue]                 = React.useState(0)

  const [colorPicker, setColorPicker] = React.useState<{
    open: boolean; rowId: number | null; field: string; value: string; anchorEl: HTMLElement | null
  }>({ open: false, rowId: null, field: '', value: '#888888', anchorEl: null })

  const selectedIds   = getSelectedIds(selectionModel)
  const selectedCount = selectedIds.length
  const canEditSingle = selectedCount === 1

  const isInEditMode = Object.values(rowModesModel).some((m) => m.mode === GridRowModes.Edit)

  const emptySelection: GridRowSelectionModel = { type: 'include', ids: new Set<GridRowId>() }

  const getDialogContainer = () => document.fullscreenElement || document.body

  // ── Enable Edit Mode ───────────────────────────────────────────────────────
  const handleEnableEditMode = () => {
    setIsEditMode(true)
    setSelectionModel(emptySelection)
  }

  // ── Cancel & Exit Edit Mode ────────────────────────────────────────────────
  const handleCancelEditMode = () => {
    setRowModesModel((prev) => {
      const next = { ...prev }
      Object.keys(next).forEach((id) => {
        next[id] = { mode: GridRowModes.View, ignoreModifications: true }
      })
      return next
    })
    setIsEditMode(false)
    setSelectionModel(emptySelection)
  }

  // ── Save All Inline Edits ──────────────────────────────────────────────────
  const handleSaveAll = () => {
    setRowModesModel((prev) => {
      const next = { ...prev }
      Object.keys(next).forEach((id) => { next[id] = { mode: GridRowModes.View } })
      return next
    })
  }

  const processRowUpdate = (newRow: GridRowModel<TerminalRow>): TerminalRow => {
    const updated = { ...newRow } as TerminalRow
    setRows((prev) => prev.map((r) => (r.id === newRow.id ? updated : r)))
    return updated
  }

  // ── Double-click to edit (only when edit mode is active) ───────────────────
  const handleRowDoubleClick: GridEventListener<'rowDoubleClick'> = (params) => {
    if (!isEditMode) return
    setRowModesModel((prev) => ({ ...prev, [params.id]: { mode: GridRowModes.Edit } }))
  }

  // ── Open Detail Edit Dialog ────────────────────────────────────────────────
  const handleEditData = () => {
    if (!canEditSingle) return
    const id = selectedIds[0] as number
    setSelectedTerminal(rows.find((r) => r.id === id) ?? null)
    setOpenDialog(true)
    setTabValue(0)
  }

  // ── Delete Selected Rows ───────────────────────────────────────────────────
  const handleDelete = () => {
    if (selectedCount === 0) return
    const selectedSet = new Set<GridRowId>(selectedIds)
    setRows((prev) => prev.filter((r) => !selectedSet.has(r.id)))
    setSelectionModel(emptySelection)
  }

  // ── Enrich Color Column with Color Picker ──────────────────────────────────
  const columns: GridColDef<TerminalRow>[] = baseColumns.map((col) => {
    if (col.field !== 'terminalColor') return col
    return {
      ...col,
      renderCell: (params) => (
        <Box
          onClick={(e) => {
            e.stopPropagation()
            setColorPicker({
              open: true,
              rowId: params.id as number,
              field: params.field,
              value: params.value || '#888888',
              anchorEl: e.currentTarget,
            })
          }}
          sx={{
            width: 28, height: 28, borderRadius: '50%',
            backgroundColor: params.value || '#999',
            border: '3px solid white', boxShadow: 3,
            mx: 'auto', my: '7px', cursor: 'pointer', transition: '0.2s',
            '&:hover': { transform: 'scale(1.2)' },
          }}
        />
      ),
    }
  })

  return (
    <>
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
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography sx={{ fontSize: 14, fontWeight: 600, color: '#111827', letterSpacing: '0.01em' }}>
              My Terminals
            </Typography>
          </Box>

          {/* Action Buttons */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>

            {/* Save Changes */}
            {isInEditMode && (
              <Tooltip title="Save Changes">
                <ButtonBase disableRipple onClick={handleSaveAll}
                  sx={iconBtnColorSx('#16a34a', '#f0fdf4')}>
                  <SaveIcon />
                </ButtonBase>
              </Tooltip>
            )}

            {/* Enable Edit Mode */}
            {!isEditMode && (
              <Tooltip title="Enable Edit Mode">
                <ButtonBase disableRipple onClick={handleEnableEditMode}
                  sx={iconBtnColorSx(PURPLE, '#f5f3ff')}>
                  <EditIcon sx={{ fontSize: 16 }} />
                </ButtonBase>
              </Tooltip>
            )}

            {/* Edit Detail */}
            {isEditMode && (
              <Tooltip title={canEditSingle ? 'Edit Terminal Details' : 'Select exactly 1 terminal'}>
                <span>
                  <ButtonBase
                    disableRipple
                    onClick={handleEditData}
                    disabled={!canEditSingle}
                    sx={iconBtnColorSx('#0284c7', '#f0f9ff')}
                  >
                    <EditNoteIcon sx={{ fontSize: 16 }} />
                  </ButtonBase>
                </span>
              </Tooltip>
            )}

            {/* Delete */}
            {isEditMode && (
              <Tooltip title={selectedCount === 0 ? 'Select terminals to delete' : `Delete ${selectedCount} terminal${selectedCount > 1 ? 's' : ''}`}>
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

            {/* Cancel */}
            {(isEditMode || isInEditMode) && (
              <Tooltip title="Cancel & Exit Edit Mode">
                <ButtonBase disableRipple onClick={handleCancelEditMode}
                  sx={iconBtnColorSx('#d97706', '#fffbeb')}>
                  <XIcon />
                </ButtonBase>
              </Tooltip>
            )}

          </Box>
        </Box>

        {/* ── DataGrid ───────────────────────────────────────────────────────── */}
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

            pageSizeOptions={[10, 25, 50, 100]}
            apiRef={apiRef}
            sx={{
              border: 'none',
              '& .MuiCheckbox-root.Mui-checked': { color: PURPLE_DARK },
              '& .MuiCheckbox-root.MuiCheckbox-indeterminate': { color: PURPLE_DARK },
              '& .MuiDataGrid-columnHeaders': { minHeight: '96px !important' },
              '& .MuiDataGrid-columnGroupHeader': {
                bgcolor: PURPLE_DARK,
                color: 'white',
                fontWeight: 'bold',
              },
              '& .MuiDataGrid-cell--editing': { bgcolor: '#f5f3ff' },
              '& .MuiDataGrid-row.Mui-selected': {
                bgcolor: '#f5f3ff',
                '&:hover': { bgcolor: '#ede9fe' },
              },
              '& .MuiDataGrid-row:hover': { bgcolor: '#faf5ff' },
            }}
          />
        </Box>
      </Card>

      {/* ── Color Picker Popup ───────────────────────────────────────────────── */}
      <ColorPickerPopup
        open={colorPicker.open}
        color={colorPicker.value}
        onChange={(newColor) => {
          setColorPicker((prev) => ({ ...prev, value: newColor }))
          setRows((prev) =>
            prev.map((r) => r.id === colorPicker.rowId ? { ...r, terminalColor: newColor } : r)
          )
        }}
        onClose={() =>
          setColorPicker({ open: false, rowId: null, field: '', value: '#888888', anchorEl: null })
        }
        anchorEl={colorPicker.anchorEl}
      />

      {/* ── Dialog Edit Detail ───────────────────────────────────────────────── */}
      <Dialog
        open={openDialog}
        onClose={() => { setOpenDialog(false); setSelectedTerminal(null) }}
        maxWidth="lg"
        fullWidth
        container={getDialogContainer}
        sx={{
          zIndex: 1300,
          '& .MuiDialog-paper': {
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            maxHeight: '90vh',
            margin: 2,
          },
        }}
      >
        {/* Dialog Header */}
        <Box sx={{
          bgcolor: PURPLE_DARK,
          px: 4.5,
          py: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 16, color: 'white' }}>
              {selectedTerminal?.terminalName}
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', mt: 0.25 }}>
              {selectedTerminal?.alias} • {selectedTerminal?.portName}, {selectedTerminal?.country}
            </Typography>
          </Box>
          <ButtonBase disableRipple
            onClick={() => { setOpenDialog(false); setSelectedTerminal(null) }}
            sx={{
              width: 32, height: 32,
              borderRadius: BTN_RADIUS,
              color: 'rgba(255,255,255,0.85)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: TRANS,
              '&:hover': { bgcolor: 'rgba(255,255,255,0.15)', color: '#fff' },
            }}>
            <XIcon />
          </ButtonBase>
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: '1.5px solid #e5e7eb', bgcolor: '#fff' }}>
          <Tabs
            value={tabValue}
            onChange={(_, v) => setTabValue(v)}
            sx={{
              '& .MuiTab-root': { fontSize: FONT_SIZE, fontWeight: FONT_W, textTransform: 'none', minHeight: 44 },
              '& .Mui-selected': { color: `${PURPLE_DARK} !important` },
              '& .MuiTabs-indicator': { bgcolor: PURPLE_DARK },
            }}
          >
            <Tab label="Profile" />
            <Tab label="Section" />
            <Tab label="Berths" />
            <Tab label="Cranes" />
            <Tab label="TOS" />
          </Tabs>
        </Box>

        <DialogContent dividers sx={{
          p: { xs: 2, sm: 4 },
          minHeight: 500,
          maxHeight: '65vh',
          height: '65vh',
          bgcolor: '#fafafa',
          overflow: 'hidden',
        }}>
          <Box sx={{ height: '100%', overflow: 'auto', px: 2 }}>
            {tabValue === 0 && selectedTerminal && <ProfileViewPage terminal={selectedTerminal} />}
            {tabValue === 1 && selectedTerminal && <SectionViewPage terminal={selectedTerminal} />}
            {tabValue === 2 && selectedTerminal && <BerthViewPage terminal={selectedTerminal} />}
            {tabValue === 3 && (
              <Typography variant="h6" color="text.secondary" sx={{ pt: 8, textAlign: 'center' }}>
                Cranes Assignment — Coming soon
              </Typography>
            )}
            {tabValue === 4 && (
              <Typography variant="h6" color="text.secondary" sx={{ pt: 8, textAlign: 'center' }}>
                TOS Configuration — Coming soon
              </Typography>
            )}
          </Box>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default MyTerminal