import { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Phone, MessageSquare, Truck, Facebook, Instagram, Twitter, MapPin, Mail, Clock, Menu, X } from 'lucide-react';

export function PublicLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col font-sans selection:bg-red-500 selection:text-white">
      <header className="fixed top-0 z-50 w-full bg-black/60 backdrop-blur-xl border-b border-white/5 transition-all duration-300">
        <div className="container mx-auto px-6 h-24 flex items-center justify-between max-w-7xl">
          <Link to="/" className="flex items-center space-x-3 group" onClick={() => setIsMobileMenuOpen(false)}>
            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/20 group-hover:shadow-red-500/40 transition-all">
               <Truck className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-2xl tracking-tight text-white">
              JUNK<span className="text-red-500">FLOW</span>
            </span>
          </Link>
          
          <nav className="hidden lg:flex items-center space-x-8 text-sm font-medium">
            <Link to="/" className="text-white hover:text-red-400 transition-colors">Home</Link>
            <a href="#services" className="text-neutral-400 hover:text-white transition-colors">Services</a>
            <a href="#about" className="text-neutral-400 hover:text-white transition-colors">About</a>
            <a href="#areas" className="text-neutral-400 hover:text-white transition-colors">Service Areas</a>
            <a href="#reviews" className="text-neutral-400 hover:text-white transition-colors">Reviews</a>
            <a href="#contact" className="text-neutral-400 hover:text-white transition-colors">Contact</a>
          </nav>

          <div className="flex items-center space-x-6">
            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-xs text-neutral-500 font-medium tracking-wider uppercase">24/7 Service</span>
              <a href="tel:1-800-555-JUNK" className="text-white font-bold hover:text-red-400 transition-colors">
                1-800-555-JUNK
              </a>
            </div>
            <Link to="/book" className="hidden sm:flex bg-red-600 hover:bg-red-500 text-white font-semibold px-6 py-3 rounded-full transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:shadow-[0_0_30px_rgba(220,38,38,0.5)] transform hover:-translate-y-0.5">
              Get Estimate
            </Link>
            <Link to="/login" className="hidden lg:flex items-center text-sm font-medium text-neutral-400 hover:text-white transition-colors border border-white/10 px-4 py-2 rounded-full hover:bg-white/5">
              Admin
            </Link>
            <button 
              className="lg:hidden p-2 text-neutral-400 hover:text-white"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden absolute top-24 left-0 w-full bg-black/95 border-b border-white/10 backdrop-blur-xl z-40 max-h-[calc(100vh-6rem)] overflow-y-auto">
            <nav className="flex flex-col p-6 space-y-4">
              <Link to="/" className="text-white hover:text-red-400 font-medium text-lg" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
              <a href="#services" className="text-white hover:text-red-400 font-medium text-lg" onClick={() => setIsMobileMenuOpen(false)}>Services</a>
              <a href="#about" className="text-white hover:text-red-400 font-medium text-lg" onClick={() => setIsMobileMenuOpen(false)}>About</a>
              <a href="#areas" className="text-white hover:text-red-400 font-medium text-lg" onClick={() => setIsMobileMenuOpen(false)}>Service Areas</a>
              <a href="#reviews" className="text-white hover:text-red-400 font-medium text-lg" onClick={() => setIsMobileMenuOpen(false)}>Reviews</a>
              <a href="#contact" className="text-white hover:text-red-400 font-medium text-lg" onClick={() => setIsMobileMenuOpen(false)}>Contact</a>
              
              <div className="h-px bg-white/10 my-4"></div>
              
              <Link to="/book" className="bg-red-600 hover:bg-red-500 text-white font-semibold px-6 py-3 rounded-full text-center w-full mt-2" onClick={() => setIsMobileMenuOpen(false)}>
                Get Estimate
              </Link>
              <Link to="/login" className="text-center text-neutral-300 hover:text-white font-medium py-3 border border-white/10 rounded-full mt-4" onClick={() => setIsMobileMenuOpen(false)}>
                Admin Login
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 w-full relative">
        <Outlet />
      </main>

      <footer className="w-full bg-black py-20 border-t border-white/10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900/50 via-black to-black pointer-events-none"></div>
        <div className="container px-6 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 relative z-10">
          
          <div className="space-y-6">
            <Link to="/" className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 rounded-xl flex items-center justify-center">
                 <Truck className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-2xl tracking-tight text-white">
                JUNK<span className="text-red-500">FLOW</span>
              </span>
            </Link>
            <p className="text-neutral-400 text-sm leading-relaxed max-w-xs">
              Premium, fast, and eco-friendly junk removal services for residential and commercial spaces across the USA.
            </p>
            <div className="flex items-center space-x-4 pt-2">
              <a href="#" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-400 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-400 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-400 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all">
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold text-lg text-white mb-6">Services</h4>
            <ul className="space-y-3 text-sm text-neutral-400">
              <li><a href="#" className="hover:text-red-400 transition-colors flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-2"></span>Furniture Removal</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-2"></span>Appliance Removal</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-2"></span>Garage Cleanouts</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-2"></span>Estate Cleanouts</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-2"></span>Construction Debris</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-lg text-white mb-6">Quick Links</h4>
            <ul className="space-y-3 text-sm text-neutral-400">
              <li><a href="#" className="hover:text-red-400 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors">Service Areas</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors">FAQ</a></li>
              <li><a href="#" className="hover:text-red-400 transition-colors">Contact</a></li>
              <li><Link to="/login" className="hover:text-red-400 transition-colors font-medium text-white/70">Admin Login</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-lg text-white mb-6">Contact Us</h4>
            <ul className="space-y-4 text-sm text-neutral-400">
              <li className="flex items-start">
                <Phone className="w-5 h-5 mr-3 text-red-500 shrink-0" />
                <span>1-800-555-JUNK<br/><span className="text-xs text-neutral-500">24/7 Customer Support</span></span>
              </li>
              <li className="flex items-start">
                <Mail className="w-5 h-5 mr-3 text-red-500 shrink-0" />
                <span>hello@junkflow.com</span>
              </li>
              <li className="flex items-start">
                <MapPin className="w-5 h-5 mr-3 text-red-500 shrink-0" />
                <span>123 Premium Way, Suite 100<br/>San Francisco, CA 94105</span>
              </li>
              <li className="flex items-start">
                <Clock className="w-5 h-5 mr-3 text-red-500 shrink-0" />
                <span>Mon-Sat: 7:00 AM - 9:00 PM<br/>Sun: 8:00 AM - 6:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="container max-w-7xl mx-auto px-6 mt-16 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between text-xs text-neutral-500 relative z-10">
          <p>© {new Date().getFullYear()} JunkFlow Inc. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Sitemap</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
