import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const STAGE_COLORS = {
    prospecting: '#A8B7C7', qualified: '#1B96FF', proposal: '#9747FF',
    negotiation: '#DD7A01', closed_won: '#2E844A', closed_lost: '#C23934',
}

const DarkTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
        <Box sx={{ background: '#1A2738', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, px: 2, py: 1.5 }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.72rem', mb: 0.5 }}>{label?.replace('closed_', '').replace('_', ' ')}</Typography>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '0.85rem' }}>{payload[0].value} deals</Typography>
        </Box>
    )
}

export default function PipelineChart({ data, loading }) {
    const chartData = (data || []).map(d => ({ stage: d._id, count: d.count, totalValue: d.totalValue || 0 }))

    return (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Pipeline by Stage</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 2 }}>Deal count per stage</Typography>
                {loading ? (
                    <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
                ) : chartData.length === 0 ? (
                    <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography sx={{ color: 'text.disabled', fontSize: '0.85rem' }}>No deals yet</Typography>
                    </Box>
                ) : (
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={28}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                            <XAxis dataKey="stage" tick={{ fontSize: 9, fill: '#A8B7C7' }} axisLine={false} tickLine={false} tickFormatter={v => v.replace('closed_', '').slice(0, 5)} />
                            <YAxis tick={{ fontSize: 10, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                            <Tooltip content={<DarkTooltip />} />
                            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                {chartData.map(d => <Cell key={d.stage} fill={STAGE_COLORS[d.stage] || '#0176D3'} />)}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}
