import { useState, useEffect, useCallback } from 'react'
import {
    Box, Typography, Card, CardContent, Grid, TextField, Button,
    Select, MenuItem, FormControl, InputLabel, Alert, CircularProgress,
    Switch, FormControlLabel, Divider, Chip
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { Save, Visibility, VisibilityOff, Refresh } from '@mui/icons-material'
import { projectsAPI, kpisAPI } from '../services/api'
import { useProject } from '../hooks/useProject'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

const INDUSTRIES = ['saas', 'ecommerce', 'finance', 'healthcare', 'education', 'real_estate', 'manufacturing', 'consulting', 'retail', 'other']

export default function SettingsPage() {
    const { activeProject, refetch } = useProject()
    const { user } = useAuth()
    const projectId = activeProject?._id

    const [form, setForm] = useState({ name: '', description: '', industry: '' })
    const [kpis, setKpis] = useState([])
    const [saving, setSaving] = useState(false)
    const [refreshingKpis, setRefreshingKpis] = useState(false)
    const [togglingKpi, setTogglingKpi] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        if (activeProject) {
            setForm({ name: activeProject.name || '', description: activeProject.description || '', industry: activeProject.industry || 'other' })
        }
    }, [activeProject])

    const fetchKpis = useCallback(async () => {
        if (!projectId) return
        try {
            const res = await kpisAPI.getAll(projectId)
            setKpis(res.data?.kpis || [])
        } catch { /* silent */ }
    }, [projectId])

    useEffect(() => { fetchKpis() }, [fetchKpis])

    const handleSaveProject = async () => {
        if (!projectId) return
        setSaving(true); setError(null)
        try {
            await projectsAPI.update(projectId, form)
            await refetch()
            toast.success('Project settings saved')
        } catch (err) {
            setError(err.response?.data?.message || 'Save failed')
        } finally {
            setSaving(false)
        }
    }

    const handleRefreshKpis = async () => {
        setRefreshingKpis(true)
        try {
            await kpisAPI.refresh(projectId)
            await fetchKpis()
            toast.success('KPIs refreshed')
        } catch { toast.error('Refresh failed') }
        finally { setRefreshingKpis(false) }
    }

    const handleToggleKpi = async (kpiId) => {
        setTogglingKpi(kpiId)
        try {
            await kpisAPI.toggleVisibility(projectId, kpiId)
            fetchKpis()
        } catch { toast.error('Toggle failed') }
        finally { setTogglingKpi(null) }
    }

    const CATEGORY_COLORS = { sales: '#0176D3', marketing: '#9747FF', retention: '#2E844A', engagement: '#DD7A01' }

    if (!projectId) return (
        <Box sx={{ textAlign: 'center', py: 10 }}>
            <Typography sx={{ color: 'text.secondary', mb: 2 }}>No project selected</Typography>
            <Typography variant="body2" sx={{ color: 'text.disabled' }}>Select or create a project from the sidebar to access settings</Typography>
        </Box>
    )

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Settings</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>Project configuration and KPI management</Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            <Grid container spacing={3}>
                {/* Project info */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Card>
                        <CardContent>
                            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Project Settings</Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                <TextField fullWidth label="Project Name" size="small" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                                <TextField fullWidth label="Description" size="small" multiline rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                                <FormControl fullWidth size="small">
                                    <InputLabel>Industry</InputLabel>
                                    <Select value={form.industry} label="Industry" onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                                        {INDUSTRIES.map(i => <MenuItem key={i} value={i} sx={{ textTransform: 'capitalize' }}>{i.replace('_', ' ')}</MenuItem>)}
                                    </Select>
                                </FormControl>
                                <Button variant="contained" startIcon={saving ? <CircularProgress size={14} sx={{ color: 'inherit' }} /> : <Save />} onClick={handleSaveProject} disabled={saving}>
                                    {saving ? 'Saving…' : 'Save Changes'}
                                </Button>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Account info */}
                <Grid size={{ xs: 12, md: 6 }}>
                    <Card>
                        <CardContent>
                            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Account</Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {[
                                    { label: 'Name', value: user?.name },
                                    { label: 'Email', value: user?.email },
                                    { label: 'Company', value: user?.company || '—' },
                                    { label: 'Role', value: user?.role },
                                ].map(({ label, value }) => (
                                    <Box key={label}>
                                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'text.secondary', mb: 0.25 }}>{label}</Typography>
                                        <Typography sx={{ fontSize: '0.95rem', fontWeight: 600 }}>{value}</Typography>
                                    </Box>
                                ))}
                            </Box>
                        </CardContent>
                    </Card>

                    {/* Project meta */}
                    <Card sx={{ mt: 2 }}>
                        <CardContent>
                            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Project Info</Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>Project ID</Typography>
                                    <Typography sx={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'text.disabled' }}>{projectId?.slice(-8)}</Typography>
                                </Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>Created</Typography>
                                    <Typography sx={{ fontSize: '0.82rem' }}>{activeProject?.createdAt ? new Date(activeProject.createdAt).toLocaleDateString() : '—'}</Typography>
                                </Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>Industry</Typography>
                                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, textTransform: 'capitalize' }}>{activeProject?.industry || '—'}</Typography>
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* KPI Management */}
                <Grid size={{ xs: 12 }}>
                    <Card>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 700 }}>KPI Visibility</Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem' }}>Toggle which KPIs appear on your dashboard</Typography>
                                </Box>
                                <Button variant="outlined" size="small" startIcon={refreshingKpis ? <CircularProgress size={14} /> : <Refresh />} onClick={handleRefreshKpis} disabled={refreshingKpis}>
                                    Refresh All
                                </Button>
                            </Box>
                            <Grid container spacing={1.5}>
                                {kpis.map((kpi) => {
                                    const catColor = CATEGORY_COLORS[kpi.category] || '#0176D3'
                                    return (
                                        <Grid key={kpi._id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                                            <Box sx={{
                                                p: 1.5, border: `1px solid ${alpha(catColor, kpi.isVisible ? 0.25 : 0.1)}`,
                                                borderRadius: 2, background: alpha(catColor, kpi.isVisible ? 0.04 : 0),
                                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                                transition: 'all 0.2s',
                                            }}>
                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.25 }}>
                                                        <Chip label={kpi.category} size="small" sx={{ height: 16, fontSize: '0.58rem', fontWeight: 700, background: alpha(catColor, 0.12), color: catColor, '& .MuiChip-label': { px: 0.75 } }} />
                                                    </Box>
                                                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, opacity: kpi.isVisible ? 1 : 0.45 }}>{kpi.name}</Typography>
                                                    {kpi.currentValue !== undefined && kpi.currentValue !== null && (
                                                        <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled' }}>
                                                            {kpi.unit === 'currency' ? `$${(kpi.currentValue / 1000).toFixed(1)}K` : kpi.unit === 'percentage' ? `${kpi.currentValue?.toFixed(1)}%` : kpi.currentValue}
                                                        </Typography>
                                                    )}
                                                </Box>
                                                <Switch
                                                    size="small"
                                                    checked={kpi.isVisible}
                                                    disabled={togglingKpi === kpi._id}
                                                    onChange={() => handleToggleKpi(kpi._id)}
                                                    sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: catColor }, '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: catColor } }}
                                                />
                                            </Box>
                                        </Grid>
                                    )
                                })}
                            </Grid>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    )
}