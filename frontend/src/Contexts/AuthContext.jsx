import { createContext, useState, useContext, useEffect } from 'react';
import { getToken, setToken, clearToken, getUser, setUser as setLocalUser, clearUser, parseJWT, isTokenExpired } from '../Helpers/auth';

const AuthContext = createContext();

export function AuthProvider({children}) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

    useEffect(() => {
        const token = getToken();
        if (token && !isTokenExpired()){
            const user = getUser();
            setUser(user);
        }else if (token){
            clearToken();
            clearUser();
        }
        setLoading(false);
    }, []);

    const persistSession = (token) => {
        setToken(token);
        const userData = parseJWT(token);
        setUser(userData);
        setLocalUser(userData);
    };

    const extractErrorMessage = async (res, fallbackMessage) => {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || fallbackMessage);
    };

    const login = async (data) => {
        try {
            const res = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (!res.ok) await extractErrorMessage(res, "Correo o contraseña inválidos");

            const { data: responseData } = await res.json();
            persistSession(responseData.token);
            return { success: true};
        } catch (error){
            return { success: false, error: error.message };
        }
    };

    // COMENTADO: Función de Google Auth removida
    // const loginWithGoogle = async (credential) => {
    //     try {
    //         const res = await fetch(`${API_URL}/auth/google`, {
    //             method: "POST",
    //             headers: { "Content-Type": "application/json" },
    //             body: JSON.stringify({ credential }),
    //         });
    //
    //         if (!res.ok) await extractErrorMessage(res, "No se pudo iniciar sesión con Google");
    //
    //         const { data: responseData } = await res.json();
    //         persistSession(responseData.token);
    //         return { success: true };
    //     } catch (error) {
    //         return { success: false, error: error.message };
    //     }
    // };

    const logout = () => {
        clearToken();
        clearUser();
        setUser(null);
    };

    useEffect(() => {
        const interval = setInterval(() => {
            if (isTokenExpired()){
                logout();
            }
        }, 60000);
        return () => clearInterval(interval);
    }, []);

    const value = {
        user,
        login,
        // COMENTADO: loginWithGoogle removido
        // loginWithGoogle,
        logout,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN',
        isAlumno: user?.role === 'ALUMNO',
        isProfesor: user?.role === 'PROFESOR',
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe usarse dentro de AuthProvider');
    }
    return context;
}
