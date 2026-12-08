
import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CategoryCard } from '../category-card/category-card';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, CategoryCard, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss'
})
export class Home implements OnInit, OnDestroy {
  private readonly activatedRoute = inject(ActivatedRoute);
  readonly routeData = toSignal(this.activatedRoute.data, {
    initialValue: this.activatedRoute.snapshot.data,
  });

  storeName: string = 'ShopEase';
  isDisabled: boolean = false;
  message: string = '';
  userName: string = '';
  selectedCategory: string = '';

  // Runs when the component initializes
  ngOnInit(): void {
    console.log('Home component initialized');
    console.log('Welcome to ShopEase!');
  }

  // Runs when the component is destroyed
  ngOnDestroy(): void {
    console.log('Home component destroyed');
  }

  showMessage(): void {
    this.message = 'Welcome to ShopEase! Happy Shopping.';
  }

  onCategorySelected(category: string): void {
    this.selectedCategory = category;
  }
}
