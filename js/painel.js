// js/painel.js
import { auth } from "./firebase.js";
import { abrirComentarios } from "./comentarios.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const form = document.getElementById("form-chamado");
const lista = document.getElementById("lista-chamados");
const mensagem = document.getElementById("mensagem-form");
const btnCancelar = document.getElementById("btn-cancelar");

const categorias = ["Hardware", "Software", "Rede", "Acesso", "Outros"];
const setores = ["TI", "Financeiro", "RH", "Comercial", "Administrativo"];
const situacoes = { aberto: "Aberto", em_andamento: "Em andamento", resolvido: "Resolvido", fechado: "Fechado" };
const prioridades = { baixa: "Baixa", media: "Média", alta: "Alta", urgente: "Urgente" };

let usuario = null;
let chamados = [];
let filtroAtual = "todos";

// Atalho para pegar um elemento pelo id
const campo = (id) => document.getElementById(id);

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

// ===== OPÇÕES DO FORMULÁRIO =====
function preencherSelect(id, opcoes) {
  const select = campo(id);
  select.innerHTML = "";
  select.add(new Option("Selecione...", ""));
  opcoes.forEach((opcao) => select.add(new Option(opcao, opcao)));
}

preencherSelect("categoria", categorias);
preencherSelect("setor", setores);

// ===== BOTÕES DE FILTRO =====
const filtros = document.createElement("div");
filtros.className = "filtros";

Object.entries({ todos: "Todos", ...situacoes }).forEach(([valor, nome]) => {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "btn btn-secundario btn-pequeno";
  botao.textContent = nome;
  botao.classList.toggle("ativo", valor === filtroAtual);

  botao.addEventListener("click", () => {
    filtroAtual = valor;
    filtros.querySelectorAll("button").forEach((b) => b.classList.toggle("ativo", b === botao));
    mostrar();
  });

  filtros.appendChild(botao);
});

campo("contador").before(filtros);

// ===== MENSAGEM NA TELA =====
function avisar(texto) {
  mensagem.textContent = texto;
  mensagem.hidden = false;
}

// ===== CONVERSA COM O PHP (AJAX) =====
async function chamarPHP(url, dados) {
  const token = await usuario.getIdToken(); // comprovante do login
  const opcoes = { headers: { "X-Token": token } };

  // com dados: envia por POST
  if (dados) {
    opcoes.method = "POST";
    opcoes.body = JSON.stringify(dados);
  }

  const resposta = await fetch(url, opcoes);
  if (!resposta.ok) throw new Error("Erro no servidor: " + resposta.status);
  return resposta.json();
}

// ===== LISTAR =====
// Evita que um texto digitado seja interpretado como HTML
function limpar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

async function listar() {
  try {
    chamados = await chamarPHP("php/listar.php");
    mostrar();
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível carregar os chamados.");
  }
}

// Desenha na tabela só os chamados do filtro escolhido
function mostrar() {
  const visiveis = chamados.filter((c) => filtroAtual === "todos" || c.status === filtroAtual);

  lista.innerHTML = "";
  visiveis.forEach(adicionarLinha);

  campo("contador").textContent = visiveis.length + (visiveis.length === 1 ? " chamado" : " chamados");
  campo("vazio").textContent = chamados.length
    ? "Nenhum chamado com este status."
    : "Nenhum chamado cadastrado. Use o formulário para abrir o primeiro.";
  campo("vazio").hidden = visiveis.length > 0;
}

function adicionarLinha(chamado) {
  const linha = document.createElement("tr");
  const aberto = chamado.status === "aberto"; // só assim pode editar ou excluir
  linha.innerHTML = `
    <td>${chamado.id}</td>
    <td><strong>${limpar(chamado.titulo)}</strong></td>
    <td>${limpar(chamado.categoria)}</td>
    <td>${limpar(chamado.setor)}</td>
    <td><span class="badge ${limpar(chamado.prioridade)}">${prioridades[chamado.prioridade] ?? ""}</span></td>
    <td><span class="badge select-status ${limpar(chamado.status)}">${situacoes[chamado.status] ?? ""}</span></td>
    <td>
      <button type="button" class="btn btn-secundario btn-pequeno btn-acompanhar">Acompanhar</button>
      ${aberto ? `
        <button type="button" class="btn btn-secundario btn-pequeno btn-editar">Editar</button>
        <button type="button" class="btn btn-perigo btn-pequeno btn-excluir">Excluir</button>
      ` : ""}
    </td>
  `;

  linha.querySelector(".btn-acompanhar").addEventListener("click", () => abrirComentarios(chamado, usuario));
  if (aberto) {
    linha.querySelector(".btn-editar").addEventListener("click", () => editar(chamado));
    linha.querySelector(".btn-excluir").addEventListener("click", () => excluir(chamado));
  }

  lista.appendChild(linha);
}

// ===== EDITAR: coloca o chamado no formulário =====
function editar(chamado) {
  campo("chamado-id").value = chamado.id;
  campo("titulo").value = chamado.titulo;
  campo("descricao").value = chamado.descricao;
  campo("categoria").value = chamado.categoria;
  campo("setor").value = chamado.setor;
  campo("prioridade").value = chamado.prioridade;

  campo("titulo-form").textContent = "Editar chamado nº " + chamado.id;
  campo("btn-salvar").textContent = "Salvar alterações";
  btnCancelar.hidden = false;
  mensagem.hidden = true;
  form.scrollIntoView({ behavior: "smooth" });
}

// Volta o formulário para o modo de cadastro
function sairDaEdicao() {
  if (!campo("chamado-id").value) return; // não estava editando

  form.reset();
  campo("chamado-id").value = "";
  campo("titulo-form").textContent = "Abrir novo chamado";
  campo("btn-salvar").textContent = "Abrir chamado";
  btnCancelar.hidden = true;
}

btnCancelar.addEventListener("click", sairDaEdicao);

// ===== EXCLUIR =====
async function excluir(chamado) {
  if (!confirm("Excluir o chamado nº " + chamado.id + "?")) return;

  try {
    await chamarPHP("php/excluir.php", { id: chamado.id, uid: usuario.uid });
    sairDaEdicao();
    avisar("Chamado excluído.");
    listar();
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível excluir. O atendimento pode já ter começado.");
    sairDaEdicao();
    listar(); // atualiza o status na tela
  }
}

// ===== CADASTRAR OU SALVAR EDIÇÃO =====
form.addEventListener("submit", async (e) => {
  e.preventDefault(); // não recarrega a página
  if (!usuario) return;

  const id = campo("chamado-id").value; // vazio = chamado novo

  const dados = {
    id: id,
    titulo: campo("titulo").value.trim(),
    descricao: campo("descricao").value.trim(),
    categoria: campo("categoria").value,
    setor: campo("setor").value,
    prioridade: campo("prioridade").value,
    uid: usuario.uid,
    email: usuario.email
  };

  if (!dados.titulo || !dados.descricao) {
    avisar("Preencha o título e a descrição.");
    return;
  }

  try {
    await chamarPHP("php/salvar.php", dados);
    sairDaEdicao();
    form.reset();
    avisar(id ? "Chamado atualizado!" : "Chamado aberto com sucesso!");
    listar();
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível salvar. O atendimento pode já ter começado.");
    listar(); // atualiza o status na tela
  }
});