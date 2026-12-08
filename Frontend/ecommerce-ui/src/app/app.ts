import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Navbar } from './components/navbar/navbar';


@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Navbar,],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  title = 'ecommerce-ui';
}
