import './globals.css';
import { cookies } from 'next/headers';
import { FornecedorIdioma } from '@/lib/i18n';
import { FornecedorSessao } from '@/lib/sessao';
import { FornecedorBarbeariaPublica } from '@/lib/barbearia-publica';
import Cabecalho from '@/components/Cabecalho';
import Rodape from '@/components/Rodape';

export const metadata = {
  title: 'BarberFlow',
  description: 'Marcações online e gestão para barbearias',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0c0c',
};

export default async function RootLayout({ children }) {
  const guardado = (await cookies()).get('lang')?.value;
  const idioma = guardado === 'en' ? 'en' : 'pt';

  return (
    <html lang={idioma}>
      <body>
        <FornecedorIdioma idiomaInicial={idioma}>
          <FornecedorSessao>
            <FornecedorBarbeariaPublica>
            <Cabecalho />
            <main>{children}</main>
            <Rodape />
            </FornecedorBarbeariaPublica>
          </FornecedorSessao>
        </FornecedorIdioma>
      </body>
    </html>
  );
}
