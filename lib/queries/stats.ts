import { getProjectCount } from "./projects";
import { getMemberCount, getOrganizationCount } from "./members";

export interface PublicStats {
  projects: number;
  developers: number;
  organizations: number;
}

export async function getPublicStats(): Promise<PublicStats> {
  const [projects, developers, organizations] = await Promise.all([
    getProjectCount(),
    getMemberCount(),
    getOrganizationCount(),
  ]);

  return { projects, developers, organizations };
}
