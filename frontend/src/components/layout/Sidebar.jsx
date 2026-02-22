import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
    Box, Typography, Drawer, List, ListItem, ListItemButton,
    ListItemIcon, ListItemText, Divider, Button, Avatar,
    Menu, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Select, FormControl, InputLabel, CircularProgress, Chip,
    IconButton, Tooltip
} from '@mui/material'
import {
    Dashboard, People, Analytics, BarChart, CloudUpload,
    Settings, AdminPanelSettings, SmartToy, Logout,
    Add, ExpandMore, FolderOpen, Delete, CheckCircle
} from '@mui/icons-material'
import { alpha } from '@mui/material/styles'
import { useAuth } from '../../hooks/useAuth'
import { useProject } from '../../hooks/useProject'
import toast from 'react-hot-toast'

const DRAWER_WIDTH = 240

const NAV_ITEMS = [
    { label: 'Dashboard', icon: Dashboard, path: '/' },
    { label: 'Customers', icon: People, path: '/customers' },
    { label: 'Sales', icon: BarChart, path: '/sales' },
    { label: 'Analytics', icon: Analytics, path: '/analytics' },
    { label: 'Data Upload', icon: CloudUpload, path: '/upload' },
    { label: 'AI Agent', icon: SmartToy, path: '/ai' },
]

const INDUSTRIES = [
    'saas', 'ecommerce', 'healthcare', 'fintech', 'real_estate',
    'agency', 'manufacturing', 'consulting', 'education', 'logistics',
    'subscription', 'local_retail', 'marketing_agency', 'coaching', 'other'
]

function CreateProjectDialog({ open, onClose }) {
    const { createProject } = useProject()
    const [form, setForm] = useState({ name: '', description: '', industry: 'saas' })
    const [loading, setLoading] = useState(false)

    const handleCreate = async () => {
        if (!form.name.trim()) return
        setLoading(true)
        try {
            await createProject(form)
            toast.success('Project created!')
            setForm({ name: '', description: '', industry: 'saas' })
            onClose()
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create project')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
            <DialogTitle sx={{ fontWeight: 700 }}>New Project</DialogTitle>
            <DialogContent sx={{ pt: '12px !important', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField fullWidth label="Project Name" size="small" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} autoFocus />
                <TextField fullWidth label="Description" size="small" multiline rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                <FormControl fullWidth size="small">
                    <InputLabel>Industry</InputLabel>
                    <Select value={form.industry} label="Industry" onChange={e => setForm({ ...form, industry: e.target.value })}>
                        {INDUSTRIES.map(i => <MenuItem key={i} value={i} sx={{ textTransform: 'capitalize' }}>{i.replace(/_/g, ' ')}</MenuItem>)}
                    </Select>
                </FormControl>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} variant="outlined">Cancel</Button>
                <Button onClick={handleCreate} variant="contained" disabled={loading || !form.name.trim()}
                    startIcon={loading ? <CircularProgress size={14} /> : null}>
                    {loading ? 'Creating…' : 'Create Project'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default function Sidebar() {
    const { user, logout } = useAuth()
    const { projects, activeProject, selectProject } = useProject()
    const navigate = useNavigate()
    const [projectMenuAnchor, setProjectMenuAnchor] = useState(null)
    const [createOpen, setCreateOpen] = useState(false)

    const handleLogout = async () => {
        await logout()
        navigate('/login')
    }

    const initials = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

    return (
        <Drawer
            variant="permanent"
            sx={{
                width: DRAWER_WIDTH,
                flexShrink: 0,
                '& .MuiDrawer-paper': {
                    width: DRAWER_WIDTH,
                    boxSizing: 'border-box',
                    background: '#0A1628',
                    borderRight: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                },
            }}
        >
            <Box sx={{ p: 2, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <Box sx={{ width: 32, height: 32, borderRadius: 1.5, background: 'linear-gradient(135deg, #0176D3, #1B96FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Typography sx={{ color: 'white', fontWeight: 900, fontSize: '0.9rem' }}>C</Typography>
                    </Box>
                    <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
                        CRM<span style={{ opacity: 0.4 }}>·</span>IQ
                    </Typography>
                </Box>

                <Button
                    fullWidth
                    onClick={(e) => setProjectMenuAnchor(e.currentTarget)}
                    endIcon={<ExpandMore sx={{ fontSize: 16, color: 'rgba(255,255,255,0.4)' }} />}
                    sx={{
                        justifyContent: 'flex-start', textAlign: 'left', px: 1.5, py: 1,
                        background: 'rgba(255,255,255,0.06)', borderRadius: 1.5,
                        border: '1px solid rgba(255,255,255,0.08)',
                        '&:hover': { background: 'rgba(255,255,255,0.1)' },
                        minHeight: 0,
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
                        <FolderOpen sx={{ fontSize: 15, color: '#1B96FF', flexShrink: 0 }} />
                        <Typography sx={{ color: 'white', fontSize: '0.8rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {activeProject?.name || 'Select project'}
                        </Typography>
                    </Box>
                </Button>

                <Menu
                    anchorEl={projectMenuAnchor}
                    open={Boolean(projectMenuAnchor)}
                    onClose={() => setProjectMenuAnchor(null)}
                    PaperProps={{ sx: { width: 220, borderRadius: 2, mt: 0.5 } }}
                >
                    {projects.map(p => (
                        <MenuItem key={p._id} selected={p._id === activeProject?._id} onClick={() => { selectProject(p); setProjectMenuAnchor(null) }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                                {p._id === activeProject?._id && <CheckCircle sx={{ fontSize: 14, color: '#0176D3' }} />}
                                <Typography sx={{ fontSize: '0.85rem', flex: 1 }} noWrap>{p.name}</Typography>
                                <Chip label={p.industry?.replace(/_/g, ' ')} size="small" sx={{ height: 16, fontSize: '0.58rem', '& .MuiChip-label': { px: 0.5 } }} />
                            </Box>
                        </MenuItem>
                    ))}
                    {projects.length > 0 && <Divider />}
                    <MenuItem onClick={() => { setCreateOpen(true); setProjectMenuAnchor(null) }}>
                        <Add sx={{ fontSize: 16, mr: 1, color: '#0176D3' }} />
                        <Typography sx={{ fontSize: '0.85rem', color: '#0176D3', fontWeight: 600 }}>New Project</Typography>
                    </MenuItem>
                </Menu>
            </Box>

            <List sx={{ flex: 1, px: 1.5, pt: 1.5 }}>
                {NAV_ITEMS.map(({ label, icon: Icon, path }) => (
                    <ListItem key={path} disablePadding sx={{ mb: 0.25 }}>
                        <ListItemButton
                            component={NavLink}
                            to={path}
                            end={path === '/'}
                            sx={{
                                borderRadius: 1.5, px: 1.5, py: 0.75, minHeight: 0,
                                color: 'rgba(255,255,255,0.5)',
                                '&.active': { background: 'rgba(1,118,211,0.15)', color: '#1B96FF' },
                                '&:hover': { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.85)' },
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}>
                                <Icon sx={{ fontSize: 18 }} />
                            </ListItemIcon>
                            <ListItemText primary={label} primaryTypographyProps={{ fontSize: '0.83rem', fontWeight: 600 }} />
                        </ListItemButton>
                    </ListItem>
                ))}

                <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 1 }} />

                <ListItem disablePadding sx={{ mb: 0.25 }}>
                    <ListItemButton component={NavLink} to="/settings"
                        sx={{ borderRadius: 1.5, px: 1.5, py: 0.75, minHeight: 0, color: 'rgba(255,255,255,0.5)', '&.active': { background: 'rgba(1,118,211,0.15)', color: '#1B96FF' }, '&:hover': { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.85)' } }}>
                        <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}><Settings sx={{ fontSize: 18 }} /></ListItemIcon>
                        <ListItemText primary="Settings" primaryTypographyProps={{ fontSize: '0.83rem', fontWeight: 600 }} />
                    </ListItemButton>
                </ListItem>

                {user?.role === 'admin' && (
                    <ListItem disablePadding>
                        <ListItemButton component={NavLink} to="/admin"
                            sx={{ borderRadius: 1.5, px: 1.5, py: 0.75, minHeight: 0, color: 'rgba(255,255,255,0.5)', '&.active': { background: 'rgba(1,118,211,0.15)', color: '#1B96FF' }, '&:hover': { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.85)' } }}>
                            <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}><AdminPanelSettings sx={{ fontSize: 18 }} /></ListItemIcon>
                            <ListItemText primary="Admin" primaryTypographyProps={{ fontSize: '0.83rem', fontWeight: 600 }} />
                        </ListItemButton>
                    </ListItem>
                )}
            </List>

            <Box sx={{ p: 1.5, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1, py: 0.75 }}>
                    <Avatar sx={{ width: 30, height: 30, fontSize: '0.72rem', fontWeight: 700, background: 'linear-gradient(135deg, #0176D3, #1B96FF)' }}>
                        {initials(user?.name)}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ color: 'white', fontSize: '0.78rem', fontWeight: 600 }} noWrap>{user?.name}</Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.65rem' }} noWrap>{user?.email}</Typography>
                    </Box>
                    <Tooltip title="Logout">
                        <IconButton size="small" onClick={handleLogout} sx={{ color: 'rgba(255,255,255,0.3)', '&:hover': { color: '#ff6b6b' } }}>
                            <Logout sx={{ fontSize: 16 }} />
                        </IconButton>
                    </Tooltip>
                </Box>
            </Box>

            <CreateProjectDialog open={createOpen} onClose={() => setCreateOpen(false)} />
        </Drawer>
    )
}

export { DRAWER_WIDTH }
