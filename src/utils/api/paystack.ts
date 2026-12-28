/* Paystack amounts are in pesewas */
export const toPesewas = (cedis: number) => Math.round(cedis * 100);
