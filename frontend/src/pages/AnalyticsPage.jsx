import { useState, useEffect, useCallback } from 'react'
import {
    Box, Typography, Grid, Card, CardContent, CircularProgress,
    Alert, ToggleButtonGroup, ToggleButton, Chip
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import {
    AreaChart, Area, BarChart, Bar, LineChart, Line,
    PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { analyticsAPI } from '../services/api'
import { useProject } from '../hooks/useProject'

const DarkTooltip = ({ active, payload, label, formatter }) => {
    if (!active || !payload?.length) return null
    return (
        <Box sx={{ background: '#1A2738', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, px: 2, py: 1.5 }}>
            {label && <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.72rem', fontWeight: 600, mb: 0.5 }}>{label}</Typography>}
            {payload.map((p, i) => (
                <Typography key={i} sx={{ color: 'white', fontWeight: 700, fontSize: '0.85rem' }}>
                    {formatter ? formatter(p.value, p.name) : `${p.name}: ${p.value}`}
                </Typography>
            ))}
        </Box>
    )
}

const SectionHeader = ({ title, subtitle }) => (
    <Box sx={{ mb: 2 }}>
        <Typography variant="body2" sx={{ color: 'text.disabled', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', mb: 0.25 }}>{subtitle}</Typography>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>{title}</Typography>
    </Box>
)

const StatCard = ({ label, value, sub, color = '#0176D3' }) => (
    <Card sx={{ border: `1px solid ${alpha(color, 0.15)}` }}>
        <CardContent>
            <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'text.secondary', mb: 0.5 }}>{label}</Typography>
            <Typography sx={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.03em', color, lineHeight: 1.1 }}>{value ?? '—'}</Typography>
            {sub && <Typography sx={{ fontSize: '0.72rem', color: 'text.disabled', mt: 0.5 }}>{sub}</Typography>}
        </CardContent>
    </Card>
)

const RISK_COLORS = { high: '#C23934', medium: '#DD7A01', low: '#2E844A' }
const CHANNEL_COLORS = ['#0176D3', '#9747FF', '#2E844A', '#DD7A01', '#C23934', '#1B96FF']

export default function AnalyticsPage() {
    const { activeProject } = useProject()
    const projectId = activeProject?._id
    const [period, setPeriod] = useState('monthly')
    const [overview, setOverview] = useState(null)
    const [revenue, setRevenue] = useState([])
    const [churn, setChurn] = useState(null)
    const [marketing, setMarketing] = useState(null)
    const [sales, setSales] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const fetchAll = useCallback(async () => {
        if (!projectId) return
        setLoading(true); setError(null)
        try {
            const [ov, rv, ch, mk, sl] = await Promise.allSettled([
                analyticsAPI.getOverview(projectId),
                analyticsAPI.getRevenue(projectId, { period }),
                analyticsAPI.getChurn(projectId),
                analyticsAPI.getMarketing(projectId),
                analyticsAPI.getSales(projectId),
            ])
            if (ov.status === 'fulfilled') setOverview(ov.value.data)
            if (rv.status === 'fulfilled') setRevenue(rv.value.data?.data || [])
            if (ch.status === 'fulfilled') setChurn(ch.value.data)
            if (mk.status === 'fulfilled') setMarketing(mk.value.data)
            if (sl.status === 'fulfilled') setSales(sl.value.data)
        } catch { setError('Failed to load analytics') }
        finally { setLoading(false) }
    }, [projectId, period])

    useEffect(() => { fetchAll() }, [fetchAll])

    if (!projectId) return <Box sx={{ textAlign: 'center', py: 10 }}><Typography sx={{ color: 'text.secondary' }}>Select a project to view analytics</Typography></Box>

    const revenueChartData = revenue.map(d => ({ label: d._id, revenue: Math.round(d.revenue || 0), count: d.count }))
    const riskData = (overview?.riskBreakdown || []).map(d => ({ name: d._id, value: d.count }))
    const churnChartData = (churn?.churnByMonth || []).map(d => ({ label: d._id, count: d.count }))
    const channelData = marketing?.byChannel || []

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Analytics</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Full-funnel business intelligence</Typography>
                </Box>
                {loading && <CircularProgress size={24} />}
            </Box>

            {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

            {/* Overview KPIs */}
            {overview && (
                <>
                    <SectionHeader subtitle="Overview" title="Project Snapshot" />
                    <Grid container spacing={2} sx={{ mb: 3 }}>
                        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Customers" value={overview.customers?.total} sub={`${overview.customers?.active} active`} color="#0176D3" /></Grid>
                        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Revenue" value={`$${((overview.revenue?.total || 0) / 1000).toFixed(0)}K`} sub={`${overview.revenue?.transactionCount} txns`} color="#2E844A" /></Grid>
                        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Churned" value={overview.customers?.churned} sub="customers lost" color="#C23934" /></Grid>
                        <Grid size={{ xs: 6, sm: 3 }}><StatCard label="Total Deals" value={overview.deals?.total} sub={`${overview.deals?.byStage?.length || 0} stages`} color="#DD7A01" /></Grid>
                    </Grid>
                </>
            )}

            {/* Revenue over time */}
            <SectionHeader subtitle="Revenue" title="Revenue Over Time" />
            <Card sx={{ mb: 3 }}>
                <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Typography sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '0.85rem' }}>Paid transactions aggregated by period</Typography>
                        <ToggleButtonGroup value={period} exclusive onChange={(_, v) => v && setPeriod(v)} size="small"
                            sx={{ '& .MuiToggleButton-root': { fontSize: '0.7rem', fontWeight: 600, px: 1.5, py: 0.4, textTransform: 'none', '&.Mui-selected': { background: '#0176D3', color: 'white' } } }}>
                            <ToggleButton value="daily">Daily</ToggleButton>
                            <ToggleButton value="weekly">Weekly</ToggleButton>
                            <ToggleButton value="monthly">Monthly</ToggleButton>
                        </ToggleButtonGroup>
                    </Box>
                    <ResponsiveContainer width="100%" height={240}>
                        <AreaChart data={revenueChartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                            <defs>
                                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0176D3" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#0176D3" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: '#A8B7C7' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                            <Tooltip content={<DarkTooltip formatter={(v) => `$${v.toLocaleString()}`} />} />
                            <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0176D3" strokeWidth={2.5} fill="url(#revGrad)" dot={false} activeDot={{ r: 5, fill: '#0176D3', stroke: 'white', strokeWidth: 2 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* Churn + Risk */}
            <SectionHeader subtitle="Retention" title="Churn & Risk Analysis" />
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, md: 7 }}>
                    <Card>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2, alignItems: 'flex-start' }}>
                                <Box>
                                    <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>Churn Trend</Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem' }}>Monthly churned customers</Typography>
                                </Box>
                                {churn && (
                                    <Box sx={{ textAlign: 'right' }}>
                                        <Typography sx={{ fontSize: '1.4rem', fontWeight: 800, color: '#C23934', letterSpacing: '-0.03em' }}>{churn.churnRate}%</Typography>
                                        <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>churn rate</Typography>
                                    </Box>
                                )}
                            </Box>
                            <ResponsiveContainer width="100%" height={200}>
                                <LineChart data={churnChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 11, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<DarkTooltip formatter={(v) => `${v} churned`} />} />
                                    <Line type="monotone" dataKey="count" name="Churned" stroke="#C23934" strokeWidth={2.5} dot={{ r: 4, fill: '#C23934', stroke: 'white', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid size={{ xs: 12, md: 5 }}>
                    <Card sx={{ height: '100%' }}>
                        <CardContent>
                            <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Customer Risk Breakdown</Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 1 }}>{riskData.reduce((s, d) => s + d.value, 0)} analyzed</Typography>
                            <ResponsiveContainer width="100%" height={160}>
                                <PieChart>
                                    <Pie data={riskData} cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={3} dataKey="value" stroke="none">
                                        {riskData.map(d => <Cell key={d.name} fill={RISK_COLORS[d.name] || '#0176D3'} />)}
                                    </Pie>
                                    <Tooltip content={<DarkTooltip formatter={(v, n) => `${n}: ${v} customers`} />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 1 }}>
                                {riskData.map(d => (
                                    <Box key={d.name} sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: RISK_COLORS[d.name] }} />
                                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: 'text.secondary', textTransform: 'capitalize' }}>{d.name}</Typography>
                                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700 }}>{d.value}</Typography>
                                    </Box>
                                ))}
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Sales */}
            {sales && (
                <>
                    <SectionHeader subtitle="Sales" title="Pipeline & Win/Loss" />
                    <Grid container spacing={2} sx={{ mb: 3 }}>
                        <Grid size={{ xs: 12, md: 8 }}>
                            <Card>
                                <CardContent>
                                    <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 2 }}>Pipeline by Stage</Typography>
                                    <ResponsiveContainer width="100%" height={220}>
                                        <BarChart data={(sales.pipeline || []).map(d => ({ stage: d._id, count: d.count, value: d.totalValue }))} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={32}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                                            <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#A8B7C7' }} axisLine={false} tickLine={false} tickFormatter={v => v.replace('closed_', '').replace('_', ' ')} />
                                            <YAxis tick={{ fontSize: 11, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<DarkTooltip formatter={(v, n) => n === 'count' ? `${v} deals` : `$${(v / 1000).toFixed(0)}K`} />} />
                                            <Bar dataKey="count" name="count" fill="#0176D3" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                            <Card sx={{ height: '100%' }}>
                                <CardContent>
                                    <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 2 }}>Win / Loss Summary</Typography>
                                    <Box sx={{ textAlign: 'center', mb: 2 }}>
                                        <Typography sx={{ fontSize: '2.8rem', fontWeight: 800, color: '#2E844A', letterSpacing: '-0.04em' }}>{sales.winRate}%</Typography>
                                        <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary', fontWeight: 600 }}>Win Rate</Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                        {[
                                            { label: 'Won', value: sales.won?.count || 0, amount: sales.won?.totalValue || 0, color: '#2E844A' },
                                            { label: 'Lost', value: sales.lost?.count || 0, amount: sales.lost?.totalValue || 0, color: '#C23934' },
                                            { label: 'Avg Deal', value: `$${((sales.avgDealValue || 0) / 1000).toFixed(1)}K`, color: '#0176D3', noAmount: true },
                                        ].map(s => (
                                            <Box key={s.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.25, background: alpha(s.color, 0.06), borderRadius: 1.5 }}>
                                                <Typography sx={{ fontWeight: 600, fontSize: '0.82rem', color: 'text.secondary' }}>{s.label}</Typography>
                                                <Box sx={{ textAlign: 'right' }}>
                                                    <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', color: s.color }}>{s.value}</Typography>
                                                    {!s.noAmount && <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled' }}>${(s.amount / 1000).toFixed(0)}K</Typography>}
                                                </Box>
                                            </Box>
                                        ))}
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                </>
            )}

            {/* Marketing */}
            {channelData.length > 0 && (
                <>
                    <SectionHeader subtitle="Marketing" title="Channel Performance" />
                    <Card>
                        <CardContent>
                            <Grid container spacing={2}>
                                {channelData.map((ch, i) => (
                                    <Grid key={ch._id} size={{ xs: 12, sm: 6, md: 4 }}>
                                        <Box sx={{ p: 2, border: `1px solid ${alpha(CHANNEL_COLORS[i % CHANNEL_COLORS.length], 0.2)}`, borderRadius: 2, background: alpha(CHANNEL_COLORS[i % CHANNEL_COLORS.length], 0.03) }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                                                <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', color: CHANNEL_COLORS[i % CHANNEL_COLORS.length] }}>{ch._id?.replace('_', ' ')}</Typography>
                                                <Chip label={`ROAS ${ch.roas}x`} size="small" sx={{ fontWeight: 700, fontSize: '0.65rem', background: alpha(CHANNEL_COLORS[i % CHANNEL_COLORS.length], 0.12), color: CHANNEL_COLORS[i % CHANNEL_COLORS.length] }} />
                                            </Box>
                                            {[
                                                { label: 'Spend', value: `$${(ch.totalSpend / 1000).toFixed(1)}K` },
                                                { label: 'Revenue', value: `$${(ch.totalRevenue / 1000).toFixed(1)}K` },
                                                { label: 'Clicks', value: ch.totalClicks?.toLocaleString() },
                                                { label: 'CVR', value: `${ch.conversionRate}%` },
                                                { label: 'CPC', value: `$${ch.cpc}` },
                                            ].map(row => (
                                                <Box key={row.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.4 }}>
                                                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{row.label}</Typography>
                                                    <Typography sx={{ fontSize: '0.75rem', fontWeight: 600 }}>{row.value}</Typography>
                                                </Box>
                                            ))}
                                        </Box>
                                    </Grid>
                                ))}
                            </Grid>
                        </CardContent>
                    </Card>
                </>
            )}
        </Box>
    )
}