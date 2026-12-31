"use client";
import React, { useContext, useEffect } from "react";
import { authContext } from "@/lib/store/auth-context";
import { usePathname, useRouter } from "next/navigation";
import Loading from "@/app/loading";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useContext(authContext);
  const router = useRouter();
  const pathname = usePathname();
  const isPublicRoute = pathname === "/" || pathname.startsWith("/share/");

  useEffect(() => {
    if (!isPublicRoute && !loading && !user) {
      router.replace("/");
    }
  }, [isPublicRoute, user, loading, router]);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Show the loader while redirecting, so sign-out never flashes the login form
  if (loading || !user) {
    return <Loading />;
  }

  return <>{children}</>;
}
