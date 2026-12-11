
import { Routes } from '@angular/router';

import { Home } from './components/home/home';
import { Products } from './components/products/products';
import { Categories } from './components/categories/categories';
import { Login } from './components/login/login';
import { Register } from './components/register/register';
import { CartComponent } from './components/cart/cart';
import { Checkout } from './components/checkout/checkout';
import { Orders } from './components/orders/orders';

import { authGuard } from './guards/auth-guard';
import { roleGuard } from './guards/role-guard';
import { AdminDashboard } from './components/admin-dashboard/admin-dashboard';
import { AdminInventory } from './components/admin-inventory/admin-inventory';
import { AdminProducts } from './components/admin-products/admin-products';

export const routes: Routes = [

  {
    path: '',
    component: Home
  },

  {
    path: 'products',
    component: Products
  },

  {
    path: 'categories',
    component: Categories,
    canActivate: [authGuard]
  },

  {
    path: 'admin',
    component: AdminDashboard,
    canActivate: [roleGuard],
    data: { role: 'Admin' }
  },

  {
    path: 'admin/inventory',
    component: AdminInventory,
    canActivate: [roleGuard],
    data: { role: 'Admin' }
  },

  {
    path: 'admin/products',
    component: AdminProducts,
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
    component: Login
  },

  {
    path: 'register',
    component: Register
  },

  {
    path: 'cart',
    component: CartComponent,
    canActivate: [authGuard]
  },

  {
    path: 'checkout',
    component: Checkout,
    canActivate: [authGuard]
  },

  {
    path: 'orders',
    component: Orders,
    canActivate: [authGuard]
  },
  // Always keep wildcard route last
  {
    path: '**',
    redirectTo: ''
  },


];
