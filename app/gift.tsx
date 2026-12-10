'use client';
import {Check, Copy} from 'lucide-react';
import {useState} from 'react';
import type {WeddingConfig} from './config';

type GiftProps = {
  config: WeddingConfig;
  canSee: boolean;
  openInvite: () => void;
  notify: (message: string) => void;
};

export default function Gift({config, canSee, openInvite, notify}: GiftProps) {
  const [copied, setCopied] = useState(false);
  const configured = config.giftEnabled && Boolean(config.giftIban && config.giftHolder);
  async function copy() {
    try {
      await navigator.clipboard.writeText(config.giftIban);
      setCopied(true);
      notify('Número de cuenta copiado.');
    } catch { notify('Selecciona el número de cuenta para copiarlo.'); }
  }
  return <div className="story-gift story-chapter" data-reveal="letter">
    <img src="/assets/papel/regalo.webp" alt="" width="580" height="218" loading="lazy" decoding="async"/>
    <h2 className="story-heading">Un detalle</h2>
    <p>El mejor regalo es compartir este día contigo.</p>
    {canSee && configured ? <details className="story-gift-account"><summary>Ver la cuenta regalo</summary>
      <div className="story-account-details"><div><small>Titular</small><p>{config.giftHolder}</p></div>
        <label>Número de cuenta<input className="iban-field" readOnly value={config.giftIban.match(/.{1,4}/g)?.join(' ') || config.giftIban} onFocus={e => e.target.select()}/></label>
        <button className="story-action" aria-live="polite" onClick={copy}>
          {copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Cuenta copiada' : 'Copiar número de cuenta'}
        </button>
      </div>
    </details> : config.giftEnabled && !canSee ? <button className="story-next" onClick={openInvite}>Ver los datos con mi invitación</button> : null}
  </div>;
}
