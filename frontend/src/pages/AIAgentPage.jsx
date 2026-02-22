import { useState, useRef, useEffect, useCallback } from 'react'
import {
    Box, Typography, Card, CardContent, TextField, Button, IconButton,
    CircularProgress, Chip, Avatar, Alert, Grid
} from '@mui/material'
import { Send, SmartToy, Person, AutoAwesome, Refresh } from '@mui/icons-material'
import { alpha } from '@mui/material/styles'
import { aiAPI, analyticsAPI } from '../services/api'
import { useProject } from '../hooks/useProject'

const SESSION_ID = () => `session_${Date.now()}_${Math.random().toString(36).slice(2)}`

const SUGGESTIONS = [
    'Show me customers at high churn risk',
    'What is our revenue trend this quarter?',
    'Which deals have been stuck the longest?',
    'What are the top reasons customers are churning?',
    'Compare win rates across deal stages',
    'Which marketing channel has the best ROAS?',
]

function Message({ msg }) {
    const isUser = msg.role === 'user'
    return (
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', mb: 2, flexDirection: isUser ? 'row-reverse' : 'row' }}>
            <Avatar sx={{
                width: 32, height: 32, flexShrink: 0,
                background: isUser ? 'linear-gradient(135deg, #0176D3, #1B96FF)' : 'linear-gradient(135deg, #9747FF, #B66FFF)',
                fontSize: '0.75rem', fontWeight: 700,
            }}>
                {isUser ? <Person sx={{ fontSize: 18 }} /> : <SmartToy sx={{ fontSize: 18 }} />}
            </Avatar>
            <Box sx={{
                maxWidth: '78%', px: 2, py: 1.5, borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                background: isUser ? 'linear-gradient(135deg, #0176D3, #1B96FF)' : '#fff',
                border: isUser ? 'none' : '1px solid #EAECEF',
                boxShadow: isUser ? '0 2px 12px rgba(1,118,211,0.25)' : '0 2px 8px rgba(0,0,0,0.06)',
            }}>
                <Typography sx={{
                    fontSize: '0.875rem', lineHeight: 1.6, whiteSpace: 'pre-wrap',
                    color: isUser ? 'white' : 'text.primary',
                }}>
                    {msg.content}
                    {msg.streaming && <Box component="span" sx={{ display: 'inline-block', width: 8, height: 14, background: '#9747FF', borderRadius: 0.5, ml: 0.5, animation: 'blink 1s infinite', '@keyframes blink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0 } } }} />}
                </Typography>
            </Box>
        </Box>
    )
}

export default function AIAgentPage() {
    const { activeProject } = useProject()
    const projectId = activeProject?._id
    const [messages, setMessages] = useState([])
    const [input, setInput] = useState('')
    const [sending, setSending] = useState(false)
    const [sessionId] = useState(SESSION_ID)
    const [error, setError] = useState(null)
    const bottomRef = useRef(null)
    const abortRef = useRef(null)

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

    const sendMessage = useCallback(async (text) => {
        const msg = text.trim()
        if (!msg || !projectId || sending) return
        setError(null)
        setInput('')
        setSending(true)

        setMessages(prev => [...prev, { role: 'user', content: msg, id: Date.now() }])

        const assistantId = Date.now() + 1
        setMessages(prev => [...prev, { role: 'assistant', content: '', id: assistantId, streaming: true }])

        try {
            const res = await aiAPI.query(projectId, { message: msg, sessionId })

            // Handle different response formats
            let content = ''
            if (res.data) {
                if (typeof res.data === 'string') {
                    content = res.data
                } else if (res.data.message) {
                    content = res.data.message
                } else if (res.data.answer) {
                    content = res.data.answer
                } else if (res.data.response) {
                    content = res.data.response
                } else {
                    content = JSON.stringify(res.data, null, 2)
                }
            } else {
                content = 'No response received from AI'
            }

            setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content, streaming: false } : m))
        } catch (err) {
            console.error('AI query error:', err)
            let errMsg = 'AI request failed.'

            if (err.response?.data?.message) {
                errMsg = err.response.data.message
            } else if (err.response?.status === 401) {
                errMsg = 'Unauthorized. Please log in again.'
            } else if (err.response?.status === 404) {
                errMsg = 'AI endpoint not found. Please check your server configuration.'
            } else if (err.response?.status === 500) {
                errMsg = 'Server error. The AI service may be unavailable.'
            } else if (err.message) {
                errMsg = `Error: ${err.message}`
            }

            setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: errMsg, streaming: false, error: true } : m))
            setError(errMsg)
        } finally {
            setSending(false)
        }
    }, [projectId, sessionId, sending])

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input) }
    }

    const clearChat = () => setMessages([])

    if (!projectId) {
        return (
            <Box sx={{ textAlign: 'center', py: 10 }}>
                <SmartToy sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                <Typography variant="h6" sx={{ color: 'text.secondary' }}>Select a project to use the AI assistant</Typography>
            </Box>
        )
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', maxHeight: 900 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2, flexShrink: 0 }}>
                <Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>AI Assistant</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>Ask questions about your CRM data in plain English</Typography>
                </Box>
                {messages.length > 0 && (
                    <Button size="small" variant="outlined" startIcon={<Refresh />} onClick={clearChat} sx={{ fontSize: '0.78rem' }}>
                        Clear Chat
                    </Button>
                )}
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2, flexShrink: 0 }} onClose={() => setError(null)}>{error}</Alert>}

            <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
                    {messages.length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 4 }}>
                            <Box sx={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #9747FF, #B66FFF)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
                                <SmartToy sx={{ color: 'white', fontSize: 32 }} />
                            </Box>
                            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>How can I help?</Typography>
                            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                                Ask me anything about your customers, deals, revenue, or business performance.
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center', maxWidth: 600, mx: 'auto' }}>
                                {SUGGESTIONS.map(s => (
                                    <Chip key={s} label={s} variant="outlined" clickable onClick={() => sendMessage(s)}
                                        icon={<AutoAwesome sx={{ fontSize: '14px !important' }} />}
                                        sx={{ fontSize: '0.78rem', '&:hover': { background: alpha('#9747FF', 0.06), borderColor: '#9747FF' } }} />
                                ))}
                            </Box>
                        </Box>
                    ) : (
                        <>
                            {messages.map(msg => <Message key={msg.id} msg={msg} />)}
                        </>
                    )}
                    <div ref={bottomRef} />
                </Box>

                <Box sx={{ p: 2, borderTop: '1px solid #EAECEF', flexShrink: 0 }}>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                        <TextField
                            fullWidth multiline maxRows={4} size="small"
                            placeholder="Ask about your data…"
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={sending}
                            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
                        />
                        <IconButton
                            onClick={() => sendMessage(input)}
                            disabled={!input.trim() || sending}
                            sx={{ background: 'linear-gradient(135deg, #9747FF, #B66FFF)', color: 'white', width: 40, height: 40, flexShrink: 0, '&:hover': { background: 'linear-gradient(135deg, #7B2FE8, #9747FF)' }, '&.Mui-disabled': { background: '#EAECEF', color: '#A8B7C7' } }}>
                            {sending ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : <Send sx={{ fontSize: 18 }} />}
                        </IconButton>
                    </Box>
                    <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled', mt: 0.75 }}>
                        Press Enter to send · Shift+Enter for new line
                    </Typography>
                </Box>
            </Card>
        </Box>
    )
}