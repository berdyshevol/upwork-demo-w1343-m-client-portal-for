import { notFound } from 'next/navigation';
import { Dashboard } from '@/components/Dashboard';
import { getProject } from '@/lib/seed';
import { mergeRequests, readState, totals } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  const state = await readState();
  const requests = mergeRequests(state);
  return (
    <Dashboard
      project={project}
      requests={requests}
      role={state.role}
      totals={totals(requests, project.hourlyRate)}
    />
  );
}
