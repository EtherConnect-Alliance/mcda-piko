"use client";

import Link from "next/link";

import { ButtonLink } from "@/components/base/buttons/button";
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
import { OPEN_SOURCE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { setProjectStatusAction } from "@/lib/actions/projects";
import type { ProjectJoined } from "@/lib/types";

export function DashboardProjectsTable({ projects }: { projects: ProjectJoined[] }) {
  return (
    <Table aria-label="项目列表" size="sm">
      <TableHeader>
        <TableColumn id="project" isRowHeader>项目</TableColumn>
        <TableColumn id="owner">归属</TableColumn>
        <TableColumn id="status">状态</TableColumn>
        <TableColumn id="updated">更新日期</TableColumn>
        <TableColumn id="actions">操作</TableColumn>
      </TableHeader>
      <TableBody items={projects}>
        {(project) => {
          const canToggle = ["normal", "recommended", "excellent", "hidden", "delisted"].includes(
            project.status_key,
          );
          const isPublic = ["normal", "recommended", "excellent"].includes(project.status_key);
          const nextStatus = isPublic ? "hidden" : "normal";

          return (
            <TableRow id={project.id}>
              <TableCell>
                <div className="min-w-40">
                  <Link
                    href={`/dashboard/projects/${project.id}/edit`}
                    className="text-body-medium text-text-primary hover:text-accent-500"
                  >
                    {project.name}
                  </Link>
                  <p className="text-caption-1-regular text-text-tertiary">
                    {project.short_id} · {OPEN_SOURCE_LABELS[project.open_source]}
                  </p>
                  {project.status_note ? (
                    <p className="text-caption-2-regular text-status-rose-text">
                      管理员备注：{project.status_note}
                    </p>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>{project.owner_org?.name ?? "个人项目"}</TableCell>
              <TableCell>
                {project.status ? (
                  <StatusChip label={project.status.label} tone={project.status.tone} />
                ) : null}
              </TableCell>
              <TableCell>{formatDateTime(project.updated_at)}</TableCell>
              <TableCell>
                <div className="flex min-w-36 flex-wrap items-center gap-1">
                  {canToggle ? (
                    <ToastActionForm action={setProjectStatusAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="statusKey" value={nextStatus} />
                      <SubmitButton size="xs" variant="ghost">
                        {nextStatus === "hidden" ? "隐藏" : "公开"}
                      </SubmitButton>
                    </ToastActionForm>
                  ) : null}
                  {isPublic ? (
                    <ToastActionForm action={setProjectStatusAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="statusKey" value="delisted" />
                      <SubmitButton size="xs" variant="ghost">下架</SubmitButton>
                    </ToastActionForm>
                  ) : null}
                  <ButtonLink href={`/projects/${project.short_id}`} variant="ghost" size="xs">
                    查看
                  </ButtonLink>
                  <ButtonLink
                    href={`/dashboard/projects/${project.id}/edit`}
                    variant="secondary"
                    size="xs"
                  >
                    编辑
                  </ButtonLink>
                </div>
              </TableCell>
            </TableRow>
          );
        }}
      </TableBody>
    </Table>
  );
}
