-- Сільпо: для товарів, що продаються упаковкою на вагу/об'єм (банка, пачка, лоток: «400г», «0,75л», «1кг», «5*80г»),
-- у price_pcs була записана ціна ВСІЄЇ упаковки, а не однієї штуки (напр. «Томати чері 400г» — 294 ₴/шт).
-- Через це середня ціна магазинів і вартість штучних позицій у техкартах (томати чері, креветки, бебі-моцарела,
-- камамбер) множилися на кількість штук. В інших магазинах для таких товарів ціни за штуку немає — вартість
-- рахується за вагою (нетто × ₴/кг). Приводимо Сільпо до того ж правила.
-- Не чіпаємо: справжні штучні товари (фасування «шт», «10шт», «20шт», «8×17,5г») і ціни за штуку, перераховані
-- з упаковки (тост, тарталетка, яйце — там price_pcs ≠ pack_price), а також круасани, які продаються поштучно.
update public.product_prices pp
   set price_pcs = null
  from public.products p
 where p.id = pp.product_id
   and pp.store = 'Сільпо'
   and pp.price_pcs is not null
   and pp.price_kg is not null
   and pp.pack_price is not null and pp.price_pcs = pp.pack_price
   and pp.pack ~* '^[0-9]+([,.][0-9]+)?(\s*[*×]\s*[0-9]+([,.][0-9]+)?)?\s*(г|кг|мл|л)$'
   and p.name not in ('Круасан', 'Круасан (шт)');

-- ціна для розрахунку — за поточним магазином (з резервами), щоб зміна потрапила й у products
-- (на порожній базі, напр. при розгортанні копії до завантаження даних, перерахунок пропускається)
do $$
declare v_store text := coalesce((select value from public.app_settings where key = 'price_store'), 'METRO');
begin
  if v_store = 'Середня' or exists (select 1 from public.product_prices where store = v_store) then
    perform private.apply_price_store_core(v_store, true);
  end if;
end $$;
