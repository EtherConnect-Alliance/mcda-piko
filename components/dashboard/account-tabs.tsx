"use client";

import type { ReactNode } from "react";

import {
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "@/components/base/tabs/tabs";

export function AccountTabs({
  selectedKey,
  profile,
  verification,
  security,
}: {
  selectedKey: string;
  profile: ReactNode;
  verification: ReactNode;
  security: ReactNode;
}) {
  return (
    <Tabs key={selectedKey} defaultSelectedKey={selectedKey} className="gap-5">
      <TabList aria-label="账号设置">
        <Tab id="profile">资料</Tab>
        <Tab id="verification">认证</Tab>
        <Tab id="security">安全</Tab>
      </TabList>
      <TabPanel id="profile">{profile}</TabPanel>
      <TabPanel id="verification">{verification}</TabPanel>
      <TabPanel id="security">{security}</TabPanel>
    </Tabs>
  );
}
