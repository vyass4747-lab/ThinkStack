import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/";

const api = axios.create({
    baseURL: BASE_URL,
});

const readToken = (key) => {
    const value = localStorage.getItem(key);
    return value && value !== "undefined" && value !== "null" ? value : null;
};

export const clearSession = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
};

export const saveSession = ({ access, refresh }) => {
    if (access) {
        localStorage.setItem("access", access);
    }
    if (refresh) {
        localStorage.setItem("refresh", refresh);
    }
};

const PUBLIC_ROUTES = [
    "account/login/",
    "account/register/",
    "account/token/refresh/",
    "account/token/verify/",
];

let refreshPromise = null;

api.interceptors.request.use((config) => {
    const token = readToken("access");
    const isPublicRoute = PUBLIC_ROUTES.some((route) => config.url?.includes(route));

    if (token && !isPublicRoute) {
        config.headers.Authorization = "Bearer " + token;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const isAuthRequest = PUBLIC_ROUTES.some((route) => error.config?.url?.includes(route));

        if (error.response?.status === 401 && !isAuthRequest && !originalRequest?._retry) {
            const refreshToken = readToken("refresh");
            if (!refreshToken) {
                clearSession();
                return Promise.reject(error);
            }

            try {
                if (!refreshPromise) {
                    refreshPromise = api.post("account/token/refresh/", { refresh: refreshToken });
                }

                const { data } = await refreshPromise;
                saveSession({ access: data.access, refresh: data.refresh || refreshToken });

                originalRequest._retry = true;
                originalRequest.headers.Authorization = "Bearer " + data.access;
                return api(originalRequest);
            } catch (refreshError) {
                clearSession();
                return Promise.reject(refreshError);
            } finally {
                refreshPromise = null;
            }
        }

        if (error.response?.status === 401 && !isAuthRequest) {
            clearSession();
        }

        return Promise.reject(error);
    }
);

export default api;
