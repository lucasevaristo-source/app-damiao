function cidadesDoUsuario_(usuario) {
  if (!usuario || !usuario.cidadesClientes) return null;
  return String(usuario.cidadesClientes).split(',').map(normalizarCidadeCliente_).filter(Boolean);
}

function normalizarCidadeCliente_(cidade) {
  return String(cidade || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function clienteNaRegiao_(cliente, cidades) {
  return !cidades || Boolean(cliente && (!cliente.uf || String(cliente.uf).trim().toUpperCase() === 'SP') && cidades.indexOf(normalizarCidadeCliente_(cliente.cidade)) >= 0);
}

function exigirRegiaoCliente_(usuario, cliente) {
  if (!clienteNaRegiao_(cliente, cidadesDoUsuario_(usuario))) {
    throw new Error('Cliente fora da região disponível para este usuário.');
  }
}

function autorizarRegiaoApp_(acao, dados, usuario) {
  if (!cidadesDoUsuario_(usuario)) return;
  var clienteId = dados.clienteId;
  switch (acao) {
    case 'salvarCliente':
      var atual = dados.id ? acharPor('clientes', 'id', dados.id) : null;
      if (dados.id) exigirRegiaoCliente_(usuario, atual);
      exigirRegiaoCliente_(usuario, Object.assign({}, atual || {}, dados));
      return;
    case 'aprovarCliente':
      clienteId = dados.id;
      break;
    case 'catalogoLoja':
    case 'conferirCarrinho':
    case 'criarAcessoCliente':
    case 'redefinirSenhaCliente':
    case 'enviarPedido':
    case 'pedidoPainelEnviar':
      break;
    case 'editarPedido':
    case 'mudarStatusPedido':
    case 'enviarPedidoBling':
    case 'mudarStatusPedidos':
    case 'excluirPedidos':
      var ids = Array.isArray(dados.ids) ? dados.ids : [dados.id];
      ids.forEach(function (id) {
        var pedido = acharPor('pedidos', 'id', id);
        exigirRegiaoCliente_(usuario, pedido && acharPor('clientes', 'id', pedido.clienteId));
      });
      return;
    case 'pdvNovoCliente':
      exigirRegiaoCliente_(usuario, dados);
      return;
    default:
      return;
  }
  if (clienteId) exigirRegiaoCliente_(usuario, acharPor('clientes', 'id', clienteId));
}

function dadosDaRegiaoApp_(acao, resultado, usuario) {
  var cidades = cidadesDoUsuario_(usuario);
  if (!cidades || !resultado || acao !== 'pdvCatalogo') return resultado;
  return Object.assign({}, resultado, { clientes: (resultado.clientes || []).filter(function (cliente) {
    return clienteNaRegiao_(cliente, cidades);
  }) });
}

function exigirClientePdvDaRegiao_(usuario, id, catalogoPdv) {
  if (!id || !cidadesDoUsuario_(usuario)) return;
  var cliente = (catalogoPdv.clientes || []).find(function (item) { return String(item.id) === String(id); });
  exigirRegiaoCliente_(usuario, cliente);
}
