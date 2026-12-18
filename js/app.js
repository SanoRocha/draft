/* ===== Draft 2027 - lógica de drag and drop no campo ===== */
(() => {
  const STORAGE_KEY = "draft2027-estado-v3";
  const totalTimes = TIMES.length;
  const qtdTercos = Math.ceil(ORDEM_POTES.length / CONFIG.potesPorTerco);

  // ---------- Atletas ----------
  // id -> { id, nome, pote (índice em POTES), indice (0-3), capitaoDe (timeId | null) }
  const ATLETAS = {};
  POTES.forEach((pote, p) => {
    pote.atletas.forEach((nome, i) => {
      const id = `p${p}-a${i}`;
      const time = TIMES.find((t) => t.capitao === nome);
      ATLETAS[id] = { id, nome, pote: p, indice: i, capitaoDe: time ? time.id : null };
    });
  });
  const CAPITAES = Object.values(ATLETAS).filter((a) => a.capitaoDe);
  TIMES.forEach((t) => {
    if (!CAPITAES.some((a) => a.capitaoDe === t.id)) console.warn(`Capitão "${t.capitao}" não encontrado nos potes.`);
  });
  const totalPicks = POTES.length * totalTimes - CAPITAES.length;

  const indicePote = (numero) => POTES.findIndex((p) => p.numero === numero);
  const rodadaDoPote = (p) => ORDEM_POTES.indexOf(POTES[p].numero);
  const tercoDaRodada = (r) => Math.floor(r / CONFIG.potesPorTerco);
  const capitaoDoTime = (timeId) => CAPITAES.find((a) => a.capitaoDe === timeId);
  const corDoTime = (timeId) => TIMES.find((t) => t.id === timeId).cor;

  // ---------- Estado ----------
  // picks: [{ timeId, pote, atletaId, rodada, x, y }]   (x, y em % do campo)
  // sorteios: [[timeId pos1, pos2, pos3, pos4], ...] um por terço
  // posCapitao: { timeId: { x, y } }
  let estado = carregar() || {};
  estado = { picks: [], sorteios: [], nomes: {}, posCapitao: {}, ...estado };
  TIMES.forEach((t) => {
    if (estado.nomes[t.id] === `Time ${t.capitao}`) delete estado.nomes[t.id];
  });
  let selecionado = null;      // atleta selecionado por clique (alternativa ao arrastar)
  let visao = null;            // timeId exibido ou "todos"; null = segue o time da vez

  // ---------- Sequência de picks ----------
  function sequencia() {
    const seq = [];
    for (let t = 0; t < qtdTercos; t++) {
      const sorteio = estado.sorteios[t];
      if (!sorteio) break;
      for (let k = 0; k < CONFIG.potesPorTerco; k++) {
        const rodada = t * CONFIG.potesPorTerco + k;
        if (rodada >= ORDEM_POTES.length) break;
        const pote = indicePote(ORDEM_POTES[rodada]);
        PADRAO[k % PADRAO.length].forEach((posicao) => {
          const timeId = sorteio[posicao - 1];
          const cap = capitaoDoTime(timeId);
          if (cap && cap.pote === pote) return; // capitão já ocupa a vaga deste pote
          seq.push({ numero: seq.length + 1, terco: t, rodada, pote, timeId, posicao });
        });
      }
    }
    return seq;
  }

  // Pick da vez, { aguardandoSorteio: terço } ou null (draft encerrado)
  function vezAtual() {
    const seq = sequencia();
    const n = estado.picks.length;
    if (n >= totalPicks) return null;
    if (n < seq.length) return seq[n];
    return { aguardandoSorteio: estado.sorteios.length };
  }

  const nomeTime = (id) => {
    const t = TIMES.find((x) => x.id === id);
    return estado.nomes[id] || t.nome || `Time ${t.capitao}`;
  };
  const atletaEscolhido = (atletaId) =>
    ATLETAS[atletaId].capitaoDe !== null || estado.picks.some((p) => p.atletaId === atletaId);

  function pickDoSlot(timeId, pote) {
    const cap = capitaoDoTime(timeId);
    if (cap && cap.pote === pote) return { timeId, pote, atletaId: cap.id, capitao: true };
    return estado.picks.find((p) => p.timeId === timeId && p.pote === pote);
  }

  // Todos os atletas de um time (capitão + picks), com posição no campo
  function elencoDoTime(timeId) {
    const lista = [];
    const cap = capitaoDoTime(timeId);
    if (cap) {
      const pos = estado.posCapitao[timeId] || CONFIG.posicaoCapitao;
      lista.push({ atletaId: cap.id, timeId, pote: cap.pote, capitao: true, x: pos.x, y: pos.y });
    }
    estado.picks.filter((p) => p.timeId === timeId).forEach((p) => lista.push(p));
    return lista;
  }

  // ---------- Regras ----------
  function validar(atletaId, timeId) {
    const atleta = ATLETAS[atletaId];
    const vez = vezAtual();
    if (!atleta) return "Atleta inválido.";
    if (!vez) return "O draft já terminou.";
    if (atletaEscolhido(atletaId)) return `${atleta.nome} já está em um time.`;
    if (pickDoSlot(timeId, atleta.pote)) return `${nomeTime(timeId)} já tem um atleta do Pote ${POTES[atleta.pote].numero}.`;
    if (CONFIG.modoEstrito) {
      if (vez.aguardandoSorteio !== undefined) return `Informe o sorteio do ${vez.aguardandoSorteio + 1}º terço.`;
      if (atleta.pote !== vez.pote) return `O pote da vez é o Pote ${POTES[vez.pote].numero} (${POTES[vez.pote].nome}).`;
      if (timeId !== vez.timeId) return `Agora é a vez de ${nomeTime(vez.timeId)}.`;
    }
    return null;
  }

  function escolher(atletaId, timeId, x, y) {
    const erro = validar(atletaId, timeId);
    if (erro) { toast(erro, true); return false; }
    const pote = ATLETAS[atletaId].pote;
    estado.picks.push({ timeId, pote, atletaId, rodada: rodadaDoPote(pote), x: limitarX(x), y: limitarY(y) });
    selecionado = null;
    salvar();
    render();
    toast(`Pick ${estado.picks.length}: ${nomeTime(timeId)} escolhe ${ATLETAS[atletaId].nome}`);
    return true;
  }

  const limitarX = (v) => Math.min(96, Math.max(4, Math.round(v * 10) / 10));
  const limitarY = (v) => Math.min(92, Math.max(7, Math.round(v * 10) / 10));
  const picksNoTerco = (t) => estado.picks.filter((p) => tercoDaRodada(p.rodada) === t).length;

  function desfazer() {
    const ultimoTerco = estado.sorteios.length - 1;
    if (ultimoTerco >= 0 && picksNoTerco(ultimoTerco) === 0) {
      estado.sorteios.pop();
      salvar();
      render();
      return toast(`Sorteio do ${ultimoTerco + 1}º terço desfeito.`);
    }
    const ultimo = estado.picks.pop();
    if (!ultimo) return toast("Nada para desfazer.", true);
    salvar();
    render();
    toast(`Desfeito: ${ATLETAS[ultimo.atletaId].nome}`);
  }

  function reiniciar() {
    if (!confirm("Reiniciar o draft? Todos os picks, sorteios e posições serão apagados.")) return;
    estado.picks = [];
    estado.sorteios = [];
    estado.posCapitao = {};
    selecionado = null;
    visao = null;
    salvar();
    render();
  }

  // ---------- Sorteio (manual) ----------
  function abrirSorteio() {
    const vez = vezAtual();
    if (!vez || vez.aguardandoSorteio === undefined) return toast("Ainda não é hora do sorteio.", true);
    const t = vez.aguardandoSorteio;
    $("sorteioTitulo").textContent = `Sorteio do ${t + 1}º terço · ${descricaoTerco(t)}`;

    const lista = $("sorteioLista");
    lista.innerHTML = "";
    for (let pos = 0; pos < totalTimes; pos++) {
      const li = document.createElement("li");
      li.innerHTML = `
        <span class="pos">${pos + 1}º</span>
        <select data-pos="${pos}">
          <option value="">— escolha o capitão —</option>
          ${TIMES.map((x) => `<option value="${x.id}">${x.capitao} (${nomeTime(x.id)})</option>`).join("")}
        </select>`;
      lista.appendChild(li);
    }
    lista.querySelectorAll("select").forEach((s) => s.addEventListener("change", atualizarSorteioForm));
    atualizarSorteioForm();
    $("modalSorteio").showModal();
  }

  function atualizarSorteioForm() {
    const selects = [...$("sorteioLista").querySelectorAll("select")];
    const valores = selects.map((s) => s.value);
    selects.forEach((s) => {
      const repetido = s.value && valores.filter((v) => v === s.value).length > 1;
      s.classList.toggle("repetido", !!repetido);
      s.closest("li").style.borderLeftColor = s.value ? corDoTime(s.value) : "";
    });
    $("confirmarSorteio").disabled = !(valores.every(Boolean) && new Set(valores).size === valores.length);
  }

  function confirmarSorteio() {
    const vez = vezAtual();
    if (!vez || vez.aguardandoSorteio === undefined) return;
    const valores = [...$("sorteioLista").querySelectorAll("select")].map((s) => s.value);
    if (!valores.every(Boolean) || new Set(valores).size !== valores.length) return;
    const t = vez.aguardandoSorteio;
    estado.sorteios[t] = valores;
    salvar();
    $("modalSorteio").close();
    render();
    toast(`Ordem do ${t + 1}º terço: ${valores.map((id, i) => `${i + 1}º ${TIMES.find((x) => x.id === id).capitao}`).join(" · ")}`);
  }

  function descricaoTerco(t) {
    const potes = ORDEM_POTES.slice(t * CONFIG.potesPorTerco, (t + 1) * CONFIG.potesPorTerco);
    return `Potes ${pad(potes[0])} a ${pad(potes[potes.length - 1])}`;
  }

  // ---------- Persistência ----------
  function salvar() { localStorage.setItem(STORAGE_KEY, JSON.stringify(estado)); }
  function carregar() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
  }

  // ---------- Utilitários ----------
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const iniciais = (nome) =>
    nome.replace(/\./g, "").split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();

  // Figura do atleta: foto em cima, nome embaixo (um bloco só, com sombra)
  function htmlFigura(atleta) {
    const foto = ASPECTO[atleta.pote] ? "" : iniciais(atleta.nome);
    const badge = atleta.capitaoDe ? `<span class="badge-capitao" title="Capitão">C</span>` : "";
    return `
      <span class="figura-foto" style="${estiloFoto(atleta)}">${foto}${badge}</span>
      <span class="figura-nome">${atleta.nome}</span>`;
  }

  // ---------- Potes ----------
  function criarCardPote(atleta) {
    const el = document.createElement("div");
    el.className = "figura";
    el.dataset.id = atleta.id;
    el.innerHTML = htmlFigura(atleta);

    const vez = vezAtual();
    const bloqueado = CONFIG.modoEstrito && (!vez || vez.aguardandoSorteio !== undefined || atleta.pote !== vez.pote);
    if (bloqueado) el.classList.add("bloqueado");
    if (selecionado === atleta.id) el.classList.add("selecionado");

    el.draggable = !bloqueado;
    el.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", atleta.id);
      e.dataTransfer.effectAllowed = "move";
      requestAnimationFrame(() => el.classList.add("arrastando"));
      destacarAlvos(atleta.id);
    });
    el.addEventListener("dragend", () => {
      el.classList.remove("arrastando");
      limparDestaques();
    });
    el.addEventListener("click", () => {
      if (bloqueado) {
        if (vez && vez.aguardandoSorteio !== undefined) return toast(`Informe o sorteio do ${vez.aguardandoSorteio + 1}º terço.`, true);
        if (vez) return toast(`O pote da vez é o Pote ${POTES[vez.pote].numero}.`, true);
        return;
      }
      selecionado = selecionado === atleta.id ? null : atleta.id;
      render();
      if (selecionado) {
        destacarAlvos(selecionado);
        toast(`${atleta.nome} selecionado: clique no campo para posicionar.`);
      }
    });
    return el;
  }

  function renderPotes() {
    const vez = vezAtual();
    const elPotes = $("listaPotes");
    elPotes.innerHTML = "";
    let tercoAnterior = -1;

    ORDEM_POTES.forEach((numero, rodada) => {
      const p = indicePote(numero);
      const pote = POTES[p];
      const terco = tercoDaRodada(rodada);

      if (terco !== tercoAnterior) {
        tercoAnterior = terco;
        elPotes.insertAdjacentHTML("beforeend",
          `<div class="divisor-terco">${terco + 1}º terço <small>${descricaoTerco(terco)}</small></div>`);
      }

      const disponiveis = pote.atletas.map((_, i) => ATLETAS[`p${p}-a${i}`]).filter((a) => !atletaEscolhido(a.id));
      const box = document.createElement("div");
      box.className = "pote";
      if (vez && vez.pote === p) box.classList.add("ativo");
      if (!disponiveis.length) box.classList.add("esgotado");

      box.innerHTML = `
        <div class="pote-cabecalho">
          <span class="pote-num">POTE ${pad(pote.numero)}</span>
          <span class="pote-nome">${pote.nome}</span>
          <button class="pote-ver" type="button" title="Ver arte do pote">🖼</button>
        </div>
        <div class="pote-atletas"></div>`;
      box.querySelector(".pote-ver").addEventListener("click", () => abrirModal(pote.imagem));

      const lista = box.querySelector(".pote-atletas");
      if (!disponiveis.length) lista.innerHTML = `<span class="pote-vazio">Pote esgotado</span>`;
      disponiveis.forEach((a) => lista.appendChild(criarCardPote(a)));
      elPotes.appendChild(box);
    });
    elPotes.querySelector(".pote.ativo")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // ---------- Campos ----------
  function visaoAtual() {
    if (visao) return visao;
    const vez = vezAtual();
    return vez && vez.timeId ? vez.timeId : TIMES[0].id;
  }

  function renderAbas() {
    const vez = vezAtual();
    const atual = visaoAtual();
    const el = $("abasTimes");
    el.innerHTML = "";

    TIMES.forEach((time) => {
      const total = elencoDoTime(time.id).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "aba";
      if (atual === time.id) b.classList.add("ativa");
      if (vez && vez.timeId === time.id) b.classList.add("na-vez");
      b.innerHTML = `<span class="time-cor" style="background:${time.cor}"></span>${nomeTime(time.id)}<small>${total}/${POTES.length}</small>`;
      b.addEventListener("click", () => { visao = time.id; render(); });
      el.appendChild(b);
    });

    const todos = document.createElement("button");
    todos.type = "button";
    todos.className = "aba" + (atual === "todos" ? " ativa" : "");
    todos.textContent = "Todos";
    todos.addEventListener("click", () => { visao = "todos"; render(); });
    el.appendChild(todos);

    const seguir = document.createElement("button");
    seguir.type = "button";
    seguir.className = "aba seguir" + (visao === null ? " ativa" : "");
    seguir.title = "Mostrar sempre o time da vez";
    seguir.textContent = "⟳ Seguir a vez";
    seguir.addEventListener("click", () => { visao = null; render(); });
    el.appendChild(seguir);
  }

  function renderCampos() {
    const area = $("areaCampos");
    const atual = visaoAtual();
    area.innerHTML = "";
    area.classList.toggle("todos", atual === "todos");

    const ids = atual === "todos" ? TIMES.map((t) => t.id) : [atual];
    ids.forEach((timeId) => area.appendChild(criarBlocoTime(timeId, atual === "todos")));
  }

  function criarBlocoTime(timeId, mini) {
    const vez = vezAtual();
    const bloco = document.createElement("div");
    bloco.className = "bloco-time" + (mini ? " mini" : "");
    if (vez && vez.timeId === timeId) bloco.classList.add("na-vez");
    bloco.style.setProperty("--cor-time", corDoTime(timeId));

    const elenco = elencoDoTime(timeId);
    bloco.innerHTML = `
      <div class="time-cabecalho">
        <span class="time-cor" style="background:${corDoTime(timeId)}"></span>
        <span class="time-nome" contenteditable="true" spellcheck="false">${nomeTime(timeId)}</span>
        ${vez && vez.timeId === timeId ? `<span class="tag-vez">NA VEZ</span>` : ""}
        <span class="time-contagem">${elenco.length}/${POTES.length}</span>
      </div>`;

    // Nome editável
    const nomeEl = bloco.querySelector(".time-nome");
    nomeEl.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); nomeEl.blur(); } });
    nomeEl.addEventListener("blur", () => {
      const novo = nomeEl.textContent.trim();
      if (novo === nomeTime(timeId)) return;
      if (novo) estado.nomes[timeId] = novo; else delete estado.nomes[timeId];
      salvar();
      render();
    });

    // Campo (área de drop inteira)
    const campo = document.createElement("div");
    campo.className = "campo";
    campo.dataset.time = timeId;
    campo.style.backgroundImage = `url('${CONFIG.campo}')`;
    if (aspectoCampo) campo.style.aspectRatio = aspectoCampo;
    elenco.forEach((item) => campo.appendChild(criarFichaCampo(item, campo)));

    campo.addEventListener("dragover", (e) => { e.preventDefault(); campo.classList.add("over"); });
    campo.addEventListener("dragleave", (e) => { if (!campo.contains(e.relatedTarget)) campo.classList.remove("over"); });
    campo.addEventListener("drop", (e) => {
      e.preventDefault();
      campo.classList.remove("over");
      const { x, y } = posicaoNoCampo(campo, e.clientX, e.clientY);
      if (!escolher(e.dataTransfer.getData("text/plain"), timeId, x, y)) piscarNegado(campo);
    });
    campo.addEventListener("click", (e) => {
      if (!selecionado || e.target.closest(".ficha")) return;
      const { x, y } = posicaoNoCampo(campo, e.clientX, e.clientY);
      if (!escolher(selecionado, timeId, x, y)) piscarNegado(campo);
    });
    bloco.appendChild(campo);

    // Elenco por pote (resumo abaixo do campo)
    if (!mini) {
      const resumo = document.createElement("div");
      resumo.className = "elenco";
      ORDEM_POTES.forEach((numero) => {
        const p = indicePote(numero);
        const pick = pickDoSlot(timeId, p);
        const chip = document.createElement("span");
        chip.className = "chip" + (pick ? " cheio" : "") + (pick && pick.capitao ? " capitao" : "");
        chip.innerHTML = `<b>P${pad(numero)}</b>${pick ? ATLETAS[pick.atletaId].nome : "—"}`;
        resumo.appendChild(chip);
      });
      bloco.appendChild(resumo);
    }
    return bloco;
  }

  function posicaoNoCampo(campo, clientX, clientY) {
    const r = campo.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 };
  }

  // Atleta posicionado no campo (pode ser arrastado para reposicionar)
  function criarFichaCampo(item, campo) {
    const atleta = ATLETAS[item.atletaId];
    const el = document.createElement("div");
    el.className = "figura ficha" + (item.capitao ? " capitao" : "");
    el.style.left = `${item.x}%`;
    el.style.top = `${item.y}%`;
    el.title = `${atleta.nome} · Pote ${pad(POTES[atleta.pote].numero)} ${POTES[atleta.pote].nome}`;
    el.innerHTML = htmlFigura(atleta);

    // Reposicionamento com pointer events (mouse e toque)
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add("movendo");
      let pos = { x: item.x, y: item.y };
      const mover = (ev) => {
        pos = posicaoNoCampo(campo, ev.clientX, ev.clientY);
        pos.x = limitarX(pos.x);
        pos.y = limitarY(pos.y);
        el.style.left = `${pos.x}%`;
        el.style.top = `${pos.y}%`;
      };
      const soltar = () => {
        el.removeEventListener("pointermove", mover);
        el.classList.remove("movendo");
        if (pos.x === item.x && pos.y === item.y) return;
        if (item.capitao) estado.posCapitao[item.timeId] = pos;
        else Object.assign(estado.picks.find((p) => p.atletaId === item.atletaId), pos);
        salvar();
        render();
      };
      el.addEventListener("pointermove", mover);
      el.addEventListener("pointerup", soltar, { once: true });
      el.addEventListener("pointercancel", soltar, { once: true });
    });
    return el;
  }

  // ---------- Painel lateral ----------
  function renderSorteios() {
    const el = $("sorteios");
    const seq = sequencia();
    const n = estado.picks.length;
    el.innerHTML = "";

    for (let t = 0; t < qtdTercos; t++) {
      const sorteio = estado.sorteios[t];
      const bloco = document.createElement("div");
      bloco.className = "terco" + (sorteio ? "" : " pendente");

      let html = `<div class="terco-titulo">${t + 1}º terço <small>${descricaoTerco(t)}</small></div>`;
      if (!sorteio) {
        html += `<div class="terco-vazio">Aguardando sorteio</div>`;
      } else {
        html += `<div class="terco-posicoes">${sorteio
          .map((id, i) => `<span><b>${i + 1}º</b> ${nomeTime(id)}</span>`).join("")}</div>`;
        for (let k = 0; k < CONFIG.potesPorTerco; k++) {
          const rodada = t * CONFIG.potesPorTerco + k;
          if (rodada >= ORDEM_POTES.length) break;
          const picksDoPote = seq.filter((s) => s.rodada === rodada);
          html += `<div class="ordem-pote"><span class="ordem-rotulo">P${pad(ORDEM_POTES[rodada])}</span>${picksDoPote
            .map((s) => {
              const classe = s.numero - 1 < n ? "feito" : s.numero - 1 === n ? "atual" : "";
              return `<span class="ordem-item ${classe}" title="Pick ${s.numero}">${TIMES.find((x) => x.id === s.timeId).capitao}</span>`;
            }).join("")}</div>`;
        }
      }
      bloco.innerHTML = html;
      el.appendChild(bloco);
    }
  }

  function renderHistorico() {
    const el = $("historico");
    el.innerHTML = "";
    if (!estado.picks.length) {
      el.innerHTML = `<li class="vazio">Nenhum pick ainda.</li>`;
      return;
    }
    estado.picks.forEach((p, i) => {
      const li = document.createElement("li");
      li.style.borderLeftColor = corDoTime(p.timeId);
      li.innerHTML = `
        <span class="num">#${i + 1}</span>
        <span class="quem"><b>${ATLETAS[p.atletaId].nome}</b>${nomeTime(p.timeId)} · Pote ${POTES[p.pote].numero}</span>`;
      el.prepend(li);
    });
  }

  function renderRelogio() {
    const vez = vezAtual();
    const elRelogio = $("relogio");
    const btnSortear = $("btnSortear");
    elRelogio.classList.remove("finalizado", "sorteio");

    if (!vez) {
      elRelogio.classList.add("finalizado");
      $("relogioRotulo").textContent = "FIM";
      $("timeDaVez").textContent = "Draft encerrado";
      $("infoPick").textContent = `${totalPicks} picks realizados`;
      btnSortear.hidden = true;
      return;
    }
    if (vez.aguardandoSorteio !== undefined) {
      elRelogio.classList.add("sorteio");
      $("relogioRotulo").textContent = "SORTEIO";
      $("timeDaVez").textContent = `${vez.aguardandoSorteio + 1}º terço`;
      $("infoPick").textContent = descricaoTerco(vez.aguardandoSorteio);
      btnSortear.hidden = false;
      btnSortear.textContent = `📋 Informar sorteio do ${vez.aguardandoSorteio + 1}º terço`;
      return;
    }
    btnSortear.hidden = true;
    $("relogioRotulo").textContent = "NA VEZ";
    $("timeDaVez").textContent = nomeTime(vez.timeId);
    $("infoPick").textContent =
      `Pick ${vez.numero} de ${totalPicks} · Pote ${pad(POTES[vez.pote].numero)} ${POTES[vez.pote].nome} · ${vez.posicao}º sorteado`;
  }

  function render() {
    renderRelogio();
    renderPotes();
    renderAbas();
    renderCampos();
    renderSorteios();
    renderHistorico();
  }

  // ---------- Destaques ----------
  function destacarAlvos(atletaId) {
    document.querySelectorAll(".campo").forEach((campo) => {
      if (!validar(atletaId, campo.dataset.time)) campo.classList.add("alvo");
    });
  }
  function limparDestaques() {
    document.querySelectorAll(".campo.alvo, .campo.over").forEach((c) => c.classList.remove("alvo", "over"));
  }
  function piscarNegado(el) {
    el.classList.add("negado");
    setTimeout(() => el.classList.remove("negado"), 600);
  }

  // ---------- UI auxiliar ----------
  let toastTimer;
  function toast(msg, erro = false) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.toggle("erro", erro);
    el.classList.add("visivel");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("visivel"), 2600);
  }

  function abrirModal(src) {
    $("modalImg").src = src;
    $("modalPote").showModal();
  }

  // ---------- Eventos globais ----------
  $("btnSortear").addEventListener("click", abrirSorteio);
  $("confirmarSorteio").addEventListener("click", confirmarSorteio);
  $("btnDesfazer").addEventListener("click", desfazer);
  $("btnReiniciar").addEventListener("click", reiniciar);
  $("fecharModal").addEventListener("click", () => $("modalPote").close());
  $("fecharSorteio").addEventListener("click", () => $("modalSorteio").close());
  ["modalPote", "modalSorteio"].forEach((id) =>
    $(id).addEventListener("click", (e) => { if (e.target.id === id) e.target.close(); }));
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); desfazer(); }
    if (e.key === "Escape" && selecionado) { selecionado = null; render(); }
  });

  // ---------- Fotos ----------
  // Recorta a foto do atleta da arte do pote usando apenas CSS (background).
  const ASPECTO = {}; // índice do pote -> altura / largura da imagem
  let aspectoCampo = null; // "largura / altura" natural da imagem do campo

  function estiloFoto(atleta) {
    const a = ASPECTO[atleta.pote];
    if (!a) return "";
    const pote = POTES[atleta.pote];
    const r = pote.r ?? RECORTE.r;
    const fx = pote.x;
    const fy = (pote.ys ?? RECORTE.ys)[atleta.indice];
    const tamanho = 100 / (2 * r);
    const posX = ((fx - r) / (1 - 2 * r)) * 100;
    const posY = ((fy * a - r) / (a - 2 * r)) * 100;
    return `background-image:url('${pote.imagem}');background-size:${tamanho}% auto;background-position:${posX}% ${posY}%`;
  }

  function carregarImagens() {
    const promessas = POTES.map((pote, p) => new Promise((ok) => {
      const img = new Image();
      img.onload = () => { ASPECTO[p] = img.naturalHeight / img.naturalWidth; ok(); };
      img.onerror = () => ok();
      img.src = pote.imagem;
    }));
    promessas.push(new Promise((ok) => {
      const img = new Image();
      img.onload = () => { aspectoCampo = `${img.naturalWidth} / ${img.naturalHeight}`; ok(); };
      img.onerror = () => ok();
      img.src = CONFIG.campo;
    }));
    return Promise.all(promessas);
  }

  render();
  carregarImagens().then(render);
})();
