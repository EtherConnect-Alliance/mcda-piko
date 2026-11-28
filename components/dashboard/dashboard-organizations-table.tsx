"use client";

import { Chip } from "@/components/base/badges/chip";
import { ButtonLink } from "@/components/base/buttons/button";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@/components/base/table/table";
import { ORG_ROLE_LABELS } from "@/lib/constants";
import type { MembershipView } from "@/lib/queries/organizations";

const STATUS_LABELS: Record<string, string> = {
  active: "正常",
  pending: "待审核",
  rejected: "未通过",
  suspended: "已停用",
};

const STATUS_COLORS: Record<string, "lime" | "yellow" | "rose" | "neutral"> = {
  active: "lime",
  pending: "yellow",
  rejected: "rose",
  suspended: "neutral",
};

export function DashboardOrganizationsTable({
  memberships,
}: {
  memberships: MembershipView[];
}) {
  const rows = memberships.flatMap((item) =>
    item.organization ? [{ role: item.role, organization: item.organization }] : [],
  );

  return (
    <Table aria-label="我的组织" size="sm">
      <TableHeader>
        <TableColumn id="organization" isRowHeader>组织</TableColumn>
        <TableColumn id="role">我的角色</TableColumn>
        <TableColumn id="status">状态</TableColumn>
        <TableColumn id="actions">操作</TableColumn>
      </TableHeader>
      <TableBody items={rows}>
        {(membership) => {
          const organization = membership.organization;
          return (
            <TableRow id={organization.id}>
              <TableCell>
                <div className="min-w-40">
                  <p className="text-body-medium text-text-primary">{organization.name}</p>
                  <p className="text-caption-1-regular text-text-tertiary">{organization.slug}</p>
                </div>
              </TableCell>
              <TableCell>{ORG_ROLE_LABELS[membership.role]}</TableCell>
              <TableCell>
                <Chip
                  variant="caption"
                  color={STATUS_COLORS[organization.status] ?? "neutral"}
                >
                  {STATUS_LABELS[organization.status] ?? organization.status}
                </Chip>
              </TableCell>
              <TableCell>
                <ButtonLink
                  href={`/dashboard/organizations/${organization.id}`}
                  variant="secondary"
                  size="xs"
                >
                  管理
                </ButtonLink>
              </TableCell>
            </TableRow>
          );
        }}
      </TableBody>
    </Table>
  );
}
