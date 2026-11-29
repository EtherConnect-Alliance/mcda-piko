"use client";

import Link from "next/link";

import { Chip } from "@/components/base/badges/chip";
import { Input } from "@/components/base/input/input";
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
import { StatusChip } from "@/components/ui/status-chip";
import { formatDateTime } from "@/lib/format";
import { deleteProjectAction, setProjectStatusAction } from "@/lib/actions/projects";
import type { AdminProjectListResult } from "@/lib/queries/admin";
import type { ProjectStatusRow } from "@/lib/types";

export function AdminProjectsTable({
  projects,
  statuses,
}: {
  projects: AdminProjectListResult["items"];
  statuses: ProjectStatusRow[];
}) {
  return (
    <Table aria-label="项目审核" size="sm">
      <TableHeader>
        <TableColumn id="project" isRowHeader>项目</TableColumn>
        <TableColumn id="owner">归属</TableColumn>
        <TableColumn id="status">状态</TableColumn>
        <TableColumn id="updated">更新时间</TableColumn>
        <TableColumn id="actions">操作</TableColumn>
      </TableHeader>
      <TableBody items={projects}>
        {(project) => (
          <TableRow id={project.id}>
            <TableCell>
              <div className="min-w-44">
                <Link
                  href={`/projects/${project.short_id}`}
                  className="text-body-medium text-text-primary hover:text-accent-500"
                >
                  {project.name}
                </Link>
                <p className="text-caption-1-regular text-text-tertiary">{project.short_id}</p>
                {project.status_note ? (
                  <p className="text-caption-2-regular text-status-rose-text">
                    备注：{project.status_note}
                  </p>
                ) : null}
              </div>
            </TableCell>
            <TableCell>
              {project.owner_org?.name ?? project.owner_user?.display_name ?? "待认领"}
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1.5">
                {project.status ? (
                  <StatusChip label={project.status.label} tone={project.status.tone} />
                ) : (
                  <Chip variant="caption" color="neutral">{project.status_key}</Chip>
                )}
                {project.claimable || project.owner_org?.claimable ? (
                  <StatusChip label="待认领" tone="yellow" />
                ) : null}
              </div>
            </TableCell>
            <TableCell>{formatDateTime(project.updated_at)}</TableCell>
            <TableCell>
              <div className="flex min-w-80 flex-col gap-2">
                <Link
                  href={`/dashboard/projects/${project.id}/edit`}
                  className="text-caption-1-medium text-accent-500 hover:underline"
                >
                  查看编辑页
                </Link>
                <ToastActionForm
                  action={setProjectStatusAction}
                  className="flex flex-wrap items-end gap-2"
                >
                  <input type="hidden" name="projectId" value={project.id} />
                  <Select
                    label="新状态"
                    name="statusKey"
                    defaultSelectedKey={project.status_key}
                    size="sm"
                  >
                    {statuses.map((status) => (
                      <SelectItem key={status.key} id={status.key}>{status.label}</SelectItem>
                    ))}
                  </Select>
                  <Input name="note" label="备注" />
                  <SubmitButton size="xs">保存</SubmitButton>
                </ToastActionForm>
                <ToastActionForm action={deleteProjectAction}>
                  <input type="hidden" name="projectId" value={project.id} />
                  <SubmitButton size="xs" variant="ghost">删除项目</SubmitButton>
                </ToastActionForm>
              </div>
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
