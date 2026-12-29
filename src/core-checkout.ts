export function checkCashLink(displayed: number | undefined, stored: number | undefined, authenticated: boolean) {
  if (displayed !== stored) throw Error('La caja cambió. Actualizá antes de cobrar.');
  if (stored != null && !authenticated) throw Error('Recuperá la sesión Core antes de cobrar. No se registró una venta demo.');
}

export type Pricing = {price: number; tiers?: unknown; customerPrices?: unknown; listPrices?: unknown; promotions?: unknown};

// The engine replaces nested objects. Restore pricing only, never stock or cost.
export async function commitCoreDraft(
  draft: {products: (Pricing & {id: number})[]},
  pricing: Map<number, Pricing>,
  total: number,
  prepare: () => {total: number; coreSaleId?: number; coreSaleNumber?: string},
  capture: () => Promise<{sale_id: number; sale_number: string; status: string; total_amount: number}>,
) {
  const sale = prepare();
  if (sale.total !== total) throw Error('El total local difiere de Core. Actualizá el carrito.');
  for (const product of draft.products) {
    const original = pricing.get(product.id);
    if (original) Object.assign(product, original);
  }
  const result = await capture();
  if (result.status !== 'completed' || result.total_amount !== total || !Number.isSafeInteger(result.sale_id) || result.sale_id <= 0 || !result.sale_number) {
    throw Error('Respuesta de Core no confirmada. Verificá la venta antes de repetirla.');
  }
  sale.coreSaleId = result.sale_id;
  sale.coreSaleNumber = result.sale_number;
  return sale;
}
