import { Box, Card, CardContent, Typography, Skeleton } from '@mui/material'
import { TrendingUp, TrendingDown } from '@mui/icons-material'
import { alpha } from '@mui/material/styles'

const CATEGORY_COLORS = {
    sales: '#0176D3',
    marketing: '#9747FF',
    retention: '#2E844A',
    engagement: '#DD7A01',
}

function formatValue(value, unit) {
    if (value === null || value === undefined) return '—'
    if (unit === 'currency') {
        if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
        if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`
        return `$${value.toFixed(0)}`
    }
    if (unit === 'percentage') return `${value.toFixed(1)}%`
    if (unit === 'days') return `${value.toFixed(1)}d`
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`
    return typeof value === 'number' ? value.toFixed(value % 1 !== 0 ? 1 : 0) : value
}

export default function KPICard({ kpi, loading }) {
    const color = CATEGORY_COLORS[kpi.category] || '#0176D3'
    const positive = kpi.changePercent >= 0

    const isGoodIncrease = !['churn_rate', 'avg_response_time', 'support_tickets'].includes(kpi.key)
    const trending = positive === isGoodIncrease ? 'up' : 'down'

    if (loading) return (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Skeleton width="60%" height={16} sx={{ mb: 1 }} />
                <Skeleton width="80%" height={36} sx={{ mb: 0.5 }} />
                <Skeleton width="40%" height={14} />
            </CardContent>
        </Card>
    )

    return (
        <Card sx={{ height: '100%', border: `1px solid ${alpha(color, 0.12)}`, transition: 'all 0.2s', '&:hover': { borderColor: alpha(color, 0.3), boxShadow: `0 4px 20px ${alpha(color, 0.1)}` } }}>
            <CardContent sx={{ pb: '12px !important' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'text.secondary', lineHeight: 1.3 }}>
                        {kpi.name}
                    </Typography>
                    <Box sx={{ px: 0.75, py: 0.25, borderRadius: 1, background: alpha(color, 0.08) }}>
                        <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            {kpi.category}
                        </Typography>
                    </Box>
                </Box>

                <Typography sx={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.04em', color, lineHeight: 1, mb: 1 }}>
                    {formatValue(kpi.currentValue, kpi.unit)}
                </Typography>

                {kpi.changePercent !== null && kpi.changePercent !== undefined && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {trending === 'up' ? (
                            <TrendingUp sx={{ fontSize: 14, color: '#2E844A' }} />
                        ) : (
                            <TrendingDown sx={{ fontSize: 14, color: '#C23934' }} />
                        )}
                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: trending === 'up' ? '#2E844A' : '#C23934' }}>
                            {positive ? '+' : ''}{kpi.changePercent?.toFixed(1)}%
                        </Typography>
                        <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled' }}>vs prev</Typography>
                    </Box>
                )}

                {kpi.previousValue !== null && kpi.previousValue !== undefined && (
                    <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled', mt: 0.25 }}>
                        prev: {formatValue(kpi.previousValue, kpi.unit)}
                    </Typography>
                )}
            </CardContent>
        </Card>
    )
}
