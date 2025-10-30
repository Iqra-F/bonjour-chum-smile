import { useState, FormEvent } from 'react';
import { checkEmailExists } from '../../lib/supabase';

const LOGO_URL = 'https://cdn.jsdelivr.net/gh/3dsmilesolutions/omnidentai-chat-widget@main/assets/OmniDent%20AI%20Logo.svg';
const FORM_WEBHOOK_URL = 'https://n8n.3dsmilesolutions.ai/webhook/form-submit';

interface EmailCheckFormProps {
  onExistingUser: (email: string, name: string, contactId: string) => void;
  onNewUser: (email: string) => void;
}

export const EmailCheckForm = ({ onExistingUser, onNewUser }: EmailCheckFormProps) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    // ✅ CRITICAL FIX: Clear any stale registration data before starting new flow
    sessionStorage.removeItem('temp_user_data');

    setIsLoading(true);

    try {
      const result = await checkEmailExists(trimmedEmail);

      if (result.exists && result.contactId) {
        sessionStorage.setItem('temp_email', trimmedEmail);
        sessionStorage.setItem('temp_user_name', result.fullName || 'User');
        sessionStorage.setItem('temp_contact_id', result.contactId);

        await fetch(FORM_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: trimmedEmail,
            name: result.fullName,
            contact_id: result.contactId,
            existing_user: true
          })
        });

        onExistingUser(trimmedEmail, result.fullName || 'User', result.contactId);
      } else {
        sessionStorage.setItem('temp_email', trimmedEmail);
        onNewUser(trimmedEmail);
      }
    } catch (error) {
      console.error('Error checking email:', error);
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="text-center mb-4">
        <img src={LOGO_URL} alt="Company Logo" className="h-10 w-auto max-w-[160px] object-contain mx-auto" />
      </div>

      <div className="mb-5 text-center">
        <h3 className="text-[#112359] text-base font-semibold mb-2">Welcome! 👋</h3>
        <p className="text-slate-500 text-[13px] leading-tight m-0">Enter your email to get started</p>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-5 animate-errorSlideIn">
          <div className="text-lg shrink-0">⚠️</div>
          <div className="text-red-600 text-sm font-medium leading-tight">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-0 items-stretch">
        <div className="mb-3">
          <label htmlFor="userEmailCheck" className="block text-[#112359] text-[13px] font-medium mb-1">
            Email Address *
          </label>
          <input
            type="email"
            id="userEmailCheck"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="Enter your email"
            autoComplete="email"
            className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] transition-all bg-white min-h-[40px] focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full px-4 py-3 bg-gradient-to-br from-emerald-400 to-emerald-600 text-[#112359] border-none rounded-md text-[15px] font-semibold cursor-pointer transition-all mt-1.5 mb-1.5 min-h-[44px] hover:translate-y-[-2px] hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
        >
          {isLoading ? 'Checking...' : 'Continue'}
        </button>
      </form>

      {isLoading && (
        <div className="flex flex-col items-center gap-4 text-slate-500 mt-4">
          <div className="w-10 h-10 border-[3px] border-slate-200 border-t-emerald-400 rounded-full animate-spin" />
          <p>Checking your email...</p>
        </div>
      )}
    </>
  );
};
