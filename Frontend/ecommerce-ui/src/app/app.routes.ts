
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
    component: Home,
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
  }

];
