import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './style.css';

// Only render a direct Kiwify checkout button when a real HTTPS URL is configured at build time.
// Never simulate or fake checkout actions.
const DEFAULT_KIWIFY_CHECKOUT_URL = 'https://pay.kiwify.com.br/Ebt41AG';
const rawCheckout = (import.meta.env.VITE_KIWIFY_CHECKOUT_URL || DEFAULT_KIWIFY_CHECKOUT_URL).trim();
if (rawCheckout) {
  try {
    const parsed = new URL(rawCheckout);
    if (parsed.protocol === 'https:') {
      const slot = document.getElementById('cta-actions');
      if (slot) {
        slot.innerHTML = '';
        const buy = document.createElement('a');
        buy.className = 'lp-btn lp-btn--primary';
        buy.href = parsed.toString();
        buy.rel = 'noopener noreferrer';
        buy.textContent = 'Assinar acesso anual · R$ 24,90';

        const member = document.createElement('a');
        member.className = 'lp-btn lp-btn--ghost';
        member.href = 'https://myfitpenpal.satortenet.com/';
        member.textContent = 'Já sou assinante · Entrar';

        const note = document.createElement('p');
        note.className = 'lp-availability-note';
        note.textContent = 'Pagamento processado pela Kiwify · Garantia legal de 7 dias.';

        slot.append(buy, member, note);
      }
    }
  } catch {
    // Keep honest pre-launch CTA if URL is malformed
  }
}
