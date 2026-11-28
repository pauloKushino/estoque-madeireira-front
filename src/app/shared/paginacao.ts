import { HttpParams } from '@angular/common/http';
import { ConsultaPagina } from '../models/pagina.model';

// Monta os parametros da URL (?nome=&page=&size=&sort=) so com o que foi informado
export function paramsDaConsulta(consulta: ConsultaPagina = {}, nome?: string): HttpParams {
  let params = new HttpParams();
  if (nome) {
    params = params.set('nome', nome);
  }
  if (consulta.page !== undefined) {
    params = params.set('page', consulta.page);
  }
  if (consulta.size !== undefined) {
    params = params.set('size', consulta.size);
  }
  if (consulta.sort) {
    params = params.set('sort', consulta.sort);
  }
  return params;
}
