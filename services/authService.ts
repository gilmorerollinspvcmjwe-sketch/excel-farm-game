
import { supabase } from './supabaseClient';

export const signInWithEmail = async (email: string) => {
    // Sends an OTP to the email. 
    // Ideally, in Supabase Dashboard -> Auth -> Email Templates, 
    // you should ensure the template includes {{ .Token }} so the user sees the code.
    const { data, error } = await supabase.auth.signInWithOtp({
        email,
        options: {
            // We still provide this in case they click the link, but we focus on code entry
            emailRedirectTo: window.location.origin
        }
    });
    return { data, error };
};

export const verifyEmailOtp = async (email: string, token: string) => {
    const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'email'
    });
    return { data, error };
};

export const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
};

export const getCurrentUser = async () => {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session) return null;
    return session.user;
};

export const onAuthStateChange = (callback: (user: any) => void) => {
    return supabase.auth.onAuthStateChange((_event, session) => {
        callback(session?.user || null);
    });
};
