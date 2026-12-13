
import { Component } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth } from '../../services/auth';
import { getFriendlyErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {

  registerForm: FormGroup;
  errorMessage = '';
  successMessage = '';
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    private auth: Auth,
    private router: Router
  ) {

    this.registerForm = this.fb.group({

      fullName: ['', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(100)
      ]],

      email: ['', [
        Validators.required,
        Validators.email
      ]],

      password: ['', [
        Validators.required,
        Validators.minLength(8)
      ]]

    });

  }

  onSubmit(): void {
    if (this.isLoading) {
      return;
    }

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.isLoading = true;

    this.auth.register(this.registerForm.value).pipe(
      finalize(() => {
        this.isLoading = false;
      })
    ).subscribe({
      next: (response) => {
        this.successMessage = `Welcome to ShopEase, ${response.fullName}!`;

        // Registration automatically logs in the new customer.
        this.router.navigate(['/']);
      },
      error: (error) => {
        if (error.status === 409) {
          this.errorMessage = 'This email is already registered.';
        } else if (error.status === 400) {
          this.errorMessage = 'Invalid registration details. Please check your information.';
        } else {
          this.errorMessage = getFriendlyErrorMessage(
            error,
            'Registration failed. Please try again.'
          );
        }
      }
    });
  }

}
