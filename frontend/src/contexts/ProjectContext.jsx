import { createContext, useState, useEffect, useCallback } from 'react'
import { projectsAPI } from '../services/api'
import { useAuth } from '../hooks/useAuth'

export const ProjectContext = createContext(null)

export function ProjectProvider({ children }) {
    const { user } = useAuth()
    const [projects, setProjects] = useState([])
    const [activeProject, setActiveProject] = useState(null)
    const [loading, setLoading] = useState(false)

    const fetchProjects = useCallback(async () => {
        if (!user) return
        setLoading(true)
        try {
            const res = await projectsAPI.getAll()
            const list = res.data?.projects || []
            setProjects(list)
            setActiveProject(prev => {
                if (prev) {
                    const found = list.find(p => p._id === prev._id)
                    return found || list[0] || null
                }
                return list[0] || null
            })
        } catch {
            setProjects([])
        } finally {
            setLoading(false)
        }
    }, [user])

    useEffect(() => { fetchProjects() }, [fetchProjects])

    const selectProject = (project) => setActiveProject(project)

    const createProject = async (data) => {
        const res = await projectsAPI.create(data)
        await fetchProjects()
        setActiveProject(res.data)
        return res.data
    }

    const deleteProject = async (id) => {
        await projectsAPI.delete(id)
        await fetchProjects()
    }

    return (
        <ProjectContext.Provider value={{ projects, activeProject, loading, selectProject, createProject, deleteProject, refetch: fetchProjects }}>
            {children}
        </ProjectContext.Provider>
    )
}
