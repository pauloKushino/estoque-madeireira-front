import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { IconeComponent } from '../../shared/icone.component';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, IconeComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {

  readonly form;
  entrando = false;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly authService: AuthService,
    private readonly alertService: AlertService,
    private readonly router: Router
  ) {
    this.form = this.formBuilder.nonNullable.group({
      usuario: ['', Validators.required],
      senha: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    // Quem ja tem um token valido nao precisa logar de novo
    if (this.authService.isLogado()) {
      this.router.navigate(['/']);
    }
  }

  entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { usuario, senha } = this.form.getRawValue();
    this.entrando = true;

    // Chama POST /auth/login no back; o AuthService guarda o token se der certo
    this.authService.login(usuario.trim(), senha).subscribe({
      next: () => {
        this.entrando = false;
        this.router.navigate(['/']);
      },
      error: (erro: HttpErrorResponse) => {
        this.entrando = false;
        // 401 = usuario ou senha errados. Outros erros (ex.: back fora do ar) o errorInterceptor ja avisa.
        if (erro.status === 401) {
          this.alertService.erro('Falha no login', 'Usuario ou senha invalidos. Tente novamente.');
        }
      }
    });
  }
}
