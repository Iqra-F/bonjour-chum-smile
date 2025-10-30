import { useState, useEffect } from 'react';
import { EmailCheckForm } from './forms/EmailCheckForm';
import { RegistrationForm } from './forms/RegistrationForm';
import { VerificationForm } from './forms/VerificationForm';
import { QuickVerificationForm } from './forms/QuickVerificationForm';

interface FormOverlayProps {
  onComplete: (contactId: string) => void;
  onClose: () => void;
  clearMessages: () => void; // ✅ Added to interface
}

type FormType = 'email' | 'registration' | 'verification' | 'quick';

export const FormOverlay = ({ onComplete, onClose, clearMessages }: FormOverlayProps) => {
  const [currentForm, setCurrentForm] = useState<FormType>('email');
  const [tempEmail, setTempEmail] = useState('');
  const [tempName, setTempName] = useState('');
  const [tempContactId, setTempContactId] = useState('');

  useEffect(() => {
    const contactId = localStorage.getItem('ghl_contact_id');
    const emailVerified = localStorage.getItem('email_verified');
    const verificationTimestamp = localStorage.getItem('verification_timestamp');
    const userName = localStorage.getItem('user_name');
    const now = Date.now();
    const verificationAge = verificationTimestamp ? (now - parseInt(verificationTimestamp)) : Infinity;
    const maxVerificationAge = 12 * 60 * 60 * 1000;

    if (contactId && emailVerified && userName && verificationAge < maxVerificationAge) {
      setCurrentForm('quick');
      setTempName(userName);
      setTempContactId(contactId);
    } else {
      // Clear any stale temp data on mount
      setTempEmail('');
      setTempName('');
      setTempContactId('');
      setCurrentForm('email');
      
      // ✅ CRITICAL FIX: Clear stale registration data from sessionStorage
      sessionStorage.removeItem('temp_user_data');
      sessionStorage.removeItem('temp_email');
      sessionStorage.removeItem('temp_user_name');
      sessionStorage.removeItem('temp_contact_id');
    }
  }, []);

  // ✅ NEW: Handler for switching users
  const handleSwitchUser = () => {
    console.log('🔄 User clicked "I\'m someone else"');
    
    // Clear all localStorage data
    localStorage.removeItem('ghl_contact_id');
    localStorage.removeItem('email_verified');
    localStorage.removeItem('verification_timestamp');
    localStorage.removeItem('user_name');
    localStorage.removeItem('user_email');
    console.log('✅ localStorage cleared');
    
    // Clear session storage (including stale registration data)
    sessionStorage.removeItem('chat_session_active');
    sessionStorage.removeItem('session_active');
    sessionStorage.removeItem('last_activity');
    sessionStorage.removeItem('temp_user_data');
    sessionStorage.removeItem('temp_email');
    sessionStorage.removeItem('temp_user_name');
    sessionStorage.removeItem('temp_contact_id');
    console.log('✅ sessionStorage cleared');
    
    // Clear messages from chat
    clearMessages();
    console.log('✅ Messages cleared');
    
    // Reset form state
    setTempEmail('');
    setTempName('');
    setTempContactId('');
    
    // Switch to email form
    setCurrentForm('email');
    console.log('✅ Switched to email form');
  };

  return (
    <div className="fixed inset-0 bg-white/98 backdrop-blur-sm flex items-center justify-center z-[99999] overflow-y-auto">
      <div className="w-full max-w-[500px] mx-auto px-8 py-6">
        {currentForm === 'email' && (
          <EmailCheckForm
            onExistingUser={(email, name, contactId) => {
              setTempEmail(email);
              setTempName(name);
              setTempContactId(contactId);
              setCurrentForm('verification');
            }}
            onNewUser={(email) => {
              setTempEmail(email);
              setCurrentForm('registration');
            }}
          />
        )}

        {currentForm === 'registration' && (
          <RegistrationForm
            email={tempEmail}
            onSuccess={(email, name) => {
              setTempEmail(email);
              setTempName(name);
              setCurrentForm('verification');
            }}
          />
        )}

        {currentForm === 'verification' && (
          <VerificationForm
            email={tempEmail}
            name={tempName}
            onComplete={onComplete}
          />
        )}

        {currentForm === 'quick' && (
          <QuickVerificationForm
            userName={tempName}
            onYes={() => onComplete(tempContactId)}
            onNo={handleSwitchUser} // ✅ CHANGED: Now uses handleSwitchUser
          />
        )}
      </div>
    </div>
  );
};