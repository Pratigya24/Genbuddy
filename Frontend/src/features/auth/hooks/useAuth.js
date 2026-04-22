import { useContext, useEffect } from "react"
import { AuthContext } from "../auth.context"
import { login, register, logout, getMe } from "../services/auth.api"

export const useAuth = () => {

    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading } = context

    // ✅ LOGIN FIXED
    const handleLogin = async ({ email, password }) => {
        setLoading(true)

        try {
            const res = await login({ email, password })

            console.log("LOGIN RESPONSE:", res)

            // 🔥 token extract (backend pe depend karega)
            const token = res.token || res.data?.token

            if (!token) {
                throw new Error("Token not found")
            }

            // ✅ save token
            localStorage.setItem("token", token)

            // ✅ user set karo
            if (res.user) {
                setUser(res.user)
            } else if (res.data?.user) {
                setUser(res.data.user)
            }

            return true

        } catch (error) {
            console.log("Login error:", error)
            return false
        } finally {
            setLoading(false)
        }
    }

    // ✅ REGISTER
    const handleRegister = async ({ username, email, password }) => {
        setLoading(true)
        try {
            const data = await register({ username, email, password })
            setUser(data.user)
        } catch (err) {
            console.log(err)
        } finally {
            setLoading(false)
        }
    }

    // ✅ LOGOUT
    const handleLogout = async () => {
        setLoading(true)
        try {
            await logout()
            localStorage.removeItem("token") // 🔥 important
            setUser(null)
        } catch (err) {
            console.log(err)
        } finally {
            setLoading(false)
        }
    }

    // ✅ GET CURRENT USER
    useEffect(() => {
        const getAndSetUser = async () => {
            try {
                const data = await getMe()
                setUser(data.user)
            } catch (err) {
                setUser(null)
            } finally {
                setLoading(false)
            }
        }

        getAndSetUser()
    }, [])

    return { user, loading, handleRegister, handleLogin, handleLogout }
}