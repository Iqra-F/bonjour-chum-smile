export interface Message {
  id: string;
  content: string;
  sender: 'user' | 'bot' | 'dentist';
  timestamp: string;
  sessionId: string;
}

export interface UserProfile {
  contact_id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  zip_code?: string;
  gender?: string;
  age?: number;
  marketing_consent: boolean;
}

export interface WebSocketMessage {
  id: string;
  message: string;
  sender: 'user' | 'bot' | 'client' | 'dentist';
  timestamp: string;
  patientId: string;
}

export interface FormData {
  name: string;
  email: string;
  phone: string;
  zipCode: string;
  gender: string;
  age: string;
  marketingConsent: boolean;
}
