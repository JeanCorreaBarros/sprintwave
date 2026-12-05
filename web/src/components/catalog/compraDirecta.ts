// "Comprar ahora": deja una marca para que la bolsa lleve al cliente a sus datos y resalte el botón de WhatsApp
let pendiente = false;
export const marcarCompraDirecta = () => { pendiente = true; };
export const tomarCompraDirecta = () => { const v = pendiente; pendiente = false; return v; };
