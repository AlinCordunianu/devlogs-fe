
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    
    try {
    const csrfResponse = await api.get<{
        token: string;
        headerName: string;
    }>("/api/auth/csrf");

    const { token, headerName } = csrfResponse.data;

    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    await api.post("/login", formData, {
        headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        [headerName]: token,
        },
    });

    await refreshUser();

    router.replace("/admin");
    } catch (err) {
    console.error(err);

    if (err instanceof AxiosError && err.response?.status === 401) {
        setError("Invalid credentials or authentication failed.");
    } else {
        setError("Login failed. Please try again.");
    }
    } finally {
    setLoading(false);
    }

  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border p-8"
      >
        <h1 className="text-2xl font-semibold">DevLogs Admin</h1>

        <input
          type="text"
          placeholder="Username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="rounded-md border p-3"
          required
        />

        <input
          type="password"
          placeholder="Password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="rounded-md border p-3"
          required
        />

        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-black p-3 text-white disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
