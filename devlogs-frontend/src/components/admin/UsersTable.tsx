"use client";

import { useEffect, useState } from "react";
import { getUsers } from "@/services/users";
import { apiError } from "@/lib/api-error";
import type { AdminUser } from "@/types/users";
import type { PageResponse } from "@/types/post";
import { useAuth } from "@/context/AuthContext";
import { canEditUser } from "./userPermissions";
import { LoadingState, ErrorState, EmptyState } from "./ResourceState";
import { StatusBadge } from "./StatusBadge";
import { TablePagination } from "./TablePagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";

type Props = { refreshKey: number; onEdit: (user: AdminUser) => void };

export default function UsersTable({ onEdit, refreshKey }: Props) {
  const [data, setData] = useState<PageResponse<AdminUser> | null>(null);
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user: currentUser } = useAuth();
  useEffect(() => {
    let cancelled = false;
    getUsers(page, 10)
      .then((result) => {
        if (cancelled) return;
        if (page > 0 && page >= result.totalPages) {
          setPage(Math.max(0, result.totalPages - 1));
          return;
        }
        setData(result);
        setError("");
      })
      .catch((error: unknown) => {
        if (!cancelled) setError(apiError(error, "Failed to load users."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, refreshKey, retry]);
  return (
    <section
      className="overflow-hidden rounded-xl border bg-card"
      aria-label="Users"
      aria-busy={loading}
    >
      <div className="border-b px-5 py-4">
        <h2 className="font-medium">All users</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Manage access to your workspace.
        </p>
      </div>
      {loading && <LoadingState label="Loading users..." />}
      {error && (
        <div className="p-4">
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              setRetry((value) => value + 1);
            }}
          />
        </div>
      )}
      {!loading && !error && data && (
        <>
          {data.content.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.content.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="pl-5 font-medium">
                      {[user.firstName, user.lastName]
                        .filter(Boolean)
                        .join(" ") || "Not provided"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {user.role.replaceAll("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={user.enabled ? "Active" : "Disabled"}
                      />
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      {canEditUser(currentUser, user) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Edit ${user.email}`}
                          onClick={() => onEdit(user)}
                        >
                          Edit
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              title="No users found"
              description="New workspace users will appear here."
            />
          )}
        </>
      )}
      <TablePagination
        page={page}
        totalPages={data?.totalPages ?? 0}
        totalElements={data?.totalElements ?? 0}
        loading={loading}
        onPageChange={(next) => {
          setLoading(true);
          setPage(next);
        }}
      />
    </section>
  );
}
