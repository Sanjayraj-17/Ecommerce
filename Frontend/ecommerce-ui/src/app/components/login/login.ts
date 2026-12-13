
import { Component } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth } from '../../services/auth';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {

  loginForm: FormGroup;
  errorMessage = '';
  successMessage = '';
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private auth: Auth,
    private router: Router,
    private route: ActivatedRoute
  ) {

    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });

  }

  onSubmit(): void {
    if (this.isLoading) {
      return;
    }

    const trimmedEmail = String(this.loginForm.get('email')?.value ?? '').trim();
    if (trimmedEmail !== this.loginForm.get('email')?.value) {
      this.loginForm.patchValue({ email: trimmedEmail });
    }

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const email = String(this.loginForm.value.email ?? '').trim();
    const password = String(this.loginForm.value.password ?? '');

    if (!email || !password) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isLoading = true;

    this.auth.login({ email, password }).pipe(
      finalize(() => {
        this.isLoading = false;
      })
    ).subscribe({
      next: (response) => {
        this.successMessage = `Welcome ${response.fullName}!`;

        // Get the originally requested internal page
        const rawReturnUrl =
          this.route.snapshot.queryParams['returnUrl'];
        const returnUrl =
          typeof rawReturnUrl === 'string' &&
          rawReturnUrl.startsWith('/') &&
          !rawReturnUrl.startsWith('//')
            ? rawReturnUrl
            : null;
        const isAdmin =
          response.role?.trim().toLowerCase() === 'admin';

        // Redirect to requested page, Admin Dashboard for Admin, or Home
        this.router.navigateByUrl(returnUrl || (isAdmin ? '/admin' : '/'));
      },
      error: (error) => {
        if (error.status === 401) {
          this.errorMessage = 'Invalid email or password.';
        } else {
          this.errorMessage = getFriendlyErrorMessage(
            error,
            'Login failed. Please try again.'
          );
        }
      }
    });
  }

}
