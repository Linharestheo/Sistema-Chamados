// js/comentarios.js
// Comentários de cada chamado, guardados no Firestore (direto pelo JavaScript)
import { db } from "./firebase.js";
import {
  collection, addDoc, query, orderBy, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const janela = document.getElementById("janela-comentarios");
const lista = document.getElementById("lista-comentarios");
const form = document.getElementById("form-comentario");
const texto = document.getElementById("texto-comentario");
const aviso = document.getElementById("aviso-comentario");

let comentariosRef = null; // onde ficam os comentários do chamado aberto
let autor = "";
let fechado = false; // chamado fechado não recebe comentários
let pararDeOuvir = null;

function avisar(mensagem) {
  aviso.textContent = mensagem;
}

// Chamada pelo painel.js ao clicar em "Acompanhar"
export function abrirComentarios(chamado, usuario) {
  // Caminho: usuarios / (uid) / chamados / (id do SQLite) / comentarios
  comentariosRef = collection(db, "usuarios", chamado.usuario_uid, "chamados", String(chamado.id), "comentarios");
  autor = usuario.email;

  document.getElementById("titulo-comentarios").textContent = "Chamado nº " + chamado.id + ": " + chamado.titulo;
  document.getElementById("descricao-comentarios").textContent = chamado.descricao;
  lista.innerHTML = "";
  form.reset();

  // Bloqueia o campo e o botão se o chamado estiver fechado
  fechado = chamado.status === "fechado";
  texto.disabled = fechado;
  texto.placeholder = fechado ? "Chamado fechado: não é possível comentar." : "";
  form.querySelector('button[type="submit"]').disabled = fechado;

  avisar("Carregando...");
  janela.hidden = false;

  // LER: onSnapshot atualiza a lista sozinho quando há um comentário novo
  if (pararDeOuvir) pararDeOuvir();
  pararDeOuvir = onSnapshot(
    query(comentariosRef, orderBy("criadoEm")),
    (resultado) => {
      lista.innerHTML = "";
      resultado.forEach((documento) => {
        const dados = documento.data({ serverTimestamps: "estimate" });
        const item = document.createElement("li");
        const cabecalho = document.createElement("small");
        const data = dados.criadoEm.toDate().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
        cabecalho.textContent = dados.autor + " • " + data;
        const mensagem = document.createElement("p");
        mensagem.textContent = dados.texto;
        item.append(cabecalho, mensagem);
        lista.appendChild(item);
      });
      avisar(lista.children.length ? "" : "Nenhum comentário ainda.");
    },
    (erro) => {
      console.error(erro);
      avisar("Não foi possível carregar os comentários.");
    }
  );
}

// GRAVAR um comentário
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const comentario = texto.value.trim();
  if (!comentario || fechado) return;
  form.reset();

  try {
    await addDoc(comentariosRef, { texto: comentario, autor: autor, criadoEm: serverTimestamp() });
  } catch (erro) {
    console.error(erro);
    texto.value = comentario;
    avisar("Não foi possível enviar o comentário.");
  }
});

document.getElementById("btn-fechar").addEventListener("click", () => {
  janela.hidden = true;
  if (pararDeOuvir) pararDeOuvir();
  pararDeOuvir = null;
});