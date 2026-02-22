import { useState, useEffect, useCallback } from 'react'
import {
    Box, Typography, Button, Card, CardContent, Grid, TextField, InputAdornment,
    Chip, Avatar, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
    Select, MenuItem, FormControl, InputLabel, Alert, CircularProgress,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    Tooltip, Skeleton, Pagination
} from '@mui/material'
import {
    Search, Add, Refresh, Delete, Edit, Visibility,
    TrendingUp, TrendingDown, Warning, CheckCircle, PersonOff
} from '@mui/icons-material'
import { alpha } from '@mui/material/styles'
import { customersAPI } from '../services/api'
import { useProject } from '../hooks/useProject'
import toast from 'react-hot-toast'

const RISK_CONFIG = {
    high: { color: '#C23934', bg: alpha('#C23934', 0.1), label: 'High Risk', icon: Warning },
    medium: { color: '#DD7A01', bg: alpha('#DD7A01', 0.1), label: 'Medium Risk', icon: TrendingDown },
    low: { color: '#2E844A', bg: alpha('#2E844A', 0.1), label: 'Low Risk', icon: TrendingUp },
}

const STATUS_CONFIG = {
    active: { color: '#2E844A', label: 'Active' },
    lead: { color: '#0176D3', label: 'Lead' },
    prospect: { color: '#9747FF', label: 'Prospect' },
    churned: { color: '#C23934', label: 'Churned' },
    inactive: { color: '#52616F', label: 'Inactive' },
}

const RiskChip = ({ level }) => {
    const cfg = RISK_CONFIG[level] || RISK_CONFIG.low
    const Icon = cfg.icon
    return (
        <Chip
            icon={<Icon style={{ fontSize: 12 }} />}
            label={cfg.label}
            size="small"
            sx={{ background: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.68rem', border: `1px solid ${alpha(cfg.color, 0.2)}`, '& .MuiChip-icon': { color: cfg.color } }}
        />
    )
}

const CustomerFormDialog = ({ open, onClose, onSaved, customer, projectId }) => {
    const isEdit = !!customer
    const [form, setForm] = useState({ name: '', email: '', phone: '', industry: '', segment: '', location: '', status: 'lead', subscriptionPlan: '', totalRevenue: '', notes: '' })
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (customer) {
            setForm({ name: customer.name || '', email: customer.email || '', phone: customer.phone || '', industry: customer.industry || '', segment: customer.segment || '', location: customer.location || '', status: customer.status || 'lead', subscriptionPlan: customer.subscriptionPlan || '', totalRevenue: customer.totalRevenue || '', notes: customer.notes || '' })
        } else {
            setForm({ name: '', email: '', phone: '', industry: '', segment: '', location: '', status: 'lead', subscriptionPlan: '', totalRevenue: '', notes: '' })
        }
        setError('')
    }, [customer, open])

    const handleSave = async () => {
        if (!form.name || !form.email) { setError('Name and email are required'); return }
        setSaving(true)
        try {
            if (isEdit) {
                await customersAPI.update(projectId, customer._id, form)
                toast.success('Customer updated')
            } else {
                await customersAPI.create(projectId, form)
                toast.success('Customer created')
            }
            onSaved()
            onClose()
        } catch (err) {
            setError(err.response?.data?.message || 'Save failed')
        } finally {
            setSaving(false)
        }
    }

    const f = (label, key, props = {}) => (
        <TextField fullWidth label={label} size="small" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    )

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
            <DialogTitle sx={{ fontWeight: 700 }}>{isEdit ? 'Edit Customer' : 'New Customer'}</DialogTitle>
            <DialogContent sx={{ pt: '16px !important' }}>
                {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Full Name *', 'name')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Email *', 'email', { type: 'email' })}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Phone', 'phone')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Industry', 'industry')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Segment', 'segment')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Location', 'location')}</Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Status</InputLabel>
                            <Select value={form.status} label="Status" onChange={(e) => setForm({ ...form, status: e.target.value })}>
                                {Object.entries(STATUS_CONFIG).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>{f('Subscription Plan', 'subscriptionPlan')}</Grid>
                    <Grid size={{ xs: 12 }}>{f('Total Revenue ($)', 'totalRevenue', { type: 'number' })}</Grid>
                    <Grid size={{ xs: 12 }}>{f('Notes', 'notes', { multiline: true, rows: 2 })}</Grid>
                </Grid>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} variant="outlined">Cancel</Button>
                <Button onClick={handleSave} variant="contained" disabled={saving} startIcon={saving ? <CircularProgress size={14} /> : null}>
                    {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Customer'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

const InsightsDialog = ({ open, onClose, customer, projectId }) => {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (open && customer) {
            setLoading(true)
            customersAPI.getInsights(projectId, customer._id)
                .then(res => setData(res.data))
                .catch(() => setData(null))
                .finally(() => setLoading(false))
        }
    }, [open, customer, projectId])

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
            <DialogTitle sx={{ fontWeight: 700 }}>AI Insights — {customer?.name}</DialogTitle>
            <DialogContent>
                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
                ) : data ? (
                    <Box>
                        {data.cached && <Chip label="Cached (< 24h)" size="small" variant="outlined" sx={{ mb: 2 }} />}
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, textTransform: 'uppercase', color: 'text.secondary', fontSize: '0.72rem', letterSpacing: '0.08em' }}>Insights</Typography>
                        {(data.insights || []).map((ins, i) => (
                            <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.5, p: 1.5, background: alpha('#0176D3', 0.05), borderRadius: 2, border: `1px solid ${alpha('#0176D3', 0.1)}` }}>
                                <Chip label={ins.type} size="small" sx={{ fontSize: '0.62rem', fontWeight: 700, flexShrink: 0 }} />
                                <Typography variant="body2" sx={{ fontSize: '0.83rem' }}>{ins.text}</Typography>
                            </Box>
                        ))}
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, mt: 2, textTransform: 'uppercase', color: 'text.secondary', fontSize: '0.72rem', letterSpacing: '0.08em' }}>Recommended Actions</Typography>
                        {(data.actions || []).map((a, i) => (
                            <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1, alignItems: 'flex-start' }}>
                                <Chip label={a.priority} size="small" color={a.priority === 'high' ? 'error' : a.priority === 'medium' ? 'warning' : 'default'} sx={{ fontSize: '0.62rem', fontWeight: 700, flexShrink: 0 }} />
                                <Typography variant="body2" sx={{ fontSize: '0.83rem', pt: 0.25 }}>{a.action}</Typography>
                            </Box>
                        ))}
                    </Box>
                ) : (
                    <Typography sx={{ color: 'text.secondary', py: 3, textAlign: 'center' }}>Could not load insights</Typography>
                )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} variant="outlined">Close</Button>
            </DialogActions>
        </Dialog>
    )
}

export default function CustomersPage() {
    const { activeProject } = useProject()
    const projectId = activeProject?._id
    const [customers, setCustomers] = useState([])
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [loading, setLoading] = useState(false)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [riskFilter, setRiskFilter] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editCustomer, setEditCustomer] = useState(null)
    const [insightsOpen, setInsightsOpen] = useState(false)
    const [insightsCustomer, setInsightsCustomer] = useState(null)
    const [deleting, setDeleting] = useState(null)
    const [recomputing, setRecomputing] = useState(false)
    const LIMIT = 20

    const fetchCustomers = useCallback(async () => {
        if (!projectId) return
        setLoading(true)
        try {
            const res = await customersAPI.getAll(projectId, { page, limit: LIMIT, search: search || undefined, status: statusFilter || undefined, riskLevel: riskFilter || undefined })
            setCustomers(res.data.customers || [])
            setTotal(res.data.total || 0)
        } catch { toast.error('Failed to load customers') }
        finally { setLoading(false) }
    }, [projectId, page, search, statusFilter, riskFilter])

    useEffect(() => { fetchCustomers() }, [fetchCustomers])

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this customer?')) return
        setDeleting(id)
        try {
            await customersAPI.delete(projectId, id)
            toast.success('Customer deleted')
            fetchCustomers()
        } catch { toast.error('Delete failed') }
        finally { setDeleting(null) }
    }

    const handleRecompute = async () => {
        setRecomputing(true)
        try {
            await customersAPI.recomputeRisk(projectId)
            toast.success('Risk scores recomputed')
            fetchCustomers()
        } catch { toast.error('Recompute failed') }
        finally { setRecomputing(false) }
    }

    const handleEdit = (c) => { setEditCustomer(c); setFormOpen(true) }
    const handleInsights = (c) => { setInsightsCustomer(c); setInsightsOpen(true) }
    const handleNew = () => { setEditCustomer(null); setFormOpen(true) }

    const initials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

    if (!projectId) return (
        <Box sx={{ textAlign: 'center', py: 10 }}>
            <Typography variant="h6" sx={{ color: 'text.secondary' }}>Select a project to view customers</Typography>
        </Box>
    )

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Customers</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>{total} customers in this project</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="outlined" size="small" startIcon={recomputing ? <CircularProgress size={14} /> : <Refresh />} onClick={handleRecompute} disabled={recomputing}>
                        Recompute Risk
                    </Button>
                    <Button variant="contained" startIcon={<Add />} onClick={handleNew}>New Customer</Button>
                </Box>
            </Box>

            {/* Filters */}
            <Card sx={{ mb: 2 }}>
                <CardContent sx={{ py: '12px !important' }}>
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                        <TextField size="small" placeholder="Search name or email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                            sx={{ minWidth: 260 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }} />
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                            <InputLabel>Status</InputLabel>
                            <Select value={statusFilter} label="Status" onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
                                <MenuItem value="">All</MenuItem>
                                {Object.entries(STATUS_CONFIG).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
                            </Select>
                        </FormControl>
                        <FormControl size="small" sx={{ minWidth: 140 }}>
                            <InputLabel>Risk Level</InputLabel>
                            <Select value={riskFilter} label="Risk Level" onChange={(e) => { setRiskFilter(e.target.value); setPage(1) }}>
                                <MenuItem value="">All</MenuItem>
                                <MenuItem value="high">High</MenuItem>
                                <MenuItem value="medium">Medium</MenuItem>
                                <MenuItem value="low">Low</MenuItem>
                            </Select>
                        </FormControl>
                    </Box>
                </CardContent>
            </Card>

            {/* Table */}
            <Card>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ '& th': { fontWeight: 700, fontSize: '0.75rem', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', background: '#F8F9FC' } }}>
                                <TableCell>Customer</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Risk</TableCell>
                                <TableCell>Revenue</TableCell>
                                <TableCell>Industry</TableCell>
                                <TableCell>Plan</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? Array.from({ length: 8 }).map((_, i) => (
                                <TableRow key={i}>
                                    {Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton height={24} /></TableCell>)}
                                </TableRow>
                            )) : customers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>No customers found</TableCell>
                                </TableRow>
                            ) : customers.map((c) => {
                                const cfg = STATUS_CONFIG[c.status] || STATUS_CONFIG.lead
                                return (
                                    <TableRow key={c._id} hover sx={{ '&:hover': { background: alpha('#0176D3', 0.02) } }}>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                <Avatar sx={{ width: 34, height: 34, fontSize: '0.72rem', fontWeight: 700, background: `linear-gradient(135deg, ${alpha('#0176D3', 0.7)}, #0176D3)` }}>
                                                    {initials(c.name)}
                                                </Avatar>
                                                <Box>
                                                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{c.name}</Typography>
                                                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{c.email}</Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip label={cfg.label} size="small" sx={{ background: alpha(cfg.color, 0.1), color: cfg.color, fontWeight: 700, fontSize: '0.68rem' }} />
                                        </TableCell>
                                        <TableCell><RiskChip level={c.riskLevel} /></TableCell>
                                        <TableCell>
                                            <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                                                {c.totalRevenue ? `$${(c.totalRevenue / 1000).toFixed(1)}K` : '—'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell><Typography sx={{ fontSize: '0.83rem', color: 'text.secondary' }}>{c.industry || '—'}</Typography></TableCell>
                                        <TableCell><Typography sx={{ fontSize: '0.83rem', color: 'text.secondary' }}>{c.subscriptionPlan || '—'}</Typography></TableCell>
                                        <TableCell align="right">
                                            <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                                                <Tooltip title="AI Insights"><IconButton size="small" onClick={() => handleInsights(c)} sx={{ color: '#9747FF' }}><Visibility fontSize="small" /></IconButton></Tooltip>
                                                <Tooltip title="Edit"><IconButton size="small" onClick={() => handleEdit(c)} sx={{ color: 'text.secondary' }}><Edit fontSize="small" /></IconButton></Tooltip>
                                                <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(c._id)} disabled={deleting === c._id} sx={{ color: '#C23934' }}>{deleting === c._id ? <CircularProgress size={14} /> : <Delete fontSize="small" />}</IconButton></Tooltip>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
                {total > LIMIT && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                        <Pagination count={Math.ceil(total / LIMIT)} page={page} onChange={(_, v) => setPage(v)} color="primary" />
                    </Box>
                )}
            </Card>

            <CustomerFormDialog open={formOpen} onClose={() => setFormOpen(false)} onSaved={fetchCustomers} customer={editCustomer} projectId={projectId} />
            <InsightsDialog open={insightsOpen} onClose={() => setInsightsOpen(false)} customer={insightsCustomer} projectId={projectId} />
        </Box>
    )
}