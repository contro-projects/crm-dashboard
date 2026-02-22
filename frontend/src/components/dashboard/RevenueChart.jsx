import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const DarkTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
        <Box sx={{ background: '#1A2738', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, px: 2, py: 1.5 }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.72rem', mb: 0.5 }}>{label}</Typography>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '0.85rem' }}>
                ${(payload[0].value / 1000).toFixed(1)}K
            </Typography>
        </Box>
    )
}

export default function RevenueChart({ data, loading }) {
    const chartData = (data || []).map(d => ({ label: d._id, revenue: Math.round(d.revenue || 0) }))

    return (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Revenue Over Time</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 2 }}>Monthly paid transactions</Typography>
                {loading ? (
                    <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
                ) : chartData.length === 0 ? (
                    <Box sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography sx={{ color: 'text.disabled', fontSize: '0.85rem' }}>No revenue data yet</Typography>
                    </Box>
                ) : (
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0176D3" stopOpacity={0.15} />
                                    <stop offset="95%" stopColor="#0176D3" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: '#A8B7C7' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} />
                            <Tooltip content={<DarkTooltip />} />
                            <Area type="monotone" dataKey="revenue" stroke="#0176D3" strokeWidth={2.5} fill="url(#revenueGrad)" dot={false} activeDot={{ r: 4, fill: '#0176D3' }} />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}
