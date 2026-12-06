export function formatoPreco(idioma) {
  return new Intl.NumberFormat(idioma === 'en' ? 'en-GB' : 'pt-PT', {
    style: 'currency',
    currency: 'EUR',
  });
}
