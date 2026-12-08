import { RoleAppShell } from '@/components/Shells';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleAppShell role="admin">{children}</RoleAppShell>;
}
