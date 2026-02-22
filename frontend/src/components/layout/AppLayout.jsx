import { Box } from '@mui/material'
import { Outlet } from 'react-router-dom'
import Sidebar, { DRAWER_WIDTH } from './Sidebar'

export default function AppLayout() {
    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', background: '#F5F7FA' }}>
            <Sidebar />
            <Box
                component="main"
                sx={{
                    flex: 1,
                    ml: `${DRAWER_WIDTH}px`,
                    p: 3,
                    minHeight: '100vh',
                    overflow: 'auto',
                    maxWidth: `calc(100vw - ${DRAWER_WIDTH}px)`,
                }}
            >
                <Outlet />
            </Box>
        </Box>
    )
}
