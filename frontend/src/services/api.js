import axios from 'axios'

const api = axios.create({
    baseURL: '/api',
    withCredentials: true,
})

api.interceptors.response.use(
    (res) => res,
    async (err) => {
        const original = err.config
        if (err.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
            original._retry = true
            try {
                await axios.post('/api/auth/refresh', {}, { withCredentials: true })
                return api(original)
            } catch {
                window.location.href = '/login'
            }
        }
        return Promise.reject(err)
    }
)

export const authAPI = {
    login: (email, password) => api.post('/auth/login', { email, password }),
    signup: (name, email, password, company) => api.post('/auth/signup', { name, email, password, company }),
    logout: () => api.post('/auth/logout'),
    getProfile: () => api.get('/auth/profile'),
    refresh: () => api.post('/auth/refresh'),
}

export const projectsAPI = {
    getAll: () => api.get('/projects'),
    getById: (id) => api.get(`/projects/${id}`),
    create: (data) => api.post('/projects', data),
    update: (id, data) => api.put(`/projects/${id}`, data),
    delete: (id) => api.delete(`/projects/${id}`),
    getSummary: (id) => api.get(`/projects/${id}/summary`),
}

export const customersAPI = {
    getAll: (projectId, params) => api.get(`/projects/${projectId}/customers`, { params }),
    getById: (projectId, customerId) => api.get(`/projects/${projectId}/customers/${customerId}`),
    create: (projectId, data) => api.post(`/projects/${projectId}/customers`, data),
    update: (projectId, customerId, data) => api.put(`/projects/${projectId}/customers/${customerId}`, data),
    delete: (projectId, customerId) => api.delete(`/projects/${projectId}/customers/${customerId}`),
    getInsights: (projectId, customerId) => api.get(`/projects/${projectId}/customers/${customerId}/insights`),
    recomputeRisk: (projectId) => api.post(`/projects/${projectId}/customers/recompute-risk`),
}

export const analyticsAPI = {
    getOverview: (projectId) => api.get(`/projects/${projectId}/analytics/overview`),
    getRevenue: (projectId, params) => api.get(`/projects/${projectId}/analytics/revenue`, { params }),
    getChurn: (projectId) => api.get(`/projects/${projectId}/analytics/churn`),
    getMarketing: (projectId) => api.get(`/projects/${projectId}/analytics/marketing`),
    getSales: (projectId) => api.get(`/projects/${projectId}/analytics/sales`),
}

export const kpisAPI = {
    getAll: (projectId) => api.get(`/projects/${projectId}/kpis`),
    update: (projectId, kpiId, data) => api.put(`/projects/${projectId}/kpis/${kpiId}`, data),
    refresh: (projectId) => api.post(`/projects/${projectId}/kpis/refresh`),
    create: (projectId, data) => api.post(`/projects/${projectId}/kpis`, data),
    toggleVisibility: (projectId, kpiId) => api.patch(`/projects/${projectId}/kpis/${kpiId}/visibility`),
}

export const uploadAPI = {
    upload: (projectId, formData) => api.post(`/projects/${projectId}/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    applySuggestions: (projectId, datasetId, data) => api.post(`/projects/${projectId}/upload/${datasetId}/apply`, data),
    categorize: (projectId, datasetId) => api.post(`/projects/${projectId}/upload/${datasetId}/categorize`),
    getDatasets: (projectId) => api.get(`/projects/${projectId}/upload/datasets`),
    aiMapFields: (projectId, data) => api.post(`/projects/${projectId}/upload/ai-map-fields`, data),
}

export const aiAPI = {
    getAnomalies: (projectId) => api.get(`/projects/${projectId}/ai/anomalies`),
    getRecommendations: (projectId) => api.get(`/projects/${projectId}/ai/recommendations`),
    getTemplates: () => api.get('/templates'),
    streamQuery: (projectId, message, sessionId) => {
        return new EventSource(`/api/projects/${projectId}/ai/query?message=${encodeURIComponent(message)}&sessionId=${encodeURIComponent(sessionId)}`, { withCredentials: true })
    },
    query: (projectId, data) => api.post(`/projects/${projectId}/ai/query`, data),
}

export const adminAPI = {
    getUsers: (params) => api.get('/admin/users', { params }),
    getUserWithProjects: (userId) => api.get(`/admin/users/${userId}`),
    updateRole: (userId, role) => api.patch(`/admin/users/${userId}/role`, { role }),
    deactivateUser: (userId) => api.patch(`/admin/users/${userId}/deactivate`),
    getPlatformAnalytics: () => api.get('/admin/analytics'),
}

export const templatesAPI = {
    getAll: () => api.get('/templates'),
}

export default api