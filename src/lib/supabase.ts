import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://qdrxmkfcajqenzdxejhp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_QKwYCf7_uuRqSIzIopv91A_Y_kjKsho';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ✅ ADD THIS - Expose to window for debugging
if (typeof window !== 'undefined') {
  (window as any).supabase = supabase;
}

export const setUserContext = async (contactId: string, email: string) => {
  if (!contactId || !email) {
    console.error('Missing credentials for setUserContext:', { contactId, email });
    return false;
  }

  try {
    const { error } = await supabase.rpc('set_user_context', {
      contact_id: contactId,
      email: email
    });

    if (error) {
      console.error('Failed to set user context:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error setting user context:', error);
    return false;
  }
};

export const checkEmailExists = async (email: string) => {
  try {
    const { data, error } = await supabase
      .rpc('check_email_exists', { check_email: email.trim() });

    if (error) {
      console.error('Error checking email:', error);
      return { exists: false, error: error.message };
    }

    if (!data || !data.exists) {
      return { exists: false };
    }

    await setUserContext(data.contact_id, email);
    
    const { data: userData, error: userError } = await supabase
      .from('user_profiles')
      .select('first_name, last_name, email')
      .eq('contact_id', data.contact_id)
      .single();

    if (userError || !userData) {
      return {
        exists: true,
        contactId: data.contact_id,
        fullName: 'User',
        email: email
      };
    }

    return { 
      exists: true, 
      contactId: data.contact_id,
      firstName: userData.first_name,
      lastName: userData.last_name,
      fullName: `${userData.first_name} ${userData.last_name}`,
      email: userData.email
    };
  } catch (error) {
    console.error('Exception checking email:', error);
    return { exists: false, error: (error as Error).message };
  }
};
