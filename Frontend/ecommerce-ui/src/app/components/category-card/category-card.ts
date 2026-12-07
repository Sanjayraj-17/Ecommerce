import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges
} from '@angular/core';

@Component({
  selector: 'app-category-card',
  standalone: true,
  imports: [],
  templateUrl: './category-card.html',
  styleUrl: './category-card.scss'
})
export class CategoryCard implements OnChanges {

  @Input() categoryName: string = '';

  @Output() categorySelected = new EventEmitter<string>();

  ngOnChanges(changes: SimpleChanges): void {

    if (changes['categoryName']) {

      console.log('Category name changed!');

      console.log(
        'Previous value:',
        changes['categoryName'].previousValue
      );

      console.log(
        'Current value:',
        changes['categoryName'].currentValue
      );
    }
  }

  selectCategory(): void {
    this.categorySelected.emit(this.categoryName);
  }
}
