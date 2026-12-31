import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageSwitcher } from '../components/language-switcher/language-switcher';

@Component({
  selector: 'app-auth-layout',
  imports: [LanguageSwitcher, RouterOutlet, TranslocoPipe],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.scss',
})
export class AuthLayout {}
