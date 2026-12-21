import { describe, expect, it } from 'vitest';
import { bookingEnquiryLink, tourEnquiryLink, whatsappLink } from './whatsapp';

describe('whatsappLink', () => {
  it('strips formatting from the phone number and encodes the message', () => {
    expect(whatsappLink('+94 77 123 4567', 'hello world')).toBe(
      'https://wa.me/94771234567?text=hello%20world',
    );
  });

  it('returns null when no number is configured', () => {
    expect(whatsappLink(undefined, 'hi')).toBeNull();
    expect(whatsappLink('', 'hi')).toBeNull();
  });
});

describe('tourEnquiryLink', () => {
  it('names the tour and links back to the site', () => {
    const link = tourEnquiryLink('+94771234567', 'Yala Safari', 'yala-safari');
    expect(link).not.toBeNull();
    const message = decodeURIComponent(link!.split('?text=')[1]);
    expect(message).toContain('"Yala Safari"');
    expect(message).toContain('ceylongo.lk/tours/yala-safari');
  });
});

describe('bookingEnquiryLink', () => {
  it('includes the booking reference so the guide can look it up', () => {
    const link = bookingEnquiryLink('+94771234567', 'BK-1234ABCD');
    const message = decodeURIComponent(link!.split('?text=')[1]);
    expect(message).toContain('BK-1234ABCD');
    expect(message).toContain('CeylonGo');
  });
});
