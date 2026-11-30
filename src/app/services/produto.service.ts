import { Injectable } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SEM_ALERTA_GLOBAL } from '../core/interceptors/error.interceptor';
import { ConsultaPagina, Pagina } from '../models/pagina.model';
import { paramsDaConsulta } from '../shared/paginacao';
import { EstoqueResponse, Produto, ProdutoRequest } from '../models/produto.model';

@Injectable({ providedIn: 'root' })
export class ProdutoService {

  private readonly baseUrl = `${environment.apiUrl}/produtos`;

  constructor(private readonly http: HttpClient) {
  }

  // Devolve uma pagina (padrao do back: 10 itens, ordenado por nome)
  listar(nome?: string, consulta?: ConsultaPagina): Observable<Pagina<Produto>> {
    return this.http.get<Pagina<Produto>>(this.baseUrl, { params: paramsDaConsulta(consulta, nome) });
  }

  buscarPorId(id: number): Observable<Produto> {
    return this.http.get<Produto>(`${this.baseUrl}/${id}`);
  }

  criar(request: ProdutoRequest): Observable<Produto> {
    return this.http.post<Produto>(this.baseUrl, request);
  }

  atualizar(id: number, request: ProdutoRequest): Observable<Produto> {
    return this.http.put<Produto>(`${this.baseUrl}/${id}`, request);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  consultarEstoque(id: number): Observable<EstoqueResponse> {
    return this.http.get<EstoqueResponse>(`${this.baseUrl}/${id}/estoque`);
  }

  // Upload (PIC-32): o back espera multipart/form-data com o arquivo no campo "arquivo".
  // Com FormData o proprio navegador monta o corpo e o Content-Type (com o "boundary");
  // por isso NAO definimos Content-Type aqui. Devolve o produto ja com o novo nome de imagem.
  enviarImagem(id: number, arquivo: File): Observable<Produto> {
    const formData = new FormData();
    formData.append('arquivo', arquivo);
    return this.http.post<Produto>(`${this.baseUrl}/${id}/imagem`, formData);
  }

  // A rota da imagem exige token, e um <img src="..."> nao manda o cabecalho Authorization.
  // Entao baixamos os bytes pelo HttpClient (o authInterceptor poe o token) como Blob,
  // e a tela transforma o Blob numa URL local com URL.createObjectURL.
  // SEM_ALERTA_GLOBAL: miniatura que falha nao deve abrir um alerta por linha da tabela.
  buscarImagem(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/imagem`, {
      responseType: 'blob',
      context: new HttpContext().set(SEM_ALERTA_GLOBAL, true)
    });
  }
}
