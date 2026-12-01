// As regras originais de papel e de carteira continuam a ser aplicadas pelos handlers.
var PERMISSOES_APP_ = {
  dashboard: ['Dashboard', 'dashboard'],
  pedidos: ['Consultar pedidos', 'listarPedidos'],
  novo: ['Criar pedidos', 'pedidoPainelEnviar pedidoPainelEnvioEstado enviarPedido'],
  pedidosEditar: ['Editar pedidos', 'editarPedido pedidoEdicaoEstado'],
  pedidosStatus: ['Alterar situação dos pedidos', 'mudarStatusPedido mudarStatusPedidos'],
  pedidosBling: ['Enviar pedidos ao Bling', 'enviarPedidoBling'],
  pedidosExcluir: ['Excluir pedidos', 'excluirPedidos'],
  clientes: ['Consultar clientes', 'listarClientes'],
  clientesEditar: ['Cadastrar e editar clientes', 'salvarCliente'],
  clientesAcessos: ['Aprovar e gerenciar acessos de clientes', 'aprovarCliente criarAcessoCliente redefinirSenhaCliente'],
  clientesCarteira: ['Vincular e importar clientes', 'vincularClientes importarClientesBling'],
  produtos: ['Consultar produtos', 'produtosPainel'],
  produtosEditar: ['Editar produtos da loja e do Bling', 'salvarProdutoLoja salvarProdutoBling pausarProdutos produtosDefinir atualizarCatalogoAgora'],
  catalogo: ['Catálogo PDF', ''],
  loja: ['Acessar a loja', 'meusPedidos'],
  estoque: ['Consultar estoque e histórico', 'estoqueSaldos estoqueLancamentos estoqueEntradas estoqueConsultarLancamento'],
  estoqueEntrada: ['Registrar entradas de estoque', 'estoqueLancamento estoqueEntrada'],
  rotas: ['Consultar rotas e romaneios', 'listarRomaneios abrirRomaneio listarMotoristas configRota posicoesMotoristas pedidosParaEntrega'],
  rotasGerenciar: ['Criar e cancelar romaneios', 'criarRomaneio cancelarRomaneio'],
  entregas: ['Operar entregas', 'marcarEntregue salvarCaixas finalizarRomaneio posicaoMotorista avisarChegada'],
  tabelas: ['Tabelas de preço', ''],
  tabelasEditar: ['Editar tabelas de preço', 'salvarTabela'],
  precos: ['Consultar preços e promoções', 'cuponsListar regrasListar upsellListar'],
  precosEditar: ['Editar preços e promoções', 'cupomSalvar regraSalvar upsellSalvar'],
  cadastros: ['Consultar cadastros auxiliares', 'cadListar'],
  cadastrosEditar: ['Editar cadastros auxiliares', 'cadSalvar cadExcluir importarCategoriasMeuEcomm'],
  financeiro: ['Consultar financeiro', 'finTitulos finDetalhe finAuxiliares'],
  financeiroEditar: ['Lançar e baixar no financeiro', 'finBaixar finNovoPagar finNovaCategoria finNovaForma'],
  relatorios: ['Relatórios', ''],
  usuarios: ['Consultar usuários', 'listarUsuarios vendedoresBling'],
  usuariosEditar: ['Cadastrar e editar usuários', 'salvarUsuario'],
  config: ['Consultar configurações', 'lerConfig'],
  configEditar: ['Alterar configurações e testar avisos', 'salvarConfig testarWhatsapp testarAvisoPedido'],
  caixa: ['Operar o PDV', 'pdvEstado pdvAbrir pdvMovimento pdvFechar pdvCatalogo pdvNovoCliente pdvVersao pdvAlterarVenda pdvAlteracoesCaixa pdvVendasEstado']
};

var PERFIS_APP_ = {
  vendedor: 'dashboard pedidos novo pedidosEditar pedidosBling clientes produtos catalogo loja',
  operacional: 'pedidos novo pedidosEditar pedidosStatus pedidosBling clientes clientesEditar produtos catalogo estoque estoqueEntrada rotas rotasGerenciar entregas loja',
  motorista: 'rotas entregas',
  caixa: 'caixa',
  admin: Object.keys(PERMISSOES_APP_).filter(function (chave) { return chave !== 'usuariosEditar'; }).join(' ')
};

function permissoesDoUsuario_(u) {
  if (!u || u.papel === 'master' || !u.permissoesApp) return null;
  try {
    var lista = JSON.parse(u.permissoesApp);
    return Array.isArray(lista) ? lista : [];
  } catch (erro) {
    return [];
  }
}

function permissoesValidar_(papel, lista) {
  if (!Object.prototype.hasOwnProperty.call(PERFIS_APP_, papel) || !Array.isArray(lista)) {
    throw new Error('Escolha um perfil base válido e revise as permissões.');
  }
  var daBase = PERFIS_APP_[papel].split(' ');
  if (lista.some(function (chave) { return daBase.indexOf(chave) < 0; })) {
    throw new Error('Uma das permissões não pertence ao perfil base escolhido.');
  }
  return daBase.filter(function (chave) { return lista.indexOf(chave) >= 0; });
}

function permissoesExigir_(u, chaves) {
  var lista = permissoesDoUsuario_(u);
  if (lista && !chaves.some(function (chave) { return lista.indexOf(chave) >= 0; })) {
    throw new Error('Você não tem permissão para isso.');
  }
}

function permissoesAutorizar_(acao, u) {
  if (!permissoesDoUsuario_(u)) return;
  if (['inicio', 'sair', 'mudarSenha', 'minhaConta', 'pdvSair'].indexOf(acao) >= 0) return;
  var compartilhadas = {
    catalogoLoja: ['loja', 'novo', 'pedidosEditar', 'produtos', 'tabelas', 'catalogo'],
    conferirCarrinho: ['loja', 'novo', 'pedidosEditar'],
    formasPagamento: ['loja', 'novo', 'pedidosEditar', 'relatorios'],
    equipeResumo: ['pedidos', 'novo', 'clientes', 'relatorios'],
    listarTabelas: ['tabelas', 'clientes', 'clientesEditar', 'novo', 'catalogo', 'relatorios', 'produtos'],
    listarPedidos: ['pedidos', 'relatorios'],
    listarClientes: ['clientes', 'novo', 'pedidosEditar', 'relatorios'],
    produtosPainel: ['produtos', 'catalogo', 'relatorios', 'tabelas', 'precos'],
    estoqueSaldos: ['estoque', 'relatorios']
  };
  var permitidas = Object.prototype.hasOwnProperty.call(compartilhadas, acao) ? compartilhadas[acao] : Object.keys(PERMISSOES_APP_).filter(function (chave) {
    return PERMISSOES_APP_[chave][1].split(' ').indexOf(acao) >= 0;
  });
  permissoesExigir_(u, permitidas);
}

function permissoesPublicas_(u, resultado) {
  if (!u) return resultado;
  if (u.ocultarResumoPedidos === 'sim') resultado.ocultarResumoPedidos = true;
  var cidades = cidadesDoUsuario_(u);
  if (cidades) resultado.cidadesClientes = cidades;
  var lista = permissoesDoUsuario_(u);
  if (lista) {
    resultado.permissoesApp = lista;
    resultado.tipoUsuarioId = u.tipoUsuarioId || '';
    if (u.tipoUsuarioId) {
      var tipo = acharPor('tiposUsuario', 'id', u.tipoUsuarioId);
      if (tipo) resultado.papelNome = tipo.nome;
    }
  }
  return resultado;
}

function permissoesCadastro_(d, u) {
  exigir(u, ['master']);
  return {
    funcionalidades: Object.keys(PERMISSOES_APP_).map(function (chave) { return [chave, PERMISSOES_APP_[chave][0]]; }),
    perfis: Object.keys(PERFIS_APP_).reduce(function (mapa, papel) { mapa[papel] = PERFIS_APP_[papel].split(' '); return mapa; }, {}),
    tipos: ler('tiposUsuario').map(function (tipo) {
      return { id: tipo.id, nome: tipo.nome, papel: tipo.papel, permissoes: permissoesDoUsuario_(tipo) || [] };
    })
  };
}

function salvarTipoUsuario_(d, u) {
  exigir(u, ['master']);
  var nome = String(d.nome || '').trim();
  if (!nome || nome.length > 80 || /^[=+\-@]/.test(nome)) throw new Error('Informe um nome válido para o tipo de usuário.');
  var permissoes = permissoesValidar_(d.papel, d.permissoes);
  if (ler('tiposUsuario').some(function (t) { return norm(t.nome) === norm(nome); })) throw new Error('Já existe um tipo com esse nome.');
  var tipo = novaLinha('tiposUsuario', { id: novoId(), nome: nome, papel: d.papel, permissoesApp: JSON.stringify(permissoes) });
  return { id: tipo.id, nome: nome, papel: d.papel, permissoes: permissoes };
}

function permissoesParaSalvar_(d, u, alvo) {
  var mudar = Object.prototype.hasOwnProperty.call(d, 'permissoesApp');
  if (d.papel && d.papel !== 'master' && !Object.prototype.hasOwnProperty.call(PERFIS_APP_, d.papel)) {
    throw new Error('Perfil base inválido.');
  }
  if (d.papel === 'master' && (!alvo || alvo.papel !== 'master') || alvo && (alvo.papel === 'cliente' || alvo.papel === 'master' && (d.papel && d.papel !== 'master' || d.ativo === 'nao'))) {
    throw new Error('O tipo deste usuário não pode ser alterado aqui.');
  }
  if (u.papel !== 'master' && (mudar || alvo && (alvo.papel === 'admin' || permissoesDoUsuario_(alvo)))) {
    throw new Error('Só o Master altera este acesso.');
  }
  if (!mudar) {
    if (alvo && permissoesDoUsuario_(alvo) && d.papel && d.papel !== alvo.papel) throw new Error('Revise as permissões do novo perfil base.');
    return {};
  }
  var lista = permissoesValidar_(d.papel, d.permissoesApp);
  var tipoId = String(d.tipoUsuarioId || '');
  if (tipoId) {
    var tipo = acharPor('tiposUsuario', 'id', tipoId);
    if (!tipo || tipo.papel !== d.papel) throw new Error('Tipo de usuário incompatível com o perfil base.');
  }
  return { permissoesApp: JSON.stringify(lista), tipoUsuarioId: tipoId };
}
