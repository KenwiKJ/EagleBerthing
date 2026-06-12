import { useState } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import ButtonBase from '@mui/material/ButtonBase'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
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
import MeratusLogo from "../../../public/Logo Meratuss.png"
import CtpLogo     from "../../../public/Logo Ctp.jpg"
import MaerskLogo  from "../../../public/Logo Maersk.jpg"
import SpillLogo   from "../../../public/Logo Spill.jpg"
import TantoLogo   from "../../../public/Logo Tanto.png"
import TemasLogo   from "../../../public/Logo Temas.jpg"
import datadummy from "../../../datadummy.json"
import { useTranslation } from 'react-i18next'

const H           = 40
const RADIUS      = '9px'
const TRANS       = 'background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, border-color 0.14s ease, opacity 0.14s ease, transform 0.1s ease'
const PURPLE      = '#7c3aed'
const PURPLE_DARK = '#6d28d9'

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

const getSelectedIds = (model: GridRowSelectionModel): GridRowId[] => {
  if (Array.isArray(model)) return model as GridRowId[]
  const m = model as { type: string; ids: Set<GridRowId> }
  if (m?.ids instanceof Set) return Array.from(m.ids)
  return []
}

type BerthRow = {
  id: number
  serviceCode: string
  serviceName: string
  logo: string
  vesselName: string
  stop: string
  voyageIn: string
  voyageOut: string
  dir: string
  prevPort: string
  etaPilot: string
  etb: string
  diffPort: number
  etd: string
  diffPort2: number
  nextPort: string
  totalMoves: number
  disch: number
  load: number
  restow: number
  bmph: number
}

const logoMap: Record<string, string> = {
  MRT: MeratusLogo.src,
  CTP: CtpLogo.src,
  MSK: MaerskLogo.src,
  SPL: SpillLogo.src,
  TNT: TantoLogo.src,
  TMS: TemasLogo.src,
}

const initialRows: BerthRow[] = (datadummy as any[]).map((item) => ({
  id:          Number(item.id),
  serviceCode: item.serviceCode  ?? '',
  serviceName: item.serviceName  ?? '',
  logo:        logoMap[item.companyCode] ?? '',
  vesselName:  item.vesName      ?? '',
  stop:        item.kdTo         ?? '',
  voyageIn:    item.voyageIn     ?? '',
  voyageOut:   item.voyageOut    ?? '',
  dir:         item.direction    ?? '',
  prevPort:    item.portCode     ?? '',
  etaPilot:    item.reqStartTs   ?? '',
  etb:         item.reqStartTs   ?? '',
  diffPort:    0,
  etd:         item.reqEndTs     ?? '',
  diffPort2:   0,
  nextPort:    item.kdTo         ?? '',
  totalMoves:  item.movesPlanned ?? 0,
  disch:       item.moves        ?? 0,
  load:        item.movesPlanned ?? 0,
  restow:      0,
  bmph:        item.bmph         ?? 0,
}))

const baseColumns: GridColDef<BerthRow>[] = [
  { flex: 0.07, minWidth: 65,  field: 'serviceCode', headerName: 'Service Code', editable: true },
  { flex: 0.12, minWidth: 100, field: 'serviceName', headerName: 'Service',      editable: true },
  {
    flex: 0.06, minWidth: 45, field: 'logo', headerName: 'Agent', sortable: false,
    renderCell: (params) => (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img src={params.value} alt="" style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover' }} />
      </div>
    )
  },
  { flex: 0.10, minWidth: 90,  field: 'vesselName', headerName: 'Vessel', editable: true },
  { flex: 0.05, minWidth: 45,  field: 'stop',       headerName: 'Stop',   editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.05, minWidth: 50,  field: 'voyageIn',   headerName: 'In',     editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.05, minWidth: 50,  field: 'voyageOut',  headerName: 'Out',    editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.04, minWidth: 40,  field: 'dir',        headerName: 'Dir',    editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.09, minWidth: 80,  field: 'prevPort',   headerName: 'Prev',   editable: true },
  {
    flex: 0.10, minWidth: 95, field: 'etaPilot', headerName: 'ETA', type: 'dateTime', editable: true,
    valueGetter: (value) => value ? new Date(value as string) : null,
    valueFormatter: (value: Date | null) => value ? value.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : ''
  },
  {
    flex: 0.10, minWidth: 95, field: 'etb', headerName: 'ETB', type: 'dateTime', editable: true,
    valueGetter: (value) => value ? new Date(value as string) : null,
    valueFormatter: (value: Date | null) => value ? value.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : ''
  },
  { flex: 0.05, minWidth: 50, field: 'diffPort',  headerName: 'Δ1', type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  {
    flex: 0.10, minWidth: 95, field: 'etd', headerName: 'ETD', type: 'dateTime', editable: true,
    valueGetter: (value) => value ? new Date(value as string) : null,
    valueFormatter: (value: Date | null) => value ? value.toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : ''
  },
  { flex: 0.05, minWidth: 50, field: 'diffPort2',  headerName: 'Δ2',    type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.09, minWidth: 80, field: 'nextPort',   headerName: 'Next',  editable: true },
  { flex: 0.07, minWidth: 65, field: 'totalMoves', headerName: 'Total', type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.05, minWidth: 45, field: 'disch',      headerName: 'Dis',   type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.05, minWidth: 45, field: 'load',       headerName: 'Load',  type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  { flex: 0.05, minWidth: 45, field: 'restow',     headerName: 'Rest',  type: 'number', editable: true, align: 'center', headerAlign: 'center' },
  {
    flex: 0.05, minWidth: 55, field: 'bmph', headerName: 'BMPH', type: 'number', editable: true, align: 'center', headerAlign: 'center',
    valueFormatter: (value: number | null) => value != null ? Number(value).toFixed(1) : ''
  }
]

const columnGroupingModel = [
  { groupId: 'Service',  children: [{ field: 'serviceCode' }, { field: 'serviceName' }, { field: 'logo' }] },
  { groupId: 'Vessel',   children: [{ field: 'vesselName'  }, { field: 'stop'        }] },
  { groupId: 'Voyage',   children: [{ field: 'voyageIn'    }, { field: 'voyageOut'   }, { field: 'dir'      }] },
  { groupId: 'Route',    children: [{ field: 'prevPort'    }, { field: 'nextPort'    }] },
  { groupId: 'Schedule', children: [{ field: 'etaPilot'    }, { field: 'etb'         }, { field: 'diffPort' }, { field: 'etd' }, { field: 'diffPort2' }] },
  { groupId: 'Moves',    children: [{ field: 'totalMoves'  }, { field: 'disch'       }, { field: 'load'     }, { field: 'restow' }, { field: 'bmph' }] }
]

interface TableManageBerthProps {
  viewMode: 'actuals' | 'proformas'
}

const TableManageBerth = ({ viewMode }: TableManageBerthProps) => {
  const { t } = useTranslation('common')

  const apiRef = useGridApiRef()

  const [rows, setRows]               = useState<BerthRow[]>(initialRows)
  const [rowModesModel, setRowModesModel] = useState<GridRowModesModel>({})
  const [isEditMode, setIsEditMode]   = useState(false)

  const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>(
    { type: 'include', ids: new Set<GridRowId>() }
  )

  const selectedIds   = getSelectedIds(selectionModel)
  const selectedCount = selectedIds.length

  const isInEditMode = Object.values(rowModesModel).some((m) => m.mode === GridRowModes.Edit)

  const emptySelection: GridRowSelectionModel = { type: 'include', ids: new Set<GridRowId>() }

  const handleEnableEditMode = () => {
    setIsEditMode(true)
    setSelectionModel(emptySelection)
  }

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

  const handleSaveAll = () => {
    setRowModesModel((prev) => {
      const next = { ...prev }
      Object.keys(next).forEach((id) => { next[id] = { mode: GridRowModes.View } })
      return next
    })
  }

  const handleRowDoubleClick: GridEventListener<'rowDoubleClick'> = (params) => {
    if (!isEditMode) return
    setRowModesModel((prev) => ({ ...prev, [params.id]: { mode: GridRowModes.Edit } }))
  }

  const handleDelete = () => {
    if (selectedCount === 0) return
    const selectedSet = new Set<GridRowId>(selectedIds)
    setRows((prev) => prev.filter((r) => !selectedSet.has(r.id)))
    setSelectionModel(emptySelection)
  }

  const processRowUpdate = (newRow: GridRowModel<BerthRow>): BerthRow => {
    const updated = { ...newRow } as BerthRow
    setRows((prev) => prev.map((r) => (r.id === newRow.id ? updated : r)))
    return updated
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
          {t('Kelola Dermaga')}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>

          {isInEditMode && (
            <Tooltip title={t('Simpan Perubahan')}>
              <ButtonBase disableRipple onClick={handleSaveAll}
                sx={iconBtnColorSx('#16a34a', '#f0fdf4')}>
                <SaveIcon />
              </ButtonBase>
            </Tooltip>
          )}

          {!isEditMode && (
            <Tooltip title={t('Aktifkan Mode Edit')}>
              <ButtonBase disableRipple onClick={handleEnableEditMode}
                sx={iconBtnColorSx(PURPLE, '#f5f3ff')}>
                <EditIcon sx={{ fontSize: 16 }} />
              </ButtonBase>
            </Tooltip>
          )}

          {isEditMode && (
            <Tooltip title={
              selectedCount === 0
                ? t('Pilih baris untuk dihapus')
                : t('Hapus {{count}} baris', { count: selectedCount })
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

          {(isEditMode || isInEditMode) && (
            <Tooltip title={t('Batalkan Edit')}>
              <ButtonBase disableRipple onClick={handleCancelEditMode}
                sx={iconBtnColorSx('#d97706', '#fffbeb')}>
                <XIcon />
              </ButtonBase>
            </Tooltip>
          )}

        </Box>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGrid
          rows={rows}
          columns={baseColumns}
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
          apiRef={apiRef}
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
            '& .MuiDataGrid-row.Mui-selected': {
              bgcolor: '#f5f3ff',
              '&:hover': { bgcolor: '#ede9fe' },
            },
            '& .MuiDataGrid-row:hover': { bgcolor: '#faf5ff' },
            '& .MuiDataGrid-cell--editing': { bgcolor: '#f5f3ff' },
          }}
        />
      </Box>
    </Card>
  )
}

export default TableManageBerth