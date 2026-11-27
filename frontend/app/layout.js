import './globals.css';
import { FornecedorIdioma } from '@/lib/i18n';
import Cabecalho from '@/components/Cabecalho';
import Rodape from '@/components/Rodape';

export const metadata = {
  title: 'BarberFlow',
  description: 'Marcações online e gestão para barbearias',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#121417',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt">
      <body>
        <FornecedorIdioma>
          <Cabecalho />
          <main>{children}</main>
          <Rodape />
        </FornecedorIdioma>
      </body>
    </html>
  );
}
