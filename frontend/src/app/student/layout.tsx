import { RoleAppShell } from '@/components/Shells';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <RoleAppShell role="student">{children}</RoleAppShell>;
}
