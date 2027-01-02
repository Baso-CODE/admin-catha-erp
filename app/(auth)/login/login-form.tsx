"use client";

import { authService } from "@/app/services/auth.service";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

export default function LoginForm({ sessionExpired = false }: { sessionExpired?: boolean }) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authService.login({
        email,
        password,
      });

      const user = response.data.user;

      toast.success("Login Berhasil!", {
        description: `Selamat datang kembali, ${user.name || "User"}!`,
      });

      router.replace("/post-login");
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Periksa kembali email dan password Anda.";

      toast.error("Gagal Masuk", {
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md rounded-2xl border border-border/40 bg-card p-2 shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Catha Digital Agency
          </CardTitle>

          <CardDescription className="text-muted-foreground">
            Silakan masuk ke akun Anda untuk melanjutkan
          </CardDescription>
        </CardHeader>

        <CardContent>
          {sessionExpired && (
            <p role="status" className="mb-4 rounded-md border border-border bg-muted p-3 text-sm text-foreground">
              Sesi Anda telah berakhir atau tidak lagi valid. Silakan login kembali.
            </p>
          )}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>

              <Input
                id="email"
                type="email"
                placeholder="nama@catha.co.id"
                autoComplete="email"
                required
                value={email}
                disabled={loading}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>

              <PasswordInput
                id="password"
                passwordLabel="password"
                placeholder="••••••••"
                autoComplete="current-password"
                required
                value={password}
                disabled={loading}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              className="w-full font-medium"
              disabled={loading}>
              {loading ? "Memproses..." : "Masuk"}
            </Button>
            <div className="text-center text-sm"><Link href="/forgot-password" className="text-primary underline-offset-4 hover:underline">Lupa password?</Link></div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
