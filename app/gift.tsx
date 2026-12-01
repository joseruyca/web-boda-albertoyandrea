'use client';
import {Check, Copy} from 'lucide-react';
import {useState} from 'react';
import type {WeddingConfig} from './config';
import InkArt from './ink-art';
import styles from './folio.module.css';

type GiftProps = {
  config: WeddingConfig;
  canSee: boolean;
  openInvite: () => void;
  notify: (message: string) => void;
  onBack: () => void;
};

export default function Gift({config, canSee, openInvite, notify, onBack}: GiftProps) {
  const [copied, setCopied] = useState(false);
  const configured = config.giftEnabled && Boolean(config.giftIban && config.giftHolder);
  async function copy() {
    try {
      await navigator.clipboard.writeText(config.giftIban);
      setCopied(true);
      notify('Número de cuenta copiado.');
    } catch {
      notify('Selecciona el número de cuenta para copiarlo.');
    }
  }

  return <section className={styles.chapter} aria-labelledby="gift-heading">
    <article className={styles.giftNote}>
      <div className={styles.giftMargin}><InkArt kind="flax" className={styles.giftFlower} eager/></div>
      <div className={styles.giftText}>
        <p className={styles.overline}>Un detalle</p>
        <h1 id="gift-heading">El mejor regalo,<br/><em>verte aquí.</em></h1>
        <p>{configured ? 'Si te apetece tener un detalle con nosotros, puedes hacerlo en esta cuenta.' : 'Gracias por compartir este día con nosotros.'}</p>
        {canSee && configured ? <div className={styles.account}>
          <div><small>Titular</small><p>{config.giftHolder}</p></div>
          <label>Número de cuenta<input className="iban-field" readOnly value={config.giftIban.match(/.{1,4}/g)?.join(' ') || config.giftIban} onFocus={e => e.target.select()}/></label>
          <button className={styles.primary} aria-live="polite" onClick={copy}>
            {copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Cuenta copiada' : 'Copiar número de cuenta'}
          </button>
        </div> : !canSee && config.giftEnabled ? <button className={styles.textLink} onClick={openInvite}>Ver los datos con mi invitación</button> : canSee && <p className={styles.pendingAccount}>Compartiremos aquí los datos de la cuenta.</p>}
        <p className={styles.signature}>{config.names.replace('+', '&')}</p>
      </div>
    </article>
    <footer className={styles.paperFoot}><button className={styles.textLink} onClick={onBack}>Volver a la invitación</button></footer>
  </section>;
}
