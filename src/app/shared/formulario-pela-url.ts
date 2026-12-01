import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { distinctUntilChanged, filter, map, Observable, startWith } from 'rxjs';

// Qual formulario a URL pede:
//   /produtos              -> null (so a lista)
//   /produtos/novo         -> { tipo: 'novo' }
//   /produtos/7/editar     -> { tipo: 'editar', id: 7 }
// As rotas "novo" e ":id/editar" sao protegidas pelo adminGuard (app.routes.ts).
export type ModoFormulario = { tipo: 'novo' } | { tipo: 'editar'; id: number } | null;

export function lerModoFormulario(route: ActivatedRoute): ModoFormulario {
  const filho = route.firstChild?.snapshot;
  if (!filho) {
    return null;
  }
  if (filho.routeConfig?.path === 'novo') {
    return { tipo: 'novo' };
  }
  return { tipo: 'editar', id: Number(filho.paramMap.get('id')) };
}

// Avisa o componente toda vez que a URL muda (inclusive na primeira vez que a tela abre)
export function modoFormularioPelaUrl(route: ActivatedRoute, router: Router): Observable<ModoFormulario> {
  return router.events.pipe(
    filter((evento) => evento instanceof NavigationEnd),
    startWith(null),
    map(() => lerModoFormulario(route)),
    // A mesma URL pode chegar duas vezes (startWith + NavigationEnd): so reage quando muda
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
  );
}
