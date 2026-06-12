// import { Dialog, DialogContent, Box, Typography, Fade, FadeProps, useTheme } from '@mui/material'
// import { t } from 'i18next'
// import React, { ReactElement, Ref, forwardRef } from 'react'
// import { RingLoader } from 'react-spinners'

// const Transition = forwardRef(function Transition(
//   props: FadeProps & { children?: ReactElement<any, any> },
//   ref: Ref<unknown>
// ) {
//   return <Fade ref={ref} {...props} />
// })

// interface loadProps {
//   showLoading: boolean
// }

// const Loading = (props: loadProps) => {
//   const { showLoading } = props
//   const theme = useTheme()

//   return (
//     <Dialog fullWidth open={showLoading} maxWidth='xs' scroll='body' TransitionComponent={Transition}>
//       <DialogContent
//         sx={{
//           display: 'flex',
//           flexDirection: 'column',
//           alignItems: 'center',
//           justifyContent: 'center',
//           pb: theme => `${theme.spacing(8)} !important`,
//           px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
//           pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
//         }}
//       >
//         <Box sx={{ mb: 3 }}>
//           <RingLoader loading={showLoading} size={150} color={theme.palette.primary.main} />
//         </Box>
//         <Box>
//           <Typography variant='h5' sx={{ mb: 3 }}>
//             {t('loading')}...
//           </Typography>
//         </Box>
//       </DialogContent>
//     </Dialog>
//   )
// }

// export default Loading

import React from 'react'
import { t } from 'i18next'
import { Backdrop, CircularProgress, Typography } from '@mui/material'
import Image from 'next/image'

interface loadProps {
  showLoading: boolean
}

const Loading = (props: loadProps) => {
  const { showLoading } = props

  return (

    // zIndex: theme => theme.zIndex.drawer + 1
    <Backdrop open={showLoading} sx={{ color: '#fff', zIndex: 9999 }}>
    	<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Image src={'/eagle/logos/logo-eagle.png'} width={149} height={30} alt={'logo-eagle'} />
      	<CircularProgress color='inherit' disableShrink sx={{ mt: 6 }}/>
      	{/* <CircularProgress color='inherit' /> */}
    	<Typography variant='h6' color='inherit' component='div' sx={{ mt: 2 }}>
    	  {t('Harap Tunggu')}
    	</Typography>
    	</div>
    	</Backdrop>
  )
}

export default Loading

