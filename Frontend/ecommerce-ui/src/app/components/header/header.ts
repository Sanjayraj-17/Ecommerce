
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Auth } from '../../services/auth';
import { CartService } from '../../services/cart';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit, OnDestroy {

  cartCount = 0;

  private cartSubscription?: Subscription;

  constructor(
    private auth: Auth,
    private router: Router,
    private cartService: CartService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {

    this.cartSubscription = this.cartService.cartCount$.subscribe(
      count => {
        this.cartCount = count;

        // Notify Angular to refresh the header
        this.cdr.markForCheck();
      }
    );

    if (this.isLoggedIn) {
      this.loadCartCount();
    }
  }

  get isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  loadCartCount(): void {
    this.cartService.getCart().subscribe({
      error: error => {
        console.error('Unable to load cart count:', error);
      }
    });
  }

  logout(): void {
    this.auth.logout();
    this.cartService.resetCartCount();
    this.router.navigate(['/login']);
  }

  ngOnDestroy(): void {
    this.cartSubscription?.unsubscribe();
  }
}
