import { useCallback, useEffect, useState } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import "./app.css";
import { getCurrentUser, signIn as puterSignIn, signOut as puterSignOut } from "../lib/puter.action";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Archroom — 2D floor plans to 3D renders</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export function HydrateFallback() {
  return <div className="p-8 text-gray-500">Loading Archroom…</div>;
}

export default function Root() {
  const [auth, setAuth] = useState<AuthState>({ isSignedIn: false, username: null, userId: null });

  const refreshAuth = useCallback(async () => {
    const user = await getCurrentUser();
    setAuth(
      user
        ? { isSignedIn: true, username: user.username, userId: user.uuid }
        : { isSignedIn: false, username: null, userId: null },
    );
    return !!user;
  }, []);

  const signIn = useCallback(async () => {
    await puterSignIn();
    return refreshAuth();
  }, [refreshAuth]);

  const signOut = useCallback(async () => {
    const ok = await puterSignOut();
    await refreshAuth();
    return ok;
  }, [refreshAuth]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const context: AuthContext = { ...auth, refreshAuth, signIn, signOut };
  return <Outlet context={context} />;
}
