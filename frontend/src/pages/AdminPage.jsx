import { useState, useEffect, useCallback } from 'react'
import {
    Box, Typography, Card, CardContent, Grid, Button,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Alert, CircularProgress, Avatar, Pagination, InputAdornment,
    Select, MenuItem, FormControl, InputLabel, Skeleton
} from '@mui/material'
import { Search, PersonOff, AdminPanelSettings, People, FolderOpen, CheckCircle } from '@mui/icons-material'
import { alpha } from '@mui/material/styles'
import { adminAPI } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

const LIMIT = 20

function UserDetailsDialog({ open, onClose, userId }) {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (open && userId) {
            setLoading(true)
            adminAPI.getUserWithProjects(userId)
                .then(res => setData(res.data))
                .catch(() => setData(null))
                .finally(() => setLoading(false))
        }
    }, [open, userId])

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
            <DialogTitle sx={{ fontWeight: 700 }}>User Details</DialogTitle>
            <DialogContent>
                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
                ) : data ? (
                    <Box>
                        <Box sx={{ mb: 2 }}>
                            {[
                                { label: 'Name', value: data.user?.name },
                                { label: 'Email', value: data.user?.email },
                                { label: 'Company', value: data.user?.company || '—' },
                                { label: 'Role', value: data.user?.role },
                                { label: 'Status', value: data.user?.isActive ? 'Active' : 'Inactive' },
                                { label: 'Joined', value: data.user?.createdAt ? new Date(data.user.createdAt).toLocaleDateString() : '—' },
                            ].map(({ label, value }) => (
                                <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75, borderBottom: '1px solid #F0F1F3' }}>
                                    <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>{label}</Typography>
                                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 600 }}>{value}</Typography>
                                </Box>
                            ))}
                        </Box>
                        <Typography sx={{ fontWeight: 700, mb: 1, mt: 2 }}>Projects ({data.projects?.length || 0})</Typography>
                        {(data.projects || []).map(p => (
                            <Box key={p._id} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                                <Typography sx={{ fontSize: '0.82rem' }}>{p.name}</Typography>
                                <Chip label={p.industry} size="small" sx={{ fontSize: '0.62rem' }} />
                            </Box>
                        ))}
                    </Box>
                ) : (
                    <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 3 }}>Failed to load user details</Typography>
                )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose} variant="outlined">Close</Button>
            </DialogActions>
        </Dialog>
    )
}

export default function AdminPage() {
    const { user } = useAuth()
    const [analytics, setAnalytics] = useState(null)
    const [users, setUsers] = useState([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(false)
    const [analyticsLoading, setAnalyticsLoading] = useState(false)
    const [selectedUserId, setSelectedUserId] = useState(null)
    const [detailsOpen, setDetailsOpen] = useState(false)
    const [actionLoading, setActionLoading] = useState(null)

    const fetchAnalytics = useCallback(async () => {
        setAnalyticsLoading(true)
        try {
            const res = await adminAPI.getPlatformAnalytics()
            setAnalytics(res.data)
        } catch {
            /* silent */
        } finally {
            setAnalyticsLoading(false)
        }
    }, [])

    const fetchUsers = useCallback(async () => {
        setLoading(true)
        try {
            const res = await adminAPI.getUsers({ page, limit: LIMIT, search: search || undefined })
            setUsers(res.data?.users || [])
            setTotal(res.data?.total || 0)
        } catch {
            /* silent */
        } finally {
            setLoading(false)
        }
    }, [page, search])

    useEffect(() => { fetchAnalytics() }, [fetchAnalytics])
    useEffect(() => { fetchUsers() }, [fetchUsers])

    const handleRoleToggle = async (userId, currentRole) => {
        const newRole = currentRole === 'admin' ? 'user' : 'admin'
        setActionLoading(userId)
        try {
            await adminAPI.updateRole(userId, newRole)
            toast.success(`Role updated to ${newRole}`)
            fetchUsers()
        } catch {
            toast.error('Failed to update role')
        } finally {
            setActionLoading(null)
        }
    }

    const handleDeactivate = async (userId) => {
        setActionLoading(userId + '_deactivate')
        try {
            await adminAPI.deactivateUser(userId)
            toast.success('User deactivated')
            fetchUsers()
        } catch {
            toast.error('Failed to deactivate user')
        } finally {
            setActionLoading(null)
        }
    }

    const initials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

    if (user?.role !== 'admin') {
        return (
            <Box sx={{ textAlign: 'center', py: 10 }}>
                <Typography variant="h5" sx={{ color: 'text.secondary', mb: 2 }}>Access Denied</Typography>
                <Typography variant="body2" sx={{ color: 'text.disabled' }}>You don't have permission to access this page</Typography>
            </Box>
        )
    }

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Admin Dashboard</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Platform administration and user management</Typography>
            </Box>

            <Grid container spacing={2} sx={{ mb: 3 }}>
                {[
                    { label: 'Total Users', value: analytics?.totals?.users, color: '#0176D3', icon: People },
                    { label: 'Active Users', value: analytics?.totals?.activeUsers, color: '#2E844A', icon: CheckCircle },
                    { label: 'Total Projects', value: analytics?.totals?.projects, color: '#9747FF', icon: FolderOpen },
                    { label: 'Total Customers', value: analytics?.totals?.customers, color: '#DD7A01', icon: People },
                ].map(({ label, value, color, icon: Icon }) => (
                    <Grid key={label} size={{ xs: 6, md: 3 }}>
                        <Card sx={{ border: `1px solid ${alpha(color, 0.15)}` }}>
                            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <Box sx={{ width: 40, height: 40, borderRadius: 2, background: alpha(color, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Icon sx={{ color, fontSize: 20 }} />
                                </Box>
                                <Box>
                                    {analyticsLoading ? (
                                        <Skeleton width={50} height={32} />
                                    ) : (
                                        <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em', color, lineHeight: 1 }}>{value ?? '—'}</Typography>
                                    )}
                                    <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontWeight: 600 }}>{label}</Typography>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            <Card>
                <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 2, flexWrap: 'wrap' }}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>User Management</Typography>
                        <TextField
                            size="small" placeholder="Search users…" value={search}
                            onChange={e => { setSearch(e.target.value); setPage(1) }}
                            sx={{ minWidth: 240 }}
                            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
                        />
                    </Box>

                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow sx={{ '& th': { fontWeight: 700, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', background: '#F8F9FC' } }}>
                                    <TableCell>User</TableCell>
                                    <TableCell>Company</TableCell>
                                    <TableCell>Role</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Joined</TableCell>
                                    <TableCell align="right">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {loading ? Array.from({ length: 8 }).map((_, i) => (
                                    <TableRow key={i}>
                                        {Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton height={24} /></TableCell>)}
                                    </TableRow>
                                )) : users.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>No users found</TableCell>
                                    </TableRow>
                                ) : users.map(u => (
                                    <TableRow key={u._id} hover>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                <Avatar sx={{ width: 32, height: 32, fontSize: '0.72rem', fontWeight: 700, background: `linear-gradient(135deg, ${alpha('#0176D3', 0.7)}, #0176D3)` }}>
                                                    {initials(u.name)}
                                                </Avatar>
                                                <Box>
                                                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{u.name}</Typography>
                                                    <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>{u.email}</Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell><Typography sx={{ fontSize: '0.83rem', color: 'text.secondary' }}>{u.company || '—'}</Typography></TableCell>
                                        <TableCell>
                                            <Chip label={u.role} size="small"
                                                sx={{ fontWeight: 700, fontSize: '0.68rem', background: alpha(u.role === 'admin' ? '#9747FF' : '#0176D3', 0.1), color: u.role === 'admin' ? '#9747FF' : '#0176D3' }} />
                                        </TableCell>
                                        <TableCell>
                                            <Chip label={u.isActive ? 'Active' : 'Inactive'} size="small"
                                                sx={{ fontWeight: 700, fontSize: '0.68rem', background: alpha(u.isActive ? '#2E844A' : '#C23934', 0.1), color: u.isActive ? '#2E844A' : '#C23934' }} />
                                        </TableCell>
                                        <TableCell><Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</Typography></TableCell>
                                        <TableCell align="right">
                                            <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                                                <Button size="small" variant="outlined" onClick={() => { setSelectedUserId(u._id); setDetailsOpen(true) }}
                                                    sx={{ fontSize: '0.7rem', py: 0.25 }}>
                                                    View
                                                </Button>
                                                <Button size="small" variant="outlined"
                                                    disabled={actionLoading === u._id || u._id === user._id}
                                                    onClick={() => handleRoleToggle(u._id, u.role)}
                                                    sx={{ fontSize: '0.7rem', py: 0.25, color: '#9747FF', borderColor: alpha('#9747FF', 0.4) }}>
                                                    {actionLoading === u._id ? <CircularProgress size={12} /> : u.role === 'admin' ? 'Demote' : 'Make Admin'}
                                                </Button>
                                                {u.isActive && u._id !== user._id && (
                                                    <Button size="small" variant="outlined"
                                                        disabled={actionLoading === u._id + '_deactivate'}
                                                        onClick={() => handleDeactivate(u._id)}
                                                        sx={{ fontSize: '0.7rem', py: 0.25, color: '#C23934', borderColor: alpha('#C23934', 0.4) }}>
                                                        {actionLoading === u._id + '_deactivate' ? <CircularProgress size={12} /> : 'Deactivate'}
                                                    </Button>
                                                )}
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    {total > LIMIT && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', pt: 2 }}>
                            <Pagination count={Math.ceil(total / LIMIT)} page={page} onChange={(_, v) => setPage(v)} color="primary" />
                        </Box>
                    )}
                </CardContent>
            </Card>

            <UserDetailsDialog open={detailsOpen} onClose={() => setDetailsOpen(false)} userId={selectedUserId} />
        </Box>
    )
}
