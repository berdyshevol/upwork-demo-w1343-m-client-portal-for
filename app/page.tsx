import { redirect } from 'next/navigation';
import { PROJECT } from '@/lib/seed';

export default function Home() {
  redirect(`/projects/${PROJECT.id}`);
}
