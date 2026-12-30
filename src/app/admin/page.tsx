import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth';
import {
  getAdminDashboardStats,
  getAllCategoriesAdmin,
  getCustomersAdmin,
  getOrdersAdmin,
  getProducts,
  getReviewsAdmin,
  getStoreBundle,
} from '@/lib/queries';
import { AdminDashboard } from './AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect('/admin/login');
  }

  const { settings, openingHours, homepage } = getStoreBundle();
  const overview = getAdminDashboardStats(admin.id);
  const products = getProducts({ includeUnpublished: true });
  const categories = getAllCategoriesAdmin();
  const orders = getOrdersAdmin();
  const customers = getCustomersAdmin();
  const reviews = getReviewsAdmin('all');

  return (
    <AdminDashboard
      adminUser={admin}
      initialOverview={overview}
      initialProducts={products}
      initialCategories={categories}
      initialOrders={orders}
      initialCustomers={customers}
      initialReviews={reviews}
      initialHomepage={homepage}
      initialSettings={settings}
      initialHours={openingHours}
    />
  );
}
