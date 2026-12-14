// Carrinho compartilhado — Pizzaria Delivery
// Persistência em localStorage:
//   carrinho: pizzaria-carrinho-v1
//   endereço de entrega: pizzaria-endereco-v1
// Carregado por Cardapio.html e inicio.html; o badge e o drawer
// existem nas duas páginas, por isso todas as funções protegem
// elementos ausentes (getElementById pode devolver null).
(function () {
  var CHAVE = 'pizzaria-carrinho-v1';
  var CHAVE_ENDERECO = 'pizzaria-endereco-v1';
  var NUMERO_WHATSAPP = '5521978829797';

  // Tamanhos: preço exibido no card é o da Média.
  // Pequena = Média - R$ 10,00 | Grande = Média + R$ 12,00
  var TAMANHOS = {
    'Pequena': { ajuste: -10, rotulo: 'Pequena · 25 cm · 4 fatias' },
    'Média':   { ajuste: 0,   rotulo: 'Média · 30 cm · 6 fatias' },
    'Grande':  { ajuste: 12,  rotulo: 'Grande · 35 cm · 8 fatias' }
  };

  function formatarBRL(v) {
    return 'R$ ' + v.toFixed(2).replace('.', ',');
  }
  function precoPorTamanho(precoMedia, tamanho) {
    var t = TAMANHOS[tamanho] || TAMANHOS['Média'];
    return Math.max(0, precoMedia + t.ajuste);
  }

  function carregar() {
    try {
      var dados = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      return Array.isArray(dados) ? dados : [];
    } catch (e) { return []; }
  }
  function salvar(carrinho) {
    try { localStorage.setItem(CHAVE, JSON.stringify(carrinho)); } catch (e) {}
  }

  var carrinho = carregar();
  var toastTimer = null;

  function mostrarToast(msg, erro) {
    var toast = document.getElementById('cartToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'cartToast';
      toast.className = 'cart-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.toggle('cart-toast-empty', !!erro);
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  function toggleCarrinho() {
    var drawer = document.getElementById('cartDrawer');
    var overlay = document.getElementById('cartOverlay');
    if (!drawer) return;
    drawer.classList.toggle('open');
    if (overlay) overlay.classList.toggle('open');
  }

  function adicionarAoCarrinho(nome, preco) {
    var item = carrinho.find(function (i) { return i.nome === nome; });
    if (item) { item.quantidade++; }
    else { carrinho.push({ nome: nome, preco: preco, quantidade: 1 }); }
    salvar(carrinho);
    atualizarCarrinho();
    mostrarToast('Pizza adicionada: ' + nome);
  }

  function alterarQtd(nome, delta) {
    var item = carrinho.find(function (i) { return i.nome === nome; });
    if (!item) return;
    item.quantidade += delta;
    if (item.quantidade <= 0) carrinho = carrinho.filter(function (i) { return i.nome !== nome; });
    salvar(carrinho);
    atualizarCarrinho();
  }

  function atualizarCarrinho() {
    var container = document.getElementById('cartItemsContainer');
    var badge = document.getElementById('cartCount');
    var totalEl = document.getElementById('cartTotalPrice');
    var totalItens = carrinho.reduce(function (s, i) { return s + i.quantidade; }, 0);
    if (badge) badge.textContent = totalItens;
    if (!container) return;
    if (carrinho.length === 0) {
      container.innerHTML = '<div class="cart-empty-msg"><i class="bi bi-cart-x"></i><p>Seu carrinho está vazio.</p><span style="font-size: 13px;">Adicione uma pizza deliciosa para começar!</span></div>';
      if (totalEl) totalEl.textContent = 'R$ 0,00';
      return;
    }
    var total = 0;
    container.innerHTML = '';
    carrinho.forEach(function (item) {
      var subtotal = item.preco * item.quantidade;
      total += subtotal;
      var div = document.createElement('div');
      div.className = 'cart-item';
      // O nome vai por textContent para não quebrar com aspas/&.
      div.innerHTML =
        '<div class="cart-item-info"><h5></h5><p>' + formatarBRL(subtotal) + '</p></div>' +
        '<div class="cart-item-actions">' +
        '<button type="button" data-delta="-1" aria-label="Diminuir quantidade">-</button>' +
        '<span style="font-weight: 600; font-size: 14px;">' + item.quantidade + '</span>' +
        '<button type="button" data-delta="1" aria-label="Aumentar quantidade">+</button></div>';
      div.querySelector('h5').textContent = item.nome;
      div.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () { alterarQtd(item.nome, parseInt(btn.dataset.delta, 10)); });
      });
      container.appendChild(div);
    });
    if (totalEl) totalEl.textContent = formatarBRL(total);
  }

  // ---------- Tamanhos ----------
  function dadosDoCard(btn) {
    var card = btn.closest ? btn.closest('.menu-card') : null;
    if (!card) return null;
    var titulo = card.querySelector('.menu-card-title');
    var precoEl = card.querySelector('.menu-price');
    return {
      nome: titulo ? titulo.textContent.trim() : '',
      precoMedia: precoEl ? parseFloat(precoEl.getAttribute('data-preco-media')) : 0
    };
  }


  // ---------- Modal de pedido (tamanho + inteira / meio a meio) ----------
  var pedidoAtual = null; // { nome, precoMedia }

  function saboresDoCardapio() {
    var lista = [];
    document.querySelectorAll('.menu-card').forEach(function (card) {
      var t = card.querySelector('.menu-card-title');
      var p = card.querySelector('.menu-price');
      if (t && p) lista.push({ nome: t.textContent.trim(), precoMedia: parseFloat(p.getAttribute('data-preco-media')) });
    });
    return lista;
  }

  function tamanhoSelecionado() {
    var el = document.querySelector('input[name="pedidoTamanho"]:checked');
    return el ? el.value : 'Média';
  }

  function tipoSelecionado() {
    var el = document.querySelector('input[name="pedidoTipo"]:checked');
    return el ? el.value : 'Inteira';
  }

  function abrirPedido(btn) {
    var overlay = document.getElementById('pedidoOverlay');
    if (!overlay) return;
    var card = btn.closest ? btn.closest('.menu-card') : null;
    if (!card) return;
    var titulo = card.querySelector('.menu-card-title');
    var precoEl = card.querySelector('.menu-price');
    if (!titulo || !precoEl) return;
    pedidoAtual = {
      nome: titulo.textContent.trim(),
      precoMedia: parseFloat(precoEl.getAttribute('data-preco-media'))
    };
    var sel = document.getElementById('pedidoSegundoSabor');
    if (sel) {
      sel.innerHTML = '';
      saboresDoCardapio().forEach(function (s) {
        if (s.nome === pedidoAtual.nome) return;
        var opt = document.createElement('option');
        opt.value = s.nome;
        opt.setAttribute('data-preco-media', s.precoMedia);
        opt.textContent = s.nome;
        sel.appendChild(opt);
      });
    }
    var tamMedia = document.querySelector('input[name="pedidoTamanho"][value="Média"]');
    if (tamMedia) tamMedia.checked = true;
    var tipoInteira = document.querySelector('input[name="pedidoTipo"][value="Inteira"]');
    if (tipoInteira) tipoInteira.checked = true;
    var nomeEl = document.getElementById('pedidoPizza');
    if (nomeEl) nomeEl.textContent = pedidoAtual.nome;
    atualizarPrecoPedido();
    overlay.hidden = false;
    overlay.classList.add('open');
  }

  function fecharPedido() {
    var overlay = document.getElementById('pedidoOverlay');
    if (!overlay) return;
    overlay.hidden = true;
    overlay.classList.remove('open');
    pedidoAtual = null;
  }

  function precoPedidoAtual() {
    if (!pedidoAtual) return 0;
    var tamanho = tamanhoSelecionado();
    var preco1 = precoPorTamanho(pedidoAtual.precoMedia, tamanho);
    if (tipoSelecionado() !== 'Meio a meio') return preco1;
    var sel = document.getElementById('pedidoSegundoSabor');
    var preco2 = 0;
    if (sel && sel.selectedIndex >= 0) {
      preco2 = parseFloat(sel.options[sel.selectedIndex].getAttribute('data-preco-media')) || 0;
    }
    return Math.max(preco1, precoPorTamanho(preco2, tamanho));
  }

  function atualizarPrecoPedido() {
    if (!pedidoAtual) return;
    document.querySelectorAll('[data-preco-tamanho]').forEach(function (el) {
      el.textContent = formatarBRL(precoPorTamanho(pedidoAtual.precoMedia, el.getAttribute('data-preco-tamanho')));
    });
    var wrap = document.getElementById('pedidoSegundoSaborWrap');
    if (wrap) wrap.hidden = tipoSelecionado() !== 'Meio a meio';
    var el = document.getElementById('pedidoPreco');
    if (el) el.textContent = formatarBRL(precoPedidoAtual());
  }

  function confirmarPedido() {
    if (!pedidoAtual) return;
    var tamanho = tamanhoSelecionado();
    var nome, preco = precoPedidoAtual();
    if (tipoSelecionado() === 'Meio a meio') {
      var sel = document.getElementById('pedidoSegundoSabor');
      if (!sel || sel.selectedIndex < 0) return;
      var segundo = sel.options[sel.selectedIndex].value;
      nome = 'Meio a meio: ' + pedidoAtual.nome + ' / ' + segundo + ' (' + tamanho + ')';
    } else {
      nome = pedidoAtual.nome + ' (' + tamanho + ')';
    }
    adicionarAoCarrinho(nome, preco);
    fecharPedido();
  }

  // ---------- Entrega ----------
  var CAMPOS_ENTREGA = [
    { id: 'entrega-rua', nome: 'Rua' },
    { id: 'entrega-numero', nome: 'Número' },
    { id: 'entrega-bairro', nome: 'Bairro' },
    { id: 'entrega-cidade', nome: 'Cidade' },
    { id: 'entrega-cep', nome: 'CEP' },
    { id: 'entrega-telefone', nome: 'Telefone' }
  ];

  function lerEndereco() {
    var dados = {};
    CAMPOS_ENTREGA.forEach(function (c) {
      var el = document.getElementById(c.id);
      dados[c.id] = el ? el.value.trim() : '';
    });
    var ref = document.getElementById('entrega-referencia');
    dados['entrega-referencia'] = ref ? ref.value.trim() : '';
    return dados;
  }

  function salvarEndereco() {
    try { localStorage.setItem(CHAVE_ENDERECO, JSON.stringify(lerEndereco())); } catch (e) {}
  }

  function preencherEndereco() {
    var dados;
    try { dados = JSON.parse(localStorage.getItem(CHAVE_ENDERECO) || '{}'); }
    catch (e) { dados = {}; }
    Object.keys(dados || {}).forEach(function (id) {
      var el = document.getElementById(id);
      if (el && dados[id]) el.value = dados[id];
    });
    // Salva de novo a cada alteração, para não perder o endereço digitado.
    Object.keys(dados || {}).concat(['entrega-referencia']).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', salvarEndereco);
    });
    CAMPOS_ENTREGA.forEach(function (c) {
      var el = document.getElementById(c.id);
      if (el) el.addEventListener('input', function () { el.classList.remove('field-error'); });
    });
  }

  function validarEndereco() {
    var dados = lerEndereco();
    var erros = [];
    var primeiroInvalido = null;
    function marcar(id, msg) {
      var el = document.getElementById(id);
      if (el) {
        el.classList.add('field-error');
        if (!primeiroInvalido) primeiroInvalido = el;
      }
      erros.push(msg);
    }
    CAMPOS_ENTREGA.forEach(function (c) {
      if (!dados[c.id]) marcar(c.id, 'Preencha o campo ' + c.nome + '.');
    });
    if (dados['entrega-cep'] && !/^\d{5}-?\d{3}$/.test(dados['entrega-cep'])) {
      marcar('entrega-cep', 'CEP inválido. Use o formato 00000-000.');
    }
    var digitosTel = (dados['entrega-telefone'] || '').replace(/\D/g, '');
    if (dados['entrega-telefone'] && digitosTel.length < 10) {
      marcar('entrega-telefone', 'Telefone inválido. Informe DDD + número.');
    }
    var erroEl = document.getElementById('deliveryError');
    if (erros.length) {
      if (erroEl) { erroEl.textContent = erros[0]; erroEl.hidden = false; }
      if (primeiroInvalido) primeiroInvalido.focus();
      return null;
    }
    if (erroEl) { erroEl.hidden = true; erroEl.textContent = ''; }
    return dados;
  }

  function finalizarPedidoWhatsapp() {
    if (carrinho.length === 0) {
      mostrarToast('Seu carrinho está vazio! Adicione itens antes de finalizar.', true);
      return;
    }
    var endereco = validarEndereco();
    if (!endereco) return; // erro inline; não abre o WhatsApp
    salvarEndereco();

    var texto = '🍕 *Olá! Gostaria de fazer um pedido na Pizzaria Delivery:*\n\n';
    var total = 0;
    carrinho.forEach(function (item) {
      var subtotal = item.preco * item.quantidade;
      total += subtotal;
      texto += '• *' + item.quantidade + 'x* ' + item.nome + ' - ' + formatarBRL(subtotal) + '\n';
    });
    texto += '\n*Total do Pedido: ' + formatarBRL(total) + '*\n';
    texto += '\n📍 *Entrega:*\n';
    texto += 'Rua: ' + endereco['entrega-rua'] + '\n';
    texto += 'Número: ' + endereco['entrega-numero'] + '\n';
    texto += 'Bairro: ' + endereco['entrega-bairro'] + '\n';
    texto += 'Cidade: ' + endereco['entrega-cidade'] + '\n';
    texto += 'CEP: ' + endereco['entrega-cep'] + '\n';
    texto += 'Telefone: ' + endereco['entrega-telefone'] + '\n';
    if (endereco['entrega-referencia']) {
      texto += 'Ponto de referência: ' + endereco['entrega-referencia'] + '\n';
    }
    texto += '\nPor favor, confirmem o tempo estimado de entrega! Obrigado!';
    var url = 'https://api.whatsapp.com/send?phone=' + NUMERO_WHATSAPP + '&text=' + encodeURIComponent(texto);
    window.open(url, '_blank');
  }

  // Expõe as funções usadas pelos onclick dos HTML.
  window.toggleCarrinho = toggleCarrinho;
  window.adicionarAoCarrinho = adicionarAoCarrinho;
  window.alterarQtd = alterarQtd;
  window.atualizarCarrinho = atualizarCarrinho;
  window.finalizarPedidoWhatsapp = finalizarPedidoWhatsapp;
  window.abrirPedido = abrirPedido;
  window.fecharPedido = fecharPedido;
  window.atualizarPrecoPedido = atualizarPrecoPedido;
  window.confirmarPedido = confirmarPedido;
  // Ganchos úteis para testes.
  window.calcularPrecoTamanho = precoPorTamanho;
  window.formatarBRL = formatarBRL;

  document.addEventListener('DOMContentLoaded', function () {
    atualizarCarrinho();
    preencherEndereco();
    // Fecha o modal de pedido com Esc ou clicando fora dele.
    var overlay = document.getElementById('pedidoOverlay');
    if (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) fecharPedido();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') fecharPedido();
    });
  });
})();
