import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './contexts/AuthContext'
import { ProjectProvider } from './contexts/ProjectContext'
import { useAuth } from './hooks/useAuth'
import AppLayout from './components/layout/AppLayout'
import DashboardPage from './pages/DashboardPage'
import CustomersPage from './pages/CustomersPage'
import SalesPage from './pages/SalesPage'
import AnalyticsPage from './pages/AnalyticsPage'
import UploadPage from './pages/UploadPage'
import AIAgentPage from './pages/AIAgentPage'
import SettingsPage from './pages/SettingsPage'
import AdminPage from './pages/AdminPage'
import { LoginPage, SignupPage } from './pages/LoginPage'
import { CircularProgress, Box } from '@mui/material'

const theme = createTheme({
    palette: {
        mode: 'light',
        primary: { main: '#0176D3' },
        secondary: { main: '#9747FF' },
        success: { main: '#2E844A' },
        warning: { main: '#DD7A01' },
        error: { main: '#C23934' },
        background: { default: '#F5F7FA', paper: '#FFFFFF' },
        text: { primary: '#1A2738', secondary: '#52616F', disabled: '#A8B7C7' },
    },
    typography: {
        fontFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
    },
    shape: { borderRadius: 10 },
    components: {
        MuiCard: {
            defaultProps: { elevation: 0 },
            styleOverrides: { root: { border: '1px solid #EAECEF' } },
        },
        MuiButton: {
            styleOverrides: {
                root: { textTransform: 'none', fontWeight: 600, borderRadius: 8 },
                containedPrimary: { background: 'linear-gradient(135deg, #0176D3, #1B96FF)', '&:hover': { background: 'linear-gradient(135deg, #015BAB, #0176D3)' } },
            },
        },
        MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
        MuiTableCell: { styleOverrides: { root: { borderColor: '#F0F1F3' } } },
    },
})

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth()
    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><CircularProgress /></Box>
    if (!user) return <Navigate to="/login" replace />
    return children
}

function AuthRoute({ children }) {
    const { user, loading } = useAuth()
    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><CircularProgress /></Box>
    if (user) return <Navigate to="/" replace />
    return children
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<AuthRoute><LoginPage /></AuthRoute>} />
            <Route path="/signup" element={<AuthRoute><SignupPage /></AuthRoute>} />
            <Route path="/" element={<ProtectedRoute><ProjectProvider><AppLayout /></ProjectProvider></ProtectedRoute>}>
                <Route index element={<DashboardPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="sales" element={<SalesPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="upload" element={<UploadPage />} />
                <Route path="ai" element={<AIAgentPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="admin" element={<AdminPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}

export default function App() {
    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <BrowserRouter>
                <AuthProvider>
                    <AppRoutes />
                </AuthProvider>
            </BrowserRouter>
            <Toaster position="top-right" toastOptions={{ style: { borderRadius: 8, fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '0.875rem' } }} />
        </ThemeProvider>
    )
}
