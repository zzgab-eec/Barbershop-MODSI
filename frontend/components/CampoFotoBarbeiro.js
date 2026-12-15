'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useGestao } from '@/lib/gestao';
import { useT } from '@/lib/i18n';
import FotoBarbeiro from './FotoBarbeiro';
export default function CampoFotoBarbeiro({ foto, onMudar, onOcupado, tipo = 'barbeiros' }) {
  const t = useT(); const { caminho } = useGestao();
  const [erro, setErro] = useState('');
  async function carregar(e) {
    const ficheiro = e.target.files?.[0]; if (!ficheiro) return;
    setErro(''); onOcupado(true);
    try {
      if (!['image/jpeg','image/png','image/webp'].includes(ficheiro.type) || ficheiro.size > 1048576) throw new Error();
      const imagem = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(ficheiro);});
      const dados = await api(caminho(`/gestao/${tipo}/foto`),{metodo:'POST',corpo:{imagem}});
      onMudar(dados.foto);
    } catch { setErro(t('erro.foto_invalida')); } finally { onOcupado(false); e.target.value=''; }
  }
  return <div className="campo"><label><span>{t(`gestao.${tipo}.foto`)}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={carregar}/></label><small>{t(`gestao.${tipo}.fotoAjuda`)}</small>{foto && <><FotoBarbeiro key={foto} foto={foto} nome=""/><button type="button" className="botao botaoSecundario botaoPequeno" onClick={()=>onMudar(null)}>{t(`gestao.${tipo}.removerFoto`)}</button></>}{erro && <p role="alert" className="mensagemErro">{erro}</p>}</div>;
}
