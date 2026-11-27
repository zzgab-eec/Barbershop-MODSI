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
