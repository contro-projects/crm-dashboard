import { Card, CardContent, Typography, Box, Skeleton, Chip } from '@mui/material'
import { alpha } from '@mui/material/styles'

const TYPE_COLORS = {
    call: '#0176D3', email: '#9747FF', meeting: '#2E844A',
    note: '#52616F', task: '#DD7A01', support_ticket: '#C23934',
    demo: '#1B96FF', follow_up: '#A85C00',
}

export default function RecentActivity({ activities, loading }) {
    return (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>Recent Activity</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.78rem', mb: 2 }}>Latest customer interactions</Typography>
                {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                        <Box key={i} sx={{ mb: 1.5 }}>
                            <Skeleton height={14} width="70%" />
                            <Skeleton height={12} width="40%" />
                        </Box>
                    ))
                ) : activities.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 3 }}>
                        <Typography sx={{ color: 'text.disabled', fontSize: '0.85rem' }}>No recent activity</Typography>
                    </Box>
                ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {activities.slice(0, 6).map((a) => {
                            const color = TYPE_COLORS[a.type] || '#0176D3'
                            return (
                                <Box key={a._id} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', background: color, mt: '6px', flexShrink: 0 }} />
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, lineHeight: 1.3 }} noWrap>
                                            {a.subject || a.type?.replace('_', ' ')}
                                        </Typography>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25, flexWrap: 'wrap' }}>
                                            {a.customer?.name && (
                                                <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>{a.customer.name}</Typography>
                                            )}
                                            <Chip label={a.type?.replace('_', ' ')} size="small" sx={{ height: 14, fontSize: '0.58rem', fontWeight: 700, background: alpha(color, 0.1), color, '& .MuiChip-label': { px: 0.5 } }} />
                                        </Box>
                                    </Box>
                                    <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled', flexShrink: 0, mt: 0.25 }}>
                                        {new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </Typography>
                                </Box>
                            )
                        })}
                    </Box>
                )}
            </CardContent>
        </Card>
    )
}
