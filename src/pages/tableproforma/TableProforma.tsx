// TableProforma.tsx
import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CancelIcon from '@mui/icons-material/Cancel';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import Paper from '@mui/material/Paper';
import Radio from '@mui/material/Radio';
import {
  DataGrid,
  GridColDef,
  GridRowSelectionModel,
  GridRowModesModel,
  GridRowModes,
  GridRowModel,
  GridEventListener,
  GridRowId
} from '@mui/x-data-grid';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Autocomplete,
  TextField,
  useTheme,
  InputLabel,
  Typography
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';

// === DATA MASTER SERVICE ===
const SERVICE_MASTER = [
  {
    serviceCode: 'AE1',
    serviceName: 'Asia-Europe Express',
    serviceDirection: 'Eastbound',
    maxLoa: 366,
    operator: 'MSC',
    etbDate: '2025-11-06',
    etbTime: '09:30',
    etdDate: '2025-11-07',
    etdTime: '18:00',
    berthTime: '32:30',
    totalMoves: 3200,
    cmph: 98.5,
    ci: 78,
    bmph: 42.5,
    validFrom: '2025-11-01',
    validTo: '2025-11-30',
    discharge: 1800
  },
  {
    serviceCode: 'PF1',
    serviceName: 'Pacific Feeder',
    serviceDirection: 'Westbound',
    maxLoa: 294,
    operator: 'CMA CGM',
    etbDate: '2025-11-08',
    etbTime: '07:45',
    etdDate: '2025-11-09',
    etdTime: '14:00',
    berthTime: '30:15',
    totalMoves: 1800,
    cmph: 59.2,
    ci: 65,
    bmph: 38.2,
    validFrom: '2025-11-01',
    validTo: '2025-11-30',
    discharge: 900
  }
];

// Opsi dropdown
const DIRECTION_OPTIONS = ['Eastbound', 'Westbound', 'Northbound', 'Southbound'];
const LOA_OPTIONS = [294, 366, 400];
const FREQUENCY_OPTIONS = ['Weekly', 'Bi-Weekly', 'Monthly'];
const BOLLARD_OPTIONS = Array.from({ length: 20 }, (_, i) => (i + 1).toString());
const OPERATOR_OPTIONS = ['MSC', 'CMA CGM', 'Maersk', 'Evergreen', 'Hapag-Lloyd', 'ONE', 'COSCO'];

// Type
type AdditionalRow = {
  operatorName?: string;
  additionalServiceCode?: string;
  additionalServiceName?: string;
  additionalDirection?: string;
};

type ProformaRow = {
  id: number;
  serviceCode: string;
  serviceName: string;
  serviceDirection: string;
  maxLoa: number;
  operator: string;
  etbDate: string;
  etbTime: string;
  etdDate: string;
  etdTime: string;
  berthTime: string;
  totalMoves: number;
  cmph: number;
  ci: number;
  bmph: number;
  validFrom: string;
  validTo: string;
  frequency: string;
  discharge: number;
  shipType?: string;
  etb?: string;
  etd?: string;
  bollardAft?: string;
  offsetAft?: string;
  bollardFore?: string;
  offsetFore?: string;
  additionalRows?: AdditionalRow[];
};

const initialRows: ProformaRow[] = [
  {
    id: 1,
    serviceCode: 'AE1',
    serviceName: 'Asia-Europe Express',
    serviceDirection: 'Eastbound',
    maxLoa: 366,
    operator: 'MSC',
    etbDate: '2025-11-06',
    etbTime: '09:30',
    etdDate: '2025-11-07',
    etdTime: '18:00',
    etb: '2025-11-06T09:30',
    etd: '2025-11-07T18:00',
    berthTime: '32:30',
    totalMoves: 3200,
    cmph: 98.5,
    ci: 78,
    bmph: 42.5,
    validFrom: '2025-11-01',
    validTo: '2025-11-30',
    frequency: 'Weekly',
    discharge: 1800,
    shipType: 'Container',
    bollardAft: '12',
    offsetAft: '+0.5',
    bollardFore: '12',
    offsetFore: '-1.2',
    additionalRows: [
      { operatorName: 'MSC', additionalServiceCode: 'AE1', additionalServiceName: 'Asia-Europe Express', additionalDirection: 'Eastbound' },
      { operatorName: 'CMA CGM', additionalServiceCode: 'PF1', additionalServiceName: 'Pacific Feeder', additionalDirection: 'Westbound' },
      { operatorName: 'Maersk', additionalServiceCode: 'AE2', additionalServiceName: 'Asia-Europe 2', additionalDirection: 'Northbound' }
    ]
  }
];

const columns: GridColDef<ProformaRow>[] = [
  { field: 'serviceCode', headerName: 'Service Code', flex: 0.1, minWidth: 100, editable: true },
  { field: 'serviceName', headerName: 'Service Name', flex: 0.15, minWidth: 140, editable: true },
  { field: 'serviceDirection', headerName: 'Direction', flex: 0.1, minWidth: 100, editable: true },
  { field: 'maxLoa', headerName: 'Max LOA', type: 'number', flex: 0.08, minWidth: 80, editable: true },
  { field: 'operator', headerName: 'Operator', flex: 0.08, minWidth: 80, editable: true },
  {
    field: 'etb',
    headerName: 'ETB',
    flex: 0.11,
    minWidth: 100,
    type: 'dateTime',
    editable: true,
    valueGetter: (value) => (value ? new Date(value as string) : null),
    valueFormatter: (value) =>
      value ? (value as Date).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : ''
  },
  {
    field: 'etd',
    headerName: 'ETD',
    flex: 0.11,
    minWidth: 100,
    type: 'dateTime',
    editable: true,
    valueGetter: (value) => (value ? new Date(value as string) : null),
    valueFormatter: (value) =>
      value ? (value as Date).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : ''
  },
  { field: 'berthTime', headerName: 'Berth Time', flex: 0.09, minWidth: 90, editable: true },
  { field: 'totalMoves', headerName: 'Moves', type: 'number', flex: 0.08, minWidth: 70, editable: true },
  {
    field: 'cmph',
    headerName: 'CMPH',
    type: 'number',
    flex: 0.07,
    minWidth: 70,
    editable: true,
    valueFormatter: (value) => (value != null ? (value as number).toFixed(1) : '')
  },
  { field: 'ci', headerName: 'CI', type: 'number', flex: 0.06, minWidth: 60, editable: true },
  {
    field: 'bmph',
    headerName: 'BMPH',
    type: 'number',
    flex: 0.07,
    minWidth: 70,
    editable: true,
    valueFormatter: (value) => (value != null ? (value as number).toFixed(1) : '')
  },
  {
    field: 'validFrom',
    headerName: 'Valid From',
    flex: 0.1,
    minWidth: 90,
    type: 'date',
    editable: true,
    valueGetter: (value) => (value ? new Date(value as string) : null),
    valueFormatter: (value) => (value ? (value as Date).toLocaleDateString('id-ID') : '')
  },
  {
    field: 'validTo',
    headerName: 'Valid To',
    flex: 0.1,
    minWidth: 90,
    type: 'date',
    editable: true,
    valueGetter: (value) => (value ? new Date(value as string) : null),
    valueFormatter: (value) => (value ? (value as Date).toLocaleDateString('id-ID') : '')
  },
  { field: 'frequency', headerName: 'Frequency', flex: 0.09, minWidth: 90, editable: true },
  { field: 'discharge', headerName: 'Discharge', type: 'number', flex: 0.08, minWidth: 80, editable: true },
  { field: 'bollardAft', headerName: 'Bollard Aft', flex: 0.08, minWidth: 80, editable: true },
  { field: 'offsetAft', headerName: 'Offset Aft (m)', flex: 0.08, minWidth: 80, editable: true },
  { field: 'bollardFore', headerName: 'Bollard Fore', flex: 0.08, minWidth: 80, editable: true },
  { field: 'offsetFore', headerName: 'Offset Fore (m)', flex: 0.08, minWidth: 80, editable: true }
];

const TableProforma: React.FC = () => {
  const theme = useTheme();
  const [rows, setRows] = useState<ProformaRow[]>(initialRows);
  const [rowModesModel, setRowModesModel] = useState<GridRowModesModel>({});
  const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set<GridRowId>() });
  const [isEditMode, setIsEditMode] = useState(false);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [nextId, setNextId] = useState(initialRows.length + 1);
  const [radioSelection, setRadioSelection] = useState<'cmph-ci' | 'ci-bmph' | null>(null);

  // ---------- Box 5 dynamic rows ----------
  const [additionalRows, setAdditionalRows] = useState<AdditionalRow[]>([
    {}, {}, {} // 3 baris awal
  ]);

  const handleAddRow = () => {
    setAdditionalRows((prev) => [...prev, {}]);
  };

  const handleRemoveRow = (index: number) => {
    setAdditionalRows((prev) => prev.filter((_, i) => i !== index));
  };
  // -----------------------------------------

  const isInEditMode = Object.values(rowModesModel).some((item) => item.mode === GridRowModes.Edit);

  // Helper: get selected ids as Set
  const getSelectedIds = (): Set<GridRowId> => {
    if (selectionModel.type === 'include') return selectionModel.ids as Set<GridRowId>;
    // 'exclude' type: would need all row ids minus excluded, simplified here
    return new Set<GridRowId>();
  };

  const hasSelection = getSelectedIds().size > 0;

  // === FORM UNTUK ADD DIALOG ===
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm<ProformaRow>({
    defaultValues: {
      serviceCode: '',
      serviceName: '',
      serviceDirection: '',
      maxLoa: 0,
      operator: '',
      etbDate: '',
      etbTime: '',
      etdDate: '',
      etdTime: '',
      berthTime: '',
      totalMoves: 0,
      cmph: 0,
      ci: 0,
      bmph: 0,
      validFrom: '',
      validTo: '',
      frequency: '',
      discharge: 0,
      shipType: 'Container',
      bollardAft: '',
      offsetAft: '',
      bollardFore: '',
      offsetFore: ''
    }
  });

  const selectedServiceCode = watch('serviceCode');

  // Auto-fill berdasarkan serviceCode
  useEffect(() => {
    if (selectedServiceCode) {
      const service = SERVICE_MASTER.find((s) => s.serviceCode === selectedServiceCode);
      if (service) {
        setValue('serviceName', service.serviceName);
        setValue('serviceDirection', service.serviceDirection);
        setValue('maxLoa', service.maxLoa);
        setValue('operator', service.operator);
        setValue('etbDate', service.etbDate);
        setValue('etbTime', service.etbTime);
        setValue('etdDate', service.etdDate);
        setValue('etdTime', service.etdTime);
        setValue('berthTime', service.berthTime);
        setValue('totalMoves', service.totalMoves);
        setValue('cmph', service.cmph);
        setValue('ci', service.ci);
        setValue('bmph', service.bmph);
        setValue('validFrom', service.validFrom);
        setValue('validTo', service.validTo);
        setValue('discharge', service.discharge);
        setValue('frequency', 'Weekly');
        setValue('shipType', 'Container');
        setValue('bollardAft', '12');
        setValue('offsetAft', '+0.5');
        setValue('bollardFore', '12');
        setValue('offsetFore', '-1.2');
        setRadioSelection(null);
      }
    } else {
      reset();
      setRadioSelection(null);
    }
  }, [selectedServiceCode, setValue, reset]);

  // === HANDLER DIALOG ===
  const handleOpenAdd = () => {
    reset();
    setRadioSelection(null);
    setAdditionalRows([{}, {}, {}]); // reset ke 3 baris
    setOpenAddDialog(true);
  };

  const handleCloseAdd = () => {
    setOpenAddDialog(false);
    reset();
    setRadioSelection(null);
  };

  const onSubmitAdd = (data: ProformaRow) => {
    const newRow: ProformaRow = {
      ...data,
      id: nextId,
      etb: `${data.etbDate}T${data.etbTime}`,
      etd: `${data.etdDate}T${data.etdTime}`,
      shipType: data.shipType || 'Container',
      additionalRows: additionalRows.filter((r) => Object.values(r).some((v) => v))
    };
    setRows((prev) => [...prev, newRow]);
    setNextId((prev) => prev + 1);
    handleCloseAdd();
  };

  // === FUNGSI EDIT, SAVE, CANCEL, DELETE ===
  const handleRowDoubleClick: GridEventListener<'rowDoubleClick'> = (params) => {
    setRowModesModel((prev) => ({
      ...prev,
      [params.id]: { mode: GridRowModes.Edit }
    }));
  };

  const handleSaveAll = () => {
    setRowModesModel((prev) => {
      const newModel = { ...prev };
      Object.keys(newModel).forEach((id) => {
        newModel[id] = { mode: GridRowModes.View };
      });
      return newModel;
    });
  };

  const handleCancelAll = () => {
    setRowModesModel((prev) => {
      const newModel = { ...prev };
      Object.keys(newModel).forEach((id) => {
        newModel[id] = { mode: GridRowModes.View, ignoreModifications: true };
      });
      return newModel;
    });
  };

  const processRowUpdate = (newRow: GridRowModel<ProformaRow>): ProformaRow => {
    const updatedRow = { ...newRow } as ProformaRow;
    setRows((prev) => prev.map((row) => (row.id === newRow.id ? updatedRow : row)));
    return updatedRow;
  };

  // === FULLSCREEN-AWARE DIALOG CONTAINER ===
  const getDialogContainer = () => {
    return document.fullscreenElement || document.body;
  };

  return (
    <>
      <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', boxShadow: 3 }}>
        <CardHeader
          title="Proforma Schedule"
          titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
          action={
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Tooltip title="Tambah Baris">
                <IconButton color="success" onClick={handleOpenAdd}>
                  <AddIcon />
                </IconButton>
              </Tooltip>
              {!isEditMode && !isInEditMode && (
                <Tooltip title="Aktifkan Mode Edit">
                  <IconButton color="primary" onClick={() => setIsEditMode(true)}>
                    <EditIcon />
                  </IconButton>
                </Tooltip>
              )}
              {isInEditMode && (
                <Tooltip title="Simpan Semua">
                  <IconButton color="success" onClick={handleSaveAll}>
                    <SaveIcon />
                  </IconButton>
                </Tooltip>
              )}
              {(isInEditMode || isEditMode) && (
                <Tooltip title="Batalkan Edit">
                  <IconButton
                    color="warning"
                    onClick={() => {
                      handleCancelAll();
                      setIsEditMode(false);
                      setSelectionModel({ type: 'include', ids: new Set<GridRowId>() });
                    }}
                  >
                    <CancelIcon />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title="Hapus Baris Terpilih">
                <IconButton
                  color="error"
                  disabled={!hasSelection}
                  onClick={() => {
                    const idsToDelete = getSelectedIds();
                    setRows((prev) => prev.filter((row) => !idsToDelete.has(row.id)));
                    setSelectionModel({ type: 'include', ids: new Set<GridRowId>() });
                    setIsEditMode(false);
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
            </Box>
          }
        />
        <Box sx={{ flex: 1, minHeight: 0, p: 1 }}>
          <DataGrid
            rows={rows}
            columns={columns}
            editMode="row"
            rowModesModel={rowModesModel}
            onRowModesModelChange={setRowModesModel}
            processRowUpdate={processRowUpdate}
            onRowDoubleClick={handleRowDoubleClick}
            checkboxSelection={isEditMode}
            rowSelectionModel={selectionModel}
            onRowSelectionModelChange={setSelectionModel}
            disableRowSelectionOnClick={!isEditMode}
            pageSizeOptions={[10, 25, 50]}
            sx={{
              '& .MuiDataGrid-cell': {
                py: 1,
                whiteSpace: 'normal',
                lineHeight: 1.4,
                fontSize: '0.8rem'
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 'bold',
                fontSize: '0.75rem'
              },
              '& .MuiDataGrid-row:hover': {
                bgcolor: '#f8fbff'
              }
            }}
          />
        </Box>
      </Card>

      {/* === DIALOG TAMBAH BARIS – FULLSCREEN SAFE === */}
      <Dialog
        open={openAddDialog}
        onClose={handleCloseAdd}
        maxWidth="lg"
        fullWidth
        container={getDialogContainer}
        sx={{
          zIndex: 1300,
          '& .MuiDialog-paper': {
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            maxHeight: '90vh',
            margin: 2,
          },
        }}
        PaperProps={{
          sx: { borderRadius: 2 }
        }}
      >
        <form onSubmit={handleSubmit(onSubmitAdd)}>
          <DialogTitle sx={{ backgroundColor: 'primary.main' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AddIcon style={{ color: 'white' }} />
              <Typography variant="h6" color={'white'} fontWeight={600}>
                Add New Proforma
              </Typography>
            </Box>
          </DialogTitle>

          <DialogContent dividers sx={{ py: 3 }}>
            {/* BOX GABUNGAN: Service Info + Validity */}
            <Paper elevation={2} sx={{ p: 2, mb: 3, bgcolor: '#f8f9fa' }}>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, md: 2.4 }}>
                  <Controller
                    name="serviceCode"
                    control={control}
                    rules={{ required: 'Service Code wajib dipilih' }}
                    render={({ field, fieldState: { error } }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Service Code</InputLabel>
                        <Autocomplete
                          {...field}
                          options={SERVICE_MASTER.map((s) => s.serviceCode)}
                          onChange={(_, v) => field.onChange(v)}
                          renderInput={(params) => (
                            <TextField {...params} size="small" error={!!error} helperText={error?.message} />
                          )}
                        />
                      </>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2.4 }}>
                  <Controller
                    name="serviceName"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Service Name</InputLabel>
                        <TextField {...field} size="small" fullWidth InputProps={{ readOnly: true }} />
                      </>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2.4 }}>
                  <Controller
                    name="serviceDirection"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Direction</InputLabel>
                        <Autocomplete
                          {...field}
                          options={DIRECTION_OPTIONS}
                          onChange={(_, v) => field.onChange(v)}
                          renderInput={(params) => <TextField {...params} size="small" />}
                        />
                      </>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2.4 }}>
                  <Controller
                    name="shipType"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Ship Type</InputLabel>
                        <TextField {...field} size="small" fullWidth placeholder="Container" />
                      </>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 2.4 }}>
                  <Controller
                    name="maxLoa"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Max LOA (m)</InputLabel>
                        <Autocomplete
                          {...field}
                          options={LOA_OPTIONS}
                          onChange={(_, v) => field.onChange(v)}
                          renderInput={(params) => <TextField {...params} size="small" />}
                        />
                      </>
                    )}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    name="validFrom"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Valid From</InputLabel>
                        <TextField {...field} type="date" size="small" fullWidth InputLabelProps={{ shrink: true }} />
                      </>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    name="validTo"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Valid To</InputLabel>
                        <TextField {...field} type="date" size="small" fullWidth InputLabelProps={{ shrink: true }} />
                      </>
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    name="frequency"
                    control={control}
                    render={({ field }) => (
                      <>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Frequency</InputLabel>
                        <Autocomplete
                          {...field}
                          options={FREQUENCY_OPTIONS}
                          onChange={(_, v) => field.onChange(v)}
                          renderInput={(params) => <TextField {...params} size="small" />}
                        />
                      </>
                    )}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* BOX 3: ETD/ETB + Performance */}
            <Paper elevation={2} sx={{ p: 2, mb: 3, bgcolor: '#f8f9fa' }}>
              <Grid container spacing={2}>
                {/* KIRI: Schedule */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Paper elevation={1} sx={{ p: 2, bgcolor: '#ffffff', height: '100%' }}>
                    <Grid container spacing={2} sx={{ mb: 2 }}>
                      <Grid size={{ xs: 6 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>ETD Date</InputLabel>
                        <Controller
                          name="etdDate"
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} type="date" size="small" fullWidth InputLabelProps={{ shrink: true }} />
                          )}
                        />
                      </Grid>
                      <Grid size={{ xs: 6 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>ETD Time</InputLabel>
                        <Controller
                          name="etdTime"
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} type="time" size="small" fullWidth InputLabelProps={{ shrink: true }} />
                          )}
                        />
                      </Grid>
                    </Grid>
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 6 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>ETB Date</InputLabel>
                        <Controller
                          name="etbDate"
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} type="date" size="small" fullWidth InputLabelProps={{ shrink: true }} />
                          )}
                        />
                      </Grid>
                      <Grid size={{ xs: 6 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>ETB Time</InputLabel>
                        <Controller
                          name="etbTime"
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} type="time" size="small" fullWidth InputLabelProps={{ shrink: true }} />
                          )}
                        />
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                {/* KANAN: Performance Metrics */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Paper elevation={1} sx={{ p: 2, bgcolor: '#ffffff', height: '100%' }}>
                    <Grid container spacing={1} alignItems="center">
                      <Grid size={{ xs: 3 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Discharge</InputLabel>
                        <Controller
                          name="discharge"
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} size="small" fullWidth type="number" InputProps={{ readOnly: true }} />
                          )}
                        />
                      </Grid>
                      <Grid size={{ xs: 3 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Loads</InputLabel>
                        <TextField size="small" fullWidth defaultValue={500} />
                      </Grid>
                      <Grid size={{ xs: 3 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Restows</InputLabel>
                        <TextField size="small" fullWidth defaultValue={500} />
                      </Grid>
                      <Grid size={{ xs: 3 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Totals</InputLabel>
                        <TextField size="small" fullWidth value={1800} InputProps={{ readOnly: true }} />
                      </Grid>
                      <Grid size={{ xs: 4 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>CMPH</InputLabel>
                        <Controller
                          name="cmph"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              size="small"
                              fullWidth
                              type="number"
                              inputProps={{ step: 0.1, min: 0 }}
                              disabled={radioSelection === 'cmph-ci'}
                            />
                          )}
                        />
                      </Grid>
                      <Grid size={{ xs: 1 }} sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '25px' }}>
                        <Radio checked={radioSelection === 'cmph-ci'} onChange={() => setRadioSelection('cmph-ci')} size="small" />
                      </Grid>
                      <Grid size={{ xs: 3 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>CI</InputLabel>
                        <Controller
                          name="ci"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              size="small"
                              fullWidth
                              type="number"
                              inputProps={{ min: 0 }}
                              disabled={radioSelection === 'ci-bmph'}
                            />
                          )}
                        />
                      </Grid>
                      <Grid size={{ xs: 1 }} sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '25px' }}>
                        <Radio checked={radioSelection === 'ci-bmph'} onChange={() => setRadioSelection('ci-bmph')} size="small" />
                      </Grid>
                      <Grid size={{ xs: 3 }}>
                        <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>BMPH</InputLabel>
                        <Controller
                          name="bmph"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              size="small"
                              fullWidth
                              type="number"
                              inputProps={{ step: 0.1, min: 0 }}
                              disabled={radioSelection === 'ci-bmph'}
                            />
                          )}
                        />
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>
              </Grid>
            </Paper>

            {/* BOX 4: Bollard */}
            <Paper elevation={2} sx={{ p: 2, mb: 3, bgcolor: '#f8f9fa' }}>
              <Grid container spacing={1.5} alignItems="center">
                <Grid size={{ xs: 6, md: 1.5 }}>
                  <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Bollard aft</InputLabel>
                  <Controller
                    name="bollardAft"
                    control={control}
                    render={({ field }) => (
                      <Autocomplete
                        {...field}
                        options={BOLLARD_OPTIONS}
                        onChange={(_, v) => field.onChange(v)}
                        renderInput={(params) => <TextField {...params} size="small" placeholder="Pilih" />}
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 1.5 }}>
                  <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>offset (m)</InputLabel>
                  <Controller
                    name="offsetAft"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} size="small" fullWidth placeholder="+0.5" type="text" />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 1.5 }}>
                  <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Bollard fore</InputLabel>
                  <Controller
                    name="bollardFore"
                    control={control}
                    render={({ field }) => (
                      <Autocomplete
                        {...field}
                        options={BOLLARD_OPTIONS}
                        onChange={(_, v) => field.onChange(v)}
                        renderInput={(params) => <TextField {...params} size="small" placeholder="Pilih" />}
                      />
                    )}
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 1.5 }}>
                  <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>offset (m)</InputLabel>
                  <Controller
                    name="offsetFore"
                    control={control}
                    render={({ field }) => (
                      <TextField {...field} size="small" fullWidth placeholder="-1.2" type="text" />
                    )}
                  />
                </Grid>
              </Grid>
            </Paper>

            {/* BOX 5 – 3 baris dinamis */}
            <Paper elevation={2} sx={{ p: 2, bgcolor: '#f8f9fa' }}>
              {additionalRows.map((row, idx) => (
                <Grid container spacing={2} key={idx} alignItems="center" sx={{ mb: idx < additionalRows.length - 1 ? 2 : 0 }}>
                  {/* Operator Name */}
                  <Grid size={{ xs: 12, md: 3 }}>
                    {idx === 0 && (
                      <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Operator Name</InputLabel>
                    )}
                    <Autocomplete
                      value={row.operatorName || ''}
                      options={OPERATOR_OPTIONS}
                      onChange={(_, v) => {
                        const newRows = [...additionalRows];
                        newRows[idx].operatorName = v || '';
                        setAdditionalRows(newRows);
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder="Pilih Operator"
                          sx={{
                            '& .MuiInputBase-root': {
                              marginTop: idx === 0 ? 0 : '8px'
                            }
                          }}
                        />
                      )}
                    />
                  </Grid>

                  {/* Service Code */}
                  <Grid size={{ xs: 12, md: 2 }}>
                    {idx === 0 && (
                      <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Service Code</InputLabel>
                    )}
                    <Autocomplete
                      value={row.additionalServiceCode || ''}
                      options={SERVICE_MASTER.map((s) => s.serviceCode)}
                      onChange={(_, v) => {
                        const newRows = [...additionalRows];
                        newRows[idx].additionalServiceCode = v || '';
                        setAdditionalRows(newRows);
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder="ex: AE1"
                          sx={{
                            '& .MuiInputBase-root': {
                              marginTop: idx === 0 ? 0 : '8px'
                            }
                          }}
                        />
                      )}
                    />
                  </Grid>

                  {/* Service Name */}
                  <Grid size={{ xs: 12, md: 3 }}>
                    {idx === 0 && (
                      <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Service Name</InputLabel>
                    )}
                    <Autocomplete
                      value={row.additionalServiceName || ''}
                      options={SERVICE_MASTER.map((s) => s.serviceName)}
                      onChange={(_, v) => {
                        const newRows = [...additionalRows];
                        newRows[idx].additionalServiceName = v || '';
                        setAdditionalRows(newRows);
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder="Pilih Service"
                          sx={{
                            '& .MuiInputBase-root': {
                              marginTop: idx === 0 ? 0 : '8px'
                            }
                          }}
                        />
                      )}
                    />
                  </Grid>

                  {/* Direction */}
                  <Grid size={{ xs: 12, md: 2 }}>
                    {idx === 0 && (
                      <InputLabel sx={{ mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Direction</InputLabel>
                    )}
                    <Autocomplete
                      value={row.additionalDirection || ''}
                      options={DIRECTION_OPTIONS}
                      onChange={(_, v) => {
                        const newRows = [...additionalRows];
                        newRows[idx].additionalDirection = v || '';
                        setAdditionalRows(newRows);
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          size="small"
                          placeholder="Pilih"
                          sx={{
                            '& .MuiInputBase-root': {
                              marginTop: idx === 0 ? 0 : '8px'
                            }
                          }}
                        />
                      )}
                    />
                  </Grid>

                  {/* Tombol + / – */}
                  <Grid size={{ xs: 12, md: 1 }} sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5, marginTop: '25px' }}>
                    <IconButton size="small" color="primary" onClick={handleAddRow} sx={{ mb: 1 }}>
                      <AddIcon fontSize="small" />
                    </IconButton>
                    {idx > 0 && (
                      <IconButton size="small" color="error" onClick={() => handleRemoveRow(idx)} sx={{ mb: 1 }}>
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Grid>
                </Grid>
              ))}
            </Paper>
          </DialogContent>

          <DialogActions sx={{ p: 2, gap: 1, justifyContent: 'flex-end' }}>
            <Button onClick={handleCloseAdd} variant="outlined" color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" color="primary">
              Save
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
};

export default TableProforma;