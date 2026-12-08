import { RoleAppShell } from '@/components/Shells';

export default function InstructorLayout({ children }: { children: React.ReactNode }) {
  return <RoleAppShell role="instructor">{children}</RoleAppShell>;
}
