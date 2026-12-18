"use client";

import { useRef, useState, type FormEvent } from "react";
import { apiError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { createUser, updateUser } from "@/services/users";
import type { AdminUser, UserRole } from "@/types/users";
import { availableUserRoles, canEditUser } from "./userPermissions";

type Props = (
  { mode: "create"; user?: never } | { mode: "edit"; user: AdminUser }
) & {
  onSaved: () => void;
  onCancel: () => void;
};

export default function UserForm(props: Props) {
  const { user: currentUser, refreshUser } = useAuth();
  const editing = props.mode === "edit";
  const [firstName, setFirstName] = useState(props.user?.firstName ?? "");
  const [lastName, setLastName] = useState(props.user?.lastName ?? "");
  const [email, setEmail] = useState(props.user?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(props.user?.role ?? "VIEWER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const trigger = useRef<HTMLElement | null>(
    typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  const availableRoles = availableUserRoles(currentUser);
  const isOwnAccount = editing && currentUser?.id === props.user.id;
  const permitted = editing
    ? canEditUser(currentUser, props.user)
    : availableRoles.length > 0;

  const close = () => {
    if (!pending.current) props.onCancel();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;
    setError("");
    if (!permitted || (!isOwnAccount && !availableRoles.includes(role))) {
      setError("You don't have permission to make this change.");
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }
    pending.current = true;
    setLoading(true);
    try {
      const fields = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        role,
      };
      if (editing) {
        await updateUser(props.user.id, {
          ...fields,
          role: isOwnAccount ? props.user.role : role,
          password: password || null,
        });
        if (isOwnAccount) await refreshUser();
      } else {
        await createUser({ ...fields, password });
      }
      props.onSaved();
    } catch (err) {
      setError(
        apiError(
          err,
          `Failed to ${editing ? "update" : "create"} user. Please try again.`,
        ),
      );
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto bg-card sm:max-w-xl"
        onEscapeKeyDown={(event) => {
          if (pending.current) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (pending.current) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (trigger.current?.isConnected) trigger.current.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{editing ? "Edit user" : "Create user"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Update user information and permissions. Leave the password blank to keep it unchanged."
              : "Enter the new user's information and permissions."}
          </DialogDescription>
        </DialogHeader>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={close}
          disabled={loading}
          aria-label="Close dialog"
          className="absolute right-3 top-3"
        >
          &times;
        </Button>
        <form onSubmit={handleSubmit} aria-busy={loading} className="space-y-5">
          <fieldset
            disabled={loading}
            className="space-y-5 disabled:opacity-60"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm">
                First name
                <Input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={100}
                  required
                />
              </label>

              <label className="flex flex-col gap-2 text-sm">
                Last name
                <Input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={100}
                  required
                />
              </label>
            </div>

            <label className="flex flex-col gap-2 text-sm">
              Email
              <Input
                type="email"
                aria-label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isOwnAccount}
                required
                className="bg-background"
              />
              {isOwnAccount && (
                <span className="text-xs text-muted-foreground">
                  Your login email cannot be changed here.
                </span>
              )}
            </label>

            <label className="flex flex-col gap-2 text-sm">
              {editing ? "New password" : "Password"}
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={12}
                required={!editing}
                autoComplete="new-password"
                placeholder={
                  editing
                    ? "Leave blank to keep current password"
                    : "Minimum 12 characters"
                }
              />
            </label>

            <label className="flex flex-col gap-2 text-sm">
              Role
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                disabled={isOwnAccount}
                className="bg-background"
              >
                {(isOwnAccount ? [props.user.role] : availableRoles).map(
                  (value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ),
                )}
              </select>
            </label>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              onClick={close}
              disabled={loading}
              variant="outline"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !permitted}>
              {loading ? "Saving..." : editing ? "Save changes" : "Create user"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
