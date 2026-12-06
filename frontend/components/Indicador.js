export default function Indicador({ rotulo, valor, detalhe, tom }) {
  return (
    <div className={`cartao resumoItem${tom ? ` indicador-${tom}` : ''}`}>
      <span>{rotulo}</span>
      <strong>{valor}</strong>
      {detalhe && <small>{detalhe}</small>}
    </div>
  );
}
