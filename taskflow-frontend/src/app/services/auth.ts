import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AuthResponse {
  message: string;
  access_token?: string;
  user?: {
    id: number;
    email: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api/auth';
  private readonly tokenKey = 'access_token';

  constructor(private readonly http: HttpClient) {}

  login(email: string, password: string): Observable<AuthResponse> {
  return this.http
    .post<AuthResponse>(`${this.apiUrl}/login`, { email, password })
    .pipe(
      tap(response => {
        if (response.access_token) {
          localStorage.setItem('access_token', response.access_token);
        }
      })
    );
}

  register(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, {
        email,
        password
      })
      .pipe(
        tap(response => {
          if (response.access_token) {
            localStorage.setItem(
              this.tokenKey,
              response.access_token
            );
          }
        })
      );
  }

  getToken(): string | null {
  return localStorage.getItem('access_token');
}

 isAuthenticated(): boolean {
  return !!this.getToken();
}

  logout(): void {
  localStorage.removeItem('access_token');
}
}