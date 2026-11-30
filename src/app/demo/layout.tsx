"use client";

import { AppShell } from "@/components/AppShell";
import { DemoWorkspaceProvider, useDemoWorkspace } from "@/components/demo/DemoContext";

function DemoShellInner({ children }: { children: React.ReactNode }) {
  const { profile, resetDemo } = useDemoWorkspace();
  return (
    <AppShell
      mode="demo"
      userName={profile.fullName}
      userEmail={profile.email}
      onResetDemo={resetDemo}
    >
      {children}
    </AppShell>
  );
}

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <DemoWorkspaceProvider>
      <DemoShellInner>{children}</DemoShellInner>
    </DemoWorkspaceProvider>
  );
}
