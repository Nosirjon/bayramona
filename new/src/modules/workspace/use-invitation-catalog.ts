"use client";

import { useEffect, useState } from "react";
import { applyInvitationTemplateSettings, invitationTemplates, type InvitationTemplate } from "@/modules/workspace/invitation-templates";
import { loadInvitationTemplateSettings } from "@/modules/workspace/invitations.api";

/**
 * The style catalogue as arranged in the admin. Starts with the built-in list so the page renders
 * at once, then applies the admin's order, names, occasions and hidden styles once they arrive.
 */
export function useInvitationCatalog(): InvitationTemplate[] {
  const [catalog, setCatalog] = useState<InvitationTemplate[]>(invitationTemplates);
  useEffect(() => {
    let cancelled = false;
    loadInvitationTemplateSettings().then((settings) => {
      if (!cancelled && settings) setCatalog(applyInvitationTemplateSettings(settings));
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return catalog;
}
