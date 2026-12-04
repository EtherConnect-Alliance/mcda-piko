import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Select, SelectItem } from "@/components/base/select/select";
import { SubmitButton } from "@/components/forms/submit-button";
import type { FormAction } from "@/lib/actions/helpers";
import { saveProjectStatusAction, saveProjectTypeAction } from "@/lib/actions/admin";
import { getProjectStatuses, getProjectTypes } from "@/lib/queries/taxonomy";
import type { ChipColor } from "@/components/base/badges/chip";

const saveType = saveProjectTypeAction as unknown as FormAction;
const saveStatus = saveProjectStatusAction as unknown as FormAction;

const TONES: ChipColor[] = [
  "orange",
  "lime",
  "rose",
  "yellow",
  "cyan",
  "blue",
  "purple",
  "neutral",
  "gray",
  "soft",
];

export async function TaxonomyManager() {
  const [types, statuses] = await Promise.all([getProjectTypes(true), getProjectStatuses(true)]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-title-2-semibold text-text-primary">分类与状态</h2>
        <p className="mt-1 text-body-2-regular text-text-secondary">
          类型与展示状态都是可扩展的字典。项目审查状态固定为待审查、已核验、联盟认证三种，不在此维护。
        </p>
      </div>

      <section className="space-y-4">
        <h3 className="text-title-3-semibold text-text-primary">项目类型</h3>
        <div className="space-y-3">
          {types.map((type) => (
            <details
              key={type.key}
              className="rounded-2xl border border-border-button-default bg-background-primary-default p-4"
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 [&::-webkit-details-marker]:hidden">
                <span className="text-body-medium text-text-primary">{type.label}</span>
                <span className="font-mono text-caption-2-regular text-text-tertiary">
                  {type.key}
                </span>
                <span className="text-caption-2-regular text-text-tertiary">
                  排序 {type.sort}
                </span>
                {!type.is_active ? (
                  <span className="text-caption-2-regular text-status-rose-text">已停用</span>
                ) : null}
              </summary>
              <form action={saveType} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="key" value={type.key} />
                <Input label="名称" name="label" defaultValue={type.label} isRequired />
                <Input
                  label="排序（越大越靠前）"
                  name="sort"
                  type="number"
                  defaultValue={String(type.sort)}
                />
                <div className="sm:col-span-2">
                  <Input label="描述" name="description" defaultValue={type.description ?? ""} />
                </div>
                <Checkbox name="isActive" defaultSelected={type.is_active}>
                  启用
                </Checkbox>
                <div className="sm:col-span-2">
                  <SubmitButton size="small">保存类型</SubmitButton>
                </div>
              </form>
            </details>
          ))}
        </div>

        <details className="rounded-2xl border border-dashed border-border-button-default bg-background-secondary-default p-4">
          <summary className="cursor-pointer list-none text-body-medium text-text-primary [&::-webkit-details-marker]:hidden">
            新增项目类型
          </summary>
          <form action={saveType} className="mt-4 grid gap-3 sm:grid-cols-2">
            <Input label="key" name="key" placeholder="e.g. modpack-tool" isRequired />
            <Input label="名称" name="label" placeholder="整合包工具" isRequired />
            <div className="sm:col-span-2">
              <Input label="描述" name="description" />
            </div>
            <Input label="排序" name="sort" type="number" defaultValue="50" />
            <Checkbox name="isActive" defaultSelected>
              启用
            </Checkbox>
            <div className="sm:col-span-2">
              <SubmitButton size="small">新增类型</SubmitButton>
            </div>
          </form>
        </details>
      </section>

      <section className="space-y-4">
        <h3 className="text-title-3-semibold text-text-primary">项目展示状态</h3>
        <div className="space-y-3">
          {statuses.map((status) => (
            <details
              key={status.key}
              className="rounded-2xl border border-border-button-default bg-background-primary-default p-4"
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 [&::-webkit-details-marker]:hidden">
                <span className="text-body-medium text-text-primary">{status.label}</span>
                <span className="font-mono text-caption-2-regular text-text-tertiary">
                  {status.key}
                </span>
                <span className="text-caption-2-regular text-text-tertiary">
                  {status.list_visible ? "可列出" : "不列出"} · 详情 {status.detail_visibility} ·
                  排序 {status.sort}
                </span>
                {!status.is_active ? (
                  <span className="text-caption-2-regular text-status-rose-text">已停用</span>
                ) : null}
              </summary>
              <form action={saveStatus} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="key" value={status.key} />
                <Input label="名称" name="label" defaultValue={status.label} isRequired />
                <Input
                  label="排序（越大越靠前）"
                  name="sort"
                  type="number"
                  defaultValue={String(status.sort)}
                />
                <div>
                  <Select label="颜色" name="tone" defaultSelectedKey={status.tone} size="sm">
                    {TONES.map((tone) => (
                      <SelectItem key={tone} id={tone}>
                        {tone}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
                <div>
                  <Select
                    label="详情可见性"
                    name="detailVisibility"
                    defaultSelectedKey={status.detail_visibility}
                    size="sm"
                  >
                    <SelectItem id="public">公开</SelectItem>
                    <SelectItem id="owner">仅所有者 / 组织</SelectItem>
                    <SelectItem id="admin">仅所有者 + 管理员</SelectItem>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Input label="描述" name="description" defaultValue={status.description ?? ""} />
                </div>
                <Checkbox name="listVisible" defaultSelected={status.list_visible}>
                  在目录中列出
                </Checkbox>
                <Checkbox name="ownerSettable" defaultSelected={status.owner_settable}>
                  允许项目所有者自行设置
                </Checkbox>
                <Checkbox name="isActive" defaultSelected={status.is_active}>
                  启用
                </Checkbox>
                <div className="sm:col-span-2">
                  <SubmitButton size="small">保存状态</SubmitButton>
                </div>
              </form>
            </details>
          ))}
        </div>

        <details className="rounded-2xl border border-dashed border-border-button-default bg-background-secondary-default p-4">
          <summary className="cursor-pointer list-none text-body-medium text-text-primary [&::-webkit-details-marker]:hidden">
            新增项目展示状态
          </summary>
          <form action={saveStatus} className="mt-4 grid gap-3 sm:grid-cols-2">
            <Input label="key" name="key" placeholder="e.g. upcoming" isRequired />
            <Input label="名称" name="label" placeholder="即将上线" isRequired />
            <div>
              <Select label="颜色" name="tone" defaultSelectedKey="soft" size="sm">
                {TONES.map((tone) => (
                  <SelectItem key={tone} id={tone}>
                    {tone}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <div>
              <Select label="详情可见性" name="detailVisibility" defaultSelectedKey="owner" size="sm">
                <SelectItem id="public">公开</SelectItem>
                <SelectItem id="owner">仅所有者 / 组织</SelectItem>
                <SelectItem id="admin">仅所有者 + 管理员</SelectItem>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Input label="描述" name="description" />
            </div>
            <Input label="排序" name="sort" type="number" defaultValue="50" />
            <Checkbox name="listVisible">在目录中列出</Checkbox>
            <Checkbox name="ownerSettable">允许项目所有者自行设置</Checkbox>
            <Checkbox name="isActive" defaultSelected>
              启用
            </Checkbox>
            <div className="sm:col-span-2">
              <SubmitButton size="small">新增状态</SubmitButton>
            </div>
          </form>
        </details>
      </section>
    </div>
  );
}
