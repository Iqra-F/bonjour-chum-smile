import { useState, FormEvent } from 'react';

const LOGO_URL = 'https://cdn.jsdelivr.net/gh/3dsmilesolutions/omnidentai-chat-widget@main/assets/OmniDent%20AI%20Logo.svg';
const FORM_WEBHOOK_URL = 'https://n8n.3dsmilesolutions.ai/webhook/form-submit';

interface RegistrationFormProps {
  email: string;
  onSuccess: (email: string, name: string) => void;
}

export const RegistrationForm = ({ email, onSuccess }: RegistrationFormProps) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    zipCode: '',
    gender: '',
    age: '',
    marketingConsent: false
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.marketingConsent) {
      setError('You must consent to continue');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(FORM_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: email,
          phone: formData.phone,
          zipCode: formData.zipCode,
          gender: formData.gender,
          age: parseInt(formData.age),
          marketingConsent: formData.marketingConsent,
          source: 'chat_widget',
          temp_session_id: sessionStorage.getItem('chat-session-id'),
          timestamp: new Date().toISOString(),
          existing_user: false
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || 'Registration failed');
        setIsLoading(false);
        return;
      }

      sessionStorage.setItem('temp_user_data', JSON.stringify(formData));
      onSuccess(email, formData.name);
    } catch (error) {
      console.error('Registration error:', error);
      setError('Network error. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="text-center mb-3 mt-1">
        <img src={LOGO_URL} alt="Company Logo" className="h-10 w-auto max-w-[160px] object-contain mx-auto" />
      </div>

      <div className="mb-4 text-center">
        <h3 className="text-[#112359] text-base font-semibold mb-2 mt-2">Complete Your Profile</h3>
        <p className="text-slate-500 text-[13px] leading-tight m-0">Tell us a bit more about yourself</p>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-5">
          <div className="text-lg shrink-0">⚠️</div>
          <div className="text-red-600 text-sm font-medium">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-0">
        <div className="flex gap-5 mb-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[#112359] text-[13px] font-medium mb-1">Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="Enter your full name"
              className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] transition-all bg-white min-h-[40px] focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[#112359] text-[13px] font-medium mb-1">Email Address *</label>
            <input
              type="email"
              value={email}
              readOnly
              className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] bg-slate-100 cursor-not-allowed min-h-[40px]"
            />
          </div>
        </div>

        <div className="flex gap-5 mb-3">
          <div className="flex-1">
            <label className="block text-[#112359] text-[13px] font-medium mb-1">Phone Number *</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
              placeholder="Enter your phone number"
              className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] transition-all bg-white min-h-[40px] focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[#112359] text-[13px] font-medium mb-1">Zip Code *</label>
            <input
              type="text"
              value={formData.zipCode}
              onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
              required
              placeholder="Enter your zip code"
              maxLength={10}
              className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] transition-all bg-white min-h-[40px] focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
            />
          </div>
        </div>

        <div className="flex gap-5 mb-0">
          <div className="flex-1">
            <label className="block text-[#112359] text-[13px] font-medium mb-1">Identify as... *</label>
            <select
              value={formData.gender}
              onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] transition-all bg-white min-h-[40px] appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23112359%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpolyline points=%276,9 12,15 18,9%27%3e%3c/polyline%3e%3c/svg%3e')] bg-no-repeat bg-[right_12px_center] bg-[length:16px] pr-10 focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="non-binary">Non-Binary</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-[#112359] text-[13px] font-medium mb-1">Age *</label>
            <input
              type="number"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              required
              placeholder="Enter your age"
              min="1"
              max="120"
              className="w-full px-3.5 py-2.5 border-2 border-slate-200 rounded-md text-[13px] transition-all bg-white min-h-[40px] focus:outline-none focus:border-emerald-400 focus:shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
            />
          </div>
        </div>

        <div className="my-0 w-full min-h-[40px] block">
          <label className="flex items-start gap-4 cursor-pointer leading-relaxed min-h-[24px] py-1 w-full">
            <input
              type="checkbox"
              checked={formData.marketingConsent}
              onChange={(e) => setFormData({ ...formData, marketingConsent: e.target.checked })}
              className="absolute opacity-0 w-0 h-0"
            />
            <span className={`w-5 h-5 min-w-[20px] min-h-[20px] border-2 rounded flex-shrink-0 mt-0.5 transition-all relative flex items-center justify-center ${formData.marketingConsent ? 'bg-emerald-400 border-emerald-400' : 'bg-white border-slate-200'}`}>
              {formData.marketingConsent && (
                <span className="text-white text-sm font-bold absolute">✓</span>
              )}
            </span>
            <span className="text-[13px] text-slate-600 leading-tight flex-1 pt-0.5">
              I consent to receive appointment reminders and practice updates by text and email via OmniDent AI. My data is secured under HIPAA. Reply STOP to unsubscribe. *
            </span>
          </label>
          <div className="text-xs text-slate-500 mt-2 pl-9 leading-tight">
            By continuing, you agree to our{' '}
            <a href="https://www.omnident.ai/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="https://www.omnident.ai/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">
              Privacy Policy
            </a>.
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full px-4 py-3 bg-gradient-to-br from-emerald-400 to-emerald-600 text-[#112359] border-none rounded-md text-[15px] font-semibold cursor-pointer transition-all mt-1.5 mb-1.5 min-h-[44px] hover:translate-y-[-2px] hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      {isLoading && (
        <div className="flex flex-col items-center gap-4 text-slate-500 mt-4">
          <div className="w-10 h-10 border-[3px] border-slate-200 border-t-emerald-400 rounded-full animate-spin" />
          <p>Setting up your account...</p>
        </div>
      )}
    </>
  );
};
