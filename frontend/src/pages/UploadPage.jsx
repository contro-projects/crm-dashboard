import { useState, useEffect, useCallback, useRef } from 'react'
import {
    Box, Typography, Card, CardContent, Button, Alert,
    CircularProgress, Chip, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Checkbox, LinearProgress, Divider,
    Stepper, Step, StepLabel, Select, MenuItem, FormControl,
    InputLabel, Grid, Tooltip
} from '@mui/material'
import { alpha } from '@mui/material/styles'
import {
    CloudUpload, CheckCircle, AutoAwesome, Category,
    FilePresent, Info, TableChart, People
} from '@mui/icons-material'
import { uploadAPI, customersAPI } from '../services/api'
import { useProject } from '../hooks/useProject'
import toast from 'react-hot-toast'

const STEPS = ['Upload & Clean', 'Map Columns', 'Review & Import']

const CRM_FIELDS = [
    { key: 'name', label: 'Name', required: true },
    { key: 'email', label: 'Email', required: false },
    { key: 'phone', label: 'Phone', required: false },
    { key: 'industry', label: 'Industry', required: false },
    { key: 'segment', label: 'Segment / Membership', required: false },
    { key: 'location', label: 'Location / City', required: false },
    { key: 'totalRevenue', label: 'Total Revenue / Spend', required: false },
    { key: 'status', label: 'Status', required: false },
    { key: 'subscriptionPlan', label: 'Subscription Plan', required: false },
    { key: 'daysSinceLastActivity', label: 'Days Since Last Activity/Purchase', required: false },
    { key: 'averageOrderValue', label: 'Average Order Value / Rating', required: false },
]

const AUTO_MAP = {
    'customer id': 'name',
    'name': 'name',
    'customer name': 'name',
    'full name': 'name',
    'email': 'email',
    'email address': 'email',
    'phone': 'phone',
    'phone number': 'phone',
    'city': 'location',
    'location': 'location',
    'region': 'location',
    'country': 'location',
    'industry': 'industry',
    'segment': 'segment',
    'membership type': 'segment',
    'membership': 'segment',
    'tier': 'segment',
    'total spend': 'totalRevenue',
    'total revenue': 'totalRevenue',
    'revenue': 'totalRevenue',
    'spend': 'totalRevenue',
    'ltv': 'totalRevenue',
    'lifetime value': 'totalRevenue',
    'status': 'status',
    'satisfaction level': 'status',
    'subscription plan': 'subscriptionPlan',
    'plan': 'subscriptionPlan',
    'days since last purchase': 'daysSinceLastActivity',
    'days since last activity': 'daysSinceLastActivity',
    'days inactive': 'daysSinceLastActivity',
    'average rating': 'averageOrderValue',
    'avg rating': 'averageOrderValue',
    'average order value': 'averageOrderValue',
    'aov': 'averageOrderValue',
    'items purchased': null,
    'discount applied': null,
    'age': null,
    'gender': null,
}

const STATUS_MAP = {
    'satisfied': 'active',
    'neutral': 'active',
    'unsatisfied': 'inactive',
    'active': 'active',
    'churned': 'churned',
    'lead': 'lead',
    'prospect': 'prospect',
    'inactive': 'inactive',
    'gold': 'active',
    'silver': 'active',
    'bronze': 'active',
}

function autoDetectMapping(csvColumns) {
    const mapping = {}
    csvColumns.forEach(col => {
        const normalized = col.toLowerCase().trim()
        const crmField = AUTO_MAP[normalized]
        if (crmField) mapping[col] = crmField
    })
    return mapping
}

function buildCustomerFromRow(row, mapping, rowIndex) {
    const customer = {}
    Object.entries(mapping).forEach(([csvCol, crmField]) => {
        if (!crmField || crmField === '__skip__') return
        let val = row[csvCol]
        if (val === undefined || val === null || val === '') return

        if (crmField === 'totalRevenue' || crmField === 'averageOrderValue' || crmField === 'daysSinceLastActivity') {
            const num = parseFloat(String(val).replace(/[^0-9.]/g, ''))
            if (!isNaN(num)) customer[crmField] = num
        } else if (crmField === 'status') {
            const mapped = STATUS_MAP[String(val).toLowerCase().trim()]
            customer[crmField] = mapped || 'lead'
        } else {
            customer[crmField] = String(val).trim()
        }
    })

    if (!customer.name) {
        const idCol = Object.keys(row).find(k => k.toLowerCase().includes('id'))
        customer.name = idCol ? `Customer ${row[idCol]}` : `Customer ${rowIndex + 1}`
    }

    if (!customer.email) {
        const safeName = customer.name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '')
        customer.email = `${safeName}@import.local`
    }

    return customer
}

export default function UploadPage() {
    const { activeProject } = useProject()
    const projectId = activeProject?._id
    const fileRef = useRef(null)

    const [datasets, setDatasets] = useState([])
    const [activeStep, setActiveStep] = useState(0)
    const [uploading, setUploading] = useState(false)
    const [uploadResult, setUploadResult] = useState(null)
    const [csvColumns, setCsvColumns] = useState([])
    const [mapping, setMapping] = useState({})
    const [selectedSuggestions, setSelectedSuggestions] = useState([])
    const [applying, setApplying] = useState(false)
    const [importing, setImporting] = useState(false)
    const [importResult, setImportResult] = useState(null)
    const [dragging, setDragging] = useState(false)
    const [error, setError] = useState(null)
    const [parsedRows, setParsedRows] = useState([])
    const [aiMapping, setAiMapping] = useState(false)
    const [aiMappingResult, setAiMappingResult] = useState(null)

    const fetchDatasets = useCallback(async () => {
        if (!projectId) return
        try {
            const res = await uploadAPI.getDatasets(projectId)
            setDatasets(res.data?.datasets || [])
        } catch { }
    }, [projectId])

    useEffect(() => { fetchDatasets() }, [fetchDatasets])

    const parseCSVLocally = (text) => {
        const lines = text.trim().split('\n')
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
        const rows = lines.slice(1).map(line => {
            const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''))
            const row = {}
            headers.forEach((h, i) => { row[h] = vals[i] || '' })
            return row
        }).filter(r => Object.values(r).some(v => v !== ''))
        return { headers, rows }
    }

    const handleFile = async (file) => {
        if (!file) return
        if (!file.name.endsWith('.csv')) { toast.error('Only CSV files are supported'); return }
        setError(null)
        setUploading(true)
        setUploadResult(null)
        setImportResult(null)
        setActiveStep(0)

        const text = await file.text()
        const { headers, rows } = parseCSVLocally(text)
        setParsedRows(rows)
        setCsvColumns(headers)
        const autoMapping = autoDetectMapping(headers)
        setMapping(autoMapping)

        try {
            const formData = new FormData()
            formData.append('file', file)
            const res = await uploadAPI.upload(projectId, formData)
            setUploadResult(res.data)
            setSelectedSuggestions([])
            setActiveStep(1)
            toast.success(`Parsed ${rows.length} rows — now map your columns`)
            fetchDatasets()
        } catch (err) {
            setError(err.response?.data?.message || 'Upload failed')
        } finally {
            setUploading(false)
        }
    }

    const handleDrop = (e) => {
        e.preventDefault(); setDragging(false)
        const file = e.dataTransfer.files[0]
        if (file) handleFile(file)
    }

    const handleApplySuggestions = async (applyAll) => {
        if (!uploadResult) return
        setApplying(true)
        try {
            await uploadAPI.applySuggestions(projectId, uploadResult.datasetId, {
                applyAll, selectedIndices: selectedSuggestions
            })
            toast.success(applyAll ? 'Suggestions applied' : `${selectedSuggestions.length} suggestions applied`)
        } catch { toast.error('Failed to apply suggestions') }
        finally { setApplying(false) }
    }

    const toggleSuggestion = (i) => {
        setSelectedSuggestions(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])
    }

    const handleAIMapping = async () => {
        if (!csvColumns.length || !parsedRows.length) {
            toast.error('No data to map')
            return
        }

        setAiMapping(true)
        setError(null)

        try {
            const res = await uploadAPI.aiMapFields(projectId, {
                columns: csvColumns,
                sampleData: parsedRows.slice(0, 5)
            })

            if (res.data && res.data.mappings) {
                const aiMap = {}
                res.data.mappings.forEach(m => {
                    if (m.crmField && m.csvColumn) {
                        aiMap[m.csvColumn] = m.crmField
                    }
                })

                setMapping(prev => ({ ...prev, ...aiMap }))
                setAiMappingResult(res.data)
                toast.success(`AI mapped ${res.data.mappings.length} fields with avg confidence ${Math.round(res.data.mappings.reduce((sum, m) => sum + m.confidence, 0) / res.data.mappings.length)}%`)
            } else {
                toast.error('AI mapping returned no results')
            }
        } catch (err) {
            console.error('AI mapping error:', err)
            const errMsg = err.response?.data?.message || err.message || 'AI mapping failed. Using fallback mapping.'
            setError(errMsg)
            toast.error(errMsg)
        } finally {
            setAiMapping(false)
        }
    }

    const handleImport = async () => {
        const mappedFields = Object.values(mapping).filter(v => v && v !== '__skip__')
        if (!mappedFields.includes('name') && !mappedFields.some(f => f === 'name')) {
            const hasAnyMapping = mappedFields.length > 0
            if (!hasAnyMapping) { toast.error('Map at least one column to import'); return }
        }

        setImporting(true)
        setError(null)
        let created = 0
        let failed = 0

        const BATCH = 20
        for (let i = 0; i < parsedRows.length; i += BATCH) {
            const batch = parsedRows.slice(i, i + BATCH)
            await Promise.allSettled(
                batch.map(async (row, bIdx) => {
                    const customer = buildCustomerFromRow(row, mapping, i + bIdx)
                    try {
                        await customersAPI.create(projectId, customer)
                        created++
                    } catch {
                        failed++
                    }
                })
            )
        }

        setImporting(false)
        setImportResult({ created, failed, total: parsedRows.length })
        setActiveStep(2)
        fetchDatasets()
        if (created > 0) {
            toast.success(`Imported ${created} customers successfully!`)
        } else {
            toast.error('No customers could be imported. Check your column mapping.')
        }
    }

    if (!projectId) return (
        <Box sx={{ textAlign: 'center', py: 10 }}>
            <Typography sx={{ color: 'text.secondary' }}>Select a project to upload data</Typography>
        </Box>
    )

    return (
        <Box>
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>Data Upload</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Import CSV data — map your columns to CRM fields and import directly as customers
                </Typography>
            </Box>

            {uploadResult && (
                <Card sx={{ mb: 3 }}>
                    <CardContent>
                        <Stepper activeStep={activeStep} alternativeLabel>
                            {STEPS.map((label, i) => (
                                <Step key={label} completed={activeStep > i}>
                                    <StepLabel>{label}</StepLabel>
                                </Step>
                            ))}
                        </Stepper>
                    </CardContent>
                </Card>
            )}

            {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

            {activeStep === 0 && (
                <Card
                    sx={{
                        mb: 3, border: `2px dashed ${dragging ? '#0176D3' : '#EAECEF'}`,
                        background: dragging ? alpha('#0176D3', 0.03) : 'transparent',
                        cursor: 'pointer', transition: 'all 0.2s',
                        '&:hover': { borderColor: '#0176D3', background: alpha('#0176D3', 0.02) },
                    }}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                >
                    <CardContent sx={{ textAlign: 'center', py: 6 }}>
                        <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }}
                            onChange={(e) => handleFile(e.target.files[0])} />
                        {uploading ? (
                            <>
                                <CircularProgress size={48} sx={{ mb: 2 }} />
                                <Typography sx={{ fontWeight: 600 }}>Uploading & parsing…</Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                                    Auto-detecting column types…
                                </Typography>
                            </>
                        ) : (
                            <>
                                <CloudUpload sx={{ fontSize: 56, color: '#0176D3', mb: 2, opacity: 0.7 }} />
                                <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Drop your CSV here</Typography>
                                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                                    or click to browse — any CSV format works, you'll map the columns next
                                </Typography>
                                <Alert severity="info" sx={{ maxWidth: 500, mx: 'auto', textAlign: 'left' }}>
                                    Your CSV doesn't need to have exact column names. You'll map columns like
                                    "Total Spend" → Revenue, "City" → Location in the next step.
                                </Alert>
                            </>
                        )}
                    </CardContent>
                </Card>
            )}

            {activeStep === 1 && uploadResult && (
                <>
                    <Card sx={{ mb: 2 }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center', mb: 2 }}>
                                <Box>
                                    <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
                                        {parsedRows.length}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', fontWeight: 600 }}>
                                        Rows Detected
                                    </Typography>
                                </Box>
                                <Divider orientation="vertical" flexItem />
                                <Box>
                                    <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
                                        {csvColumns.length}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', fontWeight: 600 }}>
                                        Columns Found
                                    </Typography>
                                </Box>
                                <Divider orientation="vertical" flexItem />
                                <Box>
                                    <Typography sx={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#2E844A' }}>
                                        {Object.values(mapping).filter(v => v && v !== '__skip__').length}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', fontWeight: 600 }}>
                                        Columns Mapped
                                    </Typography>
                                </Box>
                            </Box>

                            <Alert severity="success" sx={{ mb: 2 }}>
                                Columns were auto-mapped based on their names. Review and adjust the mappings below, then click Import.
                            </Alert>
                        </CardContent>
                    </Card>

                    <Card sx={{ mb: 2 }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <TableChart sx={{ color: '#0176D3', fontSize: 20 }} />
                                    <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>Column Mapping</Typography>
                                    <Tooltip title="Map each CSV column to a CRM field. Columns mapped to 'Skip' will be ignored.">
                                        <Info sx={{ fontSize: 16, color: 'text.disabled', cursor: 'help' }} />
                                    </Tooltip>
                                </Box>
                                <Button
                                    size="small"
                                    variant="outlined"
                                    color="secondary"
                                    startIcon={aiMapping ? <CircularProgress size={14} /> : <AutoAwesome />}
                                    onClick={handleAIMapping}
                                    disabled={aiMapping}
                                    sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                                >
                                    {aiMapping ? 'AI Mapping...' : 'AI Smart Map'}
                                </Button>
                            </Box>

                            {aiMappingResult && (
                                <Alert severity="info" sx={{ mb: 2, fontSize: '0.8rem' }}>
                                    🤖 AI detected this as <strong>{aiMappingResult.entityType}</strong> data and mapped {aiMappingResult.mappings.length} fields
                                </Alert>
                            )}

                            <Grid container spacing={2}>
                                {csvColumns.map(col => (
                                    <Grid key={col} size={{ xs: 12, sm: 6, md: 4 }}>
                                        <Box sx={{
                                            p: 1.5, border: '1px solid #EAECEF', borderRadius: 2,
                                            background: mapping[col] && mapping[col] !== '__skip__' ? alpha('#2E844A', 0.03) : '#FAFBFC',
                                            borderColor: mapping[col] && mapping[col] !== '__skip__' ? alpha('#2E844A', 0.25) : '#EAECEF',
                                        }}>
                                            <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary', mb: 0.75, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                                CSV: {col}
                                            </Typography>
                                            <Typography sx={{ fontSize: '0.7rem', color: 'text.disabled', mb: 1 }}>
                                                e.g. "{String(parsedRows[0]?.[col] || '').slice(0, 20)}"
                                            </Typography>
                                            <FormControl fullWidth size="small">
                                                <Select
                                                    value={mapping[col] || '__skip__'}
                                                    onChange={e => setMapping(prev => ({ ...prev, [col]: e.target.value }))}
                                                    sx={{ fontSize: '0.82rem' }}
                                                >
                                                    <MenuItem value="__skip__" sx={{ color: 'text.disabled', fontSize: '0.82rem' }}>
                                                        — Skip this column —
                                                    </MenuItem>
                                                    {CRM_FIELDS.map(f => (
                                                        <MenuItem key={f.key} value={f.key} sx={{ fontSize: '0.82rem' }}>
                                                            {f.label}{f.required ? ' *' : ''}
                                                        </MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>
                                        </Box>
                                    </Grid>
                                ))}
                            </Grid>
                        </CardContent>
                    </Card>

                    {uploadResult.suggestions?.length > 0 && (
                        <Card sx={{ mb: 2 }}>
                            <CardContent>
                                <Typography sx={{ fontWeight: 700, mb: 1 }}>AI Missing Value Suggestions</Typography>
                                <TableContainer>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow sx={{ '& th': { fontWeight: 700, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase' } }}>
                                                <TableCell padding="checkbox" />
                                                <TableCell>Field</TableCell>
                                                <TableCell>Missing</TableCell>
                                                <TableCell>Suggested Value</TableCell>
                                                <TableCell>Confidence</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {uploadResult.suggestions.map((s, i) => (
                                                <TableRow key={i} hover onClick={() => toggleSuggestion(i)} sx={{ cursor: 'pointer' }}>
                                                    <TableCell padding="checkbox">
                                                        <Checkbox size="small" checked={selectedSuggestions.includes(i)} />
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 600, fontSize: '0.83rem' }}>{s.field}</TableCell>
                                                    <TableCell><Chip label={s.missingCount} size="small" color="warning" sx={{ fontWeight: 700, fontSize: '0.68rem' }} /></TableCell>
                                                    <TableCell sx={{ fontSize: '0.83rem', fontWeight: 600, color: '#9747FF' }}>{s.suggestedValue}</TableCell>
                                                    <TableCell>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                            <LinearProgress variant="determinate" value={s.confidence}
                                                                sx={{ width: 50, height: 4, borderRadius: 2, '& .MuiLinearProgress-bar': { background: s.confidence > 70 ? '#2E844A' : s.confidence > 40 ? '#DD7A01' : '#C23934' } }} />
                                                            <Typography sx={{ fontSize: '0.72rem', fontWeight: 700 }}>{s.confidence}%</Typography>
                                                        </Box>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                                <Box sx={{ display: 'flex', gap: 1, mt: 2, justifyContent: 'flex-end' }}>
                                    <Button size="small" variant="outlined"
                                        onClick={() => handleApplySuggestions(false)}
                                        disabled={applying || selectedSuggestions.length === 0}>
                                        Apply Selected
                                    </Button>
                                    <Button size="small" variant="outlined"
                                        onClick={() => handleApplySuggestions(true)} disabled={applying}
                                        startIcon={applying ? <CircularProgress size={12} /> : <AutoAwesome />}>
                                        Apply All
                                    </Button>
                                </Box>
                            </CardContent>
                        </Card>
                    )}

                    {parsedRows.length > 0 && (
                        <Card sx={{ mb: 2 }}>
                            <CardContent>
                                <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Preview (first 5 rows after mapping)</Typography>
                                <TableContainer>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                {CRM_FIELDS.filter(f => Object.values(mapping).includes(f.key)).map(f => (
                                                    <TableCell key={f.key} sx={{ fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', color: 'text.secondary', background: '#F8F9FC' }}>
                                                        {f.label}
                                                    </TableCell>
                                                ))}
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {parsedRows.slice(0, 5).map((row, i) => {
                                                const c = buildCustomerFromRow(row, mapping, i)
                                                return (
                                                    <TableRow key={i}>
                                                        {CRM_FIELDS.filter(f => Object.values(mapping).includes(f.key)).map(f => (
                                                            <TableCell key={f.key} sx={{ fontSize: '0.78rem' }}>
                                                                {String(c[f.key] ?? '—').slice(0, 25)}
                                                            </TableCell>
                                                        ))}
                                                    </TableRow>
                                                )
                                            })}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </CardContent>
                        </Card>
                    )}

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
                        <Button variant="outlined" onClick={() => { setActiveStep(0); setUploadResult(null) }}>
                            Start Over
                        </Button>
                        <Button variant="contained" size="large"
                            onClick={handleImport} disabled={importing}
                            startIcon={importing ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : <People />}
                            sx={{ px: 3 }}>
                            {importing ? `Importing ${parsedRows.length} rows…` : `Import ${parsedRows.length} Customers`}
                        </Button>
                    </Box>
                </>
            )}

            {activeStep === 2 && importResult && (
                <Card sx={{ mb: 3 }}>
                    <CardContent sx={{ textAlign: 'center', py: 5 }}>
                        <CheckCircle sx={{ fontSize: 56, color: '#2E844A', mb: 2 }} />
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Import Complete!</Typography>
                        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mb: 3, flexWrap: 'wrap' }}>
                            <Chip
                                label={`${importResult.created} customers imported`}
                                color="success" variant="outlined"
                                sx={{ fontWeight: 700, fontSize: '0.9rem', px: 1 }}
                            />
                            {importResult.failed > 0 && (
                                <Chip
                                    label={`${importResult.failed} failed (duplicate emails)`}
                                    color="warning" variant="outlined"
                                    sx={{ fontWeight: 700, fontSize: '0.9rem', px: 1 }}
                                />
                            )}
                        </Box>
                        <Alert severity="info" sx={{ maxWidth: 500, mx: 'auto', mb: 3 }}>
                            Customers are now in your CRM. Go to the Dashboard and click <strong>Refresh KPIs</strong> to compute metrics from this data.
                        </Alert>
                        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center' }}>
                            <Button variant="outlined" onClick={() => {
                                setActiveStep(0); setUploadResult(null);
                                setImportResult(null); setParsedRows([])
                            }}>
                                Upload Another File
                            </Button>
                            <Button variant="contained" href="/customers">
                                View Customers
                            </Button>
                        </Box>
                    </CardContent>
                </Card>
            )}

            {datasets.length > 0 && (
                <Box sx={{ mt: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Upload History</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {datasets.map((d) => (
                            <Card key={d._id}>
                                <CardContent sx={{ py: '12px !important', display: 'flex', alignItems: 'center', gap: 2 }}>
                                    <FilePresent sx={{ color: '#0176D3', fontSize: 28 }} />
                                    <Box sx={{ flex: 1 }}>
                                        <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{d.originalName}</Typography>
                                        <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                                            {d.rowCount} rows · {new Date(d.uploadedAt || Date.now()).toLocaleDateString()}
                                        </Typography>
                                    </Box>
                                    <Chip label={d.status} size="small"
                                        sx={{ fontWeight: 700, fontSize: '0.68rem', background: alpha(d.status === 'categorized' ? '#2E844A' : '#0176D3', 0.1), color: d.status === 'categorized' ? '#2E844A' : '#0176D3' }} />
                                </CardContent>
                            </Card>
                        ))}
                    </Box>
                </Box>
            )}
        </Box>
    )
}