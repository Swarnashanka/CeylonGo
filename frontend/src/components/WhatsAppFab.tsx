import { MessageCircle } from 'lucide-react';
import api from '../lib/api';
import { whatsappLink } from '../lib/whatsapp';
import { useEffect, useState } from 'react';
import type { SiteConfig } from '../lib/types';

/**
 * Floating WhatsApp button available on every page. The number is read from
 * the public site configuration so it can be changed without redeploying.
 */
export function WhatsAppFab() {
  const [number, setNumber] = useState<string | undefined>(
    () => import.meta.env.VITE_WHATSAPP_NUMBER,
  );

  useEffect(() => {
    api
      .get<SiteConfig>('/site/config')
      .then(({ data }) => setNumber(data.whatsappNumber))
      .catch(() => {
        /* keep the env fallback */
      });
  }, []);

  const href = whatsappLink(
    number,
    'Hello Kandy Lanka! I would like to ask about a tour in Sri Lanka.',
  );

  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-soft transition hover:scale-105 hover:bg-[#1eb955] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40"
      aria-label="Chat with us on WhatsApp"
      title="Chat on WhatsApp"
    >
      <MessageCircle className="h-7 w-7" aria-hidden />
    </a>
  );
}
