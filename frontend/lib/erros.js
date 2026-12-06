export function mensagemErro(t, erro) {
  const codigo = erro?.codigo || 'erro_rede';
  const dados = erro?.dados || {};
  if (codigo === 'demasiadas_tentativas' && dados.tentar_daqui_a) {
    return t('erro.demasiadas_tentativas_tempo', { n: Math.max(1, Math.ceil(dados.tentar_daqui_a / 60)) });
  }
  const chave = `erro.${codigo}`;
  const comDetalhe = `${chave}_detalhe`;
  if (Object.keys(dados).some((k) => k !== 'erro')) {
    const texto = t(comDetalhe, dados);
    if (texto !== comDetalhe) return texto;
  }
  const texto = t(chave);
  return texto === chave ? t('erro.generico') : texto;
}

export const ERROS_DE_ESTADO_ANTIGO = ['fora_do_prazo', 'marcacao_ja_fechada', 'marcacao_inexistente'];
