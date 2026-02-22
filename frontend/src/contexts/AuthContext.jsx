import { createContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../services/api'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    const fetchProfile = useCallback(async () => {
        try {
            const res = await authAPI.getProfile()
            setUser(res.data)
        } catch {
            setUser(null)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => { fetchProfile() }, [fetchProfile])

    const login = async (email, password) => {
        const res = await authAPI.login(email, password)
        setUser(res.data)
        return res.data
    }

    const signup = async (name, email, password, company) => {
        const res = await authAPI.signup(name, email, password, company)
        setUser(res.data)
        return res.data
    }

    const logout = async () => {
        await authAPI.logout()
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, loading, login, signup, logout, refetch: fetchProfile }}>
            {children}
        </AuthContext.Provider>
    )
}
