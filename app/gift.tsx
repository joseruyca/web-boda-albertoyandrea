'use client';
import {ArrowRight, Check, Copy} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {normalizeIban, type GiftAccount, type WeddingConfig} from './config';
import {ChapterLink, type Chapter} from './story-chapters';

type GiftProps = {
  config: WeddingConfig;
  canSee: boolean;
  openInvite: () => void;
  notify: (message: string) => void;
};

export function Keepsakes({onGo, hasGift}: {hasGift: boolean; onGo: (id: Chapter) => void}) {
  return <div className="story-keepsakes story-chapter">
    {hasGift && <article data-reveal="keepsake">
      <img src="/assets/papel/regalo.webp" alt="" width="328" height="328" loading="lazy"/>
      <h2 className="story-heading">Un detalle</h2>
      <p>El mejor regalo es compartir este día contigo.</p>
      <ChapterLink className="story-action story-action-light" id="gift" onGo={onGo}>
        Ver datos del regalo <ArrowRight size={15}/>
      </ChapterLink>
    </article>}
    <article data-reveal="keepsake">
      <img src="/assets/papel/camara.webp" alt="" width="328" height="328" loading="lazy"/>
      <h2 className="story-heading">El álbum</h2>
      <p>Nos encantará ver la boda a través de tus fotos y vídeos.</p>
      <ChapterLink className={hasGift ? 'story-action story-action-light' : 'story-action'} id="gallery" onGo={onGo}>
        Abrir el álbum <ArrowRight size={15}/>
      </ChapterLink>
    </article>
  </div>;
}

function BankAccount({account, copied, onCopy, notify}: {
  account: GiftAccount; copied: boolean; onCopy: () => void; notify: GiftProps['notify'];
}) {
  const field = useRef<HTMLSpanElement>(null);
  const iban = normalizeIban(account.iban);
  async function copy() {
    try {
      await navigator.clipboard.writeText(iban);
      onCopy();
    } catch {
      if(field.current){
        const range=document.createRange();
        range.selectNodeContents(field.current);
        const selection=window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      notify('Copia el IBAN seleccionado desde el menú de tu dispositivo.');
    }
  }
  return <article className="story-account-details">
    <h2><span>Titular de la cuenta</span>{account.holder}</h2>
    <p className="story-bank-number"><span>IBAN</span>
      <span ref={field}>{iban.match(/.{1,4}/g)?.join(' ')}</span>
    </p>
    <button className="story-action" aria-live="polite" onClick={copy}>
      {copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'IBAN copiado' : 'Copiar IBAN'}
    </button>
  </article>;
}

export default function Gift({config, canSee, openInvite, notify}: GiftProps) {
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!copied) return;
    const timeout=setTimeout(()=>setCopied(''),3200);
    return ()=>clearTimeout(timeout);
  },[copied]);
  const accounts = canSee && config.giftEnabled
    ? [{holder:config.giftHolder, iban:config.giftIban}, ...config.extraGiftAccounts].filter(a=>a.iban && a.holder)
    : [];
  return <div className="story-gift story-chapter" data-reveal="letter">
    <img src="/assets/papel/regalo.webp" alt="" width="328" height="328" decoding="async"/>
    <h1 className="story-heading">Un detalle</h1>
    <p>Nos hace mucha ilusión celebrar este día contigo.</p>
    {accounts.length ? <>
      <p>{accounts.length===1 ? 'Si quieres hacernos un regalo, puedes hacerlo en esta cuenta.' : 'Si quieres hacernos un regalo, elige la cuenta que prefieras.'}</p>
      <div className="story-accounts">
        {accounts.map(account=><BankAccount key={account.iban} account={account} copied={copied===account.iban}
          onCopy={()=>setCopied(account.iban)} notify={notify}/>)}
      </div>
    </> : !canSee && config.giftEnabled ? <>
      <p>Abre tu invitación personal para consultar los datos bancarios.</p>
      <button className="story-action" onClick={openInvite}>Encontrar mi invitación <ArrowRight size={16}/></button>
    </> : <p>Publicaremos aquí los datos del regalo cuando estén disponibles.</p>}
    <p className="story-signature">{config.names.replace('+','&')}</p>
  </div>;
}
