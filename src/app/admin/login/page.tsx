import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth';
import { AdminLoginForm } from './AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const admin = await getAuthenticatedAdmin();
  if (admin) {
    redirect('/admin');
  }
  return <AdminLoginForm />;
}
