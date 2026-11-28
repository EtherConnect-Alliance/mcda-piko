"use client";

import { Chip } from "@/components/base/badges/chip";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { ToastActionForm } from "@/components/forms/toast-action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { ROLE_CHIP, ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { setUserRoleAction, setUserSuspensionAction } from "@/lib/actions/admin";
import type { AdminUserRow } from "@/lib/queries/admin";
import type { UserRole } from "@/lib/types";

export function AdminUsersTable({ users }: { users: AdminUserRow[] }) {
  return (
    <Table aria-label="用户管理" size="sm">
      <TableHeader>
        <TableColumn id="user" isRowHeader>用户</TableColumn>
        <TableColumn id="role">角色</TableColumn>
        <TableColumn id="status">状态</TableColumn>
        <TableColumn id="created">注册时间</TableColumn>
        <TableColumn id="actions">操作</TableColumn>
      </TableHeader>
      <TableBody items={users}>
        {(user) => (
          <TableRow id={user.id}>
            <TableCell>
              <div className="min-w-52">
                <p className="text-body-medium text-text-primary">{user.display_name}</p>
                <p className="text-caption-1-regular text-text-tertiary">
                  @{user.handle} · {user.email ?? "—"}
                </p>
              </div>
            </TableCell>
            <TableCell>
              <Chip color={ROLE_CHIP[user.role as UserRole] ?? "neutral"} variant="caption">
                {ROLE_LABELS[user.role as UserRole] ?? user.role}
              </Chip>
            </TableCell>
            <TableCell>
              {user.status === "suspended" ? (
                <Chip color="rose" variant="caption">已停用</Chip>
              ) : (
                <Chip color="lime" variant="caption">正常</Chip>
              )}
            </TableCell>
            <TableCell>{formatDate(user.created_at)}</TableCell>
            <TableCell>
              <div className="flex min-w-64 flex-wrap items-end gap-2">
                <ToastActionForm action={setUserRoleAction} className="flex items-end gap-2">
                  <input type="hidden" name="userId" value={user.id} />
                  <Select label="角色" name="role" defaultSelectedKey={user.role} size="sm">
                    <SelectItem id="user">用户</SelectItem>
                    <SelectItem id="developer">开发者</SelectItem>
                    <SelectItem id="admin">管理员</SelectItem>
                  </Select>
                  <SubmitButton size="xs" variant="secondary">保存</SubmitButton>
                </ToastActionForm>
                <ToastActionForm action={setUserSuspensionAction}>
                  <input type="hidden" name="userId" value={user.id} />
                  <input
                    type="hidden"
                    name="suspended"
                    value={user.status === "suspended" ? "false" : "true"}
                  />
                  <SubmitButton size="xs" variant="ghost">
                    {user.status === "suspended" ? "恢复" : "停用"}
                  </SubmitButton>
                </ToastActionForm>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
