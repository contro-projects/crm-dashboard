import { useState, useEffect, useCallback } from 'react'
import {
    Box, Grid, Typography, Button, Chip, Alert, CircularProgress,
    Card, CardContent, LinearProgress
} from '@mui/material'
import { Refresh as RefreshIcon, TrendingUp, People, AttachMoney, Warning } from '@mui/icons-material'
import { alpha } from '@mui/material/styles'
import { analyticsAPI, kpisAPI } from '../services/api'
import { useProject } from '../hooks/useProject'
import KPICard from '../components/common/KPICard'
import RevenueChart from '../components/dashboard/RevenueChart'
import PipelineChart from '../components/dashboard/PipelineChart'
import { RiskPieChart, ChurnChart } from '../components/dashboard/RiskAndChurnCharts'
import RecentActivity from '../components/dashboard/RecentActivity'

const SectionHeader = ({ title, subtitle }) => (
    <Box sx={{ mb: 2, mt: 1 }}>
        <Typography variant="subtitle2" sx={{ color: 'text.disabled', mb: 0.25, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.08em' }}>{subtitle}</Typography>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '0.95rem' }}>{title}</Typography>
    </Box>
)

export default function DashboardPage() {
    const { activeProject, loading: projectLoading } = useProject()
    const projectId = activeProject?._id || null

    const [kpis, setKpis] = useState([])
    const [overview, setOverview] = useState(null)
    const [revenueData, setRevenueData] = useState([])
    const [salesData, setSalesData] = useState(null)
    const [churnData, setChurnData] = useState(null)
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState(null)

    const fetchAll = useCallback(async () => {
        if (!projectId) return
        setLoading(true)
        setError(null)
        try {
            const [kpiRes, overviewRes, revenueRes, salesRes, churnRes] = await Promise.allSettled([
                kpisAPI.getAll(projectId),
                analyticsAPI.getOverview(projectId),
                analyticsAPI.getRevenue(projectId, { period: 'monthly' }),
                analyticsAPI.getSales(projectId),
                analyticsAPI.getChurn(projectId),
            ])
            if (kpiRes.status === 'fulfilled') setKpis(kpiRes.value.data?.kpis || [])
            if (overviewRes.status === 'fulfilled') setOverview(overviewRes.value.data)
            if (revenueRes.status === 'fulfilled') setRevenueData(revenueRes.value.data?.data || [])
            if (salesRes.status === 'fulfilled') setSalesData(salesRes.value.data)
            if (churnRes.status === 'fulfilled') setChurnData(churnRes.value.data)
        } catch {
            setError('Some data could not be loaded.')
        } finally {
            setLoading(false)
        }
    }, [projectId])

    useEffect(() => { fetchAll() }, [fetchAll])

    const handleRefresh = async () => {
        if (!projectId) return
        setRefreshing(true)
        try {
            await kpisAPI.refresh(projectId)
            await fetchAll()
            alert('KPIs refreshed')
        } catch {
            setError('Refresh failed.')
        } finally {
            setRefreshing(false)
        }
    }

    if (!projectId && !projectLoading) {
        return (
            <Box sx={{ textAlign: 'center', py: 12 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>No project selected</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Create or select a project from the sidebar to get started
                </Typography>
            </Box>
        )
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em', mb: 0.5 }}>Dashboard</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    {activeProject && (
                        <Chip label={activeProject.name} size="small" color="primary" variant="outlined"
                            sx={{ fontWeight: 600, fontSize: '0.7rem', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }} />
                    )}
                    <Button variant="outlined" size="small"
                        startIcon={refreshing ? <CircularProgress size={14} /> : <RefreshIcon />}
                        onClick={handleRefresh} disabled={refreshing || !projectId} sx={{ fontSize: '0.8rem' }}>
                        Refresh KPIs
                    </Button>
                </Box>
            </Box>

            {error && <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            {kpis.length > 0 && (
                <>
                    <SectionHeader subtitle="Performance Metrics" title="Key Performance Indicators" />
                    <Grid container spacing={2} sx={{ mb: 3 }}>
                        {kpis.slice(0, 8).map((kpi) => (
                            <Grid key={kpi.key || kpi._id} size={{ xs: 12, sm: 6, md: 3 }}>
                                <KPICard kpi={kpi} loading={loading} />
                            </Grid>
                        ))}
                    </Grid>
                </>
            )}

            {overview && (
                <Grid container spacing={2} sx={{ mb: 3 }}>
                    {[
                        { label: 'Total Customers', value: overview.customers?.total, icon: People, color: '#0176D3', sub: `${overview.customers?.active} active` },
                        { label: 'Total Revenue', value: `$${((overview.revenue?.total || 0) / 1000).toFixed(0)}K`, icon: AttachMoney, color: '#2E844A', sub: `${overview.revenue?.transactionCount} transactions` },
                        { label: 'At-Risk Customers', value: overview.riskBreakdown?.find(r => r._id === 'high')?.count || 0, icon: Warning, color: '#C23934', sub: 'High risk level' },
                        { label: 'Total Deals', value: overview.deals?.total, icon: TrendingUp, color: '#DD7A01', sub: `${overview.deals?.byStage?.length || 0} stages` },
                    ].map((stat) => {
                        const Icon = stat.icon
                        return (
                            <Grid key={stat.label} size={{ xs: 12, sm: 6, md: 3 }}>
                                <Card sx={{ border: `1px solid ${alpha(stat.color, 0.15)}` }}>
                                    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                        <Box sx={{ width: 44, height: 44, borderRadius: 2.5, background: alpha(stat.color, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <Icon sx={{ color: stat.color, fontSize: 22 }} />
                                        </Box>
                                        <Box>
                                            <Typography sx={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{stat.value ?? '—'}</Typography>
                                            <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' }}>{stat.label}</Typography>
                                            <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled' }}>{stat.sub}</Typography>
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Grid>
                        )
                    })}
                </Grid>
            )}

            <SectionHeader subtitle="Financial Analytics" title="Revenue & Sales" />
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, md: 7 }}>
                    <RevenueChart data={revenueData} loading={loading && !!projectId} />
                </Grid>
                <Grid size={{ xs: 12, md: 5 }}>
                    <PipelineChart data={salesData?.pipeline || []} loading={loading && !!projectId} />
                </Grid>
            </Grid>

            <SectionHeader subtitle="Customer Health" title="Retention & Risk" />
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <RiskPieChart data={overview?.riskBreakdown || []} loading={loading && !!projectId} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                    <ChurnChart data={churnData?.churnByMonth || []} loading={loading && !!projectId} />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                    <RecentActivity activities={overview?.recentActivity || []} loading={loading && !!projectId} />
                </Grid>
            </Grid>

            {salesData && (
                <Box sx={{ mb: 3 }}>
                    <SectionHeader subtitle="Sales Performance" title="Win / Loss Analysis" />
                    <Card>
                        <CardContent>
                            <Grid container spacing={3} alignItems="center">
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <Box sx={{ textAlign: 'center' }}>
                                        <Typography sx={{ fontSize: '2.5rem', fontWeight: 800, color: '#2E844A', letterSpacing: '-0.04em' }}>{salesData.winRate ?? 0}%</Typography>
                                        <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: 'text.secondary' }}>Win Rate</Typography>
                                    </Box>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 8 }}>
                                    <Box sx={{ display: 'flex', gap: 3, justifyContent: 'center', mb: 2 }}>
                                        {[
                                            { label: 'Deals Won', value: salesData.won?.count || 0, amount: salesData.won?.totalValue || 0, color: '#2E844A' },
                                            { label: 'Deals Lost', value: salesData.lost?.count || 0, amount: salesData.lost?.totalValue || 0, color: '#C23934' },
                                            { label: 'Avg Deal Size', value: `$${((salesData.avgDealValue || 0) / 1000).toFixed(1)}K`, color: '#0176D3', noAmount: true },
                                        ].map(s => (
                                            <Box key={s.label} sx={{ textAlign: 'center' }}>
                                                <Typography sx={{ fontSize: '1.5rem', fontWeight: 800, color: s.color, letterSpacing: '-0.03em' }}>{s.value}</Typography>
                                                <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: 'text.secondary' }}>{s.label}</Typography>
                                                {!s.noAmount && <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled' }}>${(s.amount / 1000).toFixed(0)}K value</Typography>}
                                            </Box>
                                        ))}
                                    </Box>
                                    <LinearProgress variant="determinate" value={parseFloat(salesData.winRate) || 0}
                                        sx={{ height: 8, borderRadius: 4, background: alpha('#C23934', 0.15), '& .MuiLinearProgress-bar': { background: '#2E844A', borderRadius: 4 } }} />
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>
                </Box>
            )}
        </Box>
    )
}
