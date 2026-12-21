/**
 * WhatsApp deep links. The number comes from the public site configuration
 * (WHATSAPP_NUMBER on the API) so the guide can change it without a redeploy.
 */

function digitsOnly(number: string): string {
  return (number ?? '').replace(/[^0-9]/g, '');
}

export function whatsappLink(number: string | undefined, message: string): string | null {
  const digits = digitsOnly(number ?? '');
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Prefilled enquiry about a specific tour. */
export function tourEnquiryLink(
  number: string | undefined,
  tourTitle: string,
  tourSlug: string,
): string | null {
  const message = `Hi! I'm interested in the "${tourTitle}" tour (touristpay.lk/tours/${tourSlug}). Could you share availability and details?`;
  return whatsappLink(number, message);
}

/** Prefilled enquiry that already includes a booking reference. */
export function bookingEnquiryLink(
  number: string | undefined,
  bookingReference: string,
): string | null {
  const message = `Hi! I have a booking ${bookingReference} on TouristPay and would like to ask a question.`;
  return whatsappLink(number, message);
}
