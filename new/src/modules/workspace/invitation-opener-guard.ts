/* Shared by the envelope (client) and the route layout (server); no "use client" here on purpose. */

export const invitationOpenedKey = (slug: string) => `bayramona.invitation.opened.${slug}`;

/**
 * Inline script for the route's server layout, run before hydration: a guest who already opened this
 * invitation in this tab gets the page straight away instead of the envelope flashing first.
 * (Paired with `html[data-inv-opened] .inv-opener` in globals.css.)
 */
export function invitationOpenerGuard(slug: string) {
  return `try{if(sessionStorage.getItem(${JSON.stringify(invitationOpenedKey(slug))})==="1")document.documentElement.setAttribute("data-inv-opened","")}catch(e){}`;
}
