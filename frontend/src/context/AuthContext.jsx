import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = createContext(null);

function formatFirebaseUser(fbUser) {
  if (!fbUser) return null;
  return {
    id: fbUser.uid,
    email: fbUser.email,
    username: fbUser.email?.split("@")[0] || "reader",
    display_name: fbUser.displayName || fbUser.email?.split("@")[0] || "Reader",
    role: "reader",
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(formatFirebaseUser(fbUser));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const formatted = formatFirebaseUser(cred.user);
    setUser(formatted);
    return formatted;
  };

  const register = async (username, email, password, displayName) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const name = (displayName || username || "").trim();
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }
    const formatted = formatFirebaseUser({ ...cred.user, displayName: name || cred.user.displayName });
    setUser(formatted);
    return formatted;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: false,
        login,
        register,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
