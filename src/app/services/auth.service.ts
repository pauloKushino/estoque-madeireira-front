import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginResponse, Role } from '../models/usuario.model';

const CHAVE_SESSAO = 'estoque_madeireira_sessao';

// Faz o login no back (JWT) e guarda a sessao (token + dados do usuario) no localStorage.
// Modelo: repositorio da aula (frota-locadora-aws).
@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  login(username: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { username, senha }).pipe(
      tap((resposta) => localStorage.setItem(CHAVE_SESSAO, JSON.stringify(resposta)))
    );
  }

  logout(): void {
    localStorage.removeItem(CHAVE_SESSAO);
    this.router.navigate(['/login']);
  }

  get sessao(): LoginResponse | null {
    const dados = localStorage.getItem(CHAVE_SESSAO);
    if (!dados) {
      return null;
    }
    try {
      return JSON.parse(dados) as LoginResponse;
    } catch {
      return null; // conteudo estragado no localStorage = sem sessao
    }
  }

  get token(): string | null {
    return this.sessao?.token ?? null;
  }

  get nome(): string | null {
    return this.sessao?.nome ?? null;
  }

  get role(): Role | null {
    return this.sessao?.role ?? null;
  }

  isAdmin(): boolean {
    return this.isLogado() && this.role === 'ADMIN';
  }

  // Logado = tem token e ele ainda nao venceu (le o "exp" do payload do JWT, em segundos)
  isLogado(): boolean {
    const token = this.token;
    if (!token) {
      return false;
    }
    try {
      const payloadBase64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(payloadBase64));
      return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }
}
