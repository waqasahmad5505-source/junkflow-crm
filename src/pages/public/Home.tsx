import { Link } from 'react-router-dom';
import { 
  Star, ArrowRight, CheckCircle2, ChevronDown, MapPin, Truck,
  Sofa, Refrigerator, Archive, Home as HomeIcon, Building2, 
  Leaf, Zap, Trash2, Box, Sparkles, Clock, ShieldCheck, ThumbsUp
} from 'lucide-react';

export default function Home() {
  return (
    <div className="w-full flex flex-col bg-[#0a0a0a] text-white overflow-hidden">
      
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center pt-24 overflow-hidden">
        {/* Cinematic Background */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://fshnlxstoqssuperkdvn.supabase.co/storage/v1/object/public/website-images/360_F_445069866_mHI5UyWl1tnmD6y9KzF4DEfDOhjywbxt.jpg" 
            alt="Professional Junk Removal Crew" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-[#0a0a0a]"></div>
        </div>

        <div className="container max-w-7xl mx-auto px-6 relative z-10 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
              <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
              <span className="text-sm font-medium tracking-wide">Same-Day Service Available</span>
            </div>
            
            <h1 className="text-6xl sm:text-7xl lg:text-8xl font-black tracking-tight leading-[1.05]">
              We Remove the Junk.<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-400">
                You Enjoy the Space.
              </span>
            </h1>
            
            <p className="text-xl text-neutral-300 max-w-2xl leading-relaxed font-light">
              Premium, white-glove junk removal for residential and commercial spaces. Fast, fully insured, and eco-friendly disposal.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
              <Link to="/book" className="w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white text-lg font-semibold px-8 py-4 rounded-full transition-all shadow-[0_0_30px_rgba(220,38,38,0.4)] hover:shadow-[0_0_40px_rgba(220,38,38,0.6)] flex items-center justify-center group">
                Get Free Estimate
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="tel:1-800-555-JUNK" className="w-full sm:w-auto bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white text-lg font-semibold px-8 py-4 rounded-full transition-all flex items-center justify-center">
                Call Now
              </a>
            </div>

            <div className="flex items-center space-x-6 pt-8 border-t border-white/10">
              <div className="flex -space-x-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <img key={i} src={`https://i.pravatar.cc/100?img=${i+10}`} alt="Customer" className="w-12 h-12 rounded-full border-2 border-black" />
                ))}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center text-yellow-500">
                  {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <span className="text-sm font-medium text-neutral-300">Over 2,500+ happy customers</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-24 relative bg-[#0a0a0a]">
        <div className="container max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">The Premium Standard</h2>
            <p className="text-neutral-400 text-lg">We don't just haul trash. We deliver peace of mind with a professional, fully-insured crew and upfront pricing.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Clock, title: "Same Day Service", desc: "Book today, gone today. We respect your time." },
              { icon: ShieldCheck, title: "Licensed & Insured", desc: "Fully protected for your complete peace of mind." },
              { icon: Leaf, title: "Eco-Friendly", desc: "We recycle or donate up to 70% of what we haul." },
              { icon: ThumbsUp, title: "Upfront Pricing", desc: "No hidden fees. You approve the price before we start." }
            ].map((feature, i) => (
              <div key={i} className="bg-[#121212] border border-white/5 rounded-3xl p-8 hover:bg-[#1a1a1a] transition-colors group relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <feature.icon className="w-10 h-10 text-red-500 mb-6" />
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-neutral-400 text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-24 bg-[#0f0f0f] relative border-y border-white/5">
        <div className="container max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
            <div className="max-w-2xl">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">Comprehensive Removal Solutions</h2>
              <p className="text-neutral-400 text-lg">From single item pickups to full estate cleanouts, our professional teams handle it all with care and efficiency.</p>
            </div>
            <button className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-6 py-3 rounded-full transition-colors flex items-center">
              View All Services <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "Furniture Removal", icon: Sofa, img: "https://images.unsplash.com/photo-1540574163026-643ea20ade25?q=80&w=800&auto=format&fit=crop" },
              { title: "Appliance Removal", icon: Refrigerator, img: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?q=80&w=800&auto=format&fit=crop" },
              { title: "Garage Cleanouts", icon: HomeIcon, img: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=800&auto=format&fit=crop" },
              { title: "Estate Cleanouts", icon: Archive, img: "https://images.unsplash.com/photo-1513694203232-719a280e022f?q=80&w=800&auto=format&fit=crop" },
              { title: "Office Cleanouts", icon: Building2, img: "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=800&auto=format&fit=crop" },
              { title: "Construction Debris", icon: Trash2, img: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?q=80&w=800&auto=format&fit=crop" },
            ].map((service, i) => (
              <div key={i} className="group relative rounded-3xl overflow-hidden bg-[#121212] border border-white/5 aspect-[4/3] flex flex-col justify-end p-6 cursor-pointer transform hover:-translate-y-2 transition-all duration-300 hover:shadow-2xl hover:shadow-red-500/10">
                <div className="absolute inset-0 z-0">
                  <img src={service.img} alt={service.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-60 group-hover:opacity-80 mix-blend-overlay" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent"></div>
                </div>
                <div className="relative z-10 flex flex-col">
                  <div className="w-12 h-12 bg-red-600/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-4 border border-red-500/30">
                    <service.icon className="w-6 h-6 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">{service.title}</h3>
                  <div className="flex items-center text-red-400 font-medium opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                    Learn More <ArrowRight className="w-4 h-4 ml-2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-32 bg-[#0a0a0a] relative overflow-hidden">
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/5 -translate-y-1/2 hidden lg:block z-0"></div>
        <div className="container max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">How It Works</h2>
            <p className="text-neutral-400 text-lg max-w-2xl mx-auto">A seamless, stress-free process designed around your convenience.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-12 lg:gap-8">
            {[
              { num: "01", title: "Book Online", desc: "Schedule your free, no-obligation estimate online or by phone.", icon: CheckCircle2 },
              { num: "02", title: "We Arrive", desc: "Our uniformed crew arrives on time, ready to work.", icon: Truck },
              { num: "03", title: "We Remove Everything", desc: "Point to what needs to go, and we handle all the heavy lifting.", icon: Box },
              { num: "04", title: "Enjoy Clean Space", desc: "We sweep the area and responsibly dispose of your items.", icon: Sparkles }
            ].map((step, i) => (
              <div key={i} className="relative bg-[#121212] border border-white/5 rounded-3xl p-8 hover:bg-[#1a1a1a] transition-all group">
                <div className="text-7xl font-black text-white/5 absolute -top-4 -right-4 transition-all group-hover:text-white/10 group-hover:scale-110">{step.num}</div>
                <div className="w-14 h-14 bg-gradient-to-br from-red-600 to-red-800 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-red-500/20">
                  <step.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                <p className="text-neutral-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="py-20 bg-red-600 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="container max-w-7xl mx-auto px-6 relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-white/20">
            {[
              { label: "Jobs Completed", value: "10,000+" },
              { label: "Happy Customers", value: "2,500+" },
              { label: "Google Rating", value: "4.9/5" },
              { label: "Same-Day Service", value: "100%" }
            ].map((stat, i) => (
              <div key={i} className="flex flex-col items-center justify-center px-4">
                <div className="text-4xl md:text-5xl font-black text-white mb-2 tracking-tight">{stat.value}</div>
                <div className="text-sm md:text-base font-medium text-red-100 uppercase tracking-wider">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="reviews" className="py-24 bg-[#0f0f0f] border-y border-white/5">
        <div className="container max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">Client Experiences</h2>
            <div className="flex justify-center items-center space-x-2 text-yellow-500 mb-4">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-6 h-6 fill-current" />)}
            </div>
            <p className="text-neutral-400 text-lg">4.9/5 Average Rating based on 2,500+ reviews</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: "Sarah Jenkins", role: "Homeowner", text: "Incredible service! They arrived on time, were extremely polite, and cleared out my entire garage in under an hour. Worth every penny.", img: "https://i.pravatar.cc/150?img=44" },
              { name: "Michael Chang", role: "Property Manager", text: "As a property manager, I need reliable vendors. JunkFlow has been my go-to for estate cleanouts. Fast, professional, and zero headaches.", img: "https://i.pravatar.cc/150?img=11" },
              { name: "Emily Rodriguez", role: "Business Owner", text: "They handled our office relocation cleanup flawlessly. Professional crew, upfront pricing, and they swept up afterwards. Highly recommend.", img: "https://i.pravatar.cc/150?img=5" },
            ].map((review, i) => (
              <div key={i} className="bg-[#121212] border border-white/5 rounded-3xl p-8 hover:border-white/10 transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex text-yellow-500 mb-6 gap-1">
                    {[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 fill-current" />)}
                  </div>
                  <p className="text-neutral-300 text-lg leading-relaxed mb-8">"{review.text}"</p>
                </div>
                <div className="flex items-center space-x-4">
                  <img src={review.img} alt={review.name} className="w-12 h-12 rounded-full border border-white/10" />
                  <div>
                    <h4 className="font-bold">{review.name}</h4>
                    <p className="text-xs text-neutral-500">{review.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="https://fshnlxstoqssuperkdvn.supabase.co/storage/v1/object/public/website-images/how-1800-got-junk-works-top-image.jpg" alt="Junk Removal Truck" className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/40 to-transparent"></div>
        </div>
        <div className="container max-w-4xl mx-auto px-6 relative z-10 text-center">
          <h2 className="text-5xl md:text-7xl font-black tracking-tight mb-8">Need Junk Gone Today?</h2>
          <p className="text-xl text-neutral-300 mb-10 max-w-2xl mx-auto">Join thousands of satisfied customers who reclaimed their space with our premium removal service.</p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <Link to="/book" className="w-full sm:w-auto bg-red-600 hover:bg-red-500 text-white text-lg font-bold px-10 py-5 rounded-full transition-all shadow-lg shadow-red-500/30 hover:scale-105">
              Book Your Free Estimate
            </Link>
            <a href="tel:1-800-555-JUNK" className="w-full sm:w-auto bg-white hover:bg-neutral-200 text-black text-lg font-bold px-10 py-5 rounded-full transition-all hover:scale-105">
              Call 1-800-555-JUNK
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
