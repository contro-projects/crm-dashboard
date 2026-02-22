import { useState, useEffect, useCallback } from 'react'
import {
    Box, Typography, Grid, Card, CardContent, Chip, CircularProgress,
    Alert, Button, LinearProgress, Divider
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import {
    AutoAwesome as AIIcon, Refresh, TrendingUp, TrendingDown,
    Warning, CheckCircle, Lightbulb
} from '@mui/icons-material'
import { analyticsAPI, aiAPI } from '../services/api'
import { useProject } from '../hooks/useProject'
import toast from 'react-hot-toast'

const STAGE_COLORS = {
    prospecting: '#A8B7C7', qualified: '#1B96FF', proposal: '#9747FF',
    negotiation: '#DD7A01', closed_won: '#2E844A', closed_lost: '#C23934',
}

const IMPACT_COLORS = { high: '#C23934', medium: '#DD7A01', low: '#2E844A' }
const EFFORT_COLORS = { high: '#C23934', medium: '#DD7A01', low: '#2E844A' }
const SEVERITY_COLORS = { high: '#C23934', medium: '#DD7A01', low: '#2E844A' }
const CATEGORY_COLORS = { sales: '#0176D3', marketing: '#9747FF', retention: '#2E844A', engagement: '#DD7A01' }

const DarkTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
        <Box sx={{ background: '#1A2738', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, px: 2, py: 1.5 }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.72rem', mb: 0.5 }}>{label?.replace('closed_', '').replace('_', ' ')}</Typography>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '0.85rem' }}>{payload[0].value} deals</Typography>
            {payload[0].payload?.totalValue > 0 && <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.72rem' }}>${(payload[0].payload.totalValue / 1000).toFixed(0)}K value</Typography>}
        </Box>
    )
}

export default function SalesPage() {
    const { activeProject } = useProject()
    const projectId = activeProject?._id
    const [sales, setSales] = useState(null)
    const [anomalies, setAnomalies] = useState([])
    const [recommendations, setRecommendations] = useState([])
    const [loading, setLoading] = useState(false)
    const [aiLoading, setAiLoading] = useState(false)
    const [error, setError] = useState(null)

    const fetchSales = useCallback(async () => {
        if (!projectId) return
        setLoading(true)
        try {
            const res = await analyticsAPI.getSales(projectId)
            setSales(res.data)
        } catch { setError('Failed to load sales data') }
        finally { setLoading(false) }
    }, [projectId])

    const fetchAI = useCallback(async () => {
        if (!projectId) return
        setAiLoading(true)
        try {
            const [anomRes, recRes] = await Promise.allSettled([
                aiAPI.getAnomalies(projectId),
                aiAPI.getRecommendations(projectId),
            ])
            if (anomRes.status === 'fulfilled') setAnomalies(anomRes.value.data?.anomalies || [])
            if (recRes.status === 'fulfilled') setRecommendations(recRes.value.data?.recommendations || [])
        } catch { /* silent */ }
        finally { setAiLoading(false) }
    }, [projectId])

    useEffect(() => { fetchSales(); fetchAI() }, [fetchSales, fetchAI])

    if (!projectId) return <Box sx={{ textAlign: 'center', py: 10 }}><Typography sx={{ color: 'text.secondary' }}>Select a project to view sales</Typography></Box>

    const pipelineData = (sales?.pipeline || []).map(d => ({ stage: d._id, count: d.count, totalValue: d.totalValue || 0 }))

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Sales Pipeline</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>AI-powered pipeline analysis & recommendations</Typography>
                </Box>
                <Button variant="outlined" size="small" startIcon={loading ? <CircularProgress size={14} /> : <Refresh />} onClick={() => { fetchSales(); fetchAI() }} disabled={loading}>
                    Refresh
                </Button>
            </Box>

            {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

            {/* Win Rate Hero */}
            {sales && (
                <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #032D60 0%, #0176D3 100%)', border: 'none', overflow: 'hidden', position: 'relative' }}>
                    <Box sx={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
                    <CardContent sx={{ position: 'relative' }}>
                        <Grid container spacing={3} alignItems="center">
                            <Grid size={{ xs: 12, sm: 3 }}>
                                <Box sx={{ textAlign: 'center' }}>
                                    <Typography sx={{ fontSize: '3.5rem', fontWeight: 800, color: 'white', letterSpacing: '-0.05em', lineHeight: 1 }}>{sales.winRate}%</Typography>
                                    <Typography sx={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.85rem', fontWeight: 600 }}>Win Rate</Typography>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 9 }}>
                                <Grid container spacing={2}>
                                    {[
                                        { label: 'Deals Won', value: sales.won?.count || 0, sub: `$${((sales.won?.totalValue || 0) / 1000).toFixed(0)}K total`, color: '#4CAF82' },
                                        { label: 'Deals Lost', value: sales.lost?.count || 0, sub: `$${((sales.lost?.totalValue || 0) / 1000).toFixed(0)}K lost`, color: '#ff7675' },
                                        { label: 'Avg Deal Size', value: `$${((sales.avgDealValue || 0) / 1000).toFixed(1)}K`, sub: 'closed-won', color: '#74b9ff' },
                                    ].map(s => (
                                        <Grid key={s.label} size={{ xs: 4 }}>
                                            <Box>
                                                <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, color: s.color, letterSpacing: '-0.03em' }}>{s.value}</Typography>
                                                <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.78rem', fontWeight: 600 }}>{s.label}</Typography>
                                                <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.68rem' }}>{s.sub}</Typography>
                                            </Box>
                                        </Grid>
                                    ))}
                                </Grid>
                                <LinearProgress variant="determinate" value={parseFloat(sales.winRate) || 0}
                                    sx={{ mt: 2, height: 6, borderRadius: 4, background: 'rgba(255,255,255,0.15)', '& .MuiLinearProgress-bar': { background: '#4CAF82', borderRadius: 4 } }} />
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>
            )}

            {/* Pipeline Chart */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, md: 7 }}>
                    <Card>
                        <CardContent>
                            <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Pipeline by Stage</Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 2 }}>Deal count per stage</Typography>
                            {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box> : (
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={pipelineData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={30}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                                        <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#A8B7C7' }} axisLine={false} tickLine={false} tickFormatter={v => v.replace('closed_', '').slice(0, 6)} />
                                        <YAxis tick={{ fontSize: 11, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                                        <Tooltip content={<DarkTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
                                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                            {pipelineData.map(d => <Cell key={d.stage} fill={STAGE_COLORS[d.stage] || '#0176D3'} />)}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </CardContent>
                    </Card>
                </Grid>
                <Grid size={{ xs: 12, md: 5 }}>
                    <Card sx={{ height: '100%' }}>
                        <CardContent>
                            <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 1.5 }}>Stage Breakdown</Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                {pipelineData.map(d => (
                                    <Box key={d.stage}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                            <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, textTransform: 'capitalize' }}>{d.stage.replace('_', ' ')}</Typography>
                                            <Box sx={{ display: 'flex', gap: 1.5 }}>
                                                <Typography sx={{ fontSize: '0.82rem', fontWeight: 700 }}>{d.count}</Typography>
                                                {d.totalValue > 0 && <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>${(d.totalValue / 1000).toFixed(0)}K</Typography>}
                                            </Box>
                                        </Box>
                                        <LinearProgress variant="determinate" value={pipelineData.length ? (d.count / Math.max(...pipelineData.map(x => x.count))) * 100 : 0}
                                            sx={{ height: 4, borderRadius: 2, background: alpha(STAGE_COLORS[d.stage] || '#0176D3', 0.1), '& .MuiLinearProgress-bar': { background: STAGE_COLORS[d.stage] || '#0176D3', borderRadius: 2 } }} />
                                    </Box>
                                ))}
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* AI Anomalies */}
            <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <AIIcon sx={{ color: '#9747FF', fontSize: 20 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem' }}>AI-Detected Anomalies</Typography>
                    {aiLoading && <CircularProgress size={16} sx={{ color: '#9747FF' }} />}
                </Box>
                {anomalies.length === 0 && !aiLoading ? (
                    <Card>
                        <CardContent sx={{ textAlign: 'center', py: 3 }}>
                            <CheckCircle sx={{ color: '#2E844A', fontSize: 36, mb: 1 }} />
                            <Typography sx={{ color: 'text.secondary' }}>No anomalies detected — your pipeline looks healthy!</Typography>
                        </CardContent>
                    </Card>
                ) : (
                    <Grid container spacing={2}>
                        {anomalies.map((a, i) => (
                            <Grid key={i} size={{ xs: 12, sm: 6 }}>
                                <Card sx={{ border: `1px solid ${alpha(SEVERITY_COLORS[a.severity] || '#0176D3', 0.2)}` }}>
                                    <CardContent>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, alignItems: 'flex-start' }}>
                                            <Chip label={a.severity?.toUpperCase()} size="small" sx={{ fontWeight: 800, fontSize: '0.62rem', background: alpha(SEVERITY_COLORS[a.severity] || '#0176D3', 0.1), color: SEVERITY_COLORS[a.severity] || '#0176D3' }} />
                                            <Chip label={a.type?.replace('_', ' ')} size="small" variant="outlined" sx={{ fontSize: '0.62rem' }} />
                                        </Box>
                                        <Typography sx={{ fontWeight: 600, fontSize: '0.875rem', mb: 0.75 }}>{a.description}</Typography>
                                        {a.affectedCount > 0 && <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 1 }}>{a.affectedCount} affected</Typography>}
                                        {a.recommendation && (
                                            <Box sx={{ p: 1.25, background: alpha('#0176D3', 0.05), borderRadius: 1.5, border: `1px solid ${alpha('#0176D3', 0.1)}` }}>
                                                <Typography sx={{ fontSize: '0.78rem', color: '#0176D3', fontWeight: 500 }}>💡 {a.recommendation}</Typography>
                                            </Box>
                                        )}
                                    </CardContent>
                                </Card>
                            </Grid>
                        ))}
                    </Grid>
                )}
            </Box>

            {/* AI Recommendations */}
            <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <Lightbulb sx={{ color: '#DD7A01', fontSize: 20 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem' }}>AI Business Recommendations</Typography>
                    {aiLoading && <CircularProgress size={16} sx={{ color: '#DD7A01' }} />}
                </Box>
                {recommendations.length === 0 && !aiLoading ? (
                    <Card><CardContent sx={{ textAlign: 'center', py: 3 }}><Typography sx={{ color: 'text.secondary' }}>No recommendations yet — ensure you have enough data for AI analysis.</Typography></CardContent></Card>
                ) : (
                    <Grid container spacing={2}>
                        {recommendations.map((r, i) => {
                            const catColor = CATEGORY_COLORS[r.category] || '#0176D3'
                            return (
                                <Grid key={i} size={{ xs: 12, sm: 6 }}>
                                    <Card sx={{ height: '100%', border: `1px solid ${alpha(catColor, 0.15)}` }}>
                                        <CardContent>
                                            <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                                                <Chip label={r.category} size="small" sx={{ fontWeight: 700, fontSize: '0.62rem', background: alpha(catColor, 0.1), color: catColor }} />
                                                <Chip label={`Impact: ${r.impact}`} size="small" sx={{ fontWeight: 700, fontSize: '0.62rem', background: alpha(IMPACT_COLORS[r.impact] || '#0176D3', 0.1), color: IMPACT_COLORS[r.impact] || '#0176D3' }} />
                                                <Chip label={`Effort: ${r.effort}`} size="small" sx={{ fontWeight: 700, fontSize: '0.62rem', background: alpha(EFFORT_COLORS[r.effort] || '#0176D3', 0.06), color: EFFORT_COLORS[r.effort] || '#0176D3' }} />
                                            </Box>
                                            <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', mb: 0.75 }}>{r.title}</Typography>
                                            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.82rem', lineHeight: 1.6 }}>{r.description}</Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            )
                        })}
                    </Grid>
                )}
            </Box>
        </Box>
    )
}