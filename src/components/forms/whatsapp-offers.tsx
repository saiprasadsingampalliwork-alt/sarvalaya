/**
 * The tick box for offers and festival news on WhatsApp. Never ticked for the customer: WhatsApp
 * only allows promotional messages to people who chose them.
 *
 * TODO_CONFIRM: wording is ours, not the client's.
 */
export function WhatsappOffersBox({ id, defaultChecked = false }: { id: string; defaultChecked?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <input id={id} name="whatsappOffers" type="checkbox" defaultChecked={defaultChecked} aria-describedby={`${id}-hint`} className="mt-1 size-5 shrink-0 accent-gold" />
      <span className="flex flex-col gap-1">
        <label htmlFor={id} className="cursor-pointer text-cream">
          Send me offers and festival news on WhatsApp
        </label>
        <span id={`${id}-hint`} className="text-sm text-cream/60">
          A few messages around festivals. Reply STOP at any time to stop them.
        </span>
      </span>
    </div>
  );
}
