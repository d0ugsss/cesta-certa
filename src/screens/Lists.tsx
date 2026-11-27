import { useState } from 'react';
import { actions, useAppState } from '../state/store';
import { Icon, useProducts } from '../ui';
import type { BrandRule } from '../core/types';

const BRAND: Record<BrandRule, string> = {
  qualquer: 'qualquer marca',
  preferida: 'marca preferida',
  'so-esta': 'só esta marca',
};

export function Lists() {
  const st = useAppState();
  const list = st.lists.find((l) => l.id === st.activeListId) ?? st.lists[0];
  const [text, setText] = useState('');
  const products = useProducts();
  const checked = list.items.filter((i) => i.checked).length;

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Listas</h1>
      </header>

      <div className="seg" role="tablist" aria-label="Escolher lista">
        {st.lists.map((l) => (
          <button
            key={l.id}
            type="button"
            role="tab"
            aria-selected={l.id === list.id}
            aria-pressed={l.id === list.id}
            onClick={() => actions.setActiveList(l.id)}
          >
            {l.name}
          </button>
        ))}
      </div>

      <form
        className="add"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          actions.addFromText(list.id, text, products);
          setText('');
        }}
      >
        <label htmlFor="add-item" className="sr-only">
          Adicionar itens
        </label>
        <input
          id="add-item"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ex.: 2 arroz, leite x12, café"
          autoComplete="off"
        />
        <button type="submit" className="btn primary">
          <Icon name="plus" /> Adicionar
        </button>
      </form>

      {list.items.length === 0 ? (
        <section className="card empty">
          <b>Lista vazia</b>
          <p className="sub">Digite os itens acima, separados por vírgula. Ex.: “pão, leite, banana”.</p>
        </section>
      ) : (
        <section className="card list">
          {list.items.map((item) => (
            <div className={`row${item.checked ? ' done' : ''}`} key={item.id}>
              <button
                type="button"
                className="cb"
                role="checkbox"
                aria-checked={!!item.checked}
                aria-label={`Marcar ${item.name}`}
                onClick={() => actions.toggle(list.id, item.id)}
              >
                <Icon name="check" />
              </button>
              <div className="grow">
                <b>{item.name}</b>
                {item.productIds.length === 0 ? (
                  <small className="warn-text">produto ainda não ligado</small>
                ) : (
                  <small>{BRAND[item.brandRule]}</small>
                )}
              </div>
              <div className="stepper" aria-label={`Quantidade de ${item.name}`}>
                <button type="button" aria-label="Diminuir" onClick={() => actions.setQty(list.id, item.id, item.qty - 1)}>
                  <Icon name="minus" />
                </button>
                <span className="qty">{item.qty}</span>
                <button type="button" aria-label="Aumentar" onClick={() => actions.setQty(list.id, item.id, item.qty + 1)}>
                  <Icon name="plus" />
                </button>
              </div>
              <button type="button" className="icon-btn" aria-label={`Tirar ${item.name}`} onClick={() => actions.remove(list.id, item.id)}>
                <Icon name="x" />
              </button>
            </div>
          ))}
        </section>
      )}

      <div className="actions">
        <a className="btn primary" href="#comparar">
          <Icon name="scale" /> Comparar nos mercados
        </a>
        {checked > 0 && (
          <button type="button" className="btn" onClick={() => actions.uncheckAll(list.id)}>
            Desmarcar {checked}
          </button>
        )}
      </div>
    </div>
  );
}
