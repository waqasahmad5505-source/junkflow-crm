import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button, Input, Label, Card, CardContent } from '../../components/ui';
import { toast } from 'react-hot-toast';
import { Truck, Loader2, ArrowLeft } from 'lucide-react';
import { useAppStore } from '../../store/DataContext';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { data } = useAppStore();

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast.error(error.message || 'Error sending password reset email');
      } else {
        toast.success('Password Reset Email Sent');
        setEmail('');
      }
    } catch (err: any) {
      toast.error('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center space-x-2 text-white mb-6">
          {data.settings.companyLogo ? (
            <img src={data.settings.companyLogo} alt="Logo" className="w-8 h-8 object-contain" />
          ) : (
            <Truck className="h-8 w-8" style={{ color: data.settings.primaryColor || '#dc2626' }} />
          )}
          <span className="font-bold text-2xl tracking-tight">{data.settings.companyName || 'JunkFlow'}</span>
        </div>
        <h2 className="mt-2 text-center text-3xl font-extrabold text-white">
          Reset Password
        </h2>
        <p className="mt-2 text-center text-sm text-neutral-400">
          Enter your email to receive a password reset link
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="bg-neutral-900 border-neutral-800">
          <CardContent className="px-4 py-8 sm:px-10">
            <form className="space-y-6" onSubmit={handleReset}>
              <div>
                <Label htmlFor="email" className="block text-sm font-medium text-neutral-300">
                  Email address
                </Label>
                <div className="mt-1">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-neutral-700 rounded-md shadow-sm placeholder-neutral-500 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm bg-neutral-950 text-white"
                  />
                </div>
              </div>

              <div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-neutral-900 border-none"
                  style={{ backgroundColor: data.settings.primaryColor || '#dc2626' }}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send Reset Link'}
                </Button>
              </div>

              <div className="text-center mt-4">
                <Link to="/login" className="text-sm font-medium text-neutral-400 hover:text-white flex items-center justify-center transition-colors">
                  <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
