import { useState, useMemo, useRef } from 'react';
import { useAppStore } from '../../store/DataContext';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from '../../components/ui';
import { Truck, Calendar, DollarSign, Clock, CheckCircle2, TrendingUp, Users, Target, Activity, FileText, Download } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay, subDays, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear, isWithinInterval } from 'date-fns';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

type DateFilter = 'Today' | 'Last 7 Days' | 'Last 30 Days' | 'This Month' | 'Last Month' | 'This Year' | 'Custom' | 'All Time';

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

export default function Reports() {
  const { data } = useAppStore();
  const [dateFilter, setDateFilter] = useState<DateFilter>('Last 30 Days');
  const [customStartDate, setCustomStartDate] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [customEndDate, setCustomEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
  const reportRef = useRef<HTMLDivElement>(null);

  // --- Date Filtering Logic ---
  const dateRange = useMemo(() => {
    const now = new Date();
    switch (dateFilter) {
      case 'Today':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'Last 7 Days':
        return { start: startOfDay(subDays(now, 7)), end: endOfDay(now) };
      case 'Last 30 Days':
        return { start: startOfDay(subDays(now, 30)), end: endOfDay(now) };
      case 'This Month':
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'Last Month':
        const lastMonth = subMonths(now, 1);
        return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) };
      case 'This Year':
        return { start: startOfYear(now), end: endOfYear(now) };
      case 'Custom':
        return { 
          start: startOfDay(parseISO(customStartDate)), 
          end: endOfDay(parseISO(customEndDate)) 
        };
      case 'All Time':
      default:
        return { start: new Date(2000, 0, 1), end: endOfDay(now) };
    }
  }, [dateFilter, customStartDate, customEndDate]);

  const isInRange = (dateString: string | undefined | null) => {
    if (!dateString) return false;
    try {
      const date = parseISO(dateString);
      return isWithinInterval(date, { start: dateRange.start, end: dateRange.end });
    } catch {
      return false;
    }
  };

  // --- Filter Data ---
  const filteredInvoices = useMemo(() => data.invoices.filter(i => isInRange(i.createdAt)), [data.invoices, isInRange]);
  const filteredJobs = useMemo(() => data.jobs.filter(j => isInRange(j.createdAt)), [data.jobs, isInRange]);
  const filteredLeads = useMemo(() => data.leads.filter(l => isInRange(l.createdAt)), [data.leads, isInRange]);
  const filteredEstimates = useMemo(() => data.estimates.filter(e => isInRange(e.createdAt)), [data.estimates, isInRange]);
  const filteredCustomers = useMemo(() => data.customers.filter(c => isInRange(c.createdAt) || isInRange(c.updatedAt)), [data.customers, isInRange]);

  // --- KPI Calculations ---
  const totalRevenue = filteredInvoices.filter(i => i.status === 'Paid').reduce((sum, inv) => sum + (inv.total || inv.amount || 0), 0);
  const outstandingBalance = filteredInvoices.filter(i => i.status !== 'Paid' && i.status !== 'Cancelled').reduce((sum, inv) => sum + (inv.total || inv.amount || 0), 0);
  const jobsCompletedCount = filteredJobs.filter(j => j.status === 'Completed').length;
  const pendingJobsCount = filteredJobs.filter(j => j.status === 'Scheduled' || j.status === 'In Progress').length;
  const newLeadsCount = filteredLeads.length;
  const convertedLeadsCount = filteredLeads.filter(l => l.status === 'Won').length;
  const leadConversionRate = newLeadsCount > 0 ? ((convertedLeadsCount / newLeadsCount) * 100).toFixed(1) : '0.0';
  const averageJobValue = jobsCompletedCount > 0 ? (totalRevenue / jobsCompletedCount) : 0;

  // --- Revenue Chart Data ---
  const revenueChartData = useMemo(() => {
    const paidInvoices = filteredInvoices.filter(i => i.status === 'Paid').sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    
    // Grouping logic based on filter
    const grouped: Record<string, number> = {};
    const df = dateFilter;
    
    paidInvoices.forEach(inv => {
      const date = parseISO(inv.createdAt);
      let key = '';
      if (df === 'Today') key = format(date, 'h:mm a');
      else if (df === 'Last 7 Days' || df === 'Last 30 Days' || df === 'This Month' || df === 'Last Month' || df === 'Custom') key = format(date, 'MMM d');
      else key = format(date, 'MMM yyyy');
      
      grouped[key] = (grouped[key] || 0) + (inv.total || inv.amount || 0);
    });

    return Object.keys(grouped).map(key => ({
      name: key,
      Revenue: grouped[key]
    }));
  }, [filteredInvoices, dateFilter]);

  // --- Jobs Chart Data ---
  const jobsChartData = [
    { name: 'Completed', value: jobsCompletedCount },
    { name: 'Pending/Scheduled', value: pendingJobsCount },
    { name: 'Cancelled', value: filteredJobs.filter(j => j.status === 'Cancelled').length },
  ].filter(d => d.value > 0);

  // --- Lead Funnel Data ---
  const funnelData = [
    { name: 'New Leads', value: filteredLeads.length },
    { name: 'Contacted', value: filteredLeads.filter(l => l.status !== 'New').length },
    { name: 'Quoted', value: filteredLeads.filter(l => l.status === 'Quoted' || l.status === 'Won').length },
    { name: 'Won', value: convertedLeadsCount },
    { name: 'Jobs Completed', value: filteredJobs.filter(j => j.status === 'Completed' && isInRange(j.startedAt || j.createdAt)).length },
  ];

  // --- Top Services Data ---
  const serviceStats = useMemo(() => {
    const stats: Record<string, { count: number, revenue: number }> = {};
    filteredJobs.forEach(job => {
      if (job.status === 'Completed') {
        const est = data.estimates.find(e => e.id === job.estimateId);
        const inv = data.invoices.find(i => i.jobId === job.id);
        const amount = inv?.total || inv?.amount || 0;
        
        job.services?.forEach(s => {
           if (!stats[s]) stats[s] = { count: 0, revenue: 0 };
           stats[s].count++;
           stats[s].revenue += (amount / (job.services?.length || 1));
        });
      }
    });

    return Object.entries(stats)
      .map(([name, stat]) => ({ name, jobs: stat.count, revenue: stat.revenue, avgPrice: stat.revenue / stat.count }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredJobs, data.estimates, data.invoices]);

  // --- Payment Analytics ---
  const paidInvoicesCount = filteredInvoices.filter(i => i.status === 'Paid').length;
  const pendingInvoicesCount = filteredInvoices.filter(i => i.status === 'Pending' || i.status === 'Draft' || i.status === 'Sent' || i.status === 'Viewed' || i.status === 'Partially Paid').length;
  const overdueInvoicesCount = filteredInvoices.filter(i => i.status === 'Overdue').length;
  const avgInvoiceAmount = paidInvoicesCount > 0 ? totalRevenue / paidInvoicesCount : 0;

  // --- Customer Analytics ---
  const newCustomersCount = data.customers.filter(c => isInRange(c.createdAt)).length;
  
  const repeatJobCustomers = useMemo(() => {
     let count = 0;
     filteredCustomers.forEach(c => {
         const jobs = filteredJobs.filter(j => j.customerId === c.id);
         if (jobs.length > 1) count++;
     });
     return count;
  }, [filteredCustomers, filteredJobs]);

  const topCustomers = useMemo(() => {
     return filteredCustomers.map(c => {
         return { ...c, totalRevenueLocal: filteredInvoices.filter(i => i.customerId === c.id && i.status === 'Paid').reduce((sum, inv) => sum + (inv.total || inv.amount || 0), 0) };
     }).sort((a,b) => b.totalRevenueLocal - a.totalRevenueLocal).slice(0, 10);
  }, [filteredCustomers, filteredInvoices]);

  const customerLTV = useMemo(() => {
      const customersWithRevenue = filteredCustomers.filter(c => filteredInvoices.some(i => i.customerId === c.id && i.status === 'Paid'));
      if (customersWithRevenue.length === 0) return 0;
      return totalRevenue / customersWithRevenue.length;
  }, [filteredCustomers, filteredInvoices, totalRevenue]);

  // --- Recent Activity ---
  const recentActivities = useMemo(() => {
     const activities: any[] = [];
     
     filteredLeads.forEach(l => {
         activities.push({ id: `l-${l.id}`, type: 'Lead Created', date: l.createdAt, title: `New Lead: ${l.name}`, desc: l.serviceType });
     });
     filteredJobs.forEach(j => {
         if (j.status === 'Completed' && j.completedAt) {
             activities.push({ id: `jc-${j.id}`, type: 'Job Completed', date: j.completedAt, title: `Job Completed: ${j.jobNumber}`, desc: `Customer ID: ${j.customerId}` });
         } else if (j.status === 'Scheduled' && j.createdAt) {
             activities.push({ id: `js-${j.id}`, type: 'Job Scheduled', date: j.createdAt, title: `Job Scheduled: ${j.jobNumber}`, desc: j.date ? format(parseISO(j.date), 'MMM d, yyyy') : 'No Date' });
         }
     });
     filteredInvoices.forEach(i => {
         if (i.status === 'Paid' && i.updatedAt) {
             activities.push({ id: `ip-${i.id}`, type: 'Invoice Paid', date: i.updatedAt, title: `Invoice Paid: ${i.invoiceNumber}`, desc: formatCurrency(i.total || i.amount || 0) });
         } else if (i.createdAt) {
             activities.push({ id: `ic-${i.id}`, type: 'Invoice Created', date: i.createdAt, title: `Invoice Created: ${i.invoiceNumber}`, desc: formatCurrency(i.total || i.amount || 0) });
         }
     });

     return activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);
  }, [filteredLeads, filteredJobs, filteredInvoices]);


  const exportCSV = () => {
      // Basic CSV generation
      const rows = [
          ['Report Date Range', `${format(dateRange.start, 'MMM d, yyyy')} - ${format(dateRange.end, 'MMM d, yyyy')}`],
          [],
          ['Metric', 'Value'],
          ['Total Revenue', totalRevenue],
          ['Jobs Completed', jobsCompletedCount],
          ['Pending Jobs', pendingJobsCount],
          ['New Leads', newLeadsCount],
          ['Lead Conversion Rate (%)', leadConversionRate],
          ['Average Job Value', averageJobValue],
          ['Outstanding Balance', outstandingBalance],
          [],
          ['Top Services', 'Jobs', 'Revenue', 'Avg Price'],
          ...serviceStats.map(s => [s.name, s.jobs, s.revenue, s.avgPrice]),
      ];

      const csvContent = "data:text/csv;charset=utf-8," 
          + rows.map(e => e.join(",")).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      const companyFilePrefix = (data.settings?.companyName || 'JunkFlow').replace(/\s+/g, '_');
      link.setAttribute("download", `${companyFilePrefix}_Report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('CSV Exported');
  };

  const exportPDF = async () => {
    if (!reportRef.current) return;
    try {
      toast.loading('Generating Report PDF...', { id: 'pdf-toast' });
      const imgData = await toPng(reportRef.current, { cacheBust: true, pixelRatio: 2 });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      
      const img = new Image();
      img.src = imgData;
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      const pdfHeight = (img.height * pdfWidth) / img.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      
      const companyFilePrefix = (data.settings?.companyName || 'JunkFlow').replace(/\s+/g, '_');
      pdf.save(`${companyFilePrefix}_Analytics_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
      toast.success('PDF Report Downloaded', { id: 'pdf-toast' });
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate PDF', { id: 'pdf-toast' });
    }
  };

  const hasData = filteredInvoices.length > 0 || filteredJobs.length > 0 || filteredLeads.length > 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* HEADER & FILTERS */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center space-y-4 xl:space-y-0">
         <div>
            <h1 className="text-3xl font-bold text-white">Reports & Analytics</h1>
            <p className="text-neutral-400 mt-1">
               {format(dateRange.start, 'MMM d, yyyy')} - {format(dateRange.end, 'MMM d, yyyy')}
            </p>
         </div>

         <div className="flex flex-wrap items-center gap-3">
            <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                className="bg-neutral-900 border border-neutral-700 text-white rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
                <option value="Today">Today</option>
                <option value="Last 7 Days">Last 7 Days</option>
                <option value="Last 30 Days">Last 30 Days</option>
                <option value="This Month">This Month</option>
                <option value="Last Month">Last Month</option>
                <option value="This Year">This Year</option>
                <option value="All Time">All Time</option>
                <option value="Custom">Custom Range</option>
            </select>
            
            {dateFilter === 'Custom' && (
               <div className="flex items-center space-x-2">
                  <input type="date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} className="bg-neutral-900 border text-sm border-neutral-700 text-white rounded-md px-3 py-2" />
                  <span className="text-neutral-500">to</span>
                  <input type="date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} className="bg-neutral-900 border text-sm border-neutral-700 text-white rounded-md px-3 py-2" />
               </div>
            )}

            <div className="flex items-center space-x-2 border-l border-neutral-800 pl-3 ml-1">
                <Button variant="outline" onClick={exportCSV} className="bg-neutral-900 border-neutral-700 text-neutral-300 hover:bg-neutral-800">
                    <FileText className="w-4 h-4 mr-2" /> CSV
                </Button>
                <Button variant="outline" onClick={exportPDF} className="bg-neutral-900 border-neutral-700 text-neutral-300 hover:bg-neutral-800">
                    <Download className="w-4 h-4 mr-2" /> PDF
                </Button>
            </div>
         </div>
      </div>

      {!hasData ? (
         <div className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-12 text-center mt-8">
            <Activity className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white">No business data available for this period.</h3>
            <p className="text-neutral-400 mt-2">Adjust your date filters or start adding leads, jobs, and invoices to see analytics.</p>
         </div>
      ) : (
         <div ref={reportRef} className="space-y-6">
            <style>{`
               .recharts-cartesian-grid-horizontal line,
               .recharts-cartesian-grid-vertical line {
                  stroke: #333;
               }
               .recharts-text {
                  fill: #9ca3af;
               }
            `}</style>
            
            {/* TOP KPI CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><DollarSign className="w-4 h-4 mr-1 text-green-500" /> Total Revenue</p>
                       <h3 className="text-3xl font-bold text-white">{formatCurrency(totalRevenue)}</h3>
                    </CardContent>
                </Card>
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><CheckCircle2 className="w-4 h-4 mr-1 text-blue-500" /> Jobs Completed</p>
                       <h3 className="text-3xl font-bold text-white">{jobsCompletedCount}</h3>
                    </CardContent>
                </Card>
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><TrendingUp className="w-4 h-4 mr-1 text-indigo-500" /> Average Job Value</p>
                       <h3 className="text-3xl font-bold text-white">{formatCurrency(averageJobValue)}</h3>
                    </CardContent>
                </Card>
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><Clock className="w-4 h-4 mr-1 text-yellow-500" /> Outstanding Balance</p>
                       <h3 className="text-3xl font-bold text-yellow-500">{formatCurrency(outstandingBalance)}</h3>
                    </CardContent>
                </Card>
                
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><Target className="w-4 h-4 mr-1 text-purple-500" /> New Leads</p>
                       <h3 className="text-3xl font-bold text-white">{newLeadsCount}</h3>
                    </CardContent>
                </Card>
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><Activity className="w-4 h-4 mr-1 text-cyan-500" /> Lead Conv. Rate</p>
                       <h3 className="text-3xl font-bold text-white">{leadConversionRate}%</h3>
                    </CardContent>
                </Card>
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><Truck className="w-4 h-4 mr-1 text-orange-500" /> Pending Jobs</p>
                       <h3 className="text-3xl font-bold text-white">{pendingJobsCount}</h3>
                    </CardContent>
                </Card>
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardContent className="p-6">
                       <p className="text-sm font-medium text-neutral-400 mb-1 flex items-center"><Users className="w-4 h-4 mr-1 text-pink-500" /> New Customers</p>
                       <h3 className="text-3xl font-bold text-white">{newCustomersCount}</h3>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* REVENUE CHART */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Revenue (Paid Invoices)</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="h-[300px] w-full">
                          {revenueChartData.length > 0 ? (
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={revenueChartData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} dy={10} />
                                    <YAxis tickFormatter={(val) => `$${val}`} axisLine={false} tickLine={false} dx={-10} />
                                    <RechartsTooltip 
                                       contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', borderRadius: '8px' }}
                                       itemStyle={{ color: '#10B981' }}
                                       formatter={(val: number) => [formatCurrency(val), 'Revenue']}
                                    />
                                    <Line type="monotone" dataKey="Revenue" stroke="#10B981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                </LineChart>
                             </ResponsiveContainer>
                          ) : (
                             <div className="h-full flex items-center justify-center text-neutral-500">No revenue data for this period</div>
                          )}
                       </div>
                    </CardContent>
                </Card>

                {/* LEAD FUNNEL */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Lead Funnel</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="h-[300px] w-full">
                          {funnelData.some(d => d.value > 0) ? (
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 50, left: 40, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={100} />
                                    <RechartsTooltip 
                                        cursor={{ fill: '#262626' }}
                                        contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', borderRadius: '8px' }}
                                        formatter={(val: number, name: string, props: any) => {
                                            const total = funnelData[0].value;
                                            const pct = total > 0 ? ((val / total) * 100).toFixed(1) + '%' : '0%';
                                            return [val, `${name} (${pct} of Total)`];
                                        }}
                                    />
                                    <Bar dataKey="value" fill="#4F46E5" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#9ca3af', formatter: (val: number) => {
                                        const total = funnelData[0].value;
                                        return total > 0 ? `${val} (${((val / total) * 100).toFixed(0)}%)` : val;
                                    }}}>
                                        {funnelData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                             </ResponsiveContainer>
                          ) : (
                             <div className="h-full flex items-center justify-center text-neutral-500">No lead data for this period</div>
                          )}
                       </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* JOBS SUMMARY PIE CHART */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Jobs Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="h-[250px] w-full flex items-center justify-center relative">
                          {jobsChartData.length > 0 ? (
                             <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={jobsChartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                        {jobsChartData.map((entry, index) => (
                                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip 
                                        contentStyle={{ backgroundColor: '#171717', borderColor: '#262626', color: '#fff', borderRadius: '8px' }}
                                    />
                                </PieChart>
                             </ResponsiveContainer>
                          ) : (
                             <div className="h-full flex items-center justify-center text-neutral-500">No jobs recorded</div>
                          )}
                          {jobsChartData.length > 0 && (
                            <div className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none">
                                <span className="text-3xl font-bold text-white">{jobsChartData.reduce((s, d) => s + d.value, 0)}</span>
                                <span className="text-xs text-neutral-500">Total Jobs</span>
                            </div>
                          )}
                       </div>
                       {jobsChartData.length > 0 && (
                           <div className="flex flex-wrap justify-center gap-3 mt-4">
                               {jobsChartData.map((entry, index) => (
                                  <div key={entry.name} className="flex items-center text-xs text-neutral-400">
                                      <div className="w-3 h-3 rounded-full mr-1.5" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                                      {entry.name} ({entry.value})
                                  </div>
                               ))}
                           </div>
                       )}
                    </CardContent>
                </Card>

                {/* PAYMENT ANALYTICS */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Payment Analytics</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="space-y-4">
                          <div className="p-3 bg-neutral-950 rounded-lg flex justify-between items-center border border-neutral-800">
                              <span className="text-neutral-400">Paid Invoices</span>
                              <span className="font-bold text-green-500">{paidInvoicesCount}</span>
                          </div>
                          <div className="p-3 bg-neutral-950 rounded-lg flex justify-between items-center border border-neutral-800">
                              <span className="text-neutral-400">Pending Invoices</span>
                              <span className="font-bold text-yellow-500">{pendingInvoicesCount}</span>
                          </div>
                          <div className="p-3 bg-neutral-950 rounded-lg flex justify-between items-center border border-neutral-800">
                              <span className="text-neutral-400">Overdue Invoices</span>
                              <span className="font-bold text-red-500">{overdueInvoicesCount}</span>
                          </div>
                          <div className="pt-2">
                             <div className="flex justify-between items-end mb-1">
                                <span className="text-sm font-medium text-white">Avg. Invoice Amount</span>
                                <span className="font-bold text-white">{formatCurrency(avgInvoiceAmount)}</span>
                             </div>
                          </div>
                       </div>
                    </CardContent>
                </Card>

                {/* CUSTOMER ANALYTICS */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Customer Analytics</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="space-y-4">
                          <div className="p-3 bg-neutral-950 rounded-lg flex justify-between items-center border border-neutral-800">
                              <span className="text-neutral-400">New Customers</span>
                              <span className="font-bold text-white">{newCustomersCount}</span>
                          </div>
                          <div className="p-3 bg-neutral-950 rounded-lg flex justify-between items-center border border-neutral-800">
                              <span className="text-neutral-400">Repeat Customers</span>
                              <span className="font-bold text-indigo-400">{repeatJobCustomers}</span>
                          </div>
                          <div className="p-3 bg-neutral-950 rounded-lg flex justify-between items-center border border-neutral-800">
                              <span className="text-neutral-400">Avg. Lifetime Value</span>
                              <span className="font-bold text-green-400">{formatCurrency(customerLTV)}</span>
                          </div>
                          <div className="pt-2">
                             <h4 className="text-xs uppercase font-bold text-neutral-500 tracking-wider mb-3">Top Customers (Revenue)</h4>
                             <div className="space-y-2">
                                {topCustomers.length > 0 ? topCustomers.map(c => (
                                   <div key={c.id} className="flex justify-between items-center text-sm">
                                      <span className="text-neutral-300 truncate w-32">{c.name}</span>
                                      <span className="text-green-400 font-medium">{formatCurrency(c.totalRevenueLocal)}</span>
                                   </div>
                                )) : <div className="text-sm text-neutral-500">No revenue data</div>}
                             </div>
                          </div>
                       </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* TOP SERVICES */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Top Services Sold</CardTitle>
                    </CardHeader>
                    <CardContent>
                       {serviceStats.length > 0 ? (
                          <div className="overflow-x-auto">
                             <table className="w-full text-sm text-left">
                                <thead>
                                   <tr className="border-b border-neutral-800 text-neutral-400">
                                      <th className="pb-3 font-medium">Service Name</th>
                                      <th className="pb-3 font-medium text-center">Jobs</th>
                                      <th className="pb-3 font-medium text-right">Avg Price</th>
                                      <th className="pb-3 font-medium text-right">Revenue</th>
                                   </tr>
                                </thead>
                                <tbody>
                                   {serviceStats.map(s => (
                                      <tr key={s.name} className="border-b border-neutral-800/50">
                                         <td className="py-3 text-white">{s.name}</td>
                                         <td className="py-3 text-center text-white">{s.jobs}</td>
                                         <td className="py-3 text-right text-neutral-400">{formatCurrency(s.avgPrice)}</td>
                                         <td className="py-3 text-right text-green-400 font-medium">{formatCurrency(s.revenue)}</td>
                                      </tr>
                                   ))}
                                </tbody>
                             </table>
                          </div>
                       ) : (
                          <div className="text-center py-6 text-neutral-500">No completed jobs with attached items/services.</div>
                       )}
                    </CardContent>
                </Card>

                {/* RECENT ACTIVITY TIMELINE */}
                <Card className="bg-neutral-900 border-neutral-800">
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                          {recentActivities.length > 0 ? (
                             recentActivities.map((act, i) => (
                                <div key={act.id + i} className="flex gap-4">
                                   <div className="flex flex-col items-center">
                                      <div className={`w-2 h-2 rounded-full mt-1.5 ${
                                         act.type.includes('Paid') ? 'bg-green-500' :
                                         act.type.includes('Completed') ? 'bg-blue-500' :
                                         act.type.includes('Lead') ? 'bg-purple-500' :
                                         act.type.includes('Invoice Created') ? 'bg-neutral-400' : 'bg-indigo-500'
                                      }`}></div>
                                      {i !== recentActivities.length - 1 && <div className="w-px h-full bg-neutral-800 my-1"></div>}
                                   </div>
                                   <div className="pb-2">
                                      <p className="text-sm font-medium text-white">{act.title}</p>
                                      <p className="text-xs text-neutral-500">{format(parseISO(act.date), 'MMM d, h:mm a')} • {act.desc}</p>
                                   </div>
                                </div>
                             ))
                          ) : (
                             <div className="text-center py-6 text-neutral-500">No recent activity</div>
                          )}
                       </div>
                    </CardContent>
                </Card>
            </div>
         </div>
      )}
    </div>
  );
}
