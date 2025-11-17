import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

export interface OpenWeatherResponse {
  name: string;
  sys: { country: string };
  weather: { main: string; description: string; icon: string }[];
  main: { 
    temp: number; 
    humidity: number; 
    feels_like: number;
    pressure: number;
    temp_min: number;
    temp_max: number;
  };
  wind: { speed: number; deg: number };
  visibility: number;
  dt: number;
  timezone: number;
}

export interface ForecastResponse {
  list: {
    dt: number;
    main: {
      temp: number;
      temp_min: number;
      temp_max: number;
      humidity: number;
      pressure: number;
    };
    weather: {
      main: string;
      description: string;
      icon: string;
    }[];
    wind: {
      speed: number;
      deg: number;
    };
    dt_txt: string;
  }[];
  city: {
    name: string;
    country: string;
  };
}

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private apikey = "724b2996b7c101c6669520e167bb44dc";

  constructor(private http: HttpClient) {}

  getWeather(city: string): Observable<OpenWeatherResponse> {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${this.apikey}&units=metric`;
    console.log('API URL:', url);
    
    return this.http.get<OpenWeatherResponse>(url).pipe(
      catchError(this.handleError)
    );
  }

  getWeatherByCoordinates(lat: number, lon: number): Observable<OpenWeatherResponse> {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${this.apikey}&units=metric`;
    console.log('Coordinates API URL:', url);
    
    return this.http.get<OpenWeatherResponse>(url).pipe(
      catchError(this.handleError)
    );
  }

  getWeatherByIP(): Observable<OpenWeatherResponse> {
    // First get location by IP, then get weather
    const ipUrl = `http://ip-api.com/json/`;
    
    return this.http.get<any>(ipUrl).pipe(
      switchMap((ipData: any) => {
        console.log('IP-based location:', ipData);
        return this.getWeatherByCoordinates(ipData.lat, ipData.lon);
      }),
      catchError(this.handleError)
    );
  }

  getForecast(city: string): Observable<ForecastResponse> {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${this.apikey}&units=metric`;
    console.log('Forecast API URL:', url);
    
    return this.http.get<ForecastResponse>(url).pipe(
      catchError(this.handleError)
    );
  }

  getForecastByCoordinates(lat: number, lon: number): Observable<ForecastResponse> {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${this.apikey}&units=metric`;
    console.log('Forecast Coordinates API URL:', url);
    
    return this.http.get<ForecastResponse>(url).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      switch (error.status) {
        case 404:
          errorMessage = 'City not found. Please check the spelling and try again.';
          break;
        case 401:
          errorMessage = 'Invalid API key. Please contact support.';
          break;
        case 429:
          errorMessage = 'Too many requests. Please try again later.';
          break;
        default:
          errorMessage = `Server error: ${error.status} - ${error.message}`;
      }
    }
    
    return throwError(() => new Error(errorMessage));
  }
}