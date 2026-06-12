import React from 'react'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'

interface TerminalData {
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

interface ProfileViewProps {
  terminal: TerminalData
}

const ProfileView: React.FC<ProfileViewProps> = ({ terminal }) => {
  const InfoRow = ({ label, value, unit = '' }: { label: string; value: any; unit?: string }) => (
    <Box sx={{ display: 'flex', py: 1.5, borderBottom: '1px solid #f0f0f0' }}>
      <Typography variant="body2" sx={{ flex: 1, color: '#666', fontWeight: 500 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ flex: 1, color: '#333', fontWeight: 600 }}>
        {value} {unit}
      </Typography>
    </Box>
  )

  const SectionTitle = ({ title }: { title: string }) => (
    <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>
      {title}
    </Typography>
  )

  return (
    <Box sx={{ p: 0 }}>
      <Grid container spacing={3}>
        {/* Port Information */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <SectionTitle title="Port Information" />
            <Box>
              <InfoRow label="Port Name" value={terminal.portName} />
              <InfoRow label="Country" value={terminal.country} />
              <InfoRow label="Time Zone" value={terminal.timeZone} />
              <InfoRow label="UN/LOCODE" value={terminal.portUnLocode} />
              <InfoRow label="Region" value={terminal.region} />
            </Box>
          </Paper>
        </Grid>

        {/* Terminal Details */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <SectionTitle title="Terminal Details" />
            <Box>
              <InfoRow label="Terminal ID" value={terminal.terminalId} />
              <InfoRow label="Terminal Name" value={terminal.terminalName} />
              <InfoRow label="Alias" value={terminal.alias} />
              <Box sx={{ display: 'flex', py: 1.5, borderBottom: '1px solid #f0f0f0' }}>
                <Typography variant="body2" sx={{ flex: 1, color: '#666', fontWeight: 500 }}>
                  Terminal Color
                </Typography>
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: terminal.terminalColor, border: '2px solid #e0e0e0', boxShadow: 1 }} />
                  <Typography variant="body2" sx={{ color: '#333', fontWeight: 600 }}>
                    {terminal.terminalColor}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Vessel Limitations */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <SectionTitle title="Vessel Limitations" />
            <Box>
              <InfoRow label="Max LOA" value={terminal.maxLoa} unit="m" />
              <InfoRow label="Max Air Draft" value={terminal.maxAirDraft} unit="m" />
              <InfoRow label="Min Depth Approach" value={terminal.minDepthApproach} unit="m" />
              <InfoRow label="Max Draft Approach" value={terminal.maxDraftApproach} unit="m" />
            </Box>
          </Paper>
        </Grid>

        {/* Coordinates */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <SectionTitle title="Coordinates" />
            <Box>
              <InfoRow label="Latitude" value={terminal.latitude.toFixed(6)} unit="°" />
              <InfoRow label="Longitude" value={terminal.longitude.toFixed(6)} unit="°" />
            </Box>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ height: 180, bgcolor: '#f5f5f5', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #e0e0e0' }}>
              <Typography variant="body2" color="text.secondary">
                Map Preview
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}

export default ProfileView