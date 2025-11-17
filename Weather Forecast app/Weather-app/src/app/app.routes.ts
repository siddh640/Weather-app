import { Routes } from '@angular/router';
import { Weather } from './weather/weather';

export const routes: Routes = [
  { path: '', component: Weather },
  { path: '**', redirectTo: '' }
];
