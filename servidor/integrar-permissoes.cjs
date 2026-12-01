// Aplica a integração a uma cópia exportada do Código.gs. O arquivo original é preservado.
const fs = require('node:fs');
const path = require('node:path');

const [, , origem, destino] = process.argv;
if (!origem || !destino || path.resolve(origem) === path.resolve(destino)) {
  throw new Error('Uso: node integrar-permissoes.cjs <Código.gs original> <Código.gs de saída>');
}

const original = fs.readFileSync(origem, 'utf8');
const quebra = original.includes('\r\n') ? '\r\n' : '\n';
let codigo = original.replace(/\r\n/g, '\n');

function trocar(antes, depois) {
  const posicao = codigo.indexOf(antes);
  if (posicao < 0 || codigo.indexOf(antes, posicao + antes.length) >= 0) {
    throw new Error('Trecho ausente ou ambíguo: ' + antes.slice(0, 120));
  }
  codigo = codigo.slice(0, posicao) + depois + codigo.slice(posicao + antes.length);
}

trocar("'ultimoAcesso', 'tambemMotorista'],", "'ultimoAcesso', 'tambemMotorista', 'tipoUsuarioId', 'permissoesApp', 'ocultarResumoPedidos', 'cidadesClientes'],\n  tiposUsuario: ['id', 'nome', 'papel', 'permissoesApp'],");
trocar("exigir(operadorPdv, PDV_PERFIS); return pdvfRegistrar_", "exigir(operadorPdv, PDV_PERFIS); permissoesExigir_(operadorPdv, ['caixa']); return pdvfRegistrar_");
trocar('return u ? { id: u.id, nome: u.nome, email: u.email, papel: u.papel, papelNome: PAPEIS[u.papel], clienteId: u.clienteId } : null;', 'return u ? permissoesPublicas_(u, { id: u.id, nome: u.nome, email: u.email, papel: u.papel, papelNome: PAPEIS[u.papel], clienteId: u.clienteId }) : null;');
trocar("      var fn = ACOES[acao]; if (!fn) throw new Error('Ação desconhecida: ' + acao);", "      if (!Object.prototype.hasOwnProperty.call(ACOES, acao)) throw new Error('Ação desconhecida: ' + acao);\n      permissoesAutorizar_(acao, u);\n      var fn = ACOES[acao];");
trocar('  cache.remove(k);return {token:criarSessao(u),usuario:publico(u)};', "  permissoesExigir_(u, ['caixa']);\n  cache.remove(k);return {token:criarSessao(u),usuario:publico(u)};");
trocar('var ACOES = {', 'var ACOES = {\n  permissoesCadastro: permissoesCadastro_,\n  salvarTipoUsuario: salvarTipoUsuario_,');
trocar("    if (x && x.papel === 'master' && u.papel !== 'master') throw new Error('Só o Master altera o próprio acesso.');", "    if (x && x.papel === 'master' && u.papel !== 'master') throw new Error('Só o Master altera o próprio acesso.');\n    if (d.id && !x) throw new Error('Usuário não encontrado.');\n    var acesso = permissoesParaSalvar_(d, u, x);\n    if (!x && d.papel === 'master') throw new Error('O papel Master é reservado ao primeiro acesso.');");
trocar("telefone: d.telefone || '', criadoEm: agora() });\n    } else {\n      ['nome', 'papel'", "telefone: d.telefone || '', tambemMotorista: d.tambemMotorista || '', criadoEm: agora(), tipoUsuarioId: acesso.tipoUsuarioId, permissoesApp: acesso.permissoesApp });\n    } else {\n      Object.keys(acesso).forEach(function (k) { x[k] = acesso[k]; });\n      ['nome', 'papel'");
trocar('      var r = fn(dados, u);', '      autorizarRegiaoApp_(acao, dados, u);\n      var r = dadosDaRegiaoApp_(acao, fn(dados, u), u);');
trocar("function clientesVisiveis(u) {\n  var todos = ler('clientes');", "function clientesVisiveis(u) {\n  var todos = ler('clientes');\n  var cidades = cidadesDoUsuario_(u);\n  if (cidades) todos = todos.filter(function (cliente) { return clienteNaRegiao_(cliente, cidades); });");
trocar("function checarCliente(u, c) {\n  if (!c) throw new Error('Cliente não encontrado.');", "function checarCliente(u, c) {\n  if (!c) throw new Error('Cliente não encontrado.');\n  exigirRegiaoCliente_(u, c);");
trocar("return cli[p.clienteId] || (u.papel === 'vendedor' && p.vendedorId === u.id);", "return cli[p.clienteId] || (!cidadesDoUsuario_(u) && u.papel === 'vendedor' && p.vendedorId === u.id);");
trocar("  if(v.clienteId&&!/^\\d+$/.test(String(v.clienteId)))throw Error('Selecione um cliente válido.');", "  if(v.clienteId&&!/^\\d+$/.test(String(v.clienteId)))throw Error('Selecione um cliente válido.');\n  exigirClientePdvDaRegiao_(u, v.clienteId, cat);");
trocar("if (ach.length) { id = ach[0].id; existente = true; }", "if (ach.length) { exigirClientePdvDaRegiao_(u, ach[0].id, catalogo(false)); id = ach[0].id; existente = true; }");

const modulo = ['Permissoes.gs', 'RegiaoClientes.gs'].map(arquivo => fs.readFileSync(path.join(__dirname, arquivo), 'utf8').replace(/\r\n/g, '\n').trimEnd()).join('\n\n');
fs.writeFileSync(destino, (codigo.trimEnd() + '\n\n' + modulo + '\n').replace(/\n/g, quebra), { flag: 'wx' });
