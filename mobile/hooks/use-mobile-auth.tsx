import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSessionToken, onSessionExpired, signIn as requestSignIn, signOut as requestSignOut } from "@/lib/auth";
const AuthContext = createContext<{ authenticated: boolean; loading: boolean; signIn(password: string): Promise<void>; signOut(): Promise<void>; } | null>(null);
export function MobileAuthProvider({ children }: PropsWithChildren) {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  useEffect(() => {
    let live = true;
    getSessionToken().then(token => { if (live) setAuthenticated(Boolean(token)); }).catch(() => {}).finally(() => { if (live) setLoading(false); });
    const remove = onSessionExpired(() => { setAuthenticated(false); queryClient.clear(); });
    return () => { live = false; remove(); };
  }, [queryClient]);
  const value = useMemo(() => ({
    authenticated, loading,
    async signIn(password: string) { await requestSignIn("seif94803@gmail.com", password); setAuthenticated(true); },
    async signOut() { await requestSignOut(); },
  }), [authenticated, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useMobileAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("MobileAuthProvider missing");
  return value;
}
