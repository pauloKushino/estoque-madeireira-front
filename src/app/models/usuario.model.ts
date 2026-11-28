// Perfis que o back conhece (claim "roles" do token)
export type Role = 'ADMIN' | 'USER';

// Resposta do POST /auth/login. expiraEm = validade do token em segundos.
export interface LoginResponse {
  token: string;
  expiraEm: number;
  username: string;
  nome: string;
  role: Role;
}
