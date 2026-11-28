import { LoginResponse, Role } from '../models/usuario.model';

// Ajudantes usados so nos testes (*.spec.ts).

// Monta um JWT de mentira: o front so le o payload, quem confere a assinatura e o back
export function criarTokenTeste(expEmSegundos: number): string {
  const base64Url = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${base64Url({ alg: 'HS256' })}.${base64Url({ sub: 'teste', exp: expEmSegundos })}.assinatura`;
}

export function sessaoTeste(role: Role, expEmSegundos = Math.floor(Date.now() / 1000) + 3600): LoginResponse {
  return {
    token: criarTokenTeste(expEmSegundos),
    expiraEm: 3600,
    username: role.toLowerCase(),
    nome: role === 'ADMIN' ? 'Administrador' : 'Usuario',
    role
  };
}

// Grava a sessao no mesmo lugar que o AuthService usa
export function salvarSessaoTeste(role: Role, expEmSegundos?: number): void {
  localStorage.setItem('estoque_madeireira_sessao', JSON.stringify(sessaoTeste(role, expEmSegundos)));
}
