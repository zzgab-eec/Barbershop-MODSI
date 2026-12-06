const POR_PAGINA = 20;

function lerPagina(valor) {
  const pagina = Number(valor);
  return Number.isInteger(pagina) && pagina >= 1 && pagina <= 10000 ? pagina : 1;
}

function resposta(linhas, total, pagina) {
  return {
    linhas,
    total,
    pagina,
    por_pagina: POR_PAGINA,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
  };
}

module.exports = { POR_PAGINA, lerPagina, resposta };
