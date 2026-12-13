
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription, distinctUntilChanged } from 'rxjs';
import { Auth } from '../../services/auth';
import { CartService } from '../../services/cart';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit, OnDestroy {

  cartCount = 0;
  searchQuery = '';

  private cartSubscription?: Subscription;
  private authSubscription?: Subscription;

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

    if (this.auth.isLoggedIn$) {
      this.authSubscription = this.auth.isLoggedIn$
        .pipe(distinctUntilChanged())
        .subscribe(loggedIn => {
          if (loggedIn) {
            this.loadCartCount();
          } else {
            this.cartService.resetCartCount();
          }
          this.cdr.markForCheck();
        });
    } else if (this.isLoggedIn) {
      this.loadCartCount();
    }
  }

  get isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  onSearch(): void {
    const query = this.searchQuery.trim();
    this.router.navigate(['/products'], {
      queryParams: query ? { q: query } : {}
    });
  }

  loadCartCount(): void {
    if (!this.isLoggedIn) {
      this.cartService.resetCartCount();
      return;
    }

    this.cartService.getCart().subscribe({
      error: error => {
        if (error?.status === 401) {
          this.auth.logout();
          this.cartService.resetCartCount();
        }
        console.error('Unable to load cart count:', error?.status ?? 'Unknown error');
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
    this.authSubscription?.unsubscribe();
  }
}
