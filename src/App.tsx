import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { Logo, SkeletonGrid } from './components/ui';

const Shop = lazy(() => import('./pages/Shop'));
const ProductPage = lazy(() => import('./pages/Product'));
const Bundles = lazy(() => import('./pages/Bundles'));
const Designer = lazy(() => import('./pages/Designer'));
const Care = lazy(() => import('./pages/Care'));
const Services = lazy(() => import('./pages/Services'));
const BookGardener = lazy(() => import('./pages/BookGardener'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'));
const Community = lazy(() => import('./pages/Community'));
const Blog = lazy(() => import('./pages/Blog'));
const Article = lazy(() => import('./pages/Article'));
const Info = lazy(() => import('./pages/Info'));
const Account = lazy(() => import('./pages/Account'));
const Admin = lazy(() => import('./pages/Admin'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<div className="container-r py-10"><Logo className="h-10 mx-auto mb-6 opacity-80 animate-pulse" /><SkeletonGrid /></div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/gifts" element={<Shop gifts />} />
          <Route path="/shop/bundles" element={<Bundles />} />
          <Route path="/shop/bundles/:slug" element={<ProductPage />} />
          <Route path="/shop/:family" element={<Shop />} />
          <Route path="/shop/:family/:category" element={<Shop />} />
          <Route path="/shop/:family/:category/:slug" element={<ProductPage />} />
          <Route path="/search" element={<Shop search />} />
          <Route path="/design-my-space" element={<Designer />} />
          <Route path="/find-my-plant" element={<Navigate to="/design-my-space" replace />} />
          <Route path="/care" element={<Care />} />
          <Route path="/care/manuals/:slug" element={<Care />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/book-a-gardener" element={<BookGardener />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order/:id" element={<OrderConfirmation />} />
          <Route path="/community" element={<Community />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Article />} />
          <Route path="/trial" element={<Info page="trial" />} />
          <Route path="/about" element={<Info page="about" />} />
          <Route path="/contact" element={<Info page="contact" />} />
          <Route path="/faq" element={<Info page="faq" />} />
          <Route path="/credits" element={<Info page="credits" />} />
          <Route path="/policies/:policy" element={<Info page="policy" />} />
          <Route path="/login" element={<Account login />} />
          <Route path="/account" element={<Account />} />
          <Route path="/account/:tab" element={<Account />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/:section" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
