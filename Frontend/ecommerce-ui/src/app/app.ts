import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Navbar } from './components/navbar/navbar';
import { Home } from './components/home/home';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Navbar,Home],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  title = 'ecommerce-ui';
}
