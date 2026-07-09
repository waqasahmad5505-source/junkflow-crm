import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button, Input, Label, Card, CardContent } from '../../components/ui';
import { toast } from 'react-hot-toast';
import { Truck, Loader2 } from 'lucide-react';
import { useAppStore } from '../../store/DataContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { data } = useAppStore();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          toast.error('Invalid Email or Incorrect Password');
        } else {
          toast.error(error.message || 'Network Error');
        }
      } else {
        toast.success('Login Successful. Welcome Back!');
        navigate('/admin');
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
          Admin Portal Login
        </h2>
        <p className="mt-2 text-center text-sm text-neutral-400">
          Sign in to your JunkFlow OS account
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="bg-neutral-900 border-neutral-800">
          <CardContent className="px-4 py-8 sm:px-10">
            <form className="space-y-6" onSubmit={handleLogin}>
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
                <Label htmlFor="password" className="block text-sm font-medium text-neutral-300">
                  Password
                </Label>
                <div className="mt-1">
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-neutral-700 rounded-md shadow-sm placeholder-neutral-500 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm bg-neutral-950 text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-neutral-700 rounded bg-neutral-950"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-neutral-400">
                    Remember me
                  </label>
                </div>

                <div className="text-sm">
                  <Link to="/forgot-password" className="font-medium text-red-500 hover:text-red-400">
                    Forgot your password?
                  </Link>
                </div>
              </div>

              <div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-neutral-900 border-none"
                  style={{ backgroundColor: data.settings.primaryColor || '#dc2626' }}
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Log in'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
