'use client';

import { useApi } from '@/lib/useApi';
import EstadoCarregamento from '@/components/EstadoCarregamento';

function iniciais(nome) {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

export default function ListaBarbeiros() {
  const { dados, erro, aCarregar } = useApi('/barbeiros');

  return (
    <EstadoCarregamento aCarregar={aCarregar} erro={erro} vazio={dados?.length === 0}>
      <ul className="grelha grelhaBarbeiros">
        {dados?.map((barbeiro) => (
          <li key={barbeiro.id_barbeiro} className="cartao cartaoBarbeiro">
            <span className="avatar" aria-hidden="true">{iniciais(barbeiro.nome)}</span>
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
