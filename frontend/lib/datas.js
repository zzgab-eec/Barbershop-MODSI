export function hojeISO() {
  const agora = new Date();
  return paraISO(agora);
}

export function paraISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function somarDias(iso, dias) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return paraISO(new Date(ano, mes - 1, dia + dias));
}

export function formatarDiaLongo(iso, idioma) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const texto = new Intl.DateTimeFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(ano, mes - 1, dia));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function localeDe(idioma) {
  return idioma === 'en' ? 'en-GB' : 'pt-PT';
}

function dataLocal(iso) {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

export function partesDia(iso, idioma) {
  const data = dataLocal(iso);
  const locale = localeDe(idioma);
  return {
    semana: new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(data).slice(0, 3),
    dia: data.getDate(),
    mes: new Intl.DateTimeFormat(locale, { month: 'long' }).format(data).slice(0, 3),
  };
}

export function formatarData(iso, idioma) {
  return new Intl.DateTimeFormat(localeDe(idioma), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dataLocal(iso));
}

export function formatarDataHora(texto, idioma) {
  return `${formatarData(texto, idioma)} · ${texto.slice(11, 16)}`;
}

export function formatarDataCurta(texto, idioma) {
  const data = new Intl.DateTimeFormat(localeDe(idioma), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dataLocal(texto));
  return `${data} ${texto.slice(11, 16)}`;
}

export function agoraISO() {
  const agora = new Date();
  return `${paraISO(agora)} ${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
}
