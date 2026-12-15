'use client';

import { useBarbeariaPublica } from '@/lib/barbearia-publica';
import { useApi } from '@/lib/useApi';
import EstadoCarregamento from '@/components/EstadoCarregamento';
import FotoBarbeiro from '@/components/FotoBarbeiro';

export default function ListaBarbeiros() {
  const { caminho } = useBarbeariaPublica();
  const { dados, erro, aCarregar } = useApi(caminho('/barbeiros'));

  return (
    <EstadoCarregamento aCarregar={aCarregar} erro={erro} vazio={dados?.length === 0}>
      <ul className="grelha grelhaBarbeiros">
        {dados?.map((barbeiro) => (
          <li key={barbeiro.id_barbeiro} className="cartao cartaoBarbeiro">
            <FotoBarbeiro key={barbeiro.foto} foto={barbeiro.foto} nome={barbeiro.nome} />
            <div>
              <h3>{barbeiro.nome}</h3>
              <p>{barbeiro.especialidade}</p>
            </div>
          </li>
        ))}
      </ul>
    </EstadoCarregamento>
  );
}
