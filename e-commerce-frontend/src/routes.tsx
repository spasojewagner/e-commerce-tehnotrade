import { createBrowserRouter, redirect } from 'react-router-dom';
import { DEMO } from './api';
import { Layout } from './components/Layout';
import { Protected } from './components/Protected';
import { categoryLink, searchLink } from './lib/links';
import { Brands } from './pages/Brands';
import { Cart } from './pages/Cart';
import { Catalog } from './pages/Catalog';
import { Checkout } from './pages/Checkout';
import { Home } from './pages/Home';
import { Broken, Missing } from './pages/Missing';
import { ProductPage } from './pages/ProductPage';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <Broken />,
    HydrateFallback: () => null,
    children: [
      { index: true, element: <Home /> },
      { path: 'products', element: <Catalog /> },
      { path: 'product/:sku', element: <ProductPage /> },
      { path: 'brands', element: <Brands /> },
      { path: 'cart', element: <Cart /> },
      // Links from the previous version of the store keep working.
      { path: 'category/:name', loader: ({ params }) => redirect(categoryLink(params.name ?? '')) },
      { path: 'search', loader: ({ request }) => redirect(searchLink(new URL(request.url).searchParams.get('search') ?? '')) },
      {
        element: <Protected />,
        children: [
          { path: 'checkout', element: <Checkout /> },
          { path: 'profile', lazy: () => import('./pages/Account').then((m) => ({ Component: m.Profile })) },
          { path: 'profile/orders', lazy: () => import('./pages/Account').then((m) => ({ Component: m.Orders })) },
        ],
      },
      {
        path: 'dashboard',
        element: <Protected admin />,
        children: [
          {
            lazy: () => import('./pages/admin/Admin').then((m) => ({ Component: m.Admin })),
            children: [
              { index: true, lazy: () => import('./pages/admin/Overview').then((m) => ({ Component: m.Overview })) },
              { path: 'orders', lazy: () => import('./pages/admin/Orders').then((m) => ({ Component: m.Orders })) },
              { path: 'customers', lazy: () => import('./pages/admin/Customers').then((m) => ({ Component: m.Customers })) },
            ],
          },
        ],
      },
      // The demo has no accounts and must not carry the real company's name, address or terms.
      ...(DEMO
        ? []
        : [
            { path: 'login', lazy: () => import('./pages/Login').then((m) => ({ Component: m.Login })) },
            { path: 'faq', lazy: () => import('./pages/Info').then((m) => ({ Component: m.Faq })) },
            ...['uslovi-isporuke', 'uslovi-koriscenja-i-prodaje', 'prava-potrosaca', 'reklamacije', 'placanje-platnim-karticama', 'zastita-privatnosti'].map(
              (path) => ({ path, lazy: () => import('./pages/Info').then((m) => ({ Component: m.Info })) }),
            ),
          ]),
      { path: '*', element: <Missing /> },
    ],
  },
]);
