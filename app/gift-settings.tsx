import type {Dispatch, SetStateAction} from 'react';
import {Plus, X} from 'lucide-react';
import type {GiftAccount, WeddingConfig} from './config';

export default function GiftSettings({draft, setDraft}: {
  draft: WeddingConfig; setDraft: Dispatch<SetStateAction<WeddingConfig>>;
}) {
  const accounts = [{holder:draft.giftHolder, iban:draft.giftIban}, ...draft.extraGiftAccounts];
  function update([primary, ...extraGiftAccounts]: GiftAccount[]) {
    setDraft({...draft, giftHolder:primary.holder, giftIban:primary.iban, extraGiftAccounts});
  }
  function edit(index:number, change: Partial<GiftAccount>) {
    update(accounts.map((account,i)=>i===index ? {...account, ...change} : account));
  }
  return <div className="admin-card gift-settings">
    <h2>Un detalle con cariño.</h2>
    <p>Al activar el regalo aparecerá «Un detalle» en la invitación. Solo se mostrarán el titular y el IBAN a quienes entren con su invitación personal.</p>
    <label className="check-row">
      <input type="checkbox" checked={draft.giftEnabled} onChange={event=>setDraft({...draft,giftEnabled:event.target.checked})}/>
      <span>Mostrar los datos bancarios a los invitados</span>
    </label>
    {accounts.map((account,index)=><fieldset className="story-editor" key={index}>
      <legend>Cuenta {index+1}</legend>
      <div className="form-grid">
        <label>Titular de la cuenta
          <input required={draft.giftEnabled} value={account.holder} maxLength={120} onChange={event=>edit(index,{holder:event.target.value})}/>
        </label>
        <label>IBAN
          <input required={draft.giftEnabled} value={account.iban} maxLength={50} autoComplete="off" spellCheck={false}
            placeholder="Añadid vuestro IBAN" onChange={event=>edit(index,{iban:event.target.value})}/>
        </label>
      </div>
      {accounts.length>1&&<button type="button" className="small-link" onClick={()=>update(accounts.filter((_,i)=>i!==index))}>
        <X size={15}/> Quitar esta cuenta
      </button>}
    </fieldset>)}
    <button type="button" className="outline-btn" onClick={()=>update([...accounts,{holder:'',iban:''}])}>
      <Plus size={16}/> Añadir otra cuenta
    </button>
  </div>;
}
