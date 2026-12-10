/* Corrigir (sem senha): operador do caixa aberto altera pagamento, valores, desconto e cliente, com motivo e histórico.
   Edição completa e cancelamento: exigem a senha do Master, que autoriza só a operação enviada e nunca é persistida. */
const PdvAlteracoes=(()=>{
  let ocupado=false;
  const payload=v=>({id:v.id,operador:v.operador,numero:v.numero,caixa:v.caixa,caixaSessaoId:v.caixaSessaoId,data:v.dia,criadaEm:v.criadaEm,revisao:v.revisao||0,clienteId:v.cliente?.id||null,cpf:v.cpf||'',vendedorId:v.vendedorId||null,anteriorAoCaixa:!!v.anteriorAoCaixa,operadorOriginal:v.operadorOriginal,
    itens:v.itens.map(i=>({produtoId:i.produtoId,codigo:i.codigo,nome:i.nome,unidade:i.unidade,qtd:i.qtd,valor:i.preco/100,descontoPct:i.descPct||0})),desconto:v.desconto/100,taxaEntrega:(v.taxaEntrega||0)/100,obs:v.obs||'',total:v.total/100,pagamentos:v.pagamentos.map(p=>({formaId:p.formaId,valor:p.valorLiquido/100}))});
  const decimal=v=>(v/100).toFixed(2).replace('.',',');
  async function abrir(id,tipo){
    const v=await DB.get('vendas',id);
    if(!v||!PdvCaixa.diaPermitido(v.dia)){toast('Seu acesso permite somente vendas de hoje.');return;}
    await PdvCaixa.atualizar();if(!PdvCaixa.aberto||v.caixaSessaoId!==PdvCaixa.aberto.id){toast('Caixa fechado: esta venda não pode mais ser alterada.');return;}
    if(v.status==='cancelada'&&!v.alteracaoPendente){toast('Esta venda já foi excluída.');return;}
    if(cart.itens.length){toast('Conclua ou limpe a venda em andamento antes de corrigir outra.');return;}
    if(v.bling||v.status==='enviada'){toast('Venda já enviada ao Bling: não pode mais ser alterada no PDV.');return;}
    if(v.alteracaoPendente){tipo=v.alteracaoPendente.semSenha?'corrigir':v.alteracaoPendente.tipo;}
    if(v.status==='pendente'||v.status==='erro'){await Sync.enviar();const salva=await DB.get('vendas',id);if(salva.status!=='registrada'){toast('Aguarde o registro desta venda no caixa antes de corrigir.');return;}return abrir(id,tipo);}
    const retomar=!!v.alteracaoPendente,restrito=tipo==='corrigir',editar=tipo==='editar'||restrito,pedeSenha=!restrito,modal=document.createElement('div');modal.className='modal';modal.id='mAlterarVenda';
    const itemRowCorrigir=i=>`<tr data-produto="${esc(i.produtoId)}"><td>${esc(i.nome)}</td><td class="num">${esc(String(i.qtd).replace('.',','))} ${esc(i.unidade||'')}<input type="hidden" data-qtd value="${esc(String(i.qtd).replace('.',','))}"></td><td><input aria-label="Valor ${esc(i.nome)}" data-preco value="${decimal(i.preco)}" inputmode="decimal" required></td><td><input aria-label="Desconto percentual ${esc(i.nome)}" data-desconto value="${String(i.descPct||0).replace('.',',')}" inputmode="decimal" required></td></tr>`;
    const itemRow=i=>restrito?itemRowCorrigir(i):`<tr data-produto="${esc(i.produtoId)}"><td>${esc(i.nome)}<input type="checkbox" aria-label="Remover ${esc(i.nome)}" data-remover> Remover</td><td><input aria-label="Quantidade ${esc(i.nome)}" data-qtd value="${esc(String(i.qtd).replace('.',','))}" inputmode="decimal" required></td><td><input aria-label="Preço ${esc(i.nome)}" data-preco value="${decimal(i.preco)}" inputmode="decimal" required></td><td><input aria-label="Desconto percentual ${esc(i.nome)}" data-desconto value="${String(i.descPct||0).replace('.',',')}" inputmode="decimal" required></td></tr>`;
    const pagamentoRow=p=>`<div class="alteracao-pagamento"><select aria-label="Forma de pagamento">${CAT.formas.map(f=>`<option value="${esc(f.id)}" ${String(f.id)===String(p.formaId)?'selected':''}>${esc(f.nome)}</option>`).join('')}</select><input aria-label="Valor do pagamento" data-valor value="${decimal(p.valorLiquido||0)}" inputmode="decimal"><button type="button" data-tirar-pagamento>Remover</button></div>`;
    const descontoItens=v.itens.reduce((s,i)=>s+Math.round(i.preco*i.qtd*(i.descPct||0)/100),0);
    let itens=v.itens.map(i=>({...i}));
    modal.innerHTML=`<div class="dlg wide" role="dialog" aria-modal="true" aria-labelledby="alteracaoTitulo"><header><h3 id="alteracaoTitulo">${retomar?'Retomar correção':restrito?'Corrigir venda':editar?'Edição completa (Master)':'Excluir venda'} ${esc(v.numero)}</h3><button type="button" data-voltar aria-label="Fechar">×</button></header><form id="alterarVendaForm"><div class="body">${retomar?'<p>A operação anterior ainda precisa ser confirmada. Será retomada com os mesmos dados, sem repetir uma correção já concluída.</p>':editar?`<div class="alteracao-tabela"><table><thead><tr><th>Produto</th><th>Quantidade</th><th>Preço (R$)</th><th>Desc. (%)</th></tr></thead><tbody id="alteracaoItens">${itens.map(itemRow).join('')}</tbody></table></div>${restrito?'':`<label>Adicionar produto<select id="alteracaoProduto"><option value="">Selecione</option>${CAT.produtos.map(p=>`<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('')}</select></label>`}<label>Desconto geral (R$)<input name="descontoGeral" value="${decimal(Math.max(0,v.desconto-descontoItens))}" inputmode="decimal" required></label>${restrito?'':`<label>Taxa de entrega (R$)<input name="taxaEntrega" value="${decimal(v.taxaEntrega||0)}" inputmode="decimal"></label><label>Observação (sai no cupom)<textarea name="obs" maxlength="300">${esc(v.obs||'')}</textarea></label>`}<strong>Pagamentos</strong><div id="alteracaoPagamentos">${v.pagamentos.map(pagamentoRow).join('')}</div><button type="button" id="alteracaoAdicionarPagamento" class="btn">Adicionar pagamento</button><label>Cliente<select name="cliente"><option value="">Consumidor final</option>${clientesPdvVisiveis().map(c=>`<option value="${esc(c.id)}" ${String(v.cliente?.id)===String(c.id)?'selected':''}>${esc(c.fantasia||c.nome)}${c.documento?' · '+esc(c.documento):''}</option>`).join('')}</select></label>${restrito?'':`<label>CPF/CNPJ no pedido<input name="cpf" value="${esc(v.cpf||'')}"></label>`}`:'<p>A venda será cancelada somente no caixa e não será enviada ao Bling. O histórico de auditoria será preservado.</p>'}
    <label>Motivo da alteração (obrigatório)<textarea name="motivo" required minlength="3" placeholder="Ex.: cliente pagou no Pix e não no cartão" ${retomar?'readonly':''}>${retomar?esc(v.alteracaoPendente.motivo):''}</textarea></label><p class="alteracao-responsavel">Responsável: <b>${esc(PdvCaixa.usuario?.nome||'')}</b> · ${new Date().toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</p>${pedeSenha?'<label>Senha do Master<input name="senha" type="password" required autocomplete="off"></label>':''}<p id="alteracaoErro" role="alert"></p></div><footer><button type="button" class="btn" data-voltar>Voltar</button><button type="submit" class="btn">${retomar?'Retomar operação':editar?'Salvar correção':'Excluir venda'}</button></footer></form></div>`;
    document.body.append(modal);const form=modal.querySelector('form'),erro=modal.querySelector('#alteracaoErro');
    const limparSenha=()=>{if(form.elements.senha)form.elements.senha.value='';};
    const sair=()=>{if(ocupado)return;limparSenha();modal.remove();};modal.querySelectorAll('[data-voltar]').forEach(b=>b.onclick=sair);
    if(editar&&!retomar){
      if(!restrito)modal.querySelector('#alteracaoProduto').onchange=e=>{const p=CAT.produtos.find(x=>String(x.id)===e.target.value);if(!p)return;const i={produtoId:p.id,codigo:p.codigo,nome:p.nome,unidade:p.unidade,preco:Math.round(p.preco*100),precoOriginal:Math.round(p.preco*100),qtd:1,descPct:0};itens.push(i);modal.querySelector('#alteracaoItens').insertAdjacentHTML('beforeend',itemRow(i));e.target.value='';};
      modal.querySelector('#alteracaoAdicionarPagamento').onclick=()=>{modal.querySelector('#alteracaoPagamentos').insertAdjacentHTML('beforeend',pagamentoRow({formaId:CAT.formas[0]?.id,valorLiquido:0}));};
      modal.querySelector('#alteracaoPagamentos').onclick=e=>{if(e.target.closest('[data-tirar-pagamento]'))e.target.closest('.alteracao-pagamento').remove();};
    }
    form.onsubmit=async e=>{e.preventDefault();if(ocupado)return;ocupado=true;const button=form.querySelector('[type="submit"]');button.disabled=true;erro.textContent='';
      try{await PdvCaixa.lock(async()=>{
        if(Sync.busy)throw Error('Aguarde o envio das vendas terminar.');
        await PdvCaixa.atualizar();if(!PdvCaixa.aberto||PdvCaixa.aberto.id!==v.caixaSessaoId)throw Error('O caixa foi fechado; alterações bloqueadas.');const atual=await DB.get('vendas',v.id);if(!atual||atual.status==='cancelada')throw Error('Venda indisponível. Atualize a lista.');
        if((atual.revisao||0)!==(v.revisao||0))throw Error('Esta venda foi alterada em outra janela. Abra novamente.');
        let op=atual.alteracaoPendente;
        if(!op){
          let nova=null;
          if(editar){
            nova={...atual,itens:[],pagamentos:[]};delete nova.alteracaoPendente;
            [...modal.querySelectorAll('#alteracaoItens tr')].forEach((row,k)=>{if(row.querySelector('[data-remover]')?.checked)return;const i={...itens[k]},q=Number(row.querySelector('[data-qtd]').value.replace(',','.')),d=Number(row.querySelector('[data-desconto]').value.replace(',','.'));if(!Number.isFinite(q)||q<=0||!Number.isFinite(d)||d<0||d>100)throw Error('Confira a quantidade e o desconto dos itens.');i.qtd=q;i.preco=PdvMoney.centavos(row.querySelector('[data-preco]').value);if(i.preco<=0)throw Error('O preço precisa ser maior que zero.');i.descPct=d;i.total=Math.round(i.preco*i.qtd*(1-d/100));nova.itens.push(i);});
            if(!nova.itens.length)throw Error('Mantenha ao menos um produto. Para remover a venda, use Excluir.');
            nova.subtotal=nova.itens.reduce((s,i)=>s+Math.round(i.preco*i.qtd),0);const liquido=nova.itens.reduce((s,i)=>s+i.total,0);const taxaNova=restrito?(atual.taxaEntrega||0):Math.max(0,PdvMoney.centavos(form.elements.taxaEntrega.value||'0')||0);nova.taxaEntrega=taxaNova;if(!restrito)nova.obs=form.elements.obs.value.trim().slice(0,300);nova.total=liquido-PdvMoney.centavos(form.elements.descontoGeral.value)+taxaNova;if(nova.total-taxaNova<=0)throw Error('O total deve ser maior que zero.');nova.desconto=nova.subtotal-(nova.total-taxaNova);
            const pagamentos=[...modal.querySelectorAll('.alteracao-pagamento')].map(row=>{const formaId=row.querySelector('select').value,f=CAT.formas.find(x=>String(x.id)===formaId);if(!f)throw Error('Selecione uma forma de pagamento válida.');return {formaId,nome:f.nome,valor:PdvMoney.centavos(row.querySelector('[data-valor]').value)};});
            nova.pagamentos=PdvMoney.pagamentos(pagamentos,nova.total,CAT.formas);nova.recebido=pagamentos.reduce((s,p)=>s+p.valor,0);nova.troco=Math.max(0,nova.recebido-nova.total);if(!restrito)nova.cpf=form.elements.cpf.value.trim();const clienteId=form.elements.cliente.value;nova.cliente=clienteId?{...clientesPdvVisiveis().find(c=>String(c.id)===clienteId)}:null;
          }
          if(nova&&(nova.pagamentos||[]).some(p=>/faturad/i.test((CAT.formas.find(f=>String(f.id)===String(p.formaId))||{}).nome||p.nome||''))&&!nova.cliente)throw Error('Venda Faturado precisa de cliente. Escolha o cliente antes de salvar.');
          const motivo=form.elements.motivo.value.trim();if(motivo.length<3)throw Error('Informe o motivo da alteração. Sem motivo, a correção não é salva.');
          op={id:uid(),tipo:restrito?'editar':tipo,semSenha:restrito,anterior:payload(atual),nova:nova?payload(nova):null,local:nova,motivo};atual.alteracaoPendente=op;await DB.put('vendas',atual);
        }
        form.querySelectorAll('input:not([type="password"]),textarea,select,[data-tirar-pagamento],#alteracaoAdicionarPagamento').forEach(el=>el.disabled=true);
        const r=await PdvCaixa.alterarVenda({id:op.id,tipo:op.tipo,anterior:op.anterior,nova:op.nova,motivo:op.motivo,senha:op.semSenha?'':form.elements.senha.value});
        const salva=op.local||atual;delete salva.alteracaoPendente;salva.revisao=r.revisao;salva.historicoAlteracoes=[...(atual.historicoAlteracoes||[]),r];
        if(op.tipo==='excluir')salva.status='cancelada';else {salva.status=r.bling?'enviada':'registrada';if(r.bling)salva.bling=r.bling;salva.tentativas=0;}
        salva.erro='';await DB.put('vendas',salva);limparSenha();modal.remove();updateQueue();await renderVendas();await PdvCaixa.atualizar();toast(op.tipo==='excluir'?'Venda excluída com registro de auditoria.':'Venda corrigida. A alteração ficou no histórico.');
      });}catch(x){erro.textContent=x.message;}finally{limparSenha();ocupado=false;button.disabled=false;}
    };
    (form.elements.senha||form.elements.motivo).focus();
  }
  return {abrir,payload,get ocupado(){return ocupado;}};
})();
