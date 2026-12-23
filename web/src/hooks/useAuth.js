import { useCallback, useState } from "react";
import { apiRequest } from "../api/client.js";

const TOKEN_KEY = "krikbuzz_token";
const USER_KEY = "krikbuzz_user";

function readStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return { token: null, user: null };
    return { token, user: JSON.parse(rawUser) };
  } catch {
    return { token: null, user: null };
  }
}

export function useAuth() {
  const [auth, setAuth] = useState(readStoredAuth);

  const saveAuth = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setAuth({ token: data.token, user: data.user });
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    const data = await apiRequest("/api/auth/signup", {
      method: "POST",
      body: { name, email, password }
    });
    saveAuth(data);
    return data.user;
  }, [saveAuth]);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: { email, password }
    });
    saveAuth(data);
    return data.user;
  }, [saveAuth]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setAuth({ token: null, user: null });
  }, []);

  return {
    token: auth.token,
    user: auth.user,
    signup,
    login,
    logout
  };
}
