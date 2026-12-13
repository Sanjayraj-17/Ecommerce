import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard';

export const routes: Routes = [
  {
    path: '',
    component: Home
  },
  {
    path: 'products',
    loadComponent: () => import('./components/products/products').then(m => m.Products)
  },
  {
    path: 'categories',
    loadComponent: () => import('./components/categories/categories').then(m => m.Categories),
    canActivate: [authGuard]
  },
  {
    path: 'admin',
    loadComponent: () => import('./components/admin-dashboard/admin-dashboard').then(m => m.AdminDashboard),
    canActivate: [roleGuard],
    data: { role: 'Admin' }
  },
  {
    path: 'admin/inventory',
    loadComponent: () => import('./components/admin-inventory/admin-inventory').then(m => m.AdminInventory),
    canActivate: [roleGuard],
    data: { role: 'Admin' }
  },
  {
    path: 'admin/products',
    loadComponent: () => import('./components/admin-products/admin-products').then(m => m.AdminProducts),
    canActivate: [roleGuard],
    data: { role: 'Admin' }
  },
  {
    path: 'customer',
    component: Home,
    canActivate: [roleGuard],
    data: { role: 'Customer' }
  },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login').then(m => m.Login)
  },
  {
    path: 'register',
    loadComponent: () => import('./components/register/register').then(m => m.Register)
  },
  {
    path: 'cart',
    loadComponent: () => import('./components/cart/cart').then(m => m.CartComponent),
    canActivate: [authGuard]
  },
  {
    path: 'checkout',
    loadComponent: () => import('./components/checkout/checkout').then(m => m.Checkout),
    canActivate: [authGuard]
  },
  {
    path: 'orders',
    loadComponent: () => import('./components/orders/orders').then(m => m.Orders),
    canActivate: [authGuard]
  },
  // Always keep wildcard route last
  {
    path: '**',
    redirectTo: ''
  }
];
