"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import UsersTable from "@/components/admin/UsersTable";
import UserForm from "@/components/admin/UserForm";
import type { AdminUser } from "@/types/users";

export default function UsersPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const { user } = useAuth();

  const canManageUsers = user?.roles.some(
    (role) => role === "ROLE_SUPERADMIN" || role === "ROLE_ADMIN",
  );

  const handleSaved = () => {
    setShowCreateForm(false);
    setEditingUser(null);
    setRefreshKey((current) => current + 1);
  };

  const handleCancel = () => {
    setShowCreateForm(false);
    setEditingUser(null);
  };

  return (
    <main className="mx-auto max-w-6xl">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="mt-2 text-muted-foreground">
            Manage users and their permissions.
          </p>
        </div>

        {canManageUsers && (
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus /> New user
          </Button>
        )}
      </header>

      {canManageUsers ? (
        <UsersTable refreshKey={refreshKey} onEdit={setEditingUser} />
      ) : (
        <p role="alert" className="text-muted-foreground">
          You do not have permission to manage users.
        </p>
      )}
      {showCreateForm && (
        <UserForm mode="create" onSaved={handleSaved} onCancel={handleCancel} />
      )}
      {editingUser && (
        <UserForm
          key={editingUser.id}
          mode="edit"
          user={editingUser}
          onSaved={handleSaved}
          onCancel={handleCancel}
        />
      )}
    </main>
  );
}
