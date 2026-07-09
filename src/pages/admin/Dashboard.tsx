import { useAppStore } from '../../store/DataContext';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button } from '../../components/ui';
import { formatCurrency } from '../../lib/utils';
import { 
  Users, FileText, Briefcase, DollarSign, TrendingUp, CheckCircle2, 
  Target, Clock, AlertCircle, Plus, Bell, Search, MapPin, 
  Phone, Mail, ArrowRight, Activity, Receipt, Calendar
} from 'lucide-react';
import { format, parseISO, isToday, isTomorrow, isThisMonth, startOfDay, endOfDay, subDays, startOfWeek, endOfWeek, startOfYear, endOfYear, isWithinInterval, isPast } from 'date-fns';
import { Link, useNavigate } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

type DateFilter = 'Weekly' | 'Monthly' | 'Yearly';
const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function Dashboard() {
  const { data } = useAppStore();
  const navigate = useNavigate();
  const [revenueFilter, setRevenueFilter] = useState<DateFilter>('Weekly');

  const now = new Date();
  const todayStr = format(now, 'yyyy-MM-dd');
  const tomorrowStr = format(subDays(now, -1), 'yyyy-MM-dd');

  // Helper date checker
  const isDateToday = (d: string) => {
      try { return isToday(parseISO(d)); } catch { return false; }
  };
  const isDateThisMonth = (d: string) => {
      try { return isThisMonth(parseISO(d)); } catch { return false; }
  };

  // KPIs
  const todaysRevenue = data.invoices
    .filter(i => i.status === 'Paid' && isDateToday(i.updatedAt || i.createdAt))
    .reduce((sum, inv) => sum + (inv.total || inv.amount || 0), 0);

  const monthlyRevenue = data.invoices
    .filter(i => i.status === 'Paid' && isDateThisMonth(i.updatedAt || i.createdAt))
    .reduce((sum, inv) => sum + (inv.total || inv.amount || 0), 0);

  const todaysJobs = data.jobs.filter(j => j.date === todayStr);
  const jobsScheduledTodayCount = todaysJobs.filter(j => j.status === 'Scheduled' || j.status === 'In Progress').length;
  
  const pendingEstimates = data.estimates.filter(e => e.status === 'Sent' || e.status === 'Draft');
  const pendingInvoices = data.invoices.filter(i => i.status === 'Sent' || i.status === 'Viewed' || i.status === 'Pending' || i.status === 'Draft' || i.status === 'Partially Paid');
  const overdueInvoices = data.invoices.filter(i => (i.status === 'Overdue') || (i.status !== 'Paid' && i.status !== 'Cancelled' && isPast(parseISO(i.dueDate))));
  const outstandingBalance = data.invoices
    .filter(i => i.status !== 'Paid' && i.status !== 'Cancelled')
    .reduce((sum, inv) => sum + (inv.total || inv.amount || 0), 0);

  const newLeadsToday = data.leads.filter(l => isDateToday(l.createdAt));

  // Activity Timeline
  const recentActivities = useMemo(() => {
     const activities: any[] = [];
     data.leads.forEach(l => {
         activities.push({ id: `l-${l.id}`, type: 'Lead Created', date: l.createdAt, title: `New Lead: ${l.name}`, cust: l.name, icon: Users, color: 'text-purple-400', link: `/admin/leads/${l.id}` });
     });
     data.estimates.forEach(e => {
         if (e.status === 'Sent' && e.updatedAt) activities.push({ id: `es-${e.id}`, type: 'Estimate Sent', date: e.updatedAt, title: `Estimate Sent: ${e.estimateNumber}`, cust: e.customerName, icon: FileText, color: 'text-yellow-400', link: `/admin/estimates/${e.id}` });
         if (e.status === 'Approved' && e.updatedAt) activities.push({ id: `ea-${e.id}`, type: 'Estimate Approved', date: e.updatedAt, title: `Estimate Approved: ${e.estimateNumber}`, cust: e.customerName, icon: CheckCircle2, color: 'text-green-400', link: `/admin/estimates/${e.id}` });
     });
     data.jobs.forEach(j => {
         if (j.status === 'Completed' && j.completedAt) activities.push({ id: `jc-${j.id}`, type: 'Job Completed', date: j.completedAt, title: `Job Completed: ${j.jobNumber}`, cust: j.customerName, icon: Briefcase, color: 'text-blue-400', link: `/admin/jobs/${j.id}` });
         else if (j.status === 'Scheduled' && j.createdAt) activities.push({ id: `js-${j.id}`, type: 'Job Scheduled', date: j.createdAt, title: `Job Scheduled: ${j.jobNumber}`, cust: j.customerName, icon: Calendar, color: 'text-indigo-400', link: `/admin/jobs/${j.id}` });
     });
     data.customers.forEach(c => {
         activities.push({ id: `c-${c.id}`, type: 'Customer Added', date: c.createdAt, title: `Customer Added: ${c.name}`, cust: c.name, icon: Users, color: 'text-pink-400', link: `/admin/customers/${c.id}` });
     });
     data.invoices.forEach(i => {
         if (i.status === 'Paid' && i.updatedAt) activities.push({ id: `ip-${i.id}`, type: 'Invoice Paid', date: i.updatedAt, title: `Invoice Paid: ${i.invoiceNumber}`, cust: data.customers.find(c=>c.id===i.customerId)?.name, icon: DollarSign, color: 'text-green-500', link: `/admin/invoices/${i.id}` });
         if (i.createdAt) activities.push({ id: `ic-${i.id}`, type: 'Invoice Generated', date: i.createdAt, title: `Invoice Generated: ${i.invoiceNumber}`, cust: data.customers.find(c=>c.id===i.customerId)?.name, icon: Receipt, color: 'text-orange-400', link: `/admin/invoices/${i.id}` });
     });

     return activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 15);
  }, [data]);

  // Notifications
  const notifications = useMemo(() => {
     return recentActivities.filter(a => ['New Lead', 'Invoice Paid', 'Estimate Approved', 'Job Scheduled'].includes(a.type)).slice(0, 5);
  }, [recentActivities]);

  // Revenue Chart Data
  const revenueChartData = useMemo(() => {
      const paidInvoices = data.invoices.filter(i => i.status === 'Paid');
      const grouped: Record<string, number> = {};
      
      paidInvoices.forEach(inv => {
          const dt = parseISO(inv.createdAt);
          let key = '';
          if (revenueFilter === 'Weekly') {
              if (isWithinInterval(dt, { start: startOfWeek(now), end: endOfWeek(now) })) {
                  key = format(dt, 'EEE');
              }
          } else if (revenueFilter === 'Monthly') {
              if (isThisMonth(dt)) {
                  key = format(dt, 'MMM d');
              }
          } else if (revenueFilter === 'Yearly') {
              if (isWithinInterval(dt, { start: startOfYear(now), end: endOfYear(now) })) {
                  key = format(dt, 'MMM');
              }
          }
          if (key) {
              grouped[key] = (grouped[key] || 0) + (inv.total || inv.amount || 0);
          }
      });
      return Object.keys(grouped).map(k => ({ name: k, Revenue: grouped[k] }));
  }, [data.invoices, revenueFilter]);

  // Lead Chart
  const leadsChartData = [
     { name: 'New Leads', value: data.leads.filter(l => l.status === 'New').length },
     { name: 'Pending Est.', value: pendingEstimates.length },
     { name: 'Converted', value: data.leads.filter(l => l.status === 'Won').length },
     { name: 'Lost', value: data.leads.filter(l => l.status === 'Lost').length },
  ];

  // Job Status
  const jobStatusData = [
      { name: 'Scheduled', value: data.jobs.filter(j => j.status === 'Scheduled').length },
      { name: 'In Progress', value: data.jobs.filter(j => j.status === 'In Progress' || j.status === 'Dispatched' || j.status === 'On Route').length },
      { name: 'Completed', value: data.jobs.filter(j => j.status === 'Completed').length },
      { name: 'Cancelled', value: data.jobs.filter(j => j.status === 'Cancelled').length },
  ].filter(d => d.value > 0);

  // Business Health
  const totalLeads = data.leads.length;
  const leadConvRate = totalLeads > 0 ? (data.leads.filter(l => l.status === 'Won').length / totalLeads) * 100 : 0;
  const completedJobs = data.jobs.filter(j => j.status === 'Completed').length;
  const avgJobValue = completedJobs > 0 ? data.invoices.filter(i=>i.status==='Paid').reduce((s,i)=>s+(i.total||i.amount||0),0) / completedJobs : 0;
  const paidCount = data.invoices.filter(i=>i.status==='Paid').length;
  const avgInvoiceValue = paidCount > 0 ? data.invoices.filter(i=>i.status==='Paid').reduce((s,i)=>s+(i.total||i.amount||0),0) / paidCount : 0;
  const completionRate = data.jobs.length > 0 ? (completedJobs / data.jobs.length) * 100 : 0;

  // Reminders
  const jobsTomorrow = data.jobs.filter(j => j.date === tomorrowStr);
  
  // Top Customers
  const topCustomers = [...data.customers].map(c => {
     const invs = data.invoices.filter(i => i.customerId === c.id && i.status === 'Paid');
     const r = invs.reduce((sum, i) => sum + (i.total || i.amount || 0), 0);
     const cJobs = data.jobs.filter(j => j.customerId === c.id && j.status === 'Completed');
     const dts = cJobs.map(j => new Date(j.completedAt || j.date || 0).getTime()).sort((a,b)=>b-a);
     return { ...c, revenue: r, completed: cJobs.length, lastJob: dts[0] ? format(new Date(dts[0]), 'MMM d, yyyy') : 'N/A' };
  }).sort((a,b) => b.revenue - a.revenue).slice(0, 5);

  // Top Services
  const topServicesArr = (() => {
     const map: Record<string, { jobs: number, rev: number }> = {};
     data.jobs.forEach(j => {
         if (j.status === 'Completed') {
             const inv = data.invoices.find(i => i.jobId === j.id);
             const amt = inv?.status === 'Paid' ? (inv.total || inv.amount || 0) : 0;
             j.services?.forEach(s => {
                 if(!map[s]) map[s] = { jobs:0, rev:0 };
                 map[s].jobs++;
                 map[s].rev += (amt / (j.services?.length||1));
             });
         }
     });
     return Object.entries(map).map(([name, v]) => ({ name, jobs: v.jobs, rev: v.rev })).sort((a,b) => b.rev - a.rev).slice(0, 5);
  })();

  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
     if (!searchQuery.trim()) return [];
     const q = searchQuery.toLowerCase();
     const res: any[] = [];
     data.customers.filter(c => (c.name && c.name.toLowerCase().includes(q)) || (c.email && c.email.toLowerCase().includes(q)) || (c.phone && c.phone.includes(q))).slice(0, 3).forEach(c => res.push({ id: `sc-${c.id}`, type: 'Customer', title: c.name, link: `/admin/customers/${c.id}`, icon: Users, color: 'text-pink-400' }));
     data.leads.filter(l => (l.name && l.name.toLowerCase().includes(q)) || (l.serviceType && l.serviceType.toLowerCase().includes(q))).slice(0, 3).forEach(l => res.push({ id: `sl-${l.id}`, type: 'Lead', title: l.name, link: `/admin/leads/${l.id}`, icon: Target, color: 'text-purple-400' }));
     data.jobs.filter(j => j.jobNumber?.toLowerCase().includes(q) || j.customerName?.toLowerCase().includes(q) || j.services?.some(s=>s.toLowerCase().includes(q))).slice(0, 3).forEach(j => res.push({ id: `sj-${j.id}`, type: 'Job', title: `${j.jobNumber || 'Job'} - ${j.customerName || 'Unknown'}`, link: `/admin/jobs/${j.id}`, icon: Briefcase, color: 'text-blue-400' }));
     data.invoices.filter(i => i.invoiceNumber?.toLowerCase().includes(q)).slice(0, 3).forEach(i => res.push({ id: `si-${i.id}`, type: 'Invoice', title: i.invoiceNumber, link: `/admin/invoices/${i.id}`, icon: Receipt, color: 'text-emerald-400' }));
     data.estimates.filter(e => e.estimateNumber?.toLowerCase().includes(q)).slice(0, 3).forEach(e => res.push({ id: `se-${e.id}`, type: 'Estimate', title: e.estimateNumber, link: `/admin/estimates/${e.id}`, icon: FileText, color: 'text-yellow-400' }));
     return res;
  }, [searchQuery, data]);

  const hasData = data.leads.length > 0 || data.jobs.length > 0 || data.invoices.length > 0 || data.customers.length > 0;

  if (!hasData) {
      return (
         <div className="flex flex-col items-center justify-center p-12 text-center h-[80vh]">
             <Activity className="w-16 h-16 text-neutral-700 mb-6" />
             <h2 className="text-3xl font-bold text-white tracking-tight mb-2">Welcome to {data.settings.companyName || 'JunkFlow OS'}</h2>
             <p className="text-neutral-400 max-w-lg mb-8 text-lg">Your business command center is ready. Start adding leads, scheduling jobs, and creating invoices to see your live metrics here.</p>
             <div className="flex flex-wrap items-center justify-center gap-4">
                 <Button onClick={() => navigate('/admin/leads')} className="bg-indigo-600 hover:bg-indigo-700 text-white"><Plus className="w-5 h-5 mr-2" /> New Lead</Button>
                 <Button onClick={() => navigate('/admin/jobs')} variant="outline"><Plus className="w-5 h-5 mr-2" /> New Job</Button>
                 <Button onClick={() => navigate('/admin/customers')} variant="outline"><Users className="w-5 h-5 mr-2" /> Add Customer</Button>
             </div>
         </div>
      );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {/* HEADER AREA */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
            <div>
                <h1 className="text-3xl font-bold text-white tracking-tight">Command Center</h1>
                <p className="text-neutral-400 mt-1">{format(now, 'EEEE, MMMM do, yyyy')}</p>
            </div>
            
            <div className="flex items-center space-x-3 w-full lg:w-auto">
                <div className="relative w-full lg:w-64 z-50">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                    <input 
                        type="text" 
                        placeholder="Global Search..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-700 text-white text-sm rounded-md pl-9 pr-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    {searchQuery.trim() !== '' && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-900 border border-neutral-800 rounded-md shadow-2xl overflow-hidden max-h-80 overflow-y-auto">
                            {searchResults.length > 0 ? (
                                searchResults.map(res => (
                                    <div key={res.id} onClick={() => { setSearchQuery(''); navigate(res.link); }} className="flex items-center p-3 hover:bg-neutral-800 cursor-pointer border-b border-neutral-800/50 last:border-0 transition-colors">
                                        <div className="p-1.5 bg-neutral-950 rounded-md mr-3 border border-neutral-800">
                                            <res.icon className={`w-4 h-4 ${res.color}`} />
                                        </div>
                                        <div>
                                            <p className="text-sm text-white font-medium">{res.title}</p>
                                            <p className="text-xs text-neutral-500">{res.type}</p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-4 text-center text-sm text-neutral-500">No results found.</div>
                            )}
                        </div>
                    )}
                </div>
                
                <div className="relative group cursor-pointer">
                    <div className="p-2 border border-neutral-700 bg-neutral-900 rounded-md hover:bg-neutral-800 transition-colors">
                        <Bell className="w-5 h-5 text-neutral-400 group-hover:text-white" />
                        {notifications.length > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-neutral-950"></span>}
                    </div>
                    {/* Basic notification dropdown structure (non-interactive hover for now) */}
                    <div className="absolute right-0 mt-2 w-80 bg-neutral-900 border border-neutral-800 rounded-lg shadow-2xl z-50 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity hidden sm:block">
                        <div className="p-3 border-b border-neutral-800 font-medium text-white">Recent Notifications</div>
                        <div className="max-h-64 overflow-y-auto">
                            {notifications.length > 0 ? notifications.map(n => (
                                <div key={n.id} onClick={() => navigate(n.link)} className="p-3 border-b border-neutral-800/50 hover:bg-neutral-800 cursor-pointer flex items-start">
                                    <div className="p-1.5 bg-neutral-800 rounded-md mr-3"><n.icon className={`w-4 h-4 ${n.color}`} /></div>
                                    <div>
                                        <p className="text-sm text-white font-medium">{n.title}</p>
                                        <p className="text-xs text-neutral-400">{n.cust}</p>
                                    </div>
                                </div>
                            )) : <div className="p-4 text-center text-sm text-neutral-500">No new notifications.</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* TOP KPI CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 cursor-pointer col-span-2 md:col-span-1 lg:col-span-2" onClick={() => navigate('/admin/invoices')}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Today's Revenue</p>
                        <DollarSign className="w-4 h-4 text-emerald-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{formatCurrency(todaysRevenue)}</h3>
                    {todaysRevenue > 0 && <p className="text-xs text-emerald-500 flex items-center"><TrendingUp className="w-3 h-3 mr-1" /> Generating today</p>}
                </CardContent>
            </Card>
            <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 cursor-pointer col-span-2 md:col-span-1 lg:col-span-2" onClick={() => navigate('/admin/jobs')}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Jobs Today</p>
                        <Briefcase className="w-4 h-4 text-blue-400" />
                    </div>
                    <div className="flex items-baseline space-x-2 mb-1">
                        <h3 className="text-2xl font-bold text-white">{jobsScheduledTodayCount}</h3>
                        <span className="text-sm text-neutral-500">of {todaysJobs.length} total</span>
                    </div>
                    <p className="text-xs text-blue-400 flex items-center">Scheduled or In-Progress</p>
                </CardContent>
            </Card>
            <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 cursor-pointer col-span-2 md:col-span-1 lg:col-span-2" onClick={() => navigate('/admin/estimates')}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Pending Estimates</p>
                        <FileText className="w-4 h-4 text-amber-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{pendingEstimates.length}</h3>
                    <p className="text-xs text-neutral-500 flex items-center">Awaiting approval</p>
                </CardContent>
            </Card>
            <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 cursor-pointer col-span-2 md:col-span-1 lg:col-span-2" onClick={() => navigate('/admin/leads')}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">New Leads (Today)</p>
                        <Target className="w-4 h-4 text-purple-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{newLeadsToday.length}</h3>
                    <p className="text-xs text-neutral-500 flex items-center">Recent inquiries</p>
                </CardContent>
            </Card>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 cursor-pointer col-span-1 sm:col-span-2" onClick={() => navigate('/admin/invoices')}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Outstanding Balance</p>
                        <Clock className="w-4 h-4 text-orange-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-orange-400 mb-1">{formatCurrency(outstandingBalance)}</h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-500 flex items-center">Unpaid or pending invoices</p>
                </CardContent>
            </Card>
            <Card className="bg-neutral-900 border-neutral-800 hover:border-neutral-700 cursor-pointer col-span-1 sm:col-span-2" onClick={() => navigate('/admin/reports')}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Monthly Revenue</p>
                        <Activity className="w-4 h-4 text-emerald-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{formatCurrency(monthlyRevenue)}</h3>
                    <p className="text-xs text-neutral-500 flex items-center">Paid this month</p>
                </CardContent>
            </Card>
        </div>

        {/* QUICK ACTIONS */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
             <Button onClick={() => navigate('/admin/leads')} className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-normal justify-start"><Plus className="w-4 h-4 mr-2 text-indigo-400" /> New Lead</Button>
             <Button onClick={() => navigate('/admin/estimates')} className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-normal justify-start"><Plus className="w-4 h-4 mr-2 text-amber-400" /> New Estimate</Button>
             <Button onClick={() => navigate('/admin/jobs')} className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-normal justify-start"><Plus className="w-4 h-4 mr-2 text-blue-400" /> New Job</Button>
             <Button onClick={() => navigate('/admin/invoices')} className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-normal justify-start"><Plus className="w-4 h-4 mr-2 text-green-400" /> New Invoice</Button>
             <Button onClick={() => navigate('/admin/customers')} className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-normal justify-start"><Plus className="w-4 h-4 mr-2 text-pink-400" /> Add Customer</Button>
             <Button onClick={() => navigate('/admin/documents')} className="bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white font-normal justify-start"><Plus className="w-4 h-4 mr-2 text-neutral-400" /> Upload Doc</Button>
        </div>

        {/* MAIN TWO-COLUMN LAYOUT */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            
            {/* LEFT COLUMN */}
            <div className="xl:col-span-2 space-y-6">
                
                {/* TODAY'S SCHEDULE */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader className="border-b border-neutral-800 pb-4">
                        <div className="flex justify-between items-center">
                            <CardTitle>Today's Schedule</CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/schedule')} className="text-indigo-400 hover:text-indigo-300">View Calendar <ArrowRight className="w-4 h-4 ml-1" /></Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {todaysJobs.length === 0 ? (
                            <div className="p-8 text-center bg-neutral-950/20 text-neutral-500 rounded-b-xl border-neutral-800 border-t-0">No jobs scheduled today.</div>
                        ) : (
                            <div className="divide-y divide-neutral-800">
                                {todaysJobs.sort((a,b)=>a.time.localeCompare(b.time)).map(job => {
                                    const inv = data.invoices.find(i => i.jobId === job.id);
                                    return (
                                        <div key={job.id} onClick={() => navigate(`/admin/jobs/${job.id}`)} className="p-4 hover:bg-neutral-800/50 cursor-pointer transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            <div className="flex flex-col md:flex-row md:items-center gap-4 flex-1">
                                                <div className="flex flex-col items-start bg-neutral-950 p-2 rounded-md w-24 border border-neutral-800 shrink-0 text-center">
                                                    <span className="text-sm font-bold text-white">{job.time}</span>
                                                </div>
                                                <div>
                                                    <h4 className="text-white font-medium text-base mb-1">{job.customerName || 'Unknown Customer'}</h4>
                                                    <p className="text-neutral-400 text-sm flex items-center mb-1"><Briefcase className="w-3 h-3 mr-1" /> {job.services?.join(', ') || 'General Service'}</p>
                                                    <p className="text-neutral-500 text-xs flex items-center"><MapPin className="w-3 h-3 mr-1" /> {job.address}</p>
                                                </div>
                                            </div>
                                            <div className="flex md:flex-col items-center md:items-end gap-2 shrink-0">
                                                <Badge variant={job.status === 'Completed' ? 'success' : job.status === 'In Progress' ? 'warning' : 'default'} className="text-xs">
                                                    {job.status}
                                                </Badge>
                                                {inv && (
                                                    <Badge variant={inv.status === 'Paid' ? 'success' : 'outline'} className="text-xs bg-neutral-950">
                                                        Invoice: {inv.status}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* CHARTS ROW */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* REVENUE CHART */}
                    <Card className="bg-neutral-900 border-neutral-800">
                        <CardHeader className="border-b border-neutral-800 pb-4">
                            <div className="flex justify-between items-center">
                                <CardTitle>Revenue</CardTitle>
                                <select 
                                    value={revenueFilter} 
                                    onChange={(e) => setRevenueFilter(e.target.value as DateFilter)}
                                    className="bg-neutral-950 border border-neutral-800 text-xs text-white rounded p-1"
                                >
                                    <option value="Weekly">Weekly</option>
                                    <option value="Monthly">Monthly</option>
                                    <option value="Yearly">Yearly</option>
                                </select>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 h-64">
                            {revenueChartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={revenueChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'#9ca3af', fontSize: 12}} dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{fill:'#9ca3af', fontSize: 12}} tickFormatter={(v)=>`$${v}`} />
                                        <RechartsTooltip cursor={{ fill: '#262626' }} contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', borderRadius: '8px' }} formatter={(val: number) => [formatCurrency(val), 'Revenue']} />
                                        <Bar dataKey="Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <div className="h-full flex items-center justify-center text-neutral-500">No revenue data.</div>}
                        </CardContent>
                    </Card>

                    {/* JOB STATUS DONUT */}
                    <Card className="bg-neutral-900 border-neutral-800">
                        <CardHeader className="border-b border-neutral-800 pb-4">
                            <CardTitle>Job Status</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 h-64 relative">
                            {jobStatusData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={jobStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                            {jobStatusData.map((e, i) => <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />)}
                                        </Pie>
                                        <RechartsTooltip contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', borderRadius: '8px' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : <div className="h-full flex items-center justify-center text-neutral-500">No jobs.</div>}
                            {jobStatusData.length > 0 && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-7">
                                    <span className="text-2xl font-bold text-white">{data.jobs.length}</span>
                                    <span className="text-xs text-neutral-500">Total</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* BOTTOM CHARTS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* LEADS OVERVIEW */}
                    <Card className="bg-neutral-900 border-neutral-800">
                        <CardHeader className="border-b border-neutral-800 pb-4">
                            <CardTitle>Leads Overview</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 h-64">
                             {leadsChartData.some(d=>d.value>0) ? (
                                 <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={leadsChartData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#333" />
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={80} tick={{fill:'#9ca3af', fontSize: 12}} />
                                        <RechartsTooltip cursor={{ fill: '#262626' }} contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', borderRadius: '8px' }} />
                                        <Bar dataKey="value" fill="#8B5CF6" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#9ca3af' }}>
                                            {leadsChartData.map((e, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                             ) : <div className="h-full flex items-center justify-center text-neutral-500">No leads.</div>}
                        </CardContent>
                    </Card>

                    {/* PAYMENT SUMMARY SUMMARY LIST */}
                    <Card className="bg-neutral-900 border-neutral-800">
                        <CardHeader className="border-b border-neutral-800 pb-4">
                            <CardTitle>Payment Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                            <div className="flex justify-between items-center p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                                <span className="text-neutral-400">Paid Invoices</span>
                                <span className="font-bold text-emerald-500">{data.invoices.filter(i=>i.status==='Paid').length}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                                <span className="text-neutral-400">Pending Invoices</span>
                                <span className="font-bold text-amber-500">{pendingInvoices.length}</span>
                            </div>
                            <div className="flex justify-between items-center p-3 bg-neutral-950 rounded-lg border border-neutral-800">
                                <span className="text-neutral-400">Overdue Invoices</span>
                                <span className="font-bold text-red-500">{overdueInvoices.length}</span>
                            </div>
                            <div className="flex justify-between items-end pt-2 px-1">
                                <div className="text-sm">
                                    <p className="text-neutral-400">Outstanding Balance</p>
                                    <p className="text-xl font-bold text-orange-400">{formatCurrency(outstandingBalance)}</p>
                                </div>
                                <div className="text-sm text-right">
                                    <p className="text-neutral-400">Collected This Month</p>
                                    <p className="text-xl font-bold text-emerald-400">{formatCurrency(monthlyRevenue)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-6 flex flex-col h-full">

                {/* UPCOMING REMINDERS */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader className="border-b border-neutral-800 pb-4">
                        <CardTitle>Upcoming Reminders</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 max-h-64 overflow-y-auto">
                        {jobsTomorrow.length === 0 && overdueInvoices.length === 0 && pendingEstimates.length === 0 ? (
                            <div className="p-6 text-center text-neutral-500">No upcoming reminders.</div>
                        ) : (
                            <div className="divide-y divide-neutral-800">
                                {jobsTomorrow.map(j => (
                                    <div key={`rm-j-${j.id}`} onClick={() => navigate(`/admin/jobs/${j.id}`)} className="p-3 hover:bg-neutral-800 cursor-pointer flex items-start gap-3">
                                        <Briefcase className="w-4 h-4 mt-0.5 text-blue-400 shrink-0" />
                                        <div>
                                            <p className="text-sm text-white font-medium">Job tomorrow: {j.customerName}</p>
                                            <p className="text-xs text-neutral-400">{j.arrivalTime} - {j.address}</p>
                                        </div>
                                    </div>
                                ))}
                                {overdueInvoices.map(i => (
                                    <div key={`rm-i-${i.id}`} onClick={() => navigate(`/admin/invoices/${i.id}`)} className="p-3 hover:bg-neutral-800 cursor-pointer flex items-start gap-3">
                                        <AlertCircle className="w-4 h-4 mt-0.5 text-red-500 shrink-0" />
                                        <div>
                                            <p className="text-sm text-white font-medium">Overdue Inv: {i.invoiceNumber}</p>
                                            <p className="text-xs text-neutral-400">{formatCurrency(i.total || i.amount || 0)} - Due {i.dueDate}</p>
                                        </div>
                                    </div>
                                ))}
                                {pendingEstimates.map(e => (
                                    <div key={`rm-e-${e.id}`} onClick={() => navigate(`/admin/estimates/${e.id}`)} className="p-3 hover:bg-neutral-800 cursor-pointer flex items-start gap-3">
                                        <FileText className="w-4 h-4 mt-0.5 text-yellow-500 shrink-0" />
                                        <div>
                                            <p className="text-sm text-white font-medium">Pending Est: {e.customerName}</p>
                                            <p className="text-xs text-neutral-400">Expires {e.expirationDate}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* RECENT ACTIVITY TIMELINE */}
                <Card className="bg-neutral-900 border-neutral-800 flex-1 flex flex-col min-h-[300px]">
                    <CardHeader className="border-b border-neutral-800 pb-4 shrink-0">
                        <CardTitle>Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 flex-1 h-0 overflow-y-auto custom-scrollbar">
                        <div className="space-y-4">
                            {recentActivities.length > 0 ? (
                                recentActivities.map((act, i) => (
                                    <div key={`${act.id}-${i}`} onClick={() => act.link && navigate(act.link)} className="flex gap-4 cursor-pointer group">
                                        <div className="flex flex-col items-center">
                                            <div className="p-1.5 bg-neutral-950 border border-neutral-800 rounded-md group-hover:border-neutral-600 transition-colors z-10">
                                                <act.icon className={`w-3 h-3 ${act.color}`} />
                                            </div>
                                            {i !== recentActivities.length - 1 && <div className="w-px h-full bg-neutral-800 -my-1"></div>}
                                        </div>
                                        <div className="pb-2">
                                            <p className="text-sm font-medium text-white group-hover:text-indigo-300 transition-colors">{act.title}</p>
                                            <p className="text-xs text-neutral-500">{format(new Date(act.date), 'MMM d, h:mm a')} • {act.cust || 'System'}</p>
                                        </div>
                                    </div>
                                ))
                            ) : <div className="text-center py-6 text-neutral-500">No recent activity</div>}
                        </div>
                    </CardContent>
                </Card>
            </div>

        </div>

         {/* BOTTOM ROW: TOP CUSTOMERS & BUSINESS HEALTH */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* TOP CUSTOMERS */}
            <Card className="bg-neutral-900 border-neutral-800 col-span-1 border-t-4 border-t-indigo-500">
                <CardHeader className="pb-2 text-sm uppercase tracking-wider text-neutral-400 font-bold">
                    Top Customers
                </CardHeader>
                <CardContent className="pb-4">
                    <div className="space-y-3 pt-2">
                        {topCustomers.length > 0 ? topCustomers.map((c, i) => (
                            <div key={c.id} onClick={() => navigate(`/admin/customers/${c.id}`)} className="flex items-center justify-between p-2 hover:bg-neutral-800 rounded-lg cursor-pointer transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-neutral-950 flex items-center justify-center text-xs font-bold border border-neutral-800 text-indigo-400">
                                        #{i+1}
                                    </div>
                                    <div>
                                        <p className="text-sm text-white font-medium">{c.name}</p>
                                        <p className="text-xs text-neutral-500">{c.completed} jobs completed</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-emerald-400">{formatCurrency(c.revenue)}</p>
                                    <p className="text-xs text-neutral-600 truncate max-w-[80px]">Last: {c.lastJob}</p>
                                </div>
                            </div>
                        )) : <div className="text-sm text-neutral-500 pl-2">No customers.</div>}
                    </div>
                </CardContent>
            </Card>

            {/* TOP SERVICES */}
            <Card className="bg-neutral-900 border-neutral-800 col-span-1 border-t-4 border-t-blue-500">
                <CardHeader className="pb-2 text-sm uppercase tracking-wider text-neutral-400 font-bold">
                    Most Booked Services
                </CardHeader>
                <CardContent className="pb-4">
                    <div className="space-y-3 pt-2">
                        {topServicesArr.length > 0 ? topServicesArr.map((s, i) => (
                            <div key={s.name} className="flex items-center justify-between p-2 bg-neutral-950 border border-neutral-800 rounded-lg">
                                <div>
                                    <p className="text-sm text-white font-medium truncate max-w-[150px]">{s.name}</p>
                                    <p className="text-xs text-neutral-500">{s.jobs} jobs</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-emerald-400">{formatCurrency(s.rev)}</p>
                                </div>
                            </div>
                        )) : <div className="text-sm text-neutral-500 pl-2">No completed services.</div>}
                    </div>
                </CardContent>
            </Card>

            {/* BUSINESS HEALTH */}
             <Card className="bg-neutral-900 border-neutral-800 col-span-1 border-t-4 border-t-emerald-500">
                <CardHeader className="pb-2 text-sm uppercase tracking-wider text-neutral-400 font-bold">
                    Business Health
                </CardHeader>
                <CardContent className="pb-4">
                    <div className="space-y-4 pt-2">
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-neutral-400">Lead Conversion Rate</span>
                                <span className="text-white font-bold">{leadConvRate.toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden">
                                <div className="bg-indigo-500 h-full" style={{ width: `${Math.min(leadConvRate, 100)}%`}}></div>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-neutral-400">Job Completion Rate</span>
                                <span className="text-white font-bold">{completionRate.toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden">
                                <div className="bg-blue-500 h-full" style={{ width: `${Math.min(completionRate, 100)}%`}}></div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 mt-6">
                            <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-800 text-center">
                                <p className="text-xs text-neutral-500 uppercase">Avg Job Value</p>
                                <p className="text-base font-bold text-emerald-400 mt-1">{formatCurrency(avgJobValue)}</p>
                            </div>
                            <div className="p-3 bg-neutral-950 rounded-lg border border-neutral-800 text-center">
                                <p className="text-xs text-neutral-500 uppercase">Avg Inv Amount</p>
                                <p className="text-base font-bold text-emerald-400 mt-1">{formatCurrency(avgInvoiceValue)}</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

         </div>
    </div>
  );
}
