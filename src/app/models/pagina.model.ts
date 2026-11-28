// Formato que o back devolve nas listagens paginadas (GET /produtos, /clientes, /vendas)
// Ex.: { "content": [...], "page": { "size": 10, "number": 0, "totalElements": 12, "totalPages": 2 } }
export interface Pagina<T> {
  content: T[];
  page: InfoPagina;
}

export interface InfoPagina {
  size: number;          // itens por pagina
  number: number;        // numero da pagina, comecando em 0
  totalElements: number; // total de itens em todas as paginas
  totalPages: number;
}

// O que o front pode pedir. Tudo opcional: o que faltar, o back usa o padrao
export interface ConsultaPagina {
  page?: number;  // comeca em 0
  size?: number;  // padrao 10, maximo 100
  sort?: string;  // "campo,asc" ou "campo,desc"
}

// Maior pagina que o back aceita. Usado quando a tela precisa de "todos" os itens
// (selects da nova venda, estoque baixo e faturamento da tela inicial).
export const TAMANHO_MAXIMO_PAGINA = 100;
