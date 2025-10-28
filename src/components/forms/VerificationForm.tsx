import { useState, FormEvent, useEffect, useRef } from 'react';
import { supabase, setUserContext } from '../../lib/supabase';

const VERIFICATION_URL = 'https://n8n.3dsmilesolutions.ai/webhook/verify-code';
const FORM_WEBHOOK_URL = 'https://n8n.3dsmilesolutions.ai/webhook/form-submit';

interface VerificationFormProps {
  email: string;
  name: string;
  onComplete: (contactId: string) => void;
}

export const VerificationForm = ({ email, name, onComplete }: VerificationFormProps) => {
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (countdown === 0) {
      setResendCooldown(false);
      setCountdown(60);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown, countdown]);

  const handleCodeChange = (value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    setCode(numericValue);

    if (numericValue.length === 6) {
      setTimeout(() => handleSubmit(new Event('submit') as any, numericValue), 100);
    }
  };

  const handleSubmit = async (e: FormEvent, codeOverride?: string) => {
    e.preventDefault();
    const finalCode = codeOverride || code;
    
    if (finalCode.length !== 6) {
      setError('Please enter a 6-digit code');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(VERIFICATION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: finalCode })
      });

      const data = await response.json();

      if (!data.success) {
        setError(data.message || 'Invalid verification code');
        setCode('');
        inputRef.current?.focus();
        setIsLoading(false);
        return;
      }

      console.log('✅ Verification successful, contact_id:', data.contact_id);
      localStorage.setItem('ghl_contact_id', data.contact_id);
      localStorage.setItem('user_name', data.user_name);
      localStorage.setItem('user_email', email);
      localStorage.setItem('email_verified', 'true');
      localStorage.setItem('verification_timestamp', Date.now().toString());

      const tempUserData = sessionStorage.getItem('temp_user_data');
      if (tempUserData) {
        try {
          const userData = JSON.parse(tempUserData);
          await setUserContext(data.contact_id, email);
          
          await supabase.from('user_profiles').upsert({
            contact_id: data.contact_id,
            email: userData.email || email,
            first_name: userData.name?.split(' ')[0] || '',
            last_name: userData.name?.split(' ').slice(1).join(' ') || '',
            phone: userData.phone || '',
            zip_code: userData.zipCode || '',
            gender: userData.gender || '',
            age: userData.age ? parseInt(userData.age) : null,
            marketing_consent: userData.marketingConsent || false,
            updated_at: new Date().toISOString()
          }, { onConflict: 'contact_id' });

          sessionStorage.removeItem('temp_user_data');
        } catch (error) {
          console.error('Error saving profile:', error);
        }
      }

      onComplete(data.contact_id);
    } catch (error) {
      console.error('Verification error:', error);
      setError('Verification failed. Please try again.');
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown) return;

    setResendCooldown(true);
    setCountdown(60);

    try {
      await fetch(FORM_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name,
          email: email,
          existing_user: true
        })
      });
    } catch (error) {
      console.error('Resend error:', error);
      setResendCooldown(false);
    }
  };

  return (
    <>
      <div className="mb-5 text-center">
        <h3 className="text-[#112359] text-base font-semibold mb-2">Check Your Email 📧</h3>
        <p className="text-slate-500 text-[13px] leading-tight m-0">
          We sent a 6-digit code to <strong>{email}</strong>
        </p>
        <p className="text-slate-500 text-sm mt-1.5 text-center">Enter the code to continue</p>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-5">
          <div className="text-lg shrink-0">⚠️</div>
          <div className="text-red-600 text-sm font-medium">{error}</div>
        </div>
      )}

      <form onSubmit={(e) => handleSubmit(e)} className="flex flex-col gap-5 items-center w-full">
        <div className="w-full max-w-[320px]">
          <label htmlFor="verificationCode" className="block text-[#112359] text-[13px] font-medium mb-1">
            Verification Code
          </label>
          <input
            ref={inputRef}
            type="text"
            id="verificationCode"
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            required
            placeholder="000000"
            maxLength={6}
            pattern="[0-9]{6}"
            autoComplete="one-time-code"
            className="w-full max-w-[320px] text-center text-[28px] font-bold tracking-[12px] px-[25px] py-5 border-2 border-slate-200 rounded-xl transition-all bg-white text-[#112359] focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)] placeholder:text-slate-300 placeholder:font-normal placeholder:tracking-[8px]"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || code.length !== 6}
          className="w-full max-w-[320px] px-5 py-3 bg-gradient-to-br from-emerald-400 to-emerald-600 text-[#112359] border-none rounded-lg text-base font-semibold cursor-pointer transition-all hover:translate-y-[-2px] hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Verifying...' : 'Verify Code'}
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown}
          className="bg-transparent text-slate-600 border-2 border-slate-200 px-5 py-3 rounded-lg text-sm cursor-pointer transition-all w-full max-w-[320px] hover:border-slate-300 hover:text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {resendCooldown ? `Resend Code (${countdown}s)` : 'Resend Code'}
        </button>
      </form>

      {isLoading && (
        <div className="flex flex-col items-center gap-4 py-7 text-center mt-4">
          <div className="w-10 h-10 border-[3px] border-slate-200 border-t-emerald-400 rounded-full animate-spin" />
          <p className="text-slate-500">Verifying code...</p>
        </div>
      )}
    </>
  );
};
