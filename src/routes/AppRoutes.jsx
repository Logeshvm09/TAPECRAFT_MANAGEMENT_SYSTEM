import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import ProtectedAdminRoute from '../components/admin/ProtectedAdminRoute';
import Footer from '../components/layout/Footer';
import Navbar from '../components/layout/Navbar';
import AboutPage from '../pages/public/AboutPage';
import ContactPage from '../pages/public/ContactPage';
import HomePage from '../pages/public/HomePage';
import NotFoundPage from '../pages/public/NotFoundPage';
import ProductDetailPage from '../pages/public/ProductDetailPage';
import ProductsPage from '../pages/public/ProductsPage';

const CustomizationPage = lazy(() => import('../pages/public/CustomizationPage'));
const IndustriesPage = lazy(() => import('../pages/public/IndustriesPage'));
const ManufacturingPage = lazy(() => import('../pages/public/ManufacturingPage'));
const QualityPage = lazy(() => import('../pages/public/QualityPage'));
const RequestQuotePage = lazy(() => import('../pages/public/RequestQuotePage'));
const RequestSamplePage = lazy(() => import('../pages/public/RequestSamplePage'));
const GalleryPage = lazy(() => import('../pages/public/GalleryPage'));
const CataloguesPage = lazy(() => import('../pages/public/CataloguesPage'));
const BuyerGuidesPage = lazy(() => import('../pages/public/BuyerGuidesPage'));
const FaqPage = lazy(() => import('../pages/public/FaqPage'));
const LegalPage = lazy(() => import('../pages/public/LegalPage'));

const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage'));
const AdminLayout = lazy(() => import('../components/layout/AdminLayout'));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage'));
const AdminProductsPage = lazy(() => import('../pages/admin/AdminProductsPage'));
const AdminEnquiriesPage = lazy(() => import('../pages/admin/AdminEnquiriesPage'));
const AdminSamplesPage = lazy(() => import('../pages/admin/AdminSamplesPage'));
const AdminCustomersPage = lazy(() => import('../pages/admin/AdminCustomersPage'));
const AdminContentPage = lazy(() => import('../pages/admin/AdminContentPage'));
const AdminMediaPage = lazy(() => import('../pages/admin/AdminMediaPage'));
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'));
const AdminAccountPage = lazy(() => import('../pages/admin/AdminAccountPage'));

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
      Loading page...
    </div>
  );
}

function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0B4F9C] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
      Loading Admin Console...
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public B2B Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/customization" element={<CustomizationPage />} />
        <Route path="/industries" element={<IndustriesPage />} />
        <Route path="/manufacturing" element={<ManufacturingPage />} />
        <Route path="/quality" element={<QualityPage />} />
        <Route path="/request-quote" element={<RequestQuotePage />} />
        <Route path="/request-sample" element={<RequestSamplePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/catalogues" element={<CataloguesPage />} />
        <Route path="/guides" element={<BuyerGuidesPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin Portal */}
      <Route
        path="/admin/login"
        element={
          <Suspense fallback={<AdminFallback />}>
            <AdminLoginPage />
          </Suspense>
        }
      />

      <Route
        path="/admin"
        element={
          <Suspense fallback={<AdminFallback />}>
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          </Suspense>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="enquiries" element={<AdminEnquiriesPage />} />
        <Route path="samples" element={<AdminSamplesPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="content" element={<AdminContentPage />} />
        <Route path="media" element={<AdminMediaPage />} />
        <Route
          path="users"
          element={
            <ProtectedAdminRoute allowedRoles={['super_admin']}>
              <AdminUsersPage />
            </ProtectedAdminRoute>
          }
        />
        <Route path="security" element={<AdminAccountPage />} />
      </Route>
    </Routes>
  );
}
