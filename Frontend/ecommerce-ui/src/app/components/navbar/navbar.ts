import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss'
})
export class Navbar implements OnInit, OnDestroy {

  readonly isAdmin = signal(false);
  private subscriptions = new Subscription();

  constructor(private auth: Auth) { }

  ngOnInit(): void {
    this.updateAdminState();

    if (this.auth.isLoggedIn$) {
      this.subscriptions.add(
        this.auth.isLoggedIn$.subscribe(() => this.updateAdminState())
      );
    }

    if (this.auth.userRole$) {
      this.subscriptions.add(
        this.auth.userRole$.subscribe(() => this.updateAdminState())
      );
    }
  }

  private updateAdminState(): void {
    const isLoggedIn = this.auth.isLoggedIn();
    const role = this.auth.getUserRole()?.trim().toLowerCase();
    this.isAdmin.set(isLoggedIn && role === 'admin');
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
