import { useContext} from "react"
import { AuthContext } from "../auth.context"
import { login, register, logout} from "../services/auth.api"

export const useAuth = () => {

    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading } = context

    const handleLogin = async ({ email, password }) => {
        setLoading(true)
        try {
            const res = await login({ email, password })
            console.log("Login res:", res)
            if (res?.user) {
                setUser(res.user)
            }
            return true
        } catch (error) {
            console.log("Login error:", error)
            return false
        } finally {
            setLoading(false)
        }
    }

    const handleRegister = async ({ username, email, password }) => {
        setLoading(true)
        try {
            const data = await register({ username, email, password })
            if (data?.user) {
                setUser(data.user)
            }
        } catch (err) {
            console.log(err)
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        setLoading(true)
        try {
            await logout()
            setUser(null)
        } catch (err) {
            console.log(err)
        } finally {
            setLoading(false)
        }
    }

    // useEffect(() => {
    //     const getAndSetUser = async () => {
    //         try {
    //             const data = await getMe()
    //             setUser(data.user)
    //         } catch (err) {
    //             setUser(null)
    //         } finally {
    //             setLoading(false)
    //         }
    //     }
    //     getAndSetUser()
    // }, [])

    return { user, loading, handleRegister, handleLogin, handleLogout }
}