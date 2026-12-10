// js/atendimento.js - painel do funcionário
import { auth } from "./firebase.js";
import { abrirComentarios } from "./comentarios.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const campo = (id) => document.getElementById(id);
const lista = campo("lista-chamados");
const filtros = campo("filtros");

const situacoes = { aberto: "Aberto", em_andamento: "Em andamento", resolvido: "Resolvido", fechado: "Fechado" };
const prioridades = { baixa: "Baixa", media: "Média", alta: "Alta", urgente: "Urgente" };

let usuario = null;
let chamados = [];
let filtroAtual = "todos";

// ===== LOGIN =====
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }
  usuario = user;
  campo("usuario-email").textContent = user.email;
  listar();
});

campo("btn-sair").addEventListener("click", () => signOut(auth));

function avisar(texto) {
  campo("mensagem").textContent = texto;
  campo("mensagem").hidden = false;
}

// ===== CONVERSA COM O PHP (AJAX) =====
async function chamarPHP(url, dados) {
  const opcoes = { headers: { "X-Token": await usuario.getIdToken() } };
  if (dados) {
    opcoes.method = "POST";
    opcoes.body = JSON.stringify(dados);
  }
  const resposta = await fetch(url, opcoes);

  // 403 = não é funcionário: volta para o painel comum
  if (resposta.status === 403) {
    window.location.replace("painel.html");
  } else {
    document.body.hidden = false;
  }
  if (!resposta.ok) throw new Error("Erro no servidor: " + resposta.status);
  return resposta.json();
}

// ===== LISTAR E FILTRAR =====
async function listar() {
  try {
    chamados = await chamarPHP("php/listar.php?todos=1");
    campo("mensagem").hidden = true;
    mostrar();
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível carregar os chamados.");
  }
}

function mostrar() {
  const visiveis = chamados.filter((chamado) => {
    if (filtroAtual === "todos") return true;
    if (filtroAtual === "pendentes") return ["aberto", "em_andamento"].includes(chamado.status);
    return chamado.status === filtroAtual;
  });

  lista.innerHTML = "";
  visiveis.forEach(adicionarLinha);
  campo("contador").textContent = visiveis.length + (visiveis.length === 1 ? " chamado" : " chamados");
  campo("vazio").hidden = visiveis.length > 0;
}

filtros.querySelectorAll("button").forEach((botao) => {
  botao.addEventListener("click", () => {
    filtroAtual = botao.dataset.filtro;
    filtros.querySelectorAll("button").forEach((b) => b.classList.toggle("ativo", b === botao));
    mostrar();
  });
});

// Evita que um texto digitado seja interpretado como HTML
function limpar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function adicionarLinha(chamado) {
  const opcoes = Object.entries(situacoes)
    .map(([valor, nome]) => `<option value="${valor}" ${valor === chamado.status ? "selected" : ""}>${nome}</option>`)
    .join("");

  const linha = document.createElement("tr");
  linha.innerHTML = `
    <td>${chamado.id}</td>
    <td><strong>${limpar(chamado.titulo)}</strong><br><small>${limpar(chamado.usuario_email)}</small></td>
    <td>${limpar(chamado.categoria)}</td>
    <td>${limpar(chamado.setor)}</td>
    <td><span class="badge ${limpar(chamado.prioridade)}">${prioridades[chamado.prioridade] ?? ""}</span></td>
    <td><select class="select-status ${limpar(chamado.status)}">${opcoes}</select></td>
    <td>
      <button type="button" class="btn btn-secundario btn-pequeno btn-acompanhar">Acompanhar</button>
      <button type="button" class="btn btn-perigo btn-pequeno btn-excluir">Excluir</button>
    </td>
  `;

  linha.querySelector("select").addEventListener("change", async (e) => {
    e.target.blur();
    try {
      await chamarPHP("php/atender.php", { id: chamado.id, status: e.target.value });
      await listar();
    } catch (erro) {
      console.error(erro);
      avisar("Não foi possível mudar o status.");
      mostrar();
    }
  });

  linha.querySelector(".btn-acompanhar").addEventListener("click", () => abrirComentarios(chamado, usuario));
  linha.querySelector(".btn-excluir").addEventListener("click", () => excluir(chamado));
  lista.appendChild(linha);
}

// ===== EXCLUIR =====
async function excluir(chamado) {
  if (!confirm("Excluir o chamado nº " + chamado.id + "?")) return;

  try {
    await chamarPHP("php/excluir.php", { id: chamado.id });
    await listar();
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível excluir o chamado.");
  }
}

// Busca chamados novos a cada 15 segundos (sem atrapalhar quem está escolhendo um status)
setInterval(() => {
  if (usuario && !lista.contains(document.activeElement)) listar();
}, 15000);