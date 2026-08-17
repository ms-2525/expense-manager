/**
 * Where New-transaction Save should land.
 *
 * Copy is opened from the source detail. A plain goBack() would show that
 * source again — not the row just created. Other New paths (blank, SMS,
 * catch-up) still pop back to the screen that opened the form.
 */

export function hrefAfterNewTransactionSave(input: {
  isCopy: boolean;
  createdTransactionId: string | null | undefined;
}): string | null {
  if (!input.isCopy) return null;
  const id = input.createdTransactionId?.trim();
  if (!id) return null;
  return `/transactions/${id}`;
}
