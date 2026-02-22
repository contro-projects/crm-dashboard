import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Box, Container, Typography, TextField, Button,
  Alert, InputAdornment, IconButton, CircularProgress,
} from '@mui/material'
import { Visibility, VisibilityOff, Email, Lock, Person, Business } from '@mui/icons-material'
import { useAuth } from '../hooks/useAuth'
import toast from 'react-hot-toast'

const AuthLayout = ({ children, title, subtitle, linkText, linkTo, linkLabel }) => (
  <Box sx={{
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, #0a1628 0%, #032D60 50%, #051D40 100%)',
    position: 'relative',
    '&::before': {
      content: '""', position: 'absolute', inset: 0, pointerEvents: 'none',
      background: 'radial-gradient(ellipse 60% 70% at 70% 30%, rgba(27,150,255,0.12) 0%, transparent 60%)',
    },
  }}>
    <Container maxWidth="sm" sx={{ position: 'relative', py: 4 }}>
      <Box sx={{
        background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.1)', borderRadius: 3,
        p: { xs: 4, md: 5 }, boxShadow: '0 32px 64px rgba(0,0,0,0.4)',
      }}>
        {/* Logo */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box component={Link} to="/" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, textDecoration: 'none', mb: 3 }}>
            <Box sx={{ width: 38, height: 38, borderRadius: 2, background: 'linear-gradient(135deg, #0176D3, #1B96FF)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography sx={{ color: 'white', fontWeight: 900, fontSize: '1rem' }}>C</Typography>
            </Box>
            <Typography sx={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '1.5rem', fontWeight: 800, color: 'white', letterSpacing: '-0.02em' }}>
              CRM<span style={{ opacity: 0.45 }}>·</span>IQ
            </Typography>
          </Box>
          <Typography sx={{ fontSize: '1.6rem', fontWeight: 700, color: 'white', mb: 0.5 }}>{title}</Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.88rem' }}>{subtitle}</Typography>
        </Box>

        {children}

        <Box sx={{ textAlign: 'center', mt: 3 }}>
          <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.875rem' }}>
            {linkText}{' '}
            <Box component={Link} to={linkTo} sx={{ color: '#1B96FF', textDecoration: 'none', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}>
              {linkLabel}
            </Box>
          </Typography>
        </Box>
      </Box>
    </Container>
  </Box>
)

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    color: 'white', background: 'rgba(255,255,255,0.05)',
    '& fieldset': { borderColor: 'rgba(255,255,255,0.12)' },
    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.25)' },
    '&.Mui-focused fieldset': { borderColor: '#1B96FF' },
  },
  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.4)' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#1B96FF' },
  '& .MuiInputAdornment-root svg': { color: 'rgba(255,255,255,0.25)', fontSize: 18 },
  '& .MuiFormHelperText-root': { color: '#ff6b6b' },
}

export function LoginPage() {
  const { login, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await login(form.email, form.password)
      toast.success('Welcome back!')
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password')
    }
  }

  return (
    <AuthLayout title="Welcome Back" subtitle="Sign in to your workspace" linkText="Don't have an account?" linkTo="/signup" linkLabel="Create one">
      {error && <Alert severity="error" sx={{ mb: 3, background: 'rgba(194,57,52,0.15)', color: '#ff8080', border: '1px solid rgba(194,57,52,0.3)', '& .MuiAlert-icon': { color: '#ff8080' } }}>{error}</Alert>}
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <TextField fullWidth label="Email Address" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} sx={fieldSx}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email /></InputAdornment> } }} />
        <TextField fullWidth label="Password" required type={showPw ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} sx={fieldSx}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Lock /></InputAdornment>, endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShowPw(!showPw)} edge="end" size="small" sx={{ color: 'rgba(255,255,255,0.3)' }}>{showPw ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></InputAdornment> } }} />
        <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
          sx={{ mt: 1, py: 1.5, background: 'linear-gradient(135deg, #0176D3, #1B96FF)', fontWeight: 700, fontSize: '0.95rem', boxShadow: '0 4px 20px rgba(1,118,211,0.35)', '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 6px 24px rgba(1,118,211,0.45)' } }}
          startIcon={loading ? <CircularProgress size={14} sx={{ color: 'inherit' }} /> : null}>
          {loading ? 'Signing In…' : 'Sign In'}
        </Button>
      </Box>
    </AuthLayout>
  )
}

export function SignupPage() {
  const { signup, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', company: '', password: '', confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return }
    try {
      await signup(form.name, form.email, form.password, form.company)
      toast.success('Account created! Welcome to CRM·IQ.')
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please try again.')
    }
  }

  const strength = (() => {
    const p = form.password
    if (!p) return null
    if (p.length < 8) return { label: 'Too short', color: '#E05C5C', w: '20%' }
    if (p.length < 12) return { label: 'Fair', color: '#E09C3C', w: '50%' }
    if (p.length < 16) return { label: 'Good', color: '#4CAF82', w: '75%' }
    return { label: 'Strong', color: '#1B96FF', w: '100%' }
  })()

  const confirmMismatch = form.confirm.length > 0 && form.password !== form.confirm

  return (
    <AuthLayout title="Create Account" subtitle="Start managing your CRM smarter" linkText="Already have an account?" linkTo="/login" linkLabel="Sign in">
      {error && <Alert severity="error" sx={{ mb: 3, background: 'rgba(194,57,52,0.15)', color: '#ff8080', border: '1px solid rgba(194,57,52,0.3)', '& .MuiAlert-icon': { color: '#ff8080' } }}>{error}</Alert>}
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <TextField fullWidth label="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} sx={fieldSx}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Person /></InputAdornment> } }} />
        <TextField fullWidth label="Email Address" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} sx={fieldSx}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email /></InputAdornment> } }} />
        <TextField fullWidth label="Company (optional)" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} sx={fieldSx}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Business /></InputAdornment> } }} />
        <Box>
          <TextField fullWidth label="Password" required type={showPw ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} sx={fieldSx}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Lock /></InputAdornment>, endAdornment: <InputAdornment position="end"><IconButton onClick={() => setShowPw(!showPw)} edge="end" size="small" sx={{ color: 'rgba(255,255,255,0.3)' }}>{showPw ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}</IconButton></InputAdornment> } }} />
          {strength && (
            <Box sx={{ mt: 1 }}>
              <Box sx={{ height: 2, background: 'rgba(255,255,255,0.06)', borderRadius: 1, overflow: 'hidden' }}>
                <Box sx={{ height: '100%', width: strength.w, background: strength.color, transition: 'all 0.3s ease' }} />
              </Box>
              <Typography sx={{ fontSize: '0.7rem', color: strength.color, mt: 0.5 }}>{strength.label}</Typography>
            </Box>
          )}
        </Box>
        <TextField fullWidth label="Confirm Password" required type={showPw ? 'text' : 'password'} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={confirmMismatch} helperText={confirmMismatch ? "Passwords don't match" : ''} sx={fieldSx}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><Lock /></InputAdornment> } }} />
        <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
          sx={{ mt: 1, py: 1.5, background: 'linear-gradient(135deg, #0176D3, #1B96FF)', fontWeight: 700, fontSize: '0.95rem', boxShadow: '0 4px 20px rgba(1,118,211,0.35)', '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 6px 24px rgba(1,118,211,0.45)' } }}
          startIcon={loading ? <CircularProgress size={14} sx={{ color: 'inherit' }} /> : null}>
          {loading ? 'Creating Account…' : 'Create Account'}
        </Button>
      </Box>
    </AuthLayout>
  )
}

export default LoginPage