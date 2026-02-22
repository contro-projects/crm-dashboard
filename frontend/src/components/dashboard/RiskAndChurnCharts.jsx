import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material'
import { PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'

const RISK_COLORS = { high: '#C23934', medium: '#DD7A01', low: '#2E844A' }

const DarkTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null
    return (
        <Box sx={{ background: '#1A2738', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, px: 2, py: 1.5 }}>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '0.85rem' }}>
                {payload[0].name}: {payload[0].value}
            </Typography>
        </Box>
    )
}

export function RiskPieChart({ data, loading }) {
    const chartData = (data || []).map(d => ({ name: d._id, value: d.count }))

    return (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Risk Breakdown</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 1 }}>
                    {chartData.reduce((s, d) => s + d.value, 0)} customers analyzed
                </Typography>
                {loading ? (
                    <Skeleton variant="circular" width={140} height={140} sx={{ mx: 'auto', mt: 2 }} />
                ) : chartData.length === 0 ? (
                    <Box sx={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography sx={{ color: 'text.disabled', fontSize: '0.85rem' }}>No data</Typography>
                    </Box>
                ) : (
                    <>
                        <ResponsiveContainer width="100%" height={150}>
                            <PieChart>
                                <Pie data={chartData} cx="50%" cy="50%" innerRadius={42} outerRadius={65} paddingAngle={3} dataKey="value" stroke="none">
                                    {chartData.map(d => <Cell key={d.name} fill={RISK_COLORS[d.name] || '#0176D3'} />)}
                                </Pie>
                                <Tooltip content={<DarkTooltip />} />
                            </PieChart>
                        </ResponsiveContainer>
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 0.5, flexWrap: 'wrap' }}>
                            {chartData.map(d => (
                                <Box key={d.name} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: RISK_COLORS[d.name] }} />
                                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 600, color: 'text.secondary', textTransform: 'capitalize' }}>{d.name}</Typography>
                                    <Typography sx={{ fontSize: '0.7rem', fontWeight: 700 }}>{d.value}</Typography>
                                </Box>
                            ))}
                        </Box>
                    </>
                )}
            </CardContent>
        </Card>
    )
}

export function ChurnChart({ data, loading }) {
    const chartData = (data || []).map(d => ({ label: d._id, count: d.count }))

    return (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Churn Over Time</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 2 }}>Monthly churned customers</Typography>
                {loading ? (
                    <Skeleton variant="rectangular" height={150} sx={{ borderRadius: 1 }} />
                ) : chartData.length === 0 ? (
                    <Box sx={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography sx={{ color: 'text.disabled', fontSize: '0.85rem' }}>No churn data</Typography>
                    </Box>
                ) : (
                    <ResponsiveContainer width="100%" height={150}>
                        <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barSize={20}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 10, fill: '#A8B7C7' }} axisLine={false} tickLine={false} />
                            <Tooltip content={<DarkTooltip />} />
                            <Bar dataKey="count" fill="#C23934" radius={[3, 3, 0, 0]} opacity={0.8} />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </CardContent>
        </Card>
    )
}
